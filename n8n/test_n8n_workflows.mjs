import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const secretPattern = new RegExp(
  ["apify_" + "api_", "AI" + "za", "gh" + "p_", "peter\\.nguyen" + "trungthien"].join("|"),
  "i"
);
const aiTellPattern = new RegExp(
  [
    "\\u2014",
    "production-" + "grade",
    "seam" + "less",
    "game-" + "changer",
    "super" + "charge",
    "effort" + "less",
    "revolu" + "tionize",
    "\\bdel" + "ve\\b",
  ].join("|"),
  "i"
);

function evalN8nExpr(rawExpr, context) {
  assert.equal(typeof rawExpr, "string", "Expected string n8n expression");
  const trimmed = rawExpr.trim();
  assert.ok(trimmed.startsWith("={{") && trimmed.endsWith("}}"), `Invalid n8n expression: ${rawExpr}`);
  const code = trimmed.slice(3, -2).trim();
  return vm.runInNewContext(code, context, { timeout: 500 });
}

function findNode(workflow, predicate) {
  return workflow.nodes.find(predicate);
}

function validateWorkflowStructure(fileName, rawText, workflow) {
  assert.ok(!secretPattern.test(rawText), `Secret or PII leak detected in ${fileName}`);
  assert.ok(!aiTellPattern.test(rawText), `AI-tell copy detected in ${fileName}`);
  assert.ok(!rawText.includes("?token="), `Query-string token forbidden in ${fileName}`);

  assert.equal(typeof workflow.name, "string", `Missing workflow.name in ${fileName}`);
  assert.ok(workflow.name.length > 0, `Empty workflow.name in ${fileName}`);
  assert.equal(workflow.active, false, `Template must have active=false in ${fileName}`);
  assert.equal(workflow.settings?.executionOrder, "v1", `Missing executionOrder=v1 in ${fileName}`);
  assert.ok(Array.isArray(workflow.nodes) && workflow.nodes.length >= 4, `Expected >=4 nodes in ${fileName}`);
  assert.ok(workflow.connections && typeof workflow.connections === "object", `Missing connections in ${fileName}`);

  const ids = new Set();
  const names = new Set();
  for (const node of workflow.nodes) {
    assert.ok(node.id && !ids.has(node.id), `Duplicate or missing node.id ${node.id} in ${fileName}`);
    assert.ok(node.name && !names.has(node.name), `Duplicate or missing node.name ${node.name} in ${fileName}`);
    assert.ok(typeof node.type === "string" && node.type.startsWith("n8n-nodes-base."), `Invalid node.type in ${fileName}`);
    assert.ok(Array.isArray(node.position) && node.position.length === 2, `Invalid node.position in ${fileName}`);
    ids.add(node.id);
    names.add(node.name);
  }

  for (const [src, outputs] of Object.entries(workflow.connections)) {
    assert.ok(names.has(src), `Connection source '${src}' not found in ${fileName}`);
    for (const branch of outputs.main || []) {
      for (const edge of branch) {
        assert.ok(names.has(edge.node), `Connection target '${edge.node}' not found in ${fileName}`);
      }
    }
  }

  const apifyHttpNodes = workflow.nodes.filter(
    (n) => n.type === "n8n-nodes-base.httpRequest" && String(n.parameters?.url || "").includes("api.apify.com")
  );
  assert.ok(apifyHttpNodes.length >= 1, `Expected at least 1 Apify HTTP node in ${fileName}`);

  for (const node of apifyHttpNodes) {
    const url = String(node.parameters.url);
    if (url.includes("/v2/acts/")) {
      assert.ok(url.includes("memory=256"), `Apify Actor run URL must pin memory=256 in ${fileName}`);
    }
    assert.equal(node.parameters.sendHeaders, true, `sendHeaders must be true in ${fileName}`);
    const authHeader = (node.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      authHeader && String(authHeader.value).includes("$env.APIFY_TOKEN") && String(authHeader.value).includes("Bearer"),
      `Authorization: Bearer $env.APIFY_TOKEN header required in ${fileName}`
    );
    if (node.parameters.specifyBody === "json" && typeof node.parameters.jsonBody === "string" && !node.parameters.jsonBody.startsWith("={{")) {
      JSON.parse(node.parameters.jsonBody);
    }
  }

  const hasWebhookNode = workflow.nodes.some((n) => n.type === "n8n-nodes-base.webhook");
  if (hasWebhookNode) {
    const startNode = apifyHttpNodes.find((n) => String(n.parameters.url).includes("/runs?"));
    assert.ok(startNode, `Async webhook workflow must have /runs? start node in ${fileName}`);
    const webhooksParam = (startNode.parameters.queryParameters?.parameters || []).find((p) => p.name === "webhooks");
    assert.ok(
      webhooksParam && String(webhooksParam.value).includes("APIFY_WEBHOOK_SECRET"),
      `Async webhook start node must pass APIFY_WEBHOOK_SECRET in ${fileName}`
    );

    const guardIf = findNode(
      workflow,
      (n) =>
        n.type === "n8n-nodes-base.if" &&
        (n.parameters?.conditions?.conditions || []).some((c) => String(c.leftValue).includes("APIFY_WEBHOOK_SECRET"))
    );
    assert.ok(guardIf, `Async webhook workflow must have secret/datasetId guard IF node in ${fileName}`);
    const condStr = JSON.stringify(guardIf.parameters.conditions);
    assert.ok(condStr.includes("ACTOR.RUN.SUCCEEDED"), `Webhook guard must check eventType in ${fileName}`);
    assert.ok(condStr.includes("defaultDatasetId"), `Webhook guard must validate defaultDatasetId in ${fileName}`);
  }
}

function simulateWorkflow(fileName, workflow) {
  const ifNodes = workflow.nodes.filter((n) => n.type === "n8n-nodes-base.if");
  const webhookDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      (String(n.parameters?.url || "").includes("SLACK_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("DISCORD_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("TEAMS_WEBHOOK_URL"))
  );
  assert.ok(ifNodes.length >= 1, `Expected IF node in ${fileName}`);
  assert.ok(webhookDestNode, `Expected Slack/Discord/Teams destination node in ${fileName}`);

  const alertIfNode = ifNodes[ifNodes.length - 1];
  const alertCond = alertIfNode.parameters.conditions.conditions[0].leftValue;
  const bodyExpr = webhookDestNode.parameters.jsonBody;

  if (fileName.startsWith("saas-pricing-")) {
    const changed = {
      domain: "linear.app",
      diff: { hasChanged: true, priceChanges: [{ plan: "Pro", from: 8, to: 10 }], newChangelogEntries: [{ title: "v2" }] },
    };
    const unchanged = { domain: "linear.app", diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] } };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    const msg = payload.text || payload.content;
    assert.ok(msg.includes("linear.app") && msg.includes("1"), `Unexpected SaaS payload: ${msg}`);
  } else if (fileName.startsWith("status-page-")) {
    const degraded = {
      pageName: "GitHub",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1" }],
      diff: { hasChanges: true },
    };
    const healthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded }));
    assert.ok(payload.text.includes("GitHub") && payload.text.includes("minor") && payload.text.includes("1"));
  } else if (fileName.startsWith("sec-edgar-")) {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: true, newAlerts: [{ form: "8-K" }, { form: "10-Q" }] },
    };
    const noAlerts = { source: "sec-edgar", target: "0000320193", diff: { hasChanges: false, newAlerts: [] } };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(payload.text.includes("sec-edgar") && payload.text.includes("2 new alerts"));

    if (fileName === "sec-edgar-async-webhook-digest.json") {
      const guardIf = ifNodes[0];
      const conds = guardIf.parameters.conditions.conditions.map((c) => c.leftValue);
      const validReq = {
        headers: { "x-apify-webhook-secret": "test-secret" },
        body: { eventType: "ACTOR.RUN.SUCCEEDED", resource: { defaultDatasetId: "ds_12345678" } },
      };
      const badSecret = {
        headers: { "x-apify-webhook-secret": "wrong" },
        body: validReq.body,
      };
      const badDataset = {
        headers: validReq.headers,
        body: { eventType: "ACTOR.RUN.SUCCEEDED", resource: { defaultDatasetId: "../../etc/passwd" } },
      };
      assert.equal(conds.every((c) => evalN8nExpr(c, { $json: validReq, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), true);
      assert.equal(conds.every((c) => evalN8nExpr(c, { $json: badSecret, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), false);
      assert.equal(conds.every((c) => evalN8nExpr(c, { $json: badDataset, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), false);
    }
  } else if (fileName === "shopify-catalog-price-drop-alert.json") {
    const summaryHit = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      discountedCount: 4,
      avgDiscountPercent: 20,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Yotpo"],
    };
    const productHit = {
      recordType: "product",
      title: "Tree Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/tree-runner",
    };
    const noSignal = {
      recordType: "product",
      title: "Socks",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: summaryHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noSignal }), false);
    const p1 = JSON.parse(evalN8nExpr(bodyExpr, { $json: summaryHit }));
    const p2 = JSON.parse(evalN8nExpr(bodyExpr, { $json: productHit }));
    assert.ok(p1.text.includes("Allbirds") && p1.text.includes("Klaviyo"));
    assert.ok(p2.text.includes("Tree Runner") && p2.text.includes("20%"));
  } else {
    throw new Error(`No simulation case defined for ${fileName}`);
  }
}

const files = fs.readdirSync(__dirname).filter((f) => f.endsWith(".json")).sort();
assert.ok(files.length >= 7, `Expected >=7 n8n workflow JSON files, got ${files.length}`);

for (const fileName of files) {
  const fullPath = path.join(__dirname, fileName);
  const rawText = fs.readFileSync(fullPath, "utf8");
  const workflow = JSON.parse(rawText);
  validateWorkflowStructure(fileName, rawText, workflow);
  simulateWorkflow(fileName, workflow);
}

console.log(`N8N_WORKFLOWS_TEST_OK count=${files.length} sims=passed`);
