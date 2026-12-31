import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const secretPattern = new RegExp(
  ["apify_" + "api_", "AI" + "za", "gh" + "p_", "github_" + "pat_", "@(?:gmail|hotmail|outlook|yahoo)\\.com"].join("|"),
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
        String(n.parameters?.url || "").includes("TEAMS_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("GOOGLE_CHAT_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("MATTERMOST_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("ZULIP_WEBHOOK_URL") ||
        String(n.parameters?.url || "").includes("ROCKETCHAT_WEBHOOK_URL"))
  );
  const emailDestNode = findNode(workflow, (n) => n.type === "n8n-nodes-base.emailSend");
  const githubIssueDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.github.com/repos/") &&
      String(n.parameters?.url || "").includes("/issues")
  );
  const gitlabIssueDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("GITLAB_PROJECT_ID") &&
      String(n.parameters?.url || "").includes("/issues")
  );
  const notionDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.notion.com/v1/pages")
  );
  const linearDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.linear.app/graphql")
  );
  const jiraDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("/rest/api/3/issue")
  );
  const pagerdutyDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("events.pagerduty.com/v2/enqueue")
  );
  const airtableDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.airtable.com/v0")
  );
  const datadogDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.datadoghq.com/api/v1/events")
  );
  const opsgenieDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.opsgenie.com/v2/alerts")
  );
  const grafanaDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("/api/annotations")
  );
  const telegramDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.telegram.org/bot") &&
      String(n.parameters?.url || "").includes("/sendMessage")
  );
  const resendDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("api.resend.com/emails")
  );
  const ntfyDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("ntfy.sh")
  );
  const matrixDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("MATRIX_ROOM_ID") &&
      String(n.parameters?.url || "").includes("/_matrix/client/v3/rooms/")
  );
  const supabaseDestNode = findNode(
    workflow,
    (n) =>
      n.type === "n8n-nodes-base.httpRequest" &&
      String(n.parameters?.url || "").includes("SUPABASE_URL") &&
      String(n.parameters?.url || "").includes("/rest/v1/")
  );
  assert.ok(ifNodes.length >= 1, `Expected IF node in ${fileName}`);
  assert.ok(
    webhookDestNode || emailDestNode || githubIssueDestNode || gitlabIssueDestNode || notionDestNode || linearDestNode || jiraDestNode || pagerdutyDestNode || airtableDestNode || datadogDestNode || opsgenieDestNode || grafanaDestNode || telegramDestNode || resendDestNode || ntfyDestNode || matrixDestNode || supabaseDestNode,
    `Expected Slack/Discord/Teams webhook, Email/SMTP, GitHub Issue, GitLab Issue, Notion, Linear, Jira, PagerDuty, Airtable, Datadog, Opsgenie, Grafana, Telegram, Resend, ntfy, Matrix, or Supabase destination node in ${fileName}`
  );

  const alertIfNode = ifNodes[ifNodes.length - 1];
  const alertCond = alertIfNode.parameters.conditions.conditions[0].leftValue;
  const bodyExpr =
    webhookDestNode?.parameters?.jsonBody ||
    githubIssueDestNode?.parameters?.jsonBody ||
    gitlabIssueDestNode?.parameters?.jsonBody ||
    notionDestNode?.parameters?.jsonBody ||
    linearDestNode?.parameters?.jsonBody ||
    jiraDestNode?.parameters?.jsonBody ||
    pagerdutyDestNode?.parameters?.jsonBody ||
    airtableDestNode?.parameters?.jsonBody ||
    datadogDestNode?.parameters?.jsonBody ||
    opsgenieDestNode?.parameters?.jsonBody ||
    grafanaDestNode?.parameters?.jsonBody ||
    telegramDestNode?.parameters?.jsonBody ||
    resendDestNode?.parameters?.jsonBody ||
    ntfyDestNode?.parameters?.jsonBody ||
    matrixDestNode?.parameters?.jsonBody ||
    supabaseDestNode?.parameters?.jsonBody;

  if (fileName === "saas-pricing-email-alert.json") {
    assert.ok(emailDestNode, `Expected n8n-nodes-base.emailSend node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: { hasChanged: true, priceChanges: [{ plan: "Pro", from: 8, to: 10 }], newChangelogEntries: [{ title: "v2" }] },
    };
    const unchanged = { domain: "linear.app", diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] } };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    const env = { ALERT_EMAIL_FROM: "alerts@example.com", ALERT_EMAIL_TO: "pmm-team@example.com" };
    assert.equal(evalN8nExpr(emailDestNode.parameters.fromEmail, { $env: env }), "alerts@example.com");
    assert.equal(evalN8nExpr(emailDestNode.parameters.toEmail, { $env: env }), "pmm-team@example.com");
    const subject = evalN8nExpr(emailDestNode.parameters.subject, { $json: changed });
    const text = evalN8nExpr(emailDestNode.parameters.text, { $json: changed });
    assert.ok(subject.includes("linear.app"), `Unexpected email subject: ${subject}`);
    assert.ok(
      text.includes("linear.app") && text.includes("Price changes: 1") && text.includes("New changelog entries: 1"),
      `Unexpected email text: ${text}`
    );
  } else if (fileName === "saas-pricing-teams-alert.json") {
    const changed = {
      domain: "linear.app",
      diff: { hasChanged: true, priceChanges: [{ plan: "Pro", from: 8, to: 10 }], newChangelogEntries: [{ title: "v2" }] },
    };
    const unchanged = { domain: "linear.app", diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] } };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    assert.equal(payload["@type"], "MessageCard", "Expected MS Teams MessageCard @type");
    assert.equal(payload["@context"], "http://schema.org/extensions", "Expected MS Teams MessageCard @context");
    assert.ok(payload.title.includes("linear.app"), `Unexpected MessageCard title: ${payload.title}`);
    assert.ok(payload.text.includes("linear.app") && payload.text.includes("1"), `Unexpected MessageCard text: ${payload.text}`);
    assert.ok(Array.isArray(payload.sections) && payload.sections[0].facts.length === 3, "Expected 3 MessageCard facts");
    assert.equal(payload.sections[0].facts[1].value, "1");
    assert.equal(payload.sections[0].facts[2].value, "1");
  } else if (fileName === "saas-pricing-github-issue.json") {
    assert.ok(githubIssueDestNode, `Expected GitHub Issue httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    const env = { GITHUB_OWNER: "acme", GITHUB_REPO: "pricing-intel", GITHUB_TOKEN: "gh_test" };
    const issueUrl = evalN8nExpr(githubIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://api.github.com/repos/acme/pricing-intel/issues");
    const ghAuth = (githubIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(ghAuth && String(ghAuth.value).includes("$env.GITHUB_TOKEN") && String(ghAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    assert.ok(payload.title.includes("linear.app"), `Unexpected issue title: ${payload.title}`);
    assert.ok(payload.body.includes("Price changes: 1") && payload.body.includes("New changelog entries: 2"), `Unexpected issue body: ${payload.body}`);
    assert.deepEqual(payload.labels, ["pricing-monitor", "competitor-update"]);
  } else if (fileName === "saas-pricing-gitlab-issue.json") {
    assert.ok(gitlabIssueDestNode, `Expected GitLab Issue httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const altChanged = {
      domain: "vercel.com",
      diff: { changed: true, priceChanges: [], newChangelogEntries: [] },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = { domain: "linear.app", diff: null };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: altChanged }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = { GITLAB_PROJECT_ID: "acme/pricing-intel", GITLAB_TOKEN: "gl_test" };
    const issueUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://gitlab.com/api/v4/projects/acme%2Fpricing-intel/issues");
    const customUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, {
      $env: { GITLAB_BASE_URL: "https://gitlab.internal.example", GITLAB_PROJECT_ID: "42", GITLAB_TOKEN: "gl_test" },
    });
    assert.equal(customUrl, "https://gitlab.internal.example/api/v4/projects/42/issues");
    const glAuth = (gitlabIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "PRIVATE-TOKEN");
    assert.ok(glAuth && String(glAuth.value).includes("$env.GITLAB_TOKEN"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    assert.ok(payload.title.includes("linear.app"), `Unexpected issue title: ${payload.title}`);
    assert.ok(
      payload.description.includes("Price changes: 1") && payload.description.includes("New changelog entries: 2"),
      `Unexpected issue description: ${payload.description}`
    );
    assert.equal(payload.labels, "pricing-monitor,competitor-update");
  } else if (fileName === "saas-pricing-notion-database.json") {
    assert.ok(notionDestNode, `Expected Notion httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    const notionAuth = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    const notionVer = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Notion-Version");
    assert.ok(notionAuth && String(notionAuth.value).includes("$env.NOTION_TOKEN") && String(notionAuth.value).includes("Bearer"));
    assert.equal(notionVer?.value, "2022-06-28");
    const env = { NOTION_DATABASE_ID: "db_1234567890" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed, $env: env }));
    assert.equal(payload.parent.database_id, "db_1234567890");
    assert.ok(payload.properties.Name.title[0].text.content.includes("linear.app"));
    assert.equal(payload.properties.Domain.rich_text[0].text.content, "linear.app");
    assert.equal(payload.properties["Price Changes"].number, 1);
    assert.equal(payload.properties["Changelog Entries"].number, 2);
    assert.ok(payload.children[0].paragraph.rich_text[0].text.content.includes("Price changes: 1"));
  } else if (fileName === "saas-pricing-linear-issue.json") {
    assert.ok(linearDestNode, `Expected Linear GraphQL httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const linearAuth = (linearDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(linearAuth && String(linearAuth.value).includes("$env.LINEAR_API_KEY"));
    const env = { LINEAR_TEAM_ID: "team_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed, $env: env }));
    assert.ok(payload.query.includes("mutation IssueCreate") && payload.query.includes("issueCreate(input: $input)"));
    assert.equal(payload.variables.input.teamId, "team_123");
    assert.ok(payload.variables.input.title.includes("linear.app"), `Unexpected Linear issue title: ${payload.variables.input.title}`);
    assert.ok(
      payload.variables.input.description.includes("Price changes: 1") &&
        payload.variables.input.description.includes("New changelog entries: 2") &&
        payload.variables.input.description.includes("Pro: $8 -> $10") &&
        payload.variables.input.description.includes("Cycle updates"),
      `Unexpected Linear issue description: ${payload.variables.input.description}`
    );
  } else if (fileName === "saas-pricing-jira-issue.json") {
    assert.ok(jiraDestNode, `Expected Jira Cloud /rest/api/3/issue httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const changedAlt = {
      domain: "linear.app",
      diff: {
        hasChanges: true,
        priceChanges: [],
        newChangelogEntries: [{ title: "API v2" }],
      },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: changedAlt }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const jiraAuth = (jiraDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(jiraAuth && String(jiraAuth.value).includes("$env.JIRA_BASIC_AUTH"));
    const env = {
      JIRA_BASE_URL: "https://acme.atlassian.net",
      JIRA_PROJECT_KEY: "COMP",
      JIRA_ISSUE_TYPE: "Task",
    };
    const jiraUrl = evalN8nExpr(jiraDestNode.parameters.url, { $env: env });
    assert.equal(jiraUrl, "https://acme.atlassian.net/rest/api/3/issue");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed, $env: env }));
    assert.equal(payload.fields.project.key, "COMP");
    assert.equal(payload.fields.issuetype.name, "Task");
    assert.ok(payload.fields.summary.includes("linear.app"), `Unexpected Jira summary: ${payload.fields.summary}`);
    const adfText = payload.fields.description.content[0].content[0].text;
    assert.ok(
      adfText.includes("Price changes: 1") &&
        adfText.includes("New changelog entries: 2") &&
        adfText.includes("Pro: $8 -> $10") &&
        adfText.includes("Cycle updates"),
      `Unexpected Jira ADF description: ${adfText}`
    );
  } else if (fileName === "saas-pricing-pagerduty.json") {
    assert.ok(pagerdutyDestNode, `Expected PagerDuty /v2/enqueue httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      checkedAt: "2026-12-26T00:00:00.000Z",
      diff: {
        hasChanged: true,
        priceChanges: [{ tier: "Plus", oldPrice: "$12", newPrice: "$14" }],
        newChangelogEntries: [{ title: "Cycle Insights", date: "2026-12-25" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      PAGERDUTY_ROUTING_KEY: "pd-routing-key-test",
      PAGERDUTY_SEVERITY: "error",
    };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun, $env: env }));
    assert.equal(payload.routing_key, "pd-routing-key-test");
    assert.equal(payload.event_action, "trigger");
    assert.equal(payload.payload.severity, "error");
    assert.ok(payload.payload.summary.includes("linear.app") && payload.payload.summary.includes("priceChanges: 1"));
    assert.equal(payload.payload.custom_details.priceChangesCount, 1);
    assert.equal(payload.payload.custom_details.newChangelogEntriesCount, 1);
    assert.equal(payload.links[0].href, "https://linear.app/pricing");
  } else if (fileName === "saas-pricing-opsgenie.json") {
    assert.ok(opsgenieDestNode, `Expected Opsgenie api.opsgenie.com/v2/alerts httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      checkedAt: "2026-12-28T00:00:00.000Z",
      diff: {
        hasChanged: true,
        priceChanges: [{ tier: "Plus", oldPrice: "$12", newPrice: "$14" }],
        newChangelogEntries: [{ title: "Cycle Insights", date: "2026-12-27" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ogAuth = (opsgenieDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      ogAuth && String(ogAuth.value).includes("$env.OPSGENIE_API_KEY") && String(ogAuth.value).includes("GenieKey"),
      `Expected Authorization: GenieKey $env.OPSGENIE_API_KEY header in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: changedRun, $env: { OPSGENIE_PRIORITY: "P2" } })
    );
    assert.ok(
      payload.message.includes("linear.app") &&
        payload.message.includes("priceChanges: 1") &&
        payload.message.includes("newChangelogEntries: 1")
    );
    assert.equal(payload.alias, "saas-pricing-linear.app-2026-12-28T00:00:00.000Z");
    assert.equal(payload.priority, "P2");
    assert.equal(payload.source, "https://linear.app/pricing");
    assert.ok(payload.description.includes("[Price] Plus: $12 -> $14"));
    assert.ok(payload.description.includes("[Changelog] 2026-12-27 Cycle Insights"));
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:saas-pricing-changelog-monitor"));
    assert.equal(payload.details.priceChangesCount, "1");
    assert.equal(payload.details.newChangelogEntriesCount, "1");
  } else if (fileName === "saas-pricing-airtable.json") {
    assert.ok(airtableDestNode, `Expected Airtable api.airtable.com/v0 httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      snapshotStoreKey: "saas-pricing-airtable-snapshots",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Plus", before: "$8/user/mo", after: "$10/user/mo" }],
        newChangelogEntries: [{ title: "Cycle Analytics v2", date: "2026-12-26" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase123",
      AIRTABLE_TABLE_NAME: "SaaS Pricing Updates",
    };
    const targetUrl = evalN8nExpr(airtableDestNode.parameters.url, { $json: changedRun, $env: env });
    assert.equal(targetUrl, "https://api.airtable.com/v0/appTestBase123/SaaS%20Pricing%20Updates");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun, $env: env }));
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].fields.Domain, "linear.app");
    assert.equal(payload.records[0].fields.PriceChangeCount, 1);
    assert.equal(payload.records[0].fields.NewChangelogCount, 1);
    assert.ok(payload.records[0].fields.Summary.includes("[PRICE] Plus: $8/user/mo -> $10/user/mo"));
    assert.ok(payload.records[0].fields.Summary.includes("[CHANGELOG] Cycle Analytics v2"));
  } else if (fileName === "saas-pricing-grafana.json") {
    assert.ok(grafanaDestNode, `Expected Grafana /api/annotations httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Plus", before: "$8", after: "$10" }],
        newChangelogEntries: [{ title: "Cycle analytics v2", date: "2026-12-28" }],
      },
    };
    const hasChangesAliasRun = {
      domain: "linear.app",
      diff: { hasChanges: true, priceChanges: [], newChangelogEntries: [] },
    };
    const unchangedRun = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: hasChangesAliasRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const gfAuth = (grafanaDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      gfAuth && String(gfAuth.value).includes("$env.GRAFANA_API_TOKEN") && String(gfAuth.value).includes("Bearer"),
      `Expected Authorization: Bearer $env.GRAFANA_API_TOKEN header in ${fileName}`
    );
    const targetUrl = evalN8nExpr(grafanaDestNode.parameters.url, {
      $env: { GRAFANA_URL: "https://grafana.example.com/" },
    });
    assert.equal(targetUrl, "https://grafana.example.com/api/annotations");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: changedRun, $env: { GRAFANA_DASHBOARD_UID: "saas-pricing-1" } })
    );
    assert.equal(typeof payload.time, "number");
    assert.equal(payload.dashboardUID, "saas-pricing-1");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:saas-pricing-changelog-monitor"));
    assert.ok(
      payload.text.includes("linear.app") &&
        payload.text.includes("1 price changes") &&
        payload.text.includes("1 new changelog entries") &&
        payload.text.includes("[PRICE] Plus: $8 -> $10") &&
        payload.text.includes("[CHANGELOG] Cycle analytics v2 (2026-12-28)")
    );
  } else if (fileName === "saas-pricing-telegram.json") {
    assert.ok(telegramDestNode, `Expected Telegram sendMessage httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      diff: {
        hasChanges: true,
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: 8, to: 10 }],
        addedTiers: ["Enterprise"],
        removedTiers: [],
        newChangelogEntries: [{ title: "Cycle Insights" }, { title: "GitHub Sync v2" }],
      },
    };
    const tierOnlyRun = {
      domain: "linear.app",
      diff: {
        hasChanges: false,
        hasChanged: false,
        priceChanges: [],
        addedTiers: [],
        removedTiers: ["Legacy Starter"],
        newChangelogEntries: [],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      diff: {
        hasChanges: false,
        hasChanged: false,
        priceChanges: [],
        addedTiers: [],
        removedTiers: [],
        newChangelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: tierOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(telegramDestNode.parameters.url, {
      $env: { TELEGRAM_BOT_TOKEN: "123456:ABC-DEF" },
    });
    assert.equal(targetUrl, "https://api.telegram.org/bot123456:ABC-DEF/sendMessage");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changedRun,
        $env: { TELEGRAM_CHAT_ID: "-1001234567890" },
      })
    );
    assert.equal(payload.chat_id, "-1001234567890");
    assert.equal(payload.disable_web_page_preview, true);
    assert.ok(
      payload.text.includes("linear.app") &&
        payload.text.includes("Price changes: 1") &&
        payload.text.includes("Added tiers: 1") &&
        payload.text.includes("Removed tiers: 0") &&
        payload.text.includes("New changelog entries: 2"),
      `Unexpected Telegram payload text: ${payload.text}`
    );
  } else if (fileName === "saas-pricing-resend.json") {
    assert.ok(resendDestNode, `Expected Resend emails httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      diff: {
        hasChanges: true,
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: 8, to: 10 }],
        addedTiers: ["Enterprise"],
        removedTiers: [],
        newChangelogEntries: [{ title: "Cycle Insights" }, { title: "GitHub Sync v2" }],
      },
    };
    const tierOnlyRun = {
      domain: "linear.app",
      diff: {
        hasChanges: false,
        hasChanged: false,
        priceChanges: [],
        addedTiers: [],
        removedTiers: ["Legacy Starter"],
        newChangelogEntries: [],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      diff: {
        hasChanges: false,
        hasChanged: false,
        priceChanges: [],
        addedTiers: [],
        removedTiers: [],
        newChangelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: tierOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const resendAuth = (resendDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      resendAuth && String(resendAuth.value).includes("$env.RESEND_API_KEY") && String(resendAuth.value).includes("Bearer"),
      `Authorization: Bearer $env.RESEND_API_KEY header required in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changedRun,
        $env: {
          RESEND_FROM_EMAIL: "alerts@example.com",
          RESEND_TO_EMAIL: "pm-team@example.com",
        },
      })
    );
    assert.equal(payload.from, "alerts@example.com");
    assert.deepEqual(payload.to, ["pm-team@example.com"]);
    assert.ok(payload.subject.includes("linear.app"), `Unexpected Resend subject: ${payload.subject}`);
    assert.ok(
      payload.text.includes("linear.app") &&
        payload.text.includes("Price changes: 1") &&
        payload.text.includes("Added tiers: 1") &&
        payload.text.includes("New changelog entries: 2") &&
        payload.text.includes("Pro: 8 -> 10") &&
        payload.text.includes("Cycle Insights"),
      `Unexpected Resend text: ${payload.text}`
    );
  } else if (fileName === "saas-pricing-ntfy.json") {
    assert.ok(ntfyDestNode, `Expected ntfy.sh httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: true,
        pricingChanges: [{ plan: "Plus", from: "$12", to: "$14" }],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [{ title: "Roadmap timeline filters" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: false,
        pricingChanges: [],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(ntfyDestNode.parameters.url, { $env: {} });
    assert.equal(defaultUrl, "https://ntfy.sh");
    const customUrl = evalN8nExpr(ntfyDestNode.parameters.url, {
      $env: { NTFY_BASE_URL: "https://ntfy.internal.example.com/" },
    });
    assert.equal(customUrl, "https://ntfy.internal.example.com");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changedRun,
        $env: { NTFY_TOPIC: "saas-pricing-alerts" },
      })
    );
    assert.equal(payload.topic, "saas-pricing-alerts");
    assert.equal(payload.priority, 3);
    assert.deepEqual(payload.tags, ["chart_with_upwards_trend", "moneybag"]);
    assert.ok(
      payload.title.includes("[Pricing/Changelog Update]") &&
        payload.title.includes("linear.app"),
      `Unexpected ntfy title: ${payload.title}`
    );
    assert.ok(
      payload.message.includes("Price changes: 1") &&
        payload.message.includes("Plus: $12 -> $14") &&
        payload.message.includes("Roadmap timeline filters"),
      `Unexpected ntfy message: ${payload.message}`
    );
  } else if (fileName === "saas-pricing-mattermost.json") {
    assert.ok(webhookDestNode, `Expected Mattermost webhook node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: true,
        pricingChanges: [{ plan: "Plus", from: "$12", to: "$14" }],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [{ title: "Roadmap timeline filters" }],
      },
    };
    const splitDiffRun = {
      domain: "linear.app",
      pricingDiff: {
        hasChanges: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        addedTiers: ["Enterprise"],
        removedTiers: [],
      },
      changelogDiff: {
        hasChanges: true,
        newEntries: [{ title: "Cycles analytics" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: false,
        pricingChanges: [],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: splitDiffRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { MATTERMOST_WEBHOOK_URL: "https://mattermost.example.com/hooks/saas123" },
      }),
      "https://mattermost.example.com/hooks/saas123"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.equal(payload.username, "SaaS Pricing Monitor");
    assert.ok(
      payload.text.includes("[Pricing/Changelog Update]") &&
        payload.text.includes("linear.app") &&
        payload.text.includes("Plus: $12 -> $14") &&
        payload.text.includes("Roadmap timeline filters"),
      `Unexpected Mattermost text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#2563EB");
    assert.equal(payload.attachments[0].fields[0].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");

    const splitPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: splitDiffRun }));
    assert.ok(
      splitPayload.text.includes("Pro: $8 -> $10") &&
        splitPayload.text.includes("Enterprise") &&
        splitPayload.text.includes("Cycles analytics"),
      `Unexpected splitDiff Mattermost text: ${splitPayload.text}`
    );
    assert.equal(splitPayload.attachments[0].fields[1].value, "1");
  } else if (fileName === "saas-pricing-matrix.json") {
    assert.ok(matrixDestNode, `Expected Matrix httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        newChangelogEntries: [{ title: "Cycle updates" }, { title: "Git sync" }],
      },
    };
    const altChanged = {
      domain: "vercel.com",
      diff: { changed: true, priceChanges: [], newChangelogEntries: [] },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = { domain: "linear.app", diff: null };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: altChanged }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: { MATRIX_ROOM_ID: "!pricing:matrix.org", MATRIX_ACCESS_TOKEN: "mx_test" },
    });
    assert.equal(defaultUrl, "https://matrix.org/_matrix/client/v3/rooms/!pricing%3Amatrix.org/send/m.room.message");
    const customUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: {
        MATRIX_HOMESERVER_URL: "https://matrix.internal.example/",
        MATRIX_ROOM_ID: "!intel:internal.example",
        MATRIX_ACCESS_TOKEN: "mx_test",
      },
    });
    assert.equal(customUrl, "https://matrix.internal.example/_matrix/client/v3/rooms/!intel%3Ainternal.example/send/m.room.message");
    const mxAuth = (matrixDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(mxAuth && String(mxAuth.value).includes("$env.MATRIX_ACCESS_TOKEN") && String(mxAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    assert.equal(payload.msgtype, "m.text");
    assert.ok(payload.body.includes("linear.app"), `Unexpected Matrix body: ${payload.body}`);
    assert.ok(
      payload.body.includes("Price changes: 1 | New changelog entries: 2"),
      `Missing counts in Matrix body: ${payload.body}`
    );
    assert.ok(payload.body.includes("Pro: $8 -> $10") && payload.body.includes("Cycle updates"), `Missing details in Matrix body: ${payload.body}`);
  } else if (fileName === "saas-pricing-supabase.json") {
    assert.ok(supabaseDestNode, `Expected Supabase httpRequest node in ${fileName}`);
    const changed = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: {
        hasChanges: true,
        changedTiers: [{ plan: "Pro", from: "$8", to: "$10" }],
        changelogChanges: [{ title: "Cycle updates" }, { title: "Git sync" }],
        summary: "Pro tier updated ($8 -> $10); 2 changelog entries",
      },
    };
    const summaryOnly = {
      domain: "vercel.com",
      diff: { summary: "1 tier price updated" },
    };
    const unchanged = {
      domain: "linear.app",
      diff: { hasChanges: false, changedTiers: [], changelogChanges: [], summary: "No changes" },
    };
    const firstRun = { domain: "linear.app", diff: null };
    assert.equal(evalN8nExpr(alertCond, { $json: changed }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: summaryOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchanged }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);

    const defaultTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co/" },
    });
    assert.equal(defaultTableUrl, "https://xyzcompany.supabase.co/rest/v1/saas_pricing_changes");
    const customTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co", SUPABASE_TABLE: "pricing_diff_events" },
    });
    assert.equal(customTableUrl, "https://xyzcompany.supabase.co/rest/v1/pricing_diff_events");

    const apiKeyHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "apikey");
    const authHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(apiKeyHdr && String(apiKeyHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY"));
    assert.ok(authHdr && String(authHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY") && String(authHdr.value).includes("Bearer"));

    const row = JSON.parse(evalN8nExpr(bodyExpr, { $json: changed }));
    assert.equal(row.domain, "linear.app");
    assert.equal(row.pricing_url, "https://linear.app/pricing");
    assert.equal(row.changelog_url, "https://linear.app/changelog");
    assert.equal(row.price_change_count, 1);
    assert.equal(row.changelog_change_count, 2);
    assert.equal(row.summary, "Pro tier updated ($8 -> $10); 2 changelog entries");
    assert.ok(Array.isArray(row.changed_tiers) && row.changed_tiers.length === 1);
    assert.ok(Array.isArray(row.changelog_changes) && row.changelog_changes.length === 2);
    assert.ok(typeof row.detected_at === "string" && row.detected_at.length > 0);
  } else if (fileName.startsWith("saas-pricing-")) {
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

    if (fileName === "saas-pricing-async-webhook-alert.json") {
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
  } else if (fileName === "status-page-sla-email-alert.json") {
    assert.ok(emailDestNode, `Expected n8n-nodes-base.emailSend node in ${fileName}`);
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
    const env = { ALERT_EMAIL_FROM: "alerts@example.com", ALERT_EMAIL_TO: "sre-team@example.com" };
    assert.equal(evalN8nExpr(emailDestNode.parameters.fromEmail, { $env: env }), "alerts@example.com");
    assert.equal(evalN8nExpr(emailDestNode.parameters.toEmail, { $env: env }), "sre-team@example.com");
    const subject = evalN8nExpr(emailDestNode.parameters.subject, { $json: degraded });
    const text = evalN8nExpr(emailDestNode.parameters.text, { $json: degraded });
    assert.ok(subject.includes("GitHub") && subject.includes("minor"), `Unexpected email subject: ${subject}`);
    assert.ok(
      text.includes("GitHub") &&
        text.includes("Partial System Outage") &&
        text.includes("Active incidents: 1") &&
        text.includes("Changed since last check: true"),
      `Unexpected email text: ${text}`
    );
  } else if (fileName === "status-page-sla-discord-alert.json") {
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
    assert.ok(Array.isArray(payload.embeds) && payload.embeds.length === 1, "Expected Discord embed array");
    const embed = payload.embeds[0];
    assert.ok(embed.title.includes("GitHub"), `Unexpected embed title: ${embed.title}`);
    assert.ok(embed.description.includes("Partial System Outage"), `Unexpected embed description: ${embed.description}`);
    assert.equal(embed.fields[0].value, "minor");
    assert.equal(embed.fields[1].value, "1");
    assert.equal(embed.fields[2].value, "true");
  } else if (fileName === "status-page-sla-notion-database.json") {
    assert.ok(notionDestNode, `Expected Notion httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ id: "inc-1" }],
        updatedIncidents: [{ id: "inc-2" }],
        resolvedIncidents: [],
      },
    };
    const healthy = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
      },
    };
    const firstRun = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const notionAuth = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    const notionVer = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Notion-Version");
    assert.ok(notionAuth && String(notionAuth.value).includes("$env.NOTION_TOKEN") && String(notionAuth.value).includes("Bearer"));
    assert.equal(notionVer?.value, "2022-06-28");
    const env = { NOTION_DATABASE_ID: "db_status_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded, $env: env }));
    assert.equal(payload.parent.database_id, "db_status_123");
    assert.ok(payload.properties.Name.title[0].text.content.includes("GitHub") && payload.properties.Name.title[0].text.content.includes("minor"));
    assert.equal(payload.properties.Vendor.rich_text[0].text.content, "GitHub");
    assert.equal(payload.properties.Status.rich_text[0].text.content, "Partial System Outage");
    assert.equal(payload.properties.Incidents.number, 1);
    const summaryText = payload.children[0].paragraph.rich_text[0].text.content;
    assert.ok(summaryText.includes("Active incidents: 1") && summaryText.includes("New incidents: 1") && summaryText.includes("Updated incidents: 1"));
  } else if (fileName === "status-page-sla-linear-issue.json") {
    assert.ok(linearDestNode, `Expected Linear GraphQL httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Degraded", status: "investigating" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ id: "inc-1" }],
        updatedIncidents: [{ id: "inc-2" }],
        resolvedIncidents: [],
      },
    };
    const healthy = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
      },
    };
    const firstRun = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const linearAuth = (linearDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(linearAuth && String(linearAuth.value).includes("$env.LINEAR_API_KEY"));
    const env = { LINEAR_TEAM_ID: "team_status_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded, $env: env }));
    assert.ok(payload.query.includes("mutation IssueCreate") && payload.query.includes("issueCreate(input: $input)"));
    assert.equal(payload.variables.input.teamId, "team_status_123");
    assert.ok(payload.variables.input.title.includes("GitHub") && payload.variables.input.title.includes("minor"), `Unexpected Linear issue title: ${payload.variables.input.title}`);
    assert.ok(
      payload.variables.input.description.includes("Partial System Outage") &&
        payload.variables.input.description.includes("Active incidents: 1") &&
        payload.variables.input.description.includes("New incidents: 1") &&
        payload.variables.input.description.includes("Actions Degraded [investigating]"),
      `Unexpected Linear issue description: ${payload.variables.input.description}`
    );
  } else if (fileName === "status-page-sla-github-issue.json") {
    assert.ok(githubIssueDestNode, `Expected GitHub Issue httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ id: "inc-1" }],
        updatedIncidents: [{ id: "inc-2" }],
        resolvedIncidents: [],
      },
    };
    const healthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
      },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    const env = { GITHUB_OWNER: "acme", GITHUB_REPO: "status-ops", GITHUB_TOKEN: "gh_test" };
    const issueUrl = evalN8nExpr(githubIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://api.github.com/repos/acme/status-ops/issues");
    const ghAuth = (githubIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(ghAuth && String(ghAuth.value).includes("$env.GITHUB_TOKEN") && String(ghAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded }));
    assert.ok(payload.title.includes("GitHub") && payload.title.includes("minor"), `Unexpected issue title: ${payload.title}`);
    assert.ok(
      payload.body.includes("Active incidents: 1") &&
        payload.body.includes("New incidents: 1") &&
        payload.body.includes("Updated incidents: 1"),
      `Unexpected issue body: ${payload.body}`
    );
    assert.deepEqual(payload.labels, ["status-monitor", "vendor-incident"]);
  } else if (fileName === "status-page-sla-jira-issue.json") {
    assert.ok(jiraDestNode, `Expected Jira Cloud /rest/api/3/issue httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Degraded", status: "investigating" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ id: "inc-1" }],
        updatedIncidents: [{ id: "inc-2" }],
        resolvedIncidents: [],
      },
    };
    const healthy = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
      },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const jiraAuth = (jiraDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(jiraAuth && String(jiraAuth.value).includes("$env.JIRA_BASIC_AUTH"));
    const env = {
      JIRA_BASE_URL: "https://acme.atlassian.net",
      JIRA_PROJECT_KEY: "OPS",
      JIRA_ISSUE_TYPE: "Bug",
    };
    const jiraUrl = evalN8nExpr(jiraDestNode.parameters.url, { $env: env });
    assert.equal(jiraUrl, "https://acme.atlassian.net/rest/api/3/issue");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded, $env: env }));
    assert.equal(payload.fields.project.key, "OPS");
    assert.equal(payload.fields.issuetype.name, "Bug");
    assert.ok(payload.fields.summary.includes("GitHub") && payload.fields.summary.includes("minor"));
    const adfText = payload.fields.description.content[0].content[0].text;
      assert.ok(
        adfText.includes("Partial System Outage") &&
          adfText.includes("Active incidents: 1") &&
          adfText.includes("New: 1") &&
          adfText.includes("Actions Degraded [investigating]")
      );
  } else if (fileName === "status-page-sla-pagerduty.json") {
    assert.ok(pagerdutyDestNode, `Expected PagerDuty /v2/enqueue httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [{ id: "inc-1", name: "Git Operations degraded", status: "investigating" }],
      diff: { hasChanges: true, newIncidentsCount: 1 },
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false, newIncidentsCount: 0 },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const env = {
      PAGERDUTY_ROUTING_KEY: "pd-routing-key-test",
      PAGERDUTY_SEVERITY: "critical",
    };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degradedRun, $env: env }));
    assert.equal(payload.routing_key, "pd-routing-key-test");
    assert.equal(payload.event_action, "trigger");
    assert.equal(payload.payload.severity, "critical");
    assert.ok(payload.payload.summary.includes("GitHub") && payload.payload.summary.includes("major") && payload.payload.summary.includes("active incidents: 1"));
    assert.equal(payload.payload.custom_details.activeIncidentsCount, 1);
    assert.equal(payload.links[0].href, "https://www.githubstatus.com/api/v2/summary.json");
  } else if (fileName === "status-page-sla-airtable.json") {
    assert.ok(airtableDestNode, `Expected Airtable api.airtable.com/v0 httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "STATUS_AIRTABLE_SNAPSHOTS",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [{ id: "inc-1", name: "Git Operations degraded", status: "investigating" }],
      diff: { hasChanges: true, newIncidentsCount: 1 },
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false, newIncidentsCount: 0 },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const env = {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase123",
      AIRTABLE_TABLE_NAME: "Vendor Status Incidents",
    };
    const targetUrl = evalN8nExpr(airtableDestNode.parameters.url, { $json: degradedRun, $env: env });
    assert.equal(targetUrl, "https://api.airtable.com/v0/appTestBase123/Vendor%20Status%20Incidents");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degradedRun, $env: env }));
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].fields.Vendor, "GitHub");
    assert.equal(payload.records[0].fields.Indicator, "major");
    assert.equal(payload.records[0].fields.ActiveIncidents, 1);
    assert.ok(payload.records[0].fields.Summary.includes("[investigating] Git Operations degraded"));
  } else if (fileName === "shopify-catalog-opsgenie.json") {
    assert.ok(opsgenieDestNode, `Expected Opsgenie api.opsgenie.com/v2/alerts httpRequest node in ${fileName}`);
    const summarySignal = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      discountedCount: 4,
      avgDiscountPercent: 25,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Gorgias"],
    };
    const productDrop = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      handle: "wool-runner",
      title: "Wool Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const quietSummary = {
      recordType: "store-summary",
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      discountedCount: 0,
      detectedApps: [],
    };
    const fullPriceProduct = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Tree Dasher",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: summarySignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDrop }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietSummary }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: fullPriceProduct }), false);
    const ogAuth = (opsgenieDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      ogAuth && String(ogAuth.value).includes("$env.OPSGENIE_API_KEY") && String(ogAuth.value).includes("GenieKey"),
      `Expected Authorization: GenieKey $env.OPSGENIE_API_KEY header in ${fileName}`
    );
    const summaryPayload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: summarySignal, $env: {} })
    );
    assert.ok(
      summaryPayload.message.includes("Allbirds") &&
        summaryPayload.message.includes("discounted: 4") &&
        summaryPayload.message.includes("apps: 2")
    );
    assert.equal(summaryPayload.alias, "shopify-catalog-Allbirds");
    assert.equal(summaryPayload.priority, "P3");
    assert.equal(summaryPayload.source, "https://allbirds.com");
    assert.ok(summaryPayload.description.includes("Klaviyo, Gorgias"));
    assert.ok(Array.isArray(summaryPayload.tags) && summaryPayload.tags.includes("actor:shopify-catalog-techstack-mcp"));
    assert.equal(summaryPayload.details.discountedCount, "4");

    const productPayload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: productDrop, $env: { OPSGENIE_PRIORITY: "P2" } })
    );
    assert.ok(
      productPayload.message.includes("Wool Runner") &&
        productPayload.message.includes("20% off")
    );
    assert.equal(productPayload.alias, "shopify-price-drop-https://allbirds.com-wool-runner");
    assert.equal(productPayload.priority, "P2");
    assert.equal(productPayload.source, "https://allbirds.com/products/wool-runner");
    assert.equal(productPayload.details.discountPercent, "20");
  } else if (fileName === "status-page-sla-opsgenie.json") {
    assert.ok(opsgenieDestNode, `Expected Opsgenie api.opsgenie.com/v2/alerts httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "major",
      overallDescription: "Partial System Outage",
      incidents: [
        { name: "Actions Delays", status: "investigating", impact: "major" },
      ],
      diff: { hasChanges: true },
    };
    const activeIncidentRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Minor Service Outage",
      incidents: [
        { name: "API Latency", status: "identified", impact: "minor" },
      ],
      diff: null,
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: activeIncidentRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const ogAuth = (opsgenieDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      ogAuth && String(ogAuth.value).includes("$env.OPSGENIE_API_KEY") && String(ogAuth.value).includes("GenieKey"),
      `Expected Authorization: GenieKey $env.OPSGENIE_API_KEY header in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: degradedRun, $env: {} })
    );
    assert.ok(
      payload.message.includes("GitHub") &&
        payload.message.includes("major") &&
        payload.message.includes("active incidents: 1")
    );
    assert.equal(payload.alias, "status-page-sla-GitHub-major");
    assert.equal(payload.priority, "P2");
    assert.equal(payload.source, "https://www.githubstatus.com/api/v2/summary.json");
    assert.ok(payload.description.includes("[major] Actions Delays"));
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:status-page-sla-monitor"));
    assert.equal(payload.details.activeIncidentsCount, "1");
  } else if (fileName === "status-page-sla-grafana.json") {
    assert.ok(grafanaDestNode, `Expected Grafana /api/annotations httpRequest node in ${fileName}`);
    const degradedRun = {
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      pageName: "GitHub",
      overallIndicator: "major",
      overallDescription: "Major System Outage",
      incidents: [
        {
          id: "inc-42",
          name: "Actions Delays",
          status: "investigating",
          impact: "major",
        },
      ],
      diff: {
        hasChanges: true,
        newIncidents: [{ id: "inc-42", name: "Actions Delays" }],
        componentChanges: [
          { name: "GitHub Actions", previousStatus: "operational", currentStatus: "major_outage" },
        ],
      },
    };
    const diffOnlyRun = {
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: true, newIncidents: [], componentChanges: [] },
    };
    const healthyUnchangedRun = {
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false, newIncidents: [], componentChanges: [] },
    };
    const healthyFirstRun = {
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyUnchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyFirstRun }), false);
    const gfAuth = (grafanaDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      gfAuth && String(gfAuth.value).includes("$env.GRAFANA_API_TOKEN") && String(gfAuth.value).includes("Bearer"),
      `Expected Authorization: Bearer $env.GRAFANA_API_TOKEN header in ${fileName}`
    );
    const targetUrl = evalN8nExpr(grafanaDestNode.parameters.url, {
      $env: { GRAFANA_URL: "https://grafana.example.com/" },
    });
    assert.equal(targetUrl, "https://grafana.example.com/api/annotations");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: degradedRun, $env: { GRAFANA_DASHBOARD_UID: "vendor-sla-1" } })
    );
    assert.equal(typeof payload.time, "number");
    assert.equal(payload.dashboardUID, "vendor-sla-1");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:status-page-sla-monitor"));
    assert.ok(payload.tags.includes("indicator:major"));
    assert.ok(
      payload.text.includes("GitHub") &&
        payload.text.includes("[major]") &&
        payload.text.includes("1 active incidents") &&
        payload.text.includes("1 component changes") &&
        payload.text.includes("- [major] Actions Delays (investigating)") &&
        payload.text.includes("- [COMPONENT] GitHub Actions: operational -> major_outage")
    );
  } else if (fileName === "status-page-sla-telegram.json") {
    assert.ok(telegramDestNode, `Expected Telegram sendMessage httpRequest node in ${fileName}`);
    const changedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanged: true,
        statusChanged: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
      },
    };
    const statusChangedOnlyRun = {
      pageName: "GitHub",
      overallIndicator: "minor",
      diff: { hasChanged: false, statusChanged: true, newIncidents: [] },
    };
    const newIncidentsOnlyRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: { hasChanged: false, statusChanged: false, newIncidents: [{ name: "API Latency", impact: "minor" }] },
    };
    const unchangedRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: { hasChanged: false, hasChanges: false, statusChanged: false, newIncidents: [] },
    };
    const firstRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: statusChangedOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: newIncidentsOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(telegramDestNode.parameters.url, {
      $env: { TELEGRAM_BOT_TOKEN: "123456:ABC-DEF" },
    });
    assert.equal(targetUrl, "https://api.telegram.org/bot123456:ABC-DEF/sendMessage");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changedRun,
        $env: { TELEGRAM_CHAT_ID: "-1001234567890" },
      })
    );
    assert.equal(payload.chat_id, "-1001234567890");
    assert.equal(payload.disable_web_page_preview, true);
    assert.ok(
      payload.text.includes("GitHub") &&
        payload.text.includes("(minor)") &&
        payload.text.includes("Partial System Outage") &&
        payload.text.includes("New incidents: 1") &&
        payload.text.includes("Active incidents: 1") &&
        payload.text.includes("[INCIDENT] Actions Delays (minor)"),
      `Unexpected Telegram payload text: ${payload.text}`
    );
  } else if (fileName === "status-page-sla-ntfy.json") {
    assert.ok(ntfyDestNode, `Expected ntfy.sh httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [
          { name: "Actions", previousStatus: "operational", currentStatus: "degraded_performance" },
        ],
      },
    };
    const diffOnlyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [{ id: "inc-1", name: "Actions Delays" }],
        componentChanges: [],
      },
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const defaultUrl = evalN8nExpr(ntfyDestNode.parameters.url, { $env: {} });
    assert.equal(defaultUrl, "https://ntfy.sh");
    const customUrl = evalN8nExpr(ntfyDestNode.parameters.url, {
      $env: { NTFY_BASE_URL: "https://ntfy.internal.example.com/" },
    });
    assert.equal(customUrl, "https://ntfy.internal.example.com");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: degradedRun,
        $env: { NTFY_TOPIC: "vendor-sla-alerts" },
      })
    );
    assert.equal(payload.topic, "vendor-sla-alerts");
    assert.equal(payload.priority, 4);
    assert.deepEqual(payload.tags, ["warning", "desktop_computer"]);
    assert.ok(
      payload.title.includes("[Status Alert]") &&
        payload.title.includes("GitHub") &&
        payload.title.includes("(minor)"),
      `Unexpected ntfy title: ${payload.title}`
    );
    assert.ok(
      payload.message.includes("Active incidents: 1") &&
        payload.message.includes("Actions Delays [minor]") &&
        payload.message.includes("Actions: operational -> degraded_performance"),
      `Unexpected ntfy message: ${payload.message}`
    );
  } else if (fileName === "status-page-sla-resend.json") {
    assert.ok(resendDestNode, `Expected Resend emails httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [
          { name: "Actions", previousStatus: "operational", currentStatus: "degraded_performance" },
        ],
      },
    };
    const diffOnlyRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [{ id: "inc-1", name: "Actions Delays" }],
        componentChanges: [],
      },
    };
    const healthyRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const resendAuth = (resendDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      resendAuth && String(resendAuth.value).includes("$env.RESEND_API_KEY") && String(resendAuth.value).includes("Bearer"),
      `Authorization: Bearer $env.RESEND_API_KEY header required in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: degradedRun,
        $env: {
          RESEND_FROM_EMAIL: "alerts@example.com",
          RESEND_TO_EMAIL: "oncall@example.com",
        },
      })
    );
    assert.equal(payload.from, "alerts@example.com");
    assert.deepEqual(payload.to, ["oncall@example.com"]);
    assert.ok(
      payload.subject.includes("GitHub") && payload.subject.includes("minor"),
      `Unexpected Resend subject: ${payload.subject}`
    );
    assert.ok(
      payload.text.includes("GitHub") &&
        payload.text.includes("Partial System Outage") &&
        payload.text.includes("Active incidents: 1") &&
        payload.text.includes("New: 1") &&
        payload.text.includes("Actions Delays") &&
        payload.text.includes("Actions: operational -> degraded_performance"),
      `Unexpected Resend text: ${payload.text}`
    );
  } else if (fileName === "status-page-sla-matrix.json") {
    assert.ok(matrixDestNode, `Expected Matrix httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
        updatedIncidents: [{ name: "Git Operations", impact: "minor" }],
        componentChanges: [{ name: "Actions", previousStatus: "operational", currentStatus: "degraded_performance" }],
      },
    };
    const indicatorOnly = {
      pageName: "GitHub",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [{ id: "inc-2" }],
      diff: null,
    };
    const healthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false, newIncidents: [], updatedIncidents: [], componentChanges: [] },
    };
    const firstRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: indicatorOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: { MATRIX_ROOM_ID: "!sla-alerts:matrix.org", MATRIX_ACCESS_TOKEN: "mx_test" },
    });
    assert.equal(defaultUrl, "https://matrix.org/_matrix/client/v3/rooms/!sla-alerts%3Amatrix.org/send/m.room.message");
    const customUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: {
        MATRIX_HOMESERVER_URL: "https://matrix.internal.example/",
        MATRIX_ROOM_ID: "!ops:internal.example",
        MATRIX_ACCESS_TOKEN: "mx_test",
      },
    });
    assert.equal(customUrl, "https://matrix.internal.example/_matrix/client/v3/rooms/!ops%3Ainternal.example/send/m.room.message");
    const mxAuth = (matrixDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(mxAuth && String(mxAuth.value).includes("$env.MATRIX_ACCESS_TOKEN") && String(mxAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded }));
    assert.equal(payload.msgtype, "m.text");
    assert.ok(payload.body.includes("GitHub") && payload.body.includes("minor"), `Unexpected Matrix body: ${payload.body}`);
    assert.ok(
      payload.body.includes("Active incidents: 1 | New: 1 | Updated: 1 | Component changes: 1"),
      `Missing counts in Matrix body: ${payload.body}`
    );
    assert.ok(
      payload.body.includes("Actions Delays [minor]") && payload.body.includes("Actions: operational -> degraded_performance"),
      `Missing incident/component details in Matrix body: ${payload.body}`
    );
  } else if (fileName === "status-page-sla-supabase.json") {
    assert.ok(supabaseDestNode, `Expected Supabase httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      format: "statuspage",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanges: true,
        overallIndicatorChanged: true,
        newIncidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [{ name: "Actions", previousStatus: "operational", currentStatus: "degraded_performance" }],
      },
    };
    const degradedNoDiff = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      format: "statuspage",
      overallIndicator: "major",
      overallDescription: "Major Outage",
      incidents: [{ id: "inc-2" }],
      diff: null,
    };
    const healthy = {
      pageName: "GitHub",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      format: "statuspage",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        overallIndicatorChanged: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const fetchFailed = {
      pageName: "www.githubstatus.com",
      sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "unknown",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: degradedNoDiff }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: fetchFailed }), false);

    const defaultTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co/" },
    });
    assert.equal(defaultTableUrl, "https://xyzcompany.supabase.co/rest/v1/status_page_sla_events");
    const customTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co", SUPABASE_TABLE: "vendor_sla_log" },
    });
    assert.equal(customTableUrl, "https://xyzcompany.supabase.co/rest/v1/vendor_sla_log");

    const apiKeyHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "apikey");
    const authHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(apiKeyHdr && String(apiKeyHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY"));
    assert.ok(authHdr && String(authHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY") && String(authHdr.value).includes("Bearer"));

    const row = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded }));
    assert.equal(row.page_name, "GitHub");
    assert.equal(row.source_url, "https://www.githubstatus.com/api/v2/summary.json");
    assert.equal(row.format, "statuspage");
    assert.equal(row.overall_indicator, "minor");
    assert.equal(row.overall_description, "Partial System Outage");
    assert.equal(row.active_incident_count, 1);
    assert.equal(row.new_incident_count, 1);
    assert.equal(row.updated_incident_count, 0);
    assert.equal(row.resolved_incident_count, 0);
    assert.equal(row.component_change_count, 1);
    assert.ok(Array.isArray(row.new_incidents) && row.new_incidents.length === 1);
    assert.ok(Array.isArray(row.component_changes) && row.component_changes.length === 1);
    assert.ok(row.summary.includes("GitHub (minor)") && row.summary.includes("new: 1"));
    assert.ok(typeof row.detected_at === "string" && row.detected_at.length > 0);
  } else if (fileName.startsWith("status-page-") && fileName !== "status-page-sla-gitlab-issue.json") {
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

    if (fileName === "status-page-sla-async-webhook-alert.json") {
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
  } else if (fileName === "shopify-catalog-email-alert.json") {
    assert.ok(emailDestNode, `Expected n8n-nodes-base.emailSend node in ${fileName}`);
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
    const env = { ALERT_EMAIL_FROM: "alerts@example.com", ALERT_EMAIL_TO: "merch-team@example.com" };
    assert.equal(evalN8nExpr(emailDestNode.parameters.fromEmail, { $env: env }), "alerts@example.com");
    assert.equal(evalN8nExpr(emailDestNode.parameters.toEmail, { $env: env }), "merch-team@example.com");
    const s1 = evalN8nExpr(emailDestNode.parameters.subject, { $json: summaryHit });
    const t1 = evalN8nExpr(emailDestNode.parameters.text, { $json: summaryHit });
    assert.ok(s1.includes("Allbirds") && s1.includes("4 discounted"), `Unexpected email subject: ${s1}`);
    assert.ok(t1.includes("Allbirds") && t1.includes("Klaviyo") && t1.includes("Dawn"), `Unexpected email text: ${t1}`);
    const s2 = evalN8nExpr(emailDestNode.parameters.subject, { $json: productHit });
    const t2 = evalN8nExpr(emailDestNode.parameters.text, { $json: productHit });
    assert.ok(s2.includes("Tree Runner") && s2.includes("20%"), `Unexpected product email subject: ${s2}`);
    assert.ok(t2.includes("Tree Runner") && t2.includes("20%") && t2.includes("78"), `Unexpected product email text: ${t2}`);
  } else if (fileName === "shopify-catalog-teams-alert.json") {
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
    assert.equal(p1["@type"], "MessageCard", "Expected MS Teams MessageCard @type");
    assert.equal(p1["@context"], "http://schema.org/extensions", "Expected MS Teams MessageCard @context");
    assert.ok(p1.title.includes("Allbirds") && p1.text.includes("Klaviyo"), "Unexpected Teams summary MessageCard");
    assert.equal(p1.sections[0].facts[1].value, "4");
    const p2 = JSON.parse(evalN8nExpr(bodyExpr, { $json: productHit }));
    assert.equal(p2["@type"], "MessageCard", "Expected MS Teams MessageCard @type for product");
    assert.ok(p2.title.includes("Tree Runner") && p2.text.includes("20%"), "Unexpected Teams product MessageCard");
    assert.equal(p2.sections[0].facts[3].value, "20%");
  } else if (fileName === "shopify-catalog-github-issue.json") {
    assert.ok(githubIssueDestNode, `Expected GitHub Issue httpRequest node in ${fileName}`);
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
    const env = { GITHUB_OWNER: "acme", GITHUB_REPO: "catalog-intel", GITHUB_TOKEN: "gh_test" };
    const issueUrl = evalN8nExpr(githubIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://api.github.com/repos/acme/catalog-intel/issues");
    const ghAuth = (githubIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(ghAuth && String(ghAuth.value).includes("$env.GITHUB_TOKEN") && String(ghAuth.value).includes("Bearer"));
    const p1 = JSON.parse(evalN8nExpr(bodyExpr, { $json: summaryHit }));
    assert.ok(p1.title.includes("Allbirds") && p1.title.includes("4 discounted"), `Unexpected summary issue title: ${p1.title}`);
    assert.ok(p1.body.includes("Klaviyo") && p1.body.includes("Dawn"), `Unexpected summary issue body: ${p1.body}`);
    assert.deepEqual(p1.labels, ["shopify-monitor", "catalog-signal"]);
    const p2 = JSON.parse(evalN8nExpr(bodyExpr, { $json: productHit }));
    assert.ok(p2.title.includes("Tree Runner") && p2.title.includes("20%"), `Unexpected product issue title: ${p2.title}`);
    assert.ok(p2.body.includes("78") && p2.body.includes("98"), `Unexpected product issue body: ${p2.body}`);
    assert.deepEqual(p2.labels, ["shopify-monitor", "catalog-signal"]);
  } else if (fileName === "shopify-catalog-notion-database.json") {
    assert.ok(notionDestNode, `Expected Notion httpRequest node in ${fileName}`);
    const storeSignal = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 25,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productSignal = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const noSignal = {
      recordType: "store-summary",
      storeName: "Plain Store",
      storeUrl: "https://example.com",
      discountedCount: 0,
      detectedApps: [],
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noSignal }), false);
    const notionAuth = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    const notionVer = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Notion-Version");
    assert.ok(notionAuth && String(notionAuth.value).includes("$env.NOTION_TOKEN") && String(notionAuth.value).includes("Bearer"));
    assert.equal(notionVer?.value, "2022-06-28");
    const env = { NOTION_DATABASE_ID: "db_shopify_123" };
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeSignal, $env: env }));
    assert.equal(storePayload.parent.database_id, "db_shopify_123");
    assert.ok(storePayload.properties.Name.title[0].text.content.includes("Allbirds"));
    assert.equal(storePayload.properties.Store.rich_text[0].text.content, "Allbirds");
    assert.equal(storePayload.properties.Discounted.number, 4);
    assert.equal(storePayload.properties.Apps.rich_text[0].text.content, "Klaviyo, ReCharge");
    const productPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productSignal, $env: env }));
    assert.ok(productPayload.properties.Name.title[0].text.content.includes("Wool Runner"));
    assert.equal(productPayload.properties.Discounted.number, 20);
  } else if (fileName === "shopify-catalog-jira-issue.json") {
    assert.ok(jiraDestNode, `Expected Jira Cloud /rest/api/3/issue httpRequest node in ${fileName}`);
    const storeAlert = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productAlert = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const quietStore = {
      recordType: "store-summary",
      storeName: "Allbirds",
      discountedCount: 0,
      detectedApps: [],
    };
    const quietProduct = {
      recordType: "product",
      title: "Wool Runner",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietStore }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: quietProduct }), false);
    const jiraAuth = (jiraDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(jiraAuth && String(jiraAuth.value).includes("$env.JIRA_BASIC_AUTH"));
    const env = {
      JIRA_BASE_URL: "https://acme.atlassian.net",
      JIRA_PROJECT_KEY: "ECOM",
      JIRA_ISSUE_TYPE: "Task",
    };
    const jiraUrl = evalN8nExpr(jiraDestNode.parameters.url, { $env: env });
    assert.equal(jiraUrl, "https://acme.atlassian.net/rest/api/3/issue");
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeAlert, $env: env }));
    assert.equal(storePayload.fields.project.key, "ECOM");
    assert.equal(storePayload.fields.issuetype.name, "Task");
    assert.ok(storePayload.fields.summary.includes("Allbirds") && storePayload.fields.summary.includes("4 discounted"));
    const storeAdfText = storePayload.fields.description.content[0].content[0].text;
    assert.ok(storeAdfText.includes("Klaviyo, ReCharge") && storeAdfText.includes("Dawn"));
    const prodPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productAlert, $env: env }));
    assert.ok(prodPayload.fields.summary.includes("Wool Runner") && prodPayload.fields.summary.includes("20% off"));
    const prodAdfText = prodPayload.fields.description.content[0].content[0].text;
    assert.ok(prodAdfText.includes("https://allbirds.com/products/wool-runner"));
  } else if (fileName === "shopify-catalog-linear-issue.json") {
    assert.ok(linearDestNode, `Expected Linear GraphQL httpRequest node in ${fileName}`);
    const storeAlert = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productAlert = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const quietStore = {
      recordType: "store-summary",
      storeName: "Allbirds",
      discountedCount: 0,
      detectedApps: [],
    };
    const quietProduct = {
      recordType: "product",
      title: "Wool Runner",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietStore }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: quietProduct }), false);
    const linearAuth = (linearDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(linearAuth && String(linearAuth.value).includes("$env.LINEAR_API_KEY"));
    const env = { LINEAR_TEAM_ID: "team_123" };
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeAlert, $env: env }));
    assert.ok(storePayload.query.includes("mutation IssueCreate") && storePayload.query.includes("issueCreate(input: $input)"));
    assert.equal(storePayload.variables.input.teamId, "team_123");
    assert.ok(storePayload.variables.input.title.includes("Allbirds") && storePayload.variables.input.title.includes("4 discounted"));
    assert.ok(storePayload.variables.input.description.includes("Klaviyo, ReCharge") && storePayload.variables.input.description.includes("Dawn"));
    const prodPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productAlert, $env: env }));
    assert.ok(prodPayload.variables.input.title.includes("Wool Runner") && prodPayload.variables.input.title.includes("20% off"));
    assert.ok(prodPayload.variables.input.description.includes("https://allbirds.com/products/wool-runner"));
  } else if (fileName === "shopify-catalog-pagerduty.json") {
    assert.ok(pagerdutyDestNode, `Expected PagerDuty /v2/enqueue httpRequest node in ${fileName}`);
    const storeAlert = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productDiscountAlert = {
      recordType: "product",
      title: "Wool Runner",
      handle: "wool-runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      available: true,
      url: "https://allbirds.com/products/wool-runner",
    };
    const productOosAlert = {
      recordType: "product",
      title: "Tree Dasher",
      handle: "tree-dasher",
      storeUrl: "https://allbirds.com",
      minPrice: 135,
      compareAtMaxPrice: 135,
      discountPercent: 0,
      available: false,
      url: "https://allbirds.com/products/tree-dasher",
    };
    const quietStore = {
      recordType: "store-summary",
      storeName: "Allbirds",
      discountedCount: 0,
      detectedApps: [],
    };
    const quietProduct = {
      recordType: "product",
      title: "Wool Runner",
      discountPercent: 0,
      available: true,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDiscountAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productOosAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietStore }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: quietProduct }), false);
    const env = {
      PAGERDUTY_ROUTING_KEY: "pd-routing-key-test",
      PAGERDUTY_SEVERITY: "warning",
    };
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeAlert, $env: env }));
    assert.equal(storePayload.routing_key, "pd-routing-key-test");
    assert.equal(storePayload.event_action, "trigger");
    assert.equal(storePayload.payload.severity, "warning");
    assert.ok(storePayload.payload.summary.includes("Allbirds") && storePayload.payload.summary.includes("4 discounted"));
    assert.equal(storePayload.payload.custom_details.discountedCount, 4);
    assert.deepEqual(storePayload.payload.custom_details.detectedApps, ["Klaviyo", "ReCharge"]);
    assert.equal(storePayload.links[0].href, "https://allbirds.com");
    const prodPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productDiscountAlert, $env: env }));
    assert.ok(prodPayload.payload.summary.includes("Wool Runner") && prodPayload.payload.summary.includes("20% off"));
    assert.equal(prodPayload.links[0].href, "https://allbirds.com/products/wool-runner");
    const oosPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productOosAlert, $env: env }));
    assert.ok(oosPayload.payload.summary.includes("out-of-stock") && oosPayload.payload.summary.includes("Tree Dasher"));
    assert.equal(oosPayload.payload.custom_details.available, false);
  } else if (fileName === "shopify-catalog-airtable.json") {
    assert.ok(airtableDestNode, `Expected Airtable api.airtable.com/v0 httpRequest node in ${fileName}`);
    const storeSignal = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      productsExtracted: 25,
      discountedCount: 4,
      avgDiscountPercent: 25,
      minCatalogPrice: 48,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productSignal = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const noSignal = {
      recordType: "store-summary",
      storeName: "Plain Store",
      storeUrl: "https://example.com",
      discountedCount: 0,
      detectedApps: [],
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noSignal }), false);
    const env = {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase123",
      AIRTABLE_TABLE_NAME: "Shopify Catalog Signals",
    };
    const targetUrl = evalN8nExpr(airtableDestNode.parameters.url, { $json: storeSignal, $env: env });
    assert.equal(targetUrl, "https://api.airtable.com/v0/appTestBase123/Shopify%20Catalog%20Signals");
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeSignal, $env: env }));
    assert.equal(storePayload.records.length, 1);
    assert.equal(storePayload.records[0].fields.RecordType, "store-summary");
    assert.equal(storePayload.records[0].fields.Title, "Allbirds");
    assert.equal(storePayload.records[0].fields.DiscountedCount, 4);
    assert.equal(storePayload.records[0].fields.DetectedApps, "Klaviyo, ReCharge");
    const productPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productSignal, $env: env }));
    assert.equal(productPayload.records[0].fields.RecordType, "product");
    assert.equal(productPayload.records[0].fields.Title, "Wool Runner");
    assert.equal(productPayload.records[0].fields.AvgDiscountPercent, 20);
    assert.equal(productPayload.records[0].fields.MinPrice, 78);
  } else if (fileName === "shopify-catalog-gchat.json") {
    assert.ok(webhookDestNode, `Expected Google Chat webhook httpRequest node in ${fileName}`);
    const summaryHit = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      discountedCount: 4,
      avgDiscountPercent: 20,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Yotpo"],
    };
    const priceChangesOnlyHit = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      discountedCount: 0,
      detectedApps: [],
      priceChanges: [{ title: "Tree Runner", from: 98, to: 78 }],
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
    assert.equal(evalN8nExpr(alertCond, { $json: priceChangesOnlyHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noSignal }), false);
    const targetUrl = evalN8nExpr(webhookDestNode.parameters.url, {
      $env: { GOOGLE_CHAT_WEBHOOK_URL: "https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t" },
    });
    assert.ok(targetUrl.startsWith("https://chat.googleapis.com/"));
    const p1 = JSON.parse(evalN8nExpr(bodyExpr, { $json: summaryHit }));
    const p2 = JSON.parse(evalN8nExpr(bodyExpr, { $json: productHit }));
    assert.equal(typeof p1.text, "string");
    assert.equal(typeof p2.text, "string");
    assert.ok(p1.text.includes("Allbirds") && p1.text.includes("Klaviyo"), `Unexpected summary payload: ${p1.text}`);
    assert.ok(p2.text.includes("Tree Runner") && p2.text.includes("20%"), `Unexpected product payload: ${p2.text}`);
  } else if (fileName === "shopify-catalog-telegram.json") {
    assert.ok(telegramDestNode, `Expected Telegram sendMessage httpRequest node in ${fileName}`);
    const changeRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
      newProducts: [{ title: "Tree Dasher 2" }],
      appsAdded: ["Klaviyo"],
      appsRemoved: [],
    };
    const productCountOnlyRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 15,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: [],
    };
    const appsRemovedOnlyRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 0,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: ["Yotpo"],
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: [],
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changeRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productCountOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: appsRemovedOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    const targetUrl = evalN8nExpr(telegramDestNode.parameters.url, {
      $env: { TELEGRAM_BOT_TOKEN: "123456:ABC-DEF" },
    });
    assert.equal(targetUrl, "https://api.telegram.org/bot123456:ABC-DEF/sendMessage");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changeRun,
        $env: { TELEGRAM_CHAT_ID: "-1001234567890" },
      })
    );
    assert.equal(payload.chat_id, "-1001234567890");
    assert.equal(payload.disable_web_page_preview, true);
    assert.ok(
      payload.text.includes("Allbirds") &&
        payload.text.includes("Products: 42") &&
        payload.text.includes("Price drops: 1") &&
        payload.text.includes("New products: 1") &&
        payload.text.includes("Apps added: Klaviyo") &&
        payload.text.includes("[DROP] Wool Runner: 98 -> 78") &&
        payload.text.includes("[NEW] Tree Dasher 2"),
      `Unexpected Telegram payload text: ${payload.text}`
    );
  } else if (
    fileName.startsWith("shopify-catalog-") &&
    fileName !== "shopify-catalog-datadog.json" &&
    fileName !== "shopify-catalog-grafana.json" &&
    fileName !== "shopify-catalog-resend.json" &&
    fileName !== "shopify-catalog-ntfy.json" &&
    fileName !== "shopify-catalog-mattermost.json" &&
    fileName !== "shopify-catalog-zulip.json" &&
    fileName !== "shopify-catalog-rocketchat.json" &&
    fileName !== "shopify-catalog-gitlab-issue.json" &&
    fileName !== "shopify-catalog-matrix.json"
  ) {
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
    const m1 = p1.text || p1.content;
    const m2 = p2.text || p2.content;
    assert.ok(m1.includes("Allbirds") && m1.includes("Klaviyo"));
    assert.ok(m2.includes("Tree Runner") && m2.includes("20%"));

    if (fileName === "shopify-catalog-async-webhook-alert.json") {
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
  } else if (fileName === "openapi-breaking-change-notion-database.json") {
    assert.ok(notionDestNode, `Expected Notion httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const notionAuth = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    const notionVer = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Notion-Version");
    assert.ok(notionAuth && String(notionAuth.value).includes("$env.NOTION_TOKEN") && String(notionAuth.value).includes("Bearer"));
    assert.equal(notionVer?.value, "2022-06-28");
    const env = { NOTION_DATABASE_ID: "db_1234567890" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking, $env: env }));
    assert.equal(payload.parent.database_id, "db_1234567890");
    assert.ok(payload.properties.Name.title[0].text.content.includes("Swagger Petstore") && payload.properties.Name.title[0].text.content.includes("1.0.2"));
    assert.equal(payload.properties.Spec.rich_text[0].text.content, "https://petstore3.swagger.io/api/v3/openapi.json");
    assert.equal(payload.properties["Breaking Changes"].number, 2);
    assert.equal(payload.properties["Non-Breaking Changes"].number, 1);
    assert.ok(payload.children[0].paragraph.rich_text[0].text.content.includes("Breaking changes: 2"));
  } else if (fileName === "openapi-breaking-change-alert.json" || fileName === "openapi-breaking-change-async-webhook.json") {
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.ok(payload.text.includes("Swagger Petstore") && payload.text.includes("breaking: 2"));

    if (fileName === "openapi-breaking-change-async-webhook.json") {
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
  } else if (fileName === "openapi-breaking-change-email-alert.json") {
    assert.ok(emailDestNode, `Expected n8n-nodes-base.emailSend node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const env = { ALERT_EMAIL_FROM: "alerts@example.com", ALERT_EMAIL_TO: "api-team@example.com" };
    assert.equal(evalN8nExpr(emailDestNode.parameters.fromEmail, { $env: env }), "alerts@example.com");
    assert.equal(evalN8nExpr(emailDestNode.parameters.toEmail, { $env: env }), "api-team@example.com");
    const subject = evalN8nExpr(emailDestNode.parameters.subject, { $json: breaking });
    const text = evalN8nExpr(emailDestNode.parameters.text, { $json: breaking });
    assert.ok(subject.includes("Swagger Petstore") && subject.includes("1.0.2"), `Unexpected email subject: ${subject}`);
    assert.ok(
      text.includes("Swagger Petstore") && text.includes("Breaking changes: 2") && text.includes("Non-breaking changes: 1"),
      `Unexpected email text: ${text}`
    );
  } else if (fileName === "openapi-breaking-change-teams-alert.json") {
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.equal(payload["@type"], "MessageCard", "Expected MS Teams MessageCard @type");
    assert.equal(payload["@context"], "http://schema.org/extensions", "Expected MS Teams MessageCard @context");
    assert.ok(payload.title.includes("Swagger Petstore") && payload.title.includes("1.0.2"), `Unexpected MessageCard title: ${payload.title}`);
    assert.ok(payload.text.includes("Swagger Petstore") && payload.text.includes("breaking: 2"), `Unexpected MessageCard text: ${payload.text}`);
    assert.ok(Array.isArray(payload.sections) && payload.sections[0].facts.length === 3, "Expected 3 MessageCard facts");
    assert.equal(payload.sections[0].facts[0].value, "Swagger Petstore");
    assert.equal(payload.sections[0].facts[1].value, "2");
    assert.equal(payload.sections[0].facts[2].value, "1");
  } else if (fileName === "openapi-breaking-change-discord-alert.json") {
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.ok(Array.isArray(payload.embeds) && payload.embeds.length === 1, "Expected Discord embed array");
    const embed = payload.embeds[0];
    assert.ok(embed.title.includes("Swagger Petstore"), `Unexpected embed title: ${embed.title}`);
    assert.ok(embed.description.includes("1.0.2"), `Unexpected embed description: ${embed.description}`);
    assert.equal(embed.fields[0].value, "2");
    assert.equal(embed.fields[1].value, "1");
  } else if (fileName === "regulatory-feed-slack-alert.json") {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(payload.text.includes("sec-edgar") && payload.text.includes("0000320193") && payload.text.includes("2 new alerts"));
    assert.ok(Array.isArray(payload.blocks) && payload.blocks.length === 4, "Expected 4 Slack Block Kit blocks");
    assert.equal(payload.blocks[0].type, "header");
    assert.ok(payload.blocks[2].text.text.includes("Apple Inc. Form 8-K Current Report"));
    assert.ok(payload.blocks[2].text.text.includes("[8-K]"));
  } else if (fileName === "regulatory-feed-discord-alert.json") {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(Array.isArray(payload.embeds) && payload.embeds.length === 1, "Expected Discord embed array");
    const embed = payload.embeds[0];
    assert.ok(embed.title.includes("sec-edgar") && embed.title.includes("0000320193"), `Unexpected embed title: ${embed.title}`);
    assert.ok(embed.description.includes("Apple Inc. Form 8-K Current Report"), `Unexpected embed description: ${embed.description}`);
    assert.ok(embed.description.includes("[8-K]"), `Missing category in embed description: ${embed.description}`);
    assert.equal(embed.fields[0].value, "sec-edgar");
    assert.equal(embed.fields[1].value, "2");
    assert.equal(embed.fields[2].value, "18");
  } else if (fileName === "regulatory-feed-teams-alert.json") {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.equal(payload["@type"], "MessageCard", "Expected MS Teams MessageCard @type");
    assert.equal(payload["@context"], "http://schema.org/extensions", "Expected MS Teams MessageCard @context");
    assert.ok(payload.title.includes("sec-edgar") && payload.title.includes("0000320193"), `Unexpected MessageCard title: ${payload.title}`);
    assert.ok(payload.text.includes("Apple Inc. Form 8-K Current Report") && payload.text.includes("[8-K]"), `Unexpected MessageCard text: ${payload.text}`);
    assert.ok(Array.isArray(payload.sections) && payload.sections[0].facts.length === 4, "Expected 4 MessageCard facts");
    assert.equal(payload.sections[0].facts[0].value, "sec-edgar");
    assert.equal(payload.sections[0].facts[1].value, "0000320193");
    assert.equal(payload.sections[0].facts[2].value, "2");
    assert.equal(payload.sections[0].facts[3].value, "18");
    assert.equal(payload.potentialAction[0]["@type"], "OpenUri");
    assert.equal(payload.potentialAction[0].targets[0].uri, "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm");
  } else if (fileName === "regulatory-feed-email-alert.json") {
    assert.ok(emailDestNode, `Expected n8n-nodes-base.emailSend node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = { ALERT_EMAIL_FROM: "alerts@example.com", ALERT_EMAIL_TO: "compliance-team@example.com" };
    assert.equal(evalN8nExpr(emailDestNode.parameters.fromEmail, { $env: env }), "alerts@example.com");
    assert.equal(evalN8nExpr(emailDestNode.parameters.toEmail, { $env: env }), "compliance-team@example.com");
    const subject = evalN8nExpr(emailDestNode.parameters.subject, { $json: newAlerts });
    assert.ok(subject.includes("sec-edgar") && subject.includes("0000320193") && subject.includes("2 new items"), `Unexpected email subject: ${subject}`);
    const body = evalN8nExpr(emailDestNode.parameters.text, { $json: newAlerts });
    assert.ok(body.includes("Apple Inc. Form 8-K Current Report") && body.includes("[8-K]") && body.includes("Unchanged: 18"), `Unexpected email body: ${body}`);
  } else if (fileName === "regulatory-feed-async-webhook-alert.json") {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);

    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(payload.text.includes("sec-edgar") && payload.text.includes("2 new alerts"), `Unexpected Slack text: ${payload.text}`);
    assert.ok(Array.isArray(payload.blocks) && payload.blocks.length === 4, "Expected 4 Slack blocks");
    assert.ok(payload.blocks[2].text.text.includes("Apple Inc. Form 8-K Current Report") && payload.blocks[2].text.text.includes("[8-K]"));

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
    const badEventType = {
      headers: validReq.headers,
      body: { eventType: "ACTOR.RUN.FAILED", resource: { defaultDatasetId: "ds_12345678" } },
    };
    assert.equal(conds.every((c) => evalN8nExpr(c, { $json: validReq, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), true);
    assert.equal(conds.every((c) => evalN8nExpr(c, { $json: badSecret, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), false);
    assert.equal(conds.every((c) => evalN8nExpr(c, { $json: badDataset, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), false);
    assert.equal(conds.every((c) => evalN8nExpr(c, { $json: badEventType, $env: { APIFY_WEBHOOK_SECRET: "test-secret" } })), false);
  } else if (fileName === "openapi-breaking-change-github-issue.json") {
    assert.ok(githubIssueDestNode, `Expected GitHub Issue httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const env = { GITHUB_OWNER: "acme", GITHUB_REPO: "api-specs", GITHUB_TOKEN: "gh_test" };
    const issueUrl = evalN8nExpr(githubIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://api.github.com/repos/acme/api-specs/issues");
    const ghAuth = (githubIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(ghAuth && String(ghAuth.value).includes("$env.GITHUB_TOKEN") && String(ghAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.ok(payload.title.includes("Swagger Petstore") && payload.title.includes("1.0.2"), `Unexpected issue title: ${payload.title}`);
    assert.ok(payload.body.includes("Breaking changes: 2") && payload.body.includes("Non-breaking changes: 1"), `Unexpected issue body: ${payload.body}`);
    assert.deepEqual(payload.labels, ["openapi", "breaking-change"]);
  } else if (fileName === "regulatory-feed-github-issue.json") {
    assert.ok(githubIssueDestNode, `Expected GitHub Issue httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = { GITHUB_OWNER: "acme", GITHUB_REPO: "compliance-log", GITHUB_TOKEN: "gh_test" };
    const issueUrl = evalN8nExpr(githubIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://api.github.com/repos/acme/compliance-log/issues");
    const ghAuth = (githubIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(ghAuth && String(ghAuth.value).includes("$env.GITHUB_TOKEN") && String(ghAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(payload.title.includes("sec-edgar") && payload.title.includes("0000320193") && payload.title.includes("2 new items"), `Unexpected issue title: ${payload.title}`);
    assert.ok(payload.body.includes("Apple Inc. Form 8-K Current Report") && payload.body.includes("[8-K]") && payload.body.includes("Unchanged: 18"), `Unexpected issue body: ${payload.body}`);
    assert.deepEqual(payload.labels, ["regulatory-monitor", "compliance-alert"]);
  } else if (fileName === "regulatory-feed-notion-database.json") {
    assert.ok(notionDestNode, `Expected Notion httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const notionAuth = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    const notionVer = (notionDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Notion-Version");
    assert.ok(notionAuth && String(notionAuth.value).includes("$env.NOTION_TOKEN") && String(notionAuth.value).includes("Bearer"));
    assert.equal(notionVer?.value, "2022-06-28");
    const env = { NOTION_DATABASE_ID: "db_reg_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts, $env: env }));
    assert.equal(payload.parent.database_id, "db_reg_123");
    assert.ok(payload.properties.Name.title[0].text.content.includes("sec-edgar") && payload.properties.Name.title[0].text.content.includes("2 new items"));
    assert.equal(payload.properties.Source.rich_text[0].text.content, "sec-edgar");
    assert.equal(payload.properties.Target.rich_text[0].text.content, "0000320193");
    assert.equal(payload.properties["New Alerts"].number, 2);
    const summaryText = payload.children[0].paragraph.rich_text[0].text.content;
    assert.ok(summaryText.includes("Apple Inc. Form 8-K Current Report") && summaryText.includes("[8-K]") && summaryText.includes("Unchanged: 18"));
  } else if (fileName === "openapi-breaking-change-linear-issue.json") {
    assert.ok(linearDestNode, `Expected Linear GraphQL httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        breakingChanges: [
          {
            type: "REMOVED_ENDPOINT",
            method: "DELETE",
            path: "/pet/{petId}",
            detail: "Endpoint removed from spec",
          },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 2, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const linearAuth = (linearDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(linearAuth && String(linearAuth.value).includes("$env.LINEAR_API_KEY"));
    const env = { LINEAR_TEAM_ID: "team_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun, $env: env }));
    assert.ok(payload.query.includes("mutation IssueCreate") && payload.query.includes("issueCreate(input: $input)"));
    assert.equal(payload.variables.input.teamId, "team_123");
    assert.ok(payload.variables.input.title.includes("Swagger Petstore - OpenAPI 3.0") && payload.variables.input.title.includes("v1.0.20"));
    assert.ok(
      payload.variables.input.description.includes("Breaking changes: 1") &&
        payload.variables.input.description.includes("REMOVED_ENDPOINT") &&
        payload.variables.input.description.includes("/pet/{petId}")
    );
  } else if (fileName === "regulatory-feed-linear-issue.json") {
    assert.ok(linearDestNode, `Expected Linear GraphQL httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const linearAuth = (linearDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(linearAuth && String(linearAuth.value).includes("$env.LINEAR_API_KEY"));
    const env = { LINEAR_TEAM_ID: "team_reg_123" };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts, $env: env }));
    assert.ok(payload.query.includes("mutation IssueCreate") && payload.query.includes("issueCreate(input: $input)"));
    assert.equal(payload.variables.input.teamId, "team_reg_123");
    assert.ok(payload.variables.input.title.includes("sec-edgar") && payload.variables.input.title.includes("0000320193") && payload.variables.input.title.includes("2 new items"));
    assert.ok(
      payload.variables.input.description.includes("Apple Inc. Form 8-K Current Report") &&
        payload.variables.input.description.includes("[8-K]") &&
        payload.variables.input.description.includes("Unchanged: 18")
    );
  } else if (fileName === "openapi-breaking-change-jira-issue.json") {
    assert.ok(jiraDestNode, `Expected Jira Cloud /rest/api/3/issue httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        breakingChanges: [
          {
            type: "REMOVED_ENDPOINT",
            method: "DELETE",
            path: "/pet/{petId}",
            detail: "Endpoint removed from specification",
          },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const jiraAuth = (jiraDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(jiraAuth && String(jiraAuth.value).includes("$env.JIRA_BASIC_AUTH"));
    const env = {
      JIRA_BASE_URL: "https://acme.atlassian.net",
      JIRA_PROJECT_KEY: "API",
      JIRA_ISSUE_TYPE: "Bug",
    };
    const jiraUrl = evalN8nExpr(jiraDestNode.parameters.url, { $env: env });
    assert.equal(jiraUrl, "https://acme.atlassian.net/rest/api/3/issue");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun, $env: env }));
    assert.equal(payload.fields.project.key, "API");
    assert.equal(payload.fields.issuetype.name, "Bug");
    assert.ok(payload.fields.summary.includes("Swagger Petstore - OpenAPI 3.0") && payload.fields.summary.includes("v1.0.20"));
    const adfText = payload.fields.description.content[0].content[0].text;
    assert.ok(
      adfText.includes("Breaking changes: 1") &&
        adfText.includes("REMOVED_ENDPOINT") &&
        adfText.includes("/pet/{petId}")
    );
  } else if (fileName === "regulatory-feed-jira-issue.json") {
    assert.ok(jiraDestNode, `Expected Jira Cloud /rest/api/3/issue httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const jiraAuth = (jiraDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(jiraAuth && String(jiraAuth.value).includes("$env.JIRA_BASIC_AUTH"));
    const env = {
      JIRA_BASE_URL: "https://acme.atlassian.net",
      JIRA_PROJECT_KEY: "COMP",
      JIRA_ISSUE_TYPE: "Task",
    };
    const jiraUrl = evalN8nExpr(jiraDestNode.parameters.url, { $env: env });
    assert.equal(jiraUrl, "https://acme.atlassian.net/rest/api/3/issue");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts, $env: env }));
    assert.equal(payload.fields.project.key, "COMP");
    assert.equal(payload.fields.issuetype.name, "Task");
    assert.ok(
      payload.fields.summary.includes("sec-edgar") &&
        payload.fields.summary.includes("0000320193") &&
        payload.fields.summary.includes("2 new items")
    );
    const adfText = payload.fields.description.content[0].content[0].text;
    assert.ok(
      adfText.includes("Apple Inc. Form 8-K Current Report") &&
        adfText.includes("[8-K]") &&
        adfText.includes("Unchanged: 18")
    );
  } else if (fileName === "openapi-breaking-change-pagerduty.json") {
    assert.ok(pagerdutyDestNode, `Expected PagerDuty /v2/enqueue httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-pagerduty-snapshot",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        breakingChanges: [
          { type: "REMOVED_ENDPOINT", method: "DELETE", path: "/pet/{petId}", detail: "Endpoint removed" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      PAGERDUTY_ROUTING_KEY: "pd-routing-key-test",
      PAGERDUTY_SEVERITY: "critical",
    };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun, $env: env }));
    assert.equal(payload.routing_key, "pd-routing-key-test");
    assert.equal(payload.event_action, "trigger");
    assert.equal(payload.payload.severity, "critical");
    assert.ok(payload.payload.summary.includes("Swagger Petstore - OpenAPI 3.0") && payload.payload.summary.includes("1 breaking"));
    assert.equal(payload.payload.custom_details.breakingCount, 1);
    assert.equal(payload.payload.custom_details.breakingChanges.length, 1);
    assert.equal(payload.links[0].href, "https://petstore3.swagger.io/api/v3/openapi.json");
  } else if (fileName === "regulatory-feed-pagerduty.json") {
    assert.ok(pagerdutyDestNode, `Expected PagerDuty /v2/enqueue httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      PAGERDUTY_ROUTING_KEY: "pd-routing-key-test",
      PAGERDUTY_SEVERITY: "warning",
    };
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts, $env: env }));
    assert.equal(payload.routing_key, "pd-routing-key-test");
    assert.equal(payload.event_action, "trigger");
    assert.equal(payload.payload.severity, "warning");
    assert.ok(
      payload.payload.summary.includes("sec-edgar") &&
        payload.payload.summary.includes("0000320193") &&
        payload.payload.summary.includes("2 new items")
    );
    assert.equal(payload.payload.custom_details.unchangedCount, 18);
    assert.equal(payload.payload.custom_details.newAlertCount, 2);
    assert.equal(payload.payload.custom_details.newAlerts.length, 2);
    assert.equal(
      payload.links[0].href,
      "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm"
    );
  } else if (fileName === "openapi-breaking-change-airtable.json") {
    assert.ok(airtableDestNode, `Expected Airtable api.airtable.com/v0 httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-airtable-snapshot",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        breakingChanges: [
          { type: "REMOVED_ENDPOINT", method: "DELETE", path: "/pet/{petId}", detail: "Endpoint removed" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase123",
      AIRTABLE_TABLE_NAME: "API Breaking Changes",
    };
    const targetUrl = evalN8nExpr(airtableDestNode.parameters.url, { $json: breakingRun, $env: env });
    assert.equal(targetUrl, "https://api.airtable.com/v0/appTestBase123/API%20Breaking%20Changes");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun, $env: env }));
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].fields.Title, "Swagger Petstore - OpenAPI 3.0 v1.0.20");
    assert.equal(payload.records[0].fields.BreakingCount, 1);
    assert.equal(payload.records[0].fields.NonBreakingCount, 2);
    assert.ok(payload.records[0].fields.Summary.includes("DELETE /pet/{petId}"));
  } else if (fileName === "regulatory-feed-airtable.json") {
    assert.ok(airtableDestNode, `Expected Airtable api.airtable.com/v0 httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      snapshotKey: "REGULATORY_AIRTABLE_SNAPSHOTS",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase123",
      AIRTABLE_TABLE_NAME: "Regulatory Feed Alerts",
    };
    const targetUrl = evalN8nExpr(airtableDestNode.parameters.url, { $json: newAlerts, $env: env });
    assert.equal(targetUrl, "https://api.airtable.com/v0/appTestBase123/Regulatory%20Feed%20Alerts");
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts, $env: env }));
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].fields.Title, "sec-edgar / 0000320193");
    assert.equal(payload.records[0].fields.Source, "sec-edgar");
    assert.equal(payload.records[0].fields.Target, "0000320193");
    assert.equal(payload.records[0].fields.NewAlertCount, 2);
    assert.equal(payload.records[0].fields.UnchangedCount, 18);
    assert.ok(payload.records[0].fields.Summary.includes("[8-K] Apple Inc. Form 8-K Current Report"));
    assert.equal(
      payload.records[0].fields.LatestUrl,
      "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm"
    );
  } else if (fileName === "openapi-breaking-change-datadog.json") {
    assert.ok(datadogDestNode, `Expected Datadog api.datadoghq.com/api/v1/events httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-datadog-snapshot",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        breakingChanges: [
          { type: "REMOVED_ENDPOINT", method: "DELETE", path: "/pet/{petId}", detail: "Endpoint removed" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ddAuth = (datadogDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "DD-API-KEY");
    assert.ok(ddAuth && String(ddAuth.value).includes("$env.DATADOG_API_KEY"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun }));
    assert.ok(
      payload.title.includes("Swagger Petstore - OpenAPI 3.0") &&
        payload.title.includes("v1.0.20") &&
        payload.title.includes("1 breaking")
    );
    assert.ok(
      payload.text.includes("Breaking changes:** 1") &&
        payload.text.includes("DELETE /pet/{petId}")
    );
    assert.equal(payload.alert_type, "error");
    assert.equal(payload.source_type_name, "apify");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:openapi-docs-diff-mcp"));
  } else if (fileName === "saas-pricing-datadog.json") {
    assert.ok(datadogDestNode, `Expected Datadog api.datadoghq.com/api/v1/events httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Plus", before: "$8/user/mo", after: "$10/user/mo" }],
        newChangelogEntries: [{ title: "Cycle Analytics v2", date: "2026-12-26" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      diff: { hasChanged: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ddAuth = (datadogDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "DD-API-KEY");
    assert.ok(ddAuth && String(ddAuth.value).includes("$env.DATADOG_API_KEY"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.ok(
      payload.title.includes("linear.app") &&
        payload.title.includes("1 price") &&
        payload.title.includes("1 changelog")
    );
    assert.ok(
      payload.text.includes("[PRICE] Plus: $8/user/mo -> $10/user/mo") &&
        payload.text.includes("[CHANGELOG] Cycle Analytics v2 (2026-12-26)")
    );
    assert.equal(payload.alert_type, "warning");
    assert.equal(payload.source_type_name, "apify");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:saas-pricing-changelog-monitor"));
  } else if (fileName === "status-page-sla-datadog.json") {
    assert.ok(datadogDestNode, `Expected Datadog api.datadoghq.com/api/v1/events httpRequest node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [
        { id: "inc-1", name: "Git Operations Degraded", status: "investigating" },
      ],
      diff: { hasChanges: true },
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false },
    };
    const firstHealthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstHealthyRun }), false);
    const ddAuth = (datadogDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "DD-API-KEY");
    assert.ok(ddAuth && String(ddAuth.value).includes("$env.DATADOG_API_KEY"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degradedRun }));
    assert.ok(
      payload.title.includes("GitHub") &&
        payload.title.includes("[major]") &&
        payload.title.includes("1 active incidents")
    );
    assert.ok(
      payload.text.includes("GitHub") &&
        payload.text.includes("[investigating] Git Operations Degraded")
    );
    assert.equal(payload.alert_type, "error");
    assert.equal(payload.priority, "normal");
    assert.equal(payload.source_type_name, "apify");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:status-page-sla-monitor"));
  } else if (fileName === "shopify-catalog-datadog.json") {
    assert.ok(datadogDestNode, `Expected Datadog api.datadoghq.com/api/v1/events httpRequest node in ${fileName}`);
    const summarySignal = {
      recordType: "store-summary",
      storeUrl: "https://allbirds.com",
      storeName: "Allbirds",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22.5,
      detectedApps: ["Klaviyo", "ReCharge"],
    };
    const productDiscountSignal = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      handle: "tree-runner",
      title: "Tree Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      inStock: true,
      url: "https://allbirds.com/products/tree-runner",
    };
    const productOosSignal = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      handle: "wool-lounger",
      title: "Wool Lounger",
      minPrice: 98,
      compareAtMaxPrice: null,
      discountPercent: 0,
      inStock: false,
      url: "https://allbirds.com/products/wool-lounger",
    };
    const quietSummary = {
      recordType: "store-summary",
      storeUrl: "https://allbirds.com",
      discountedCount: 0,
      detectedApps: [],
    };
    const quietProduct = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Wool Runner",
      discountPercent: 0,
      inStock: true,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: summarySignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDiscountSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productOosSignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietSummary }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: quietProduct }), false);
    const ddAuth = (datadogDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "DD-API-KEY");
    assert.ok(ddAuth && String(ddAuth.value).includes("$env.DATADOG_API_KEY"));
    const summaryPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: summarySignal }));
    assert.ok(
      summaryPayload.title.includes("Allbirds") &&
        summaryPayload.title.includes("4 discounted") &&
        summaryPayload.title.includes("2 apps")
    );
    assert.ok(summaryPayload.text.includes("Klaviyo, ReCharge"));
    assert.equal(summaryPayload.alert_type, "warning");
    assert.equal(summaryPayload.source_type_name, "apify");
    assert.ok(Array.isArray(summaryPayload.tags) && summaryPayload.tags.includes("actor:shopify-catalog-techstack-mcp"));
    const oosPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productOosSignal }));
    assert.ok(oosPayload.title.includes("Shopify OOS Alert: Wool Lounger"));
    assert.equal(oosPayload.alert_type, "warning");
  } else if (fileName === "regulatory-feed-datadog.json") {
    assert.ok(datadogDestNode, `Expected Datadog api.datadoghq.com/api/v1/events httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      snapshotKey: "REGULATORY_DATADOG_SNAPSHOTS",
      totalAlerts: 20,
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      totalAlerts: 20,
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      totalAlerts: 20,
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ddAuth = (datadogDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "DD-API-KEY");
    assert.ok(ddAuth && String(ddAuth.value).includes("$env.DATADOG_API_KEY"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(
      payload.title.includes("sec-edgar") &&
        payload.title.includes("0000320193") &&
        payload.title.includes("2 new")
    );
    assert.ok(
      payload.text.includes("New alerts:** 2") &&
        payload.text.includes("Unchanged:** 18") &&
        payload.text.includes("[8-K] Apple Inc. Form 8-K Current Report")
    );
    assert.equal(payload.alert_type, "warning");
    assert.equal(payload.source_type_name, "apify");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:regulatory-feed-structurer"));
  } else if (fileName === "openapi-breaking-change-opsgenie.json") {
    assert.ok(opsgenieDestNode, `Expected Opsgenie api.opsgenie.com/v2/alerts httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-opsgenie-snapshot",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { type: "endpoint_removed", method: "DELETE", path: "/pet/{petId}", summary: "Removed endpoint" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ogAuth = (opsgenieDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      ogAuth && String(ogAuth.value).includes("$env.OPSGENIE_API_KEY") && String(ogAuth.value).includes("GenieKey"),
      `Expected Authorization: GenieKey $env.OPSGENIE_API_KEY header in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: breakingRun, $env: { OPSGENIE_PRIORITY: "P1" } })
    );
    assert.ok(
      payload.message.includes("Swagger Petstore - OpenAPI 3.0") &&
        payload.message.includes("v1.0.20") &&
        payload.message.includes("2 breaking")
    );
    assert.equal(payload.alias, "openapi-breaking-openapi-petstore-opsgenie-snapshot-v1.0.20");
    assert.equal(payload.priority, "P1");
    assert.equal(payload.source, "https://petstore3.swagger.io/api/v3/openapi.json");
    assert.ok(payload.description.includes("[endpoint_removed] DELETE /pet/{petId}"));
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:openapi-docs-diff-mcp"));
    assert.equal(payload.details.breakingCount, "2");
  } else if (fileName === "regulatory-feed-opsgenie.json") {
    assert.ok(opsgenieDestNode, `Expected Opsgenie api.opsgenie.com/v2/alerts httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const ogAuth = (opsgenieDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      ogAuth && String(ogAuth.value).includes("$env.OPSGENIE_API_KEY") && String(ogAuth.value).includes("GenieKey"),
      `Expected Authorization: GenieKey $env.OPSGENIE_API_KEY header in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: newAlerts, $env: { OPSGENIE_PRIORITY: "P2" } })
    );
    assert.ok(
      payload.message.includes("sec-edgar") &&
        payload.message.includes("0000320193") &&
        payload.message.includes("2 new items")
    );
    assert.equal(payload.alias, "regulatory-feed-sec-edgar-0000320193");
    assert.equal(payload.priority, "P2");
    assert.equal(payload.source, "0000320193");
    assert.ok(payload.description.includes("[8-K] Apple Inc. Form 8-K Current Report"));
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:regulatory-feed-structurer"));
    assert.equal(payload.details.newAlertCount, "2");
    assert.equal(
      payload.details.latestUrl,
      "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm"
    );
  } else if (fileName === "openapi-breaking-change-grafana.json") {
    assert.ok(grafanaDestNode, `Expected Grafana /api/annotations httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-grafana-snapshot",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { type: "endpoint_removed", method: "DELETE", path: "/pet/{petId}", summary: "Removed endpoint" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore - OpenAPI 3.0", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const gfAuth = (grafanaDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      gfAuth && String(gfAuth.value).includes("$env.GRAFANA_API_TOKEN") && String(gfAuth.value).includes("Bearer"),
      `Expected Authorization: Bearer $env.GRAFANA_API_TOKEN header in ${fileName}`
    );
    const targetUrl = evalN8nExpr(grafanaDestNode.parameters.url, {
      $env: { GRAFANA_URL: "https://grafana.example.com/" },
    });
    assert.equal(targetUrl, "https://grafana.example.com/api/annotations");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: breakingRun, $env: { GRAFANA_DASHBOARD_UID: "api-health-1" } })
    );
    assert.equal(typeof payload.time, "number");
    assert.equal(payload.dashboardUID, "api-health-1");
    assert.ok(Array.isArray(payload.tags) && payload.tags.includes("actor:openapi-docs-diff-mcp"));
    assert.ok(
      payload.text.includes("Swagger Petstore - OpenAPI 3.0") &&
        payload.text.includes("v1.0.20") &&
        payload.text.includes("2 breaking") &&
        payload.text.includes("[endpoint_removed] DELETE /pet/{petId}")
    );
  } else if (fileName === "shopify-catalog-grafana.json") {
    assert.ok(grafanaDestNode, `Expected Grafana /api/annotations httpRequest node in ${fileName}`);
    const summarySignal = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      discountedCount: 4,
      avgDiscountPercent: 25,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Gorgias"],
    };
    const productDrop = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      handle: "wool-runner",
      title: "Wool Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const quietSummary = {
      recordType: "store-summary",
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      discountedCount: 0,
      detectedApps: [],
    };
    const fullPriceProduct = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Tree Dasher",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: summarySignal }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDrop }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietSummary }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: fullPriceProduct }), false);
    const gfAuth = (grafanaDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      gfAuth && String(gfAuth.value).includes("$env.GRAFANA_API_TOKEN") && String(gfAuth.value).includes("Bearer"),
      `Expected Authorization: Bearer $env.GRAFANA_API_TOKEN header in ${fileName}`
    );
    const targetUrl = evalN8nExpr(grafanaDestNode.parameters.url, {
      $env: { GRAFANA_URL: "https://grafana.example.com/" },
    });
    assert.equal(targetUrl, "https://grafana.example.com/api/annotations");
    const summaryPayload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: summarySignal, $env: { GRAFANA_DASHBOARD_UID: "ecom-watch-1" } })
    );
    assert.equal(typeof summaryPayload.time, "number");
    assert.equal(summaryPayload.dashboardUID, "ecom-watch-1");
    assert.ok(
      Array.isArray(summaryPayload.tags) &&
        summaryPayload.tags.includes("actor:shopify-catalog-techstack-mcp") &&
        summaryPayload.tags.includes("record:store-summary")
    );
    assert.ok(
      summaryPayload.text.includes("Allbirds") &&
        summaryPayload.text.includes("discounted: 4") &&
        summaryPayload.text.includes("Klaviyo, Gorgias")
    );
    const productPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productDrop, $env: {} }));
    assert.equal(productPayload.dashboardUID, undefined);
    assert.ok(
      Array.isArray(productPayload.tags) && productPayload.tags.includes("record:product")
    );
    assert.ok(
      productPayload.text.includes("Wool Runner") && productPayload.text.includes("20% off")
    );
  } else if (fileName === "regulatory-feed-grafana.json") {
    const ifNode = findNode(workflow, (n) => n.type === "n8n-nodes-base.if");
    const grafanaDestNode = findNode(
      workflow,
      (n) =>
        n.type === "n8n-nodes-base.httpRequest" &&
        String(n.parameters?.url || "").includes("/api/annotations")
    );
    assert.ok(ifNode && grafanaDestNode, `Missing IF or Grafana node in ${fileName}`);
    const alertCond = ifNode.parameters.conditions.conditions[0].leftValue;
    const bodyExpr = grafanaDestNode.parameters.jsonBody;
    const secFilingChange = {
      source: "sec-edgar",
      target: "CIK0000320193",
      sourceUrl: "https://data.sec.gov/submissions/CIK0000320193.json",
      alertCount: 12,
      diff: {
        hasChanges: true,
        newAlerts: [
          {
            id: "0000320193-26-000010",
            source: "sec-edgar",
            title: "Form 8-K: Current Report",
            category: "8-K",
            publishedDate: "2026-12-28",
            url: "https://www.sec.gov/Archives/edgar/data/320193/example.htm",
          },
        ],
      },
    };
    const fedRegNewAlertsOnly = {
      source: "federal-register",
      target: "federal-register",
      sourceUrl: "https://www.federalregister.gov/api/v1/documents.json",
      alertCount: 5,
      diff: {
        hasChanges: false,
        newAlerts: [
          {
            id: "FR-2026-001",
            source: "federal-register",
            title: "Proposed Cybersecurity Disclosure Rule",
            category: "PRORULE",
            publishedDate: "2026-12-28",
            url: "https://www.federalregister.gov/d/2026-001",
          },
        ],
      },
    };
    const noChangeFeed = {
      source: "sec-edgar",
      target: "CIK0000320193",
      alertCount: 12,
      diff: {
        hasChanges: false,
        newAlerts: [],
      },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: secFilingChange }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: fedRegNewAlertsOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noChangeFeed }), false);
    const gfAuth = (grafanaDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      gfAuth && String(gfAuth.value).includes("$env.GRAFANA_API_TOKEN") && String(gfAuth.value).includes("Bearer"),
      `Expected Authorization: Bearer $env.GRAFANA_API_TOKEN header in ${fileName}`
    );
    const targetUrl = evalN8nExpr(grafanaDestNode.parameters.url, {
      $env: { GRAFANA_URL: "https://grafana.example.com/" },
    });
    assert.equal(targetUrl, "https://grafana.example.com/api/annotations");
    const secPayload = JSON.parse(
      evalN8nExpr(bodyExpr, { $json: secFilingChange, $env: { GRAFANA_DASHBOARD_UID: "compliance-watch-1" } })
    );
    assert.equal(typeof secPayload.time, "number");
    assert.equal(secPayload.dashboardUID, "compliance-watch-1");
    assert.ok(
      Array.isArray(secPayload.tags) &&
        secPayload.tags.includes("actor:regulatory-feed-structurer") &&
        secPayload.tags.includes("feed:sec-edgar")
    );
    assert.ok(
      secPayload.text.includes("sec-edgar / CIK0000320193") &&
        secPayload.text.includes("1 new alerts") &&
        secPayload.text.includes("Form 8-K: Current Report")
    );
    const fedPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: fedRegNewAlertsOnly, $env: {} }));
    assert.equal(fedPayload.dashboardUID, undefined);
    assert.ok(Array.isArray(fedPayload.tags) && fedPayload.tags.includes("feed:federal-register"));
    assert.ok(fedPayload.text.includes("Proposed Cybersecurity Disclosure Rule"));
  } else if (fileName === "openapi-breaking-change-gchat.json") {
    assert.ok(webhookDestNode, `Expected Google Chat webhook httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const breakingCountOnly = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.3" },
      diff: { hasChanges: true, hasBreakingChanges: false, breakingCount: 1, nonBreakingCount: 0 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1 },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: breakingCountOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    const targetUrl = evalN8nExpr(webhookDestNode.parameters.url, {
      $env: { GOOGLE_CHAT_WEBHOOK_URL: "https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t" },
    });
    assert.ok(targetUrl.startsWith("https://chat.googleapis.com/"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.equal(typeof payload.text, "string");
    assert.ok(
      payload.text.includes("Swagger Petstore") &&
        payload.text.includes("v1.0.2") &&
        payload.text.includes("Breaking changes: 2") &&
        payload.text.includes("Non-breaking: 1") &&
        payload.text.includes("https://petstore3.swagger.io/api/v3/openapi.json"),
      `Unexpected Google Chat payload text: ${payload.text}`
    );
  } else if (fileName === "saas-pricing-gchat.json") {
    assert.ok(webhookDestNode, `Expected Google Chat webhook httpRequest node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: {
        hasChanged: true,
        priceChanges: [{ plan: "Plus", before: "$8", after: "$10" }],
        newChangelogEntries: [{ title: "Cycle analytics v2", date: "2026-12-28" }],
      },
    };
    const hasChangesAliasRun = {
      domain: "linear.app",
      diff: { hasChanges: true, priceChanges: [], newChangelogEntries: [] },
    };
    const priceChangesOnlyRun = {
      domain: "linear.app",
      diff: {
        hasChanges: false,
        priceChanges: [{ plan: "Pro", before: "$10", after: "$12" }],
        newChangelogEntries: [],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      diff: { hasChanged: false, hasChanges: false, priceChanges: [], newChangelogEntries: [] },
    };
    const firstRun = {
      domain: "linear.app",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: hasChangesAliasRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: priceChangesOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(webhookDestNode.parameters.url, {
      $env: { GOOGLE_CHAT_WEBHOOK_URL: "https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t" },
    });
    assert.ok(targetUrl.startsWith("https://chat.googleapis.com/"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.equal(typeof payload.text, "string");
    assert.ok(
      payload.text.includes("linear.app") &&
        payload.text.includes("Price changes: 1") &&
        payload.text.includes("New changelog entries: 1") &&
        payload.text.includes("[PRICE] Plus: $8 -> $10") &&
        payload.text.includes("[CHANGELOG] Cycle analytics v2 (2026-12-28)"),
      `Unexpected Google Chat payload text: ${payload.text}`
    );
  } else if (fileName === "status-page-sla-gchat.json") {
    assert.ok(webhookDestNode, `Expected Google Chat webhook httpRequest node in ${fileName}`);
    const changedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanged: true,
        statusChanged: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
      },
    };
    const statusChangedOnlyRun = {
      pageName: "GitHub",
      overallIndicator: "minor",
      diff: { hasChanged: false, statusChanged: true, newIncidents: [] },
    };
    const newIncidentsOnlyRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: { hasChanged: false, statusChanged: false, newIncidents: [{ name: "API Latency", impact: "minor" }] },
    };
    const unchangedRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: { hasChanged: false, hasChanges: false, statusChanged: false, newIncidents: [] },
    };
    const firstRun = {
      pageName: "GitHub",
      overallIndicator: "none",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: statusChangedOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: newIncidentsOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(webhookDestNode.parameters.url, {
      $env: { GOOGLE_CHAT_WEBHOOK_URL: "https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t" },
    });
    assert.ok(targetUrl.startsWith("https://chat.googleapis.com/"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.equal(typeof payload.text, "string");
    assert.ok(
      payload.text.includes("GitHub") &&
        payload.text.includes("(minor)") &&
        payload.text.includes("Partial System Outage") &&
        payload.text.includes("New incidents: 1") &&
        payload.text.includes("Active incidents: 1") &&
        payload.text.includes("[INCIDENT] Actions Delays (minor)"),
      `Unexpected Google Chat payload text: ${payload.text}`
    );
  } else if (fileName === "regulatory-feed-gchat.json") {
    assert.ok(webhookDestNode, `Expected Google Chat webhook httpRequest node in ${fileName}`);
    const newAlertsRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 19,
        newAlerts: [
          {
            category: "8-K",
            title: "Form 8-K: Current Report",
            publishedDate: "2026-12-29",
            url: "https://www.sec.gov/Archives/edgar/data/320193/example",
          },
        ],
      },
    };
    const alertCountOnlyRun = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      diff: {
        hasChanges: false,
        alertCount: 2,
        unchangedCount: 10,
        newAlerts: [],
      },
    };
    const unchangedRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      diff: {
        hasChanges: false,
        hasChanged: false,
        alertCount: 0,
        unchangedCount: 20,
        newAlerts: [],
      },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlertsRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: alertCountOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(webhookDestNode.parameters.url, {
      $env: { GOOGLE_CHAT_WEBHOOK_URL: "https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t" },
    });
    assert.ok(targetUrl.startsWith("https://chat.googleapis.com/"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlertsRun }));
    assert.equal(typeof payload.text, "string");
    assert.ok(
      payload.text.includes("sec-edgar") &&
        payload.text.includes("CIK0000320193") &&
        payload.text.includes("New alerts: 1") &&
        payload.text.includes("Unchanged: 19") &&
        payload.text.includes("[8-K] Form 8-K: Current Report (2026-12-29)"),
      `Unexpected Google Chat payload text: ${payload.text}`
    );
  } else if (fileName === "openapi-breaking-change-telegram.json") {
    assert.ok(telegramDestNode, `Expected Telegram sendMessage httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [{ type: "removed-endpoint", path: "/pet/{petId}" }],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(telegramDestNode.parameters.url, {
      $env: { TELEGRAM_BOT_TOKEN: "123456:ABC-DEF" },
    });
    assert.equal(targetUrl, "https://api.telegram.org/bot123456:ABC-DEF/sendMessage");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: breakingRun,
        $env: { TELEGRAM_CHAT_ID: "-1001234567890" },
      })
    );
    assert.equal(payload.chat_id, "-1001234567890");
    assert.equal(payload.disable_web_page_preview, true);
    assert.ok(
      payload.text.includes("Swagger Petstore") &&
        payload.text.includes("1.0.20") &&
        payload.text.includes("Breaking changes: 2") &&
        payload.text.includes("Non-breaking: 1"),
      `Unexpected Telegram payload text: ${payload.text}`
    );
  } else if (fileName === "regulatory-feed-telegram.json") {
    assert.ok(telegramDestNode, `Expected Telegram sendMessage httpRequest node in ${fileName}`);
    const newAlertsRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      totalAlerts: 20,
      diff: {
        hasChanged: true,
        hasChanges: true,
        newAlerts: [
          {
            category: "8-K",
            title: "Form 8-K: Current Report",
            publishedDate: "2026-12-29",
            url: "https://www.sec.gov/Archives/edgar/data/320193/example",
          },
        ],
      },
    };
    const totalAlertsOnlyRun = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      totalAlerts: 3,
      alerts: [
        {
          category: "RULE",
          title: "Final Rule: Disclosure Update",
          publishedDate: "2026-12-29",
        },
      ],
      diff: {
        hasChanged: false,
        hasChanges: false,
        newAlerts: [],
      },
    };
    const unchangedRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      totalAlerts: 0,
      alerts: [],
      diff: {
        hasChanged: false,
        hasChanges: false,
        newAlerts: [],
      },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "CIK0000320193",
      totalAlerts: 0,
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlertsRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: totalAlertsOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const targetUrl = evalN8nExpr(telegramDestNode.parameters.url, {
      $env: { TELEGRAM_BOT_TOKEN: "123456:ABC-DEF" },
    });
    assert.equal(targetUrl, "https://api.telegram.org/bot123456:ABC-DEF/sendMessage");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: newAlertsRun,
        $env: { TELEGRAM_CHAT_ID: "-1001234567890" },
      })
    );
    assert.equal(payload.chat_id, "-1001234567890");
    assert.equal(payload.disable_web_page_preview, true);
    assert.ok(
      payload.text.includes("sec-edgar") &&
        payload.text.includes("CIK0000320193") &&
        payload.text.includes("New alerts: 1") &&
        payload.text.includes("Total alerts: 20") &&
        payload.text.includes("[8-K] Form 8-K: Current Report (2026-12-29)"),
      `Unexpected Telegram payload text: ${payload.text}`
    );
  } else if (fileName === "openapi-breaking-change-resend.json") {
    assert.ok(resendDestNode, `Expected Resend emails httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const resendAuth = (resendDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      resendAuth && String(resendAuth.value).includes("$env.RESEND_API_KEY") && String(resendAuth.value).includes("Bearer"),
      `Authorization: Bearer $env.RESEND_API_KEY header required in ${fileName}`
    );
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: breakingRun,
        $env: {
          RESEND_FROM_EMAIL: "alerts@example.com",
          RESEND_TO_EMAIL: "api-team@example.com",
        },
      })
    );
    assert.equal(payload.from, "alerts@example.com");
    assert.deepEqual(payload.to, ["api-team@example.com"]);
    assert.ok(
      payload.subject.includes("Swagger Petstore") && payload.subject.includes("1.0.20"),
      `Unexpected Resend subject: ${payload.subject}`
    );
    assert.ok(
      payload.text.includes("Swagger Petstore") &&
        payload.text.includes("Breaking changes: 2") &&
        payload.text.includes("Non-breaking: 1") &&
        payload.text.includes("DELETE /pet/{petId}: Endpoint removed"),
      `Unexpected Resend text: ${payload.text}`
    );
  } else if (fileName === "shopify-catalog-resend.json") {
    assert.ok(resendDestNode, `Expected Resend emails httpRequest node in ${fileName}`);
    const changeRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
      newProducts: [{ title: "Tree Dasher 2" }],
      appsAdded: ["Klaviyo"],
      appsRemoved: [],
    };
    const storeSummaryRun = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productsExtracted: 10,
      discountedCount: 2,
      detectedApps: ["Klaviyo", "Google Analytics 4"],
    };
    const productDiscountRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Wool Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20.41,
      url: "https://allbirds.com/products/wool-runner",
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: [],
    };
    const nonDiscountProductRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Tree Runner",
      minPrice: 98,
      compareAtMaxPrice: null,
      discountPercent: 0,
      url: "https://allbirds.com/products/tree-runner",
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changeRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: storeSummaryRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDiscountRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: nonDiscountProductRun }), false);
    const resendAuth = (resendDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      resendAuth && String(resendAuth.value).includes("$env.RESEND_API_KEY") && String(resendAuth.value).includes("Bearer"),
      `Authorization: Bearer $env.RESEND_API_KEY header required in ${fileName}`
    );
    const changePayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changeRun,
        $env: {
          RESEND_FROM_EMAIL: "alerts@example.com",
          RESEND_TO_EMAIL: "merch@example.com",
        },
      })
    );
    assert.equal(changePayload.from, "alerts@example.com");
    assert.deepEqual(changePayload.to, ["merch@example.com"]);
    assert.ok(changePayload.subject.includes("Allbirds"), `Unexpected Resend subject: ${changePayload.subject}`);
    assert.ok(
      changePayload.text.includes("Allbirds") &&
        changePayload.text.includes("Products: 42") &&
        changePayload.text.includes("Price drops: 1") &&
        changePayload.text.includes("Wool Runner: 98 -> 78") &&
        changePayload.text.includes("Tree Dasher 2"),
      `Unexpected Resend text: ${changePayload.text}`
    );
    const productPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: productDiscountRun,
        $env: {
          RESEND_TO_EMAIL: "merch@example.com",
        },
      })
    );
    assert.ok(productPayload.from.includes("onboarding@resend.dev"));
    assert.ok(
      productPayload.subject.includes("Wool Runner") && productPayload.subject.includes("20.41%"),
      `Unexpected product Resend subject: ${productPayload.subject}`
    );
    assert.ok(
      productPayload.text.includes("Discount: 20.41%") &&
        productPayload.text.includes("https://allbirds.com/products/wool-runner"),
      `Unexpected product Resend text: ${productPayload.text}`
    );
  } else if (fileName === "regulatory-feed-resend.json") {
    assert.ok(resendDestNode, `Expected Resend emails httpRequest node in ${fileName}`);
    const diffHitRun = {
      source: "sec-edgar",
      target: "CIK 0000320193",
      alerts: [
        {
          category: "8-K",
          title: "Current report filing",
          publishedDate: "2026-12-28",
          url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000001/index.htm",
        },
      ],
      diff: {
        hasChanges: true,
        newAlerts: [
          {
            category: "8-K",
            title: "Current report filing",
            publishedDate: "2026-12-28",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000001/index.htm",
          },
        ],
        unchangedCount: 4,
      },
    };
    const alertsOnlyRun = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      alerts: [
        {
          category: "RULE",
          title: "Updated Disclosure Rule",
          publishedDate: "2026-12-29",
          url: "https://www.federalregister.gov/d/2026-12345",
        },
      ],
      diff: {
        hasChanges: false,
        newAlerts: [],
        unchangedCount: 0,
      },
    };
    const quietRun = {
      source: "sec-edgar",
      target: "CIK 0000320193",
      alerts: [],
      diff: {
        hasChanges: false,
        newAlerts: [],
        unchangedCount: 5,
      },
    };
    assert.equal(evalN8nExpr(alertCond, { $json: diffHitRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: alertsOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietRun }), false);
    const resendAuth = (resendDestNode.parameters.headerParameters?.parameters || []).find(
      (p) => p.name === "Authorization"
    );
    assert.ok(
      resendAuth && String(resendAuth.value).includes("$env.RESEND_API_KEY") && String(resendAuth.value).includes("Bearer"),
      `Authorization: Bearer $env.RESEND_API_KEY header required in ${fileName}`
    );
    const diffPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: diffHitRun,
        $env: {
          RESEND_FROM_EMAIL: "alerts@example.com",
          RESEND_TO_EMAIL: "compliance@example.com",
        },
      })
    );
    assert.equal(diffPayload.from, "alerts@example.com");
    assert.deepEqual(diffPayload.to, ["compliance@example.com"]);
    assert.ok(
      diffPayload.subject.includes("sec-edgar") && diffPayload.subject.includes("1 new items"),
      `Unexpected Resend subject: ${diffPayload.subject}`
    );
    assert.ok(
      diffPayload.text.includes("New alerts: 1") &&
        diffPayload.text.includes("[8-K] Current report filing") &&
        diffPayload.text.includes("Unchanged: 4"),
      `Unexpected Resend text: ${diffPayload.text}`
    );
    const fallbackPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: alertsOnlyRun,
        $env: {
          RESEND_TO_EMAIL: "compliance@example.com",
        },
      })
    );
    assert.ok(fallbackPayload.from.includes("onboarding@resend.dev"));
    assert.ok(
      fallbackPayload.subject.includes("federal-register") &&
        fallbackPayload.text.includes("[RULE] Updated Disclosure Rule"),
      `Unexpected fallback Resend payload: ${JSON.stringify(fallbackPayload)}`
    );
  } else if (fileName === "openapi-breaking-change-ntfy.json") {
    assert.ok(ntfyDestNode, `Expected ntfy.sh httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(ntfyDestNode.parameters.url, { $env: {} });
    assert.equal(defaultUrl, "https://ntfy.sh");
    const customUrl = evalN8nExpr(ntfyDestNode.parameters.url, {
      $env: { NTFY_BASE_URL: "https://ntfy.internal.example.com/" },
    });
    assert.equal(customUrl, "https://ntfy.internal.example.com");
    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: breakingRun,
        $env: { NTFY_TOPIC: "api-breaking-alerts" },
      })
    );
    assert.equal(payload.topic, "api-breaking-alerts");
    assert.equal(payload.priority, 4);
    assert.deepEqual(payload.tags, ["rotating_light", "api"]);
    assert.ok(
      payload.title.includes("[Breaking Change]") &&
        payload.title.includes("Swagger Petstore") &&
        payload.title.includes("v1.0.20"),
      `Unexpected ntfy title: ${payload.title}`
    );
    assert.ok(
      payload.message.includes("Breaking changes: 2") &&
        payload.message.includes("DELETE /pet/{petId}: Endpoint removed"),
      `Unexpected ntfy message: ${payload.message}`
    );
  } else if (fileName === "shopify-catalog-ntfy.json") {
    assert.ok(ntfyDestNode, `Expected ntfy.sh httpRequest node in ${fileName}`);
    const changeRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
      newProducts: [{ title: "Tree Dasher 2" }],
      appsAdded: ["Klaviyo"],
      appsRemoved: [],
    };
    const storeSummaryRun = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productsExtracted: 10,
      discountedCount: 2,
      avgDiscountPercent: 18,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Google Analytics 4"],
    };
    const productDiscountRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Wool Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20.41,
      url: "https://allbirds.com/products/wool-runner",
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: [],
    };
    const nonDiscountProductRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Tree Runner",
      minPrice: 98,
      compareAtMaxPrice: null,
      discountPercent: 0,
      url: "https://allbirds.com/products/tree-runner",
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changeRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: storeSummaryRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDiscountRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: nonDiscountProductRun }), false);
    const defaultUrl = evalN8nExpr(ntfyDestNode.parameters.url, { $env: {} });
    assert.equal(defaultUrl, "https://ntfy.sh");
    const customUrl = evalN8nExpr(ntfyDestNode.parameters.url, {
      $env: { NTFY_BASE_URL: "https://ntfy.internal.example.com/" },
    });
    assert.equal(customUrl, "https://ntfy.internal.example.com");
    const changePayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: changeRun,
        $env: { NTFY_TOPIC: "shopify-alerts" },
      })
    );
    assert.equal(changePayload.topic, "shopify-alerts");
    assert.equal(changePayload.priority, 4);
    assert.deepEqual(changePayload.tags, ["shopping_bags", "chart_with_downwards_trend"]);
    assert.ok(
      changePayload.title.includes("[Shopify Alert]") && changePayload.title.includes("Allbirds"),
      `Unexpected ntfy title: ${changePayload.title}`
    );
    assert.ok(
      changePayload.message.includes("Products: 42") &&
        changePayload.message.includes("Price drops: 1") &&
        changePayload.message.includes("Wool Runner: 98 -> 78") &&
        changePayload.message.includes("Tree Dasher 2") &&
        changePayload.message.includes("Apps added: Klaviyo"),
      `Unexpected ntfy message: ${changePayload.message}`
    );
    const productPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: productDiscountRun,
        $env: { NTFY_TOPIC: "shopify-alerts" },
      })
    );
    assert.equal(productPayload.priority, 4);
    assert.ok(
      productPayload.title.includes("[Shopify Discount]") &&
        productPayload.title.includes("Wool Runner") &&
        productPayload.title.includes("20.41%"),
      `Unexpected product ntfy title: ${productPayload.title}`
    );
    assert.ok(
      productPayload.message.includes("Discount: 20.41%") &&
        productPayload.message.includes("https://allbirds.com/products/wool-runner"),
      `Unexpected product ntfy message: ${productPayload.message}`
    );
    const summaryPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: storeSummaryRun,
        $env: { NTFY_TOPIC: "shopify-alerts" },
      })
    );
    assert.equal(summaryPayload.priority, 3);
    assert.ok(
      summaryPayload.message.includes("Products extracted: 10") &&
        summaryPayload.message.includes("Klaviyo, Google Analytics 4"),
      `Unexpected summary ntfy message: ${summaryPayload.message}`
    );
  } else if (fileName === "regulatory-feed-ntfy.json") {
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const updatedAlerts = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      diff: {
        hasChanges: false,
        unchangedCount: 5,
        newAlerts: [],
        updatedAlerts: [
          {
            title: "Updated Rule on Cybersecurity Disclosures",
            category: "NOTICE",
            publishedDate: "2026-12-29",
            url: "https://www.federalregister.gov/d/2026-12345",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: updatedAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);

    const ntfyNode = findNode(workflow, (n) => String(n.parameters?.url || "").includes("ntfy.sh"));
    assert.ok(ntfyNode, "Expected ntfy.sh HTTP node");
    assert.equal(
      evalN8nExpr(ntfyNode.parameters.url, { $env: { NTFY_BASE_URL: "https://ntfy.example.com/" } }),
      "https://ntfy.example.com"
    );
    assert.equal(evalN8nExpr(ntfyNode.parameters.url, { $env: {} }), "https://ntfy.sh");

    const payload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: newAlerts,
        $env: { NTFY_TOPIC: "regulatory-alerts" },
      })
    );
    assert.equal(payload.topic, "regulatory-alerts");
    assert.equal(payload.priority, 4);
    assert.deepEqual(payload.tags, ["scales", "bell"]);
    assert.ok(
      payload.title.includes("[Regulatory Alert]") &&
        payload.title.includes("sec-edgar") &&
        payload.title.includes("0000320193") &&
        payload.title.includes("2 new"),
      `Unexpected ntfy title: ${payload.title}`
    );
    assert.ok(
      payload.message.includes("New alerts: 2") &&
        payload.message.includes("Unchanged: 18") &&
        payload.message.includes("[8-K] Apple Inc. Form 8-K Current Report"),
      `Unexpected ntfy message: ${payload.message}`
    );

    const updatedPayload = JSON.parse(
      evalN8nExpr(bodyExpr, {
        $json: updatedAlerts,
        $env: { NTFY_TOPIC: "regulatory-alerts" },
      })
    );
    assert.equal(updatedPayload.priority, 3);
    assert.ok(
      updatedPayload.title.includes("1 updated") &&
        updatedPayload.message.includes("Updated Rule on Cybersecurity Disclosures"),
      `Unexpected updated ntfy payload: ${JSON.stringify(updatedPayload)}`
    );
  } else if (fileName === "openapi-breaking-change-mattermost.json") {
    assert.ok(webhookDestNode, `Expected Mattermost webhook node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { MATTERMOST_WEBHOOK_URL: "https://mattermost.example.com/hooks/abc123" },
      }),
      "https://mattermost.example.com/hooks/abc123"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun }));
    assert.equal(payload.username, "OpenAPI Diff Monitor");
    assert.ok(
      payload.text.includes("[Breaking Change]") &&
        payload.text.includes("Swagger Petstore") &&
        payload.text.includes("v1.0.20") &&
        payload.text.includes("DELETE /pet/{petId}: Endpoint removed"),
      `Unexpected Mattermost text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#DC2626");
    assert.equal(payload.attachments[0].fields[0].value, "2");
  } else if (fileName === "status-page-sla-mattermost.json") {
    assert.ok(webhookDestNode, `Expected Mattermost webhook node in ${fileName}`);
    const degradedRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Actions Delays", impact: "minor" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Actions Delays", impact: "minor" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [
          { name: "Actions", previousStatus: "operational", currentStatus: "degraded_performance" },
        ],
      },
    };
    const diffOnlyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [{ id: "inc-1", name: "Actions Delays" }],
        componentChanges: [],
      },
    };
    const healthyRun = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degradedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { MATTERMOST_WEBHOOK_URL: "https://mattermost.example.com/hooks/sla123" },
      }),
      "https://mattermost.example.com/hooks/sla123"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degradedRun }));
    assert.equal(payload.username, "Status Page SLA Monitor");
    assert.ok(
      payload.text.includes("[Status Alert] GitHub (minor)") &&
        payload.text.includes("Actions Delays [minor]") &&
        payload.text.includes("Actions: operational -> degraded_performance"),
      `Unexpected Mattermost text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#D97706");
    assert.equal(payload.attachments[0].fields[0].value, "minor");
    assert.equal(payload.attachments[0].fields[1].value, "1");
    assert.equal(payload.attachments[0].fields[2].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");
  } else if (fileName === "shopify-catalog-mattermost.json") {
    assert.ok(webhookDestNode, `Expected Mattermost httpRequest node in ${fileName}`);
    const changeRun = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
      newProducts: [{ title: "Tree Dasher 2" }],
      appsAdded: ["Klaviyo"],
      appsRemoved: [],
    };
    const storeSummaryRun = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productsExtracted: 10,
      discountedCount: 2,
      avgDiscountPercent: 18,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Google Analytics 4"],
    };
    const productDiscountRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Wool Runner",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20.41,
      url: "https://allbirds.com/products/wool-runner",
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      priceDrops: [],
      newProducts: [],
      appsAdded: [],
      appsRemoved: [],
    };
    const nonDiscountProductRun = {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      title: "Tree Runner",
      minPrice: 98,
      compareAtMaxPrice: null,
      discountPercent: 0,
      url: "https://allbirds.com/products/tree-runner",
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changeRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: storeSummaryRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDiscountRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: nonDiscountProductRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { MATTERMOST_WEBHOOK_URL: "https://mattermost.example.com/hooks/shopify123" },
      }),
      "https://mattermost.example.com/hooks/shopify123"
    );
    const changePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changeRun }));
    assert.equal(changePayload.username, "Shopify Catalog Monitor");
    assert.ok(
      changePayload.text.includes("[Shopify Alert] Allbirds") &&
        changePayload.text.includes("Wool Runner: 98 -> 78") &&
        changePayload.text.includes("Tree Dasher 2") &&
        changePayload.text.includes("Apps added: Klaviyo"),
      `Unexpected Mattermost text: ${changePayload.text}`
    );
    assert.equal(changePayload.attachments[0].color, "#059669");
    assert.equal(changePayload.attachments[0].fields[0].value, "1");
    assert.equal(changePayload.attachments[0].fields[1].value, "1");
    assert.equal(changePayload.attachments[0].fields[2].value, "1");
    assert.equal(changePayload.attachments[0].fields[3].value, "0");
    const summaryPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeSummaryRun }));
    assert.ok(summaryPayload.text.includes("[Shopify Store Summary] Allbirds"));
    assert.equal(summaryPayload.attachments[0].color, "#2563EB");
    const productPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productDiscountRun }));
    assert.ok(productPayload.text.includes("[Shopify Discount] Wool Runner (20.41% off)"));
    assert.equal(productPayload.attachments[0].color, "#059669");
  } else if (fileName === "regulatory-feed-mattermost.json") {
    assert.ok(webhookDestNode, `Expected Mattermost httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const updatedAlerts = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      diff: {
        hasChanges: false,
        unchangedCount: 5,
        newAlerts: [],
        updatedAlerts: [
          {
            title: "Updated Rule on Cybersecurity Disclosures",
            category: "NOTICE",
            publishedDate: "2026-12-29",
            url: "https://www.federalregister.gov/d/2026-12345",
          },
        ],
      },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: updatedAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { MATTERMOST_WEBHOOK_URL: "https://mattermost.example.com/hooks/reg123" },
      }),
      "https://mattermost.example.com/hooks/reg123"
    );
    const highPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.equal(highPayload.username, "Regulatory Feed Monitor");
    assert.ok(
      highPayload.text.includes("[Regulatory Alert] sec-edgar / 0000320193") &&
        highPayload.text.includes("New alerts: **2**") &&
        highPayload.text.includes("[8-K] Apple Inc. Form 8-K Current Report"),
      `Unexpected Mattermost text: ${highPayload.text}`
    );
    assert.equal(highPayload.attachments[0].color, "#DC2626");
    assert.equal(highPayload.attachments[0].fields[0].value, "sec-edgar");
    assert.equal(highPayload.attachments[0].fields[1].value, "0000320193");
    assert.equal(highPayload.attachments[0].fields[2].value, "2");
    assert.equal(highPayload.attachments[0].fields[3].value, "0");
    const noticePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: updatedAlerts }));
    assert.equal(noticePayload.attachments[0].color, "#2563EB");
    assert.equal(noticePayload.attachments[0].fields[2].value, "0");
    assert.equal(noticePayload.attachments[0].fields[3].value, "1");
  } else if (fileName === "openapi-breaking-change-rocketchat.json") {
    assert.ok(webhookDestNode, `Expected Rocket.Chat httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ROCKETCHAT_WEBHOOK_URL: "https://chat.example.com/hooks/abc123/xyz789" },
      }),
      "https://chat.example.com/hooks/abc123/xyz789"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun }));
    assert.equal(payload.alias, "OpenAPI Diff Monitor");
    assert.ok(
      payload.text.includes("[Breaking Change]") &&
        payload.text.includes("Swagger Petstore") &&
        payload.text.includes("v1.0.20") &&
        payload.text.includes("DELETE /pet/{petId}: Endpoint removed"),
      `Unexpected Rocket.Chat text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#DC2626");
    assert.equal(payload.attachments[0].title, "Swagger Petstore (v1.0.20)");
    assert.equal(payload.attachments[0].fields[0].value, "2");
    assert.equal(payload.attachments[0].fields[1].value, "1");
  } else if (fileName === "openapi-breaking-change-zulip.json") {
    assert.ok(webhookDestNode, `Expected Zulip httpRequest node in ${fileName}`);
    const breakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const nonBreakingRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: false,
        breakingCount: 0,
        nonBreakingCount: 3,
        breakingChanges: [],
      },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breakingRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: nonBreakingRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ZULIP_WEBHOOK_URL: "https://zulip.example.com/api/v1/external/slack_incoming" },
      }),
      "https://zulip.example.com/api/v1/external/slack_incoming"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breakingRun }));
    assert.equal(payload.username, "OpenAPI Diff Monitor");
    assert.equal(payload.topic, "Swagger Petstore (v1.0.20)");
    assert.ok(
      payload.text.includes("[Breaking Change]") &&
        payload.text.includes("Swagger Petstore") &&
        payload.text.includes("v1.0.20") &&
        payload.text.includes("DELETE /pet/{petId}: Endpoint removed"),
      `Unexpected Zulip text: ${payload.text}`
    );
    assert.equal(payload.content, payload.text);
    assert.equal(payload.attachments[0].color, "#DC2626");
    assert.equal(payload.attachments[0].fields[0].value, "2");
  } else if (fileName === "saas-pricing-zulip.json") {
    assert.ok(webhookDestNode, `Expected Zulip webhook node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: true,
        pricingChanges: [{ plan: "Plus", from: "$12", to: "$14" }],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [{ title: "Roadmap timeline filters" }],
      },
    };
    const splitDiffRun = {
      domain: "linear.app",
      pricingDiff: {
        hasChanges: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        addedTiers: ["Enterprise"],
        removedTiers: [],
      },
      changelogDiff: {
        hasChanges: true,
        newEntries: [{ title: "Cycles analytics" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: false,
        pricingChanges: [],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: splitDiffRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ZULIP_WEBHOOK_URL: "https://zulip.example.com/api/v1/external/slack_incoming" },
      }),
      "https://zulip.example.com/api/v1/external/slack_incoming"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.equal(payload.username, "SaaS Pricing Monitor");
    assert.equal(payload.topic, "linear.app Pricing & Changelog Update");
    assert.ok(
      payload.text.includes("[Pricing/Changelog Update]") &&
        payload.text.includes("linear.app") &&
        payload.text.includes("Plus: $12 -> $14") &&
        payload.text.includes("Roadmap timeline filters"),
      `Unexpected Zulip text: ${payload.text}`
    );
    assert.equal(payload.content, payload.text);
    assert.equal(payload.attachments[0].color, "#2563EB");
    assert.equal(payload.attachments[0].fields[0].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");

    const splitPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: splitDiffRun }));
    assert.ok(
      splitPayload.text.includes("Pro: $8 -> $10") &&
        splitPayload.text.includes("Enterprise") &&
        splitPayload.text.includes("Cycles analytics"),
      `Unexpected splitDiff Zulip text: ${splitPayload.text}`
    );
    assert.equal(splitPayload.attachments[0].fields[1].value, "1");
  } else if (fileName === "status-page-sla-zulip.json") {
    assert.ok(webhookDestNode, `Expected Zulip webhook node in ${fileName}`);
    const incidentRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [{ name: "Git Operations degraded", impact: "major" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Git Operations degraded", impact: "major" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [
          { name: "Git Operations", previousStatus: "operational", currentStatus: "major_outage" },
        ],
      },
    };
    const resolvedOnlyRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: true,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [{ name: "Git Operations degraded" }],
        componentChanges: [],
      },
    };
    const unchangedRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const firstRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: incidentRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: resolvedOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ZULIP_WEBHOOK_URL: "https://zulip.example.com/api/v1/external/slack_incoming" },
      }),
      "https://zulip.example.com/api/v1/external/slack_incoming"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: incidentRun }));
    assert.equal(payload.username, "Status Page SLA Monitor");
    assert.equal(payload.topic, "GitHub Status Status & SLA Update");
    assert.ok(
      payload.text.includes("[Status Alert]") &&
        payload.text.includes("GitHub Status (major)") &&
        payload.text.includes("Git Operations degraded [major]") &&
        payload.text.includes("Git Operations: operational -> major_outage"),
      `Unexpected Zulip text: ${payload.text}`
    );
    assert.equal(payload.content, payload.text);
    assert.equal(payload.attachments[0].color, "#DC2626");
    assert.equal(payload.attachments[0].fields[0].value, "major");
    assert.equal(payload.attachments[0].fields[1].value, "1");
    assert.equal(payload.attachments[0].fields[2].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");
  } else if (fileName === "shopify-catalog-zulip.json") {
    assert.ok(webhookDestNode, `Expected Zulip httpRequest node in ${fileName}`);
    const catalogHit = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      onSaleCount: 5,
      detectedApps: ["Klaviyo", "Yotpo"],
      diff: {
        priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
        newProducts: [{ title: "Tree Dasher 2" }],
      },
    };
    const appsOnlyHit = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 0,
      onSaleCount: 0,
      detectedApps: ["Klaviyo"],
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      onSaleCount: 0,
      detectedApps: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: catalogHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: appsOnlyHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ZULIP_WEBHOOK_URL: "https://zulip.example.com/api/v1/external/slack_incoming" },
      }),
      "https://zulip.example.com/api/v1/external/slack_incoming"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: catalogHit }));
    assert.equal(payload.username, "Shopify Catalog Monitor");
    assert.equal(payload.topic, "Allbirds Catalog & Tech-Stack Update");
    assert.ok(
      payload.text.includes("[Shopify Alert] Allbirds") &&
        payload.text.includes("Products: **42**") &&
        payload.text.includes("On sale: **5**") &&
        payload.text.includes("Detected apps: **2**") &&
        payload.text.includes("Klaviyo, Yotpo") &&
        payload.text.includes("Wool Runner: 98 -> 78") &&
        payload.text.includes("Tree Dasher 2"),
      `Unexpected Zulip text: ${payload.text}`
    );
    assert.equal(payload.content, payload.text);
    assert.equal(payload.attachments[0].color, "#059669");
    assert.equal(payload.attachments[0].fields[0].value, "42");
    assert.equal(payload.attachments[0].fields[1].value, "5");
    assert.equal(payload.attachments[0].fields[2].value, "2");
    assert.equal(payload.attachments[0].fields[3].value, "1");
  } else if (fileName === "regulatory-feed-zulip.json") {
    assert.ok(webhookDestNode, `Expected Zulip httpRequest node in ${fileName}`);
    const newAlertsHit = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const alertsCountHit = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      alertsCount: 1,
      alerts: [
        {
          title: "Proposed Rule on Cybersecurity Disclosures",
          category: "Proposed Rule",
          publishedDate: "2026-12-29",
          url: "https://www.federalregister.gov/d/2026-12345",
        },
      ],
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlertsHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: alertsCountHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ZULIP_WEBHOOK_URL: "https://zulip.example.com/api/v1/external/slack_incoming" },
      }),
      "https://zulip.example.com/api/v1/external/slack_incoming"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlertsHit }));
    assert.equal(payload.username, "Regulatory Feed Monitor");
    assert.equal(payload.topic, "sec-edgar / 0000320193 Compliance Alerts");
    assert.ok(
      payload.text.includes("[Regulatory Alert] sec-edgar / 0000320193") &&
        payload.text.includes("New alerts: **2**") &&
        payload.text.includes("Unchanged: **18**") &&
        payload.text.includes("[8-K] Apple Inc. Form 8-K Current Report (2026-12-24)"),
      `Unexpected Zulip text: ${payload.text}`
    );
    assert.equal(payload.content, payload.text);
    assert.equal(payload.attachments[0].color, "#D97706");
    assert.equal(payload.attachments[0].fields[0].value, "sec-edgar");
    assert.equal(payload.attachments[0].fields[1].value, "0000320193");
    assert.equal(payload.attachments[0].fields[2].value, "2");
    assert.equal(payload.attachments[0].fields[3].value, "18");
  } else if (fileName === "saas-pricing-rocketchat.json") {
    assert.ok(webhookDestNode, `Expected Rocket.Chat webhook node in ${fileName}`);
    const changedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: true,
        pricingChanges: [{ plan: "Plus", from: "$12", to: "$14" }],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [{ title: "Roadmap timeline filters" }],
      },
    };
    const splitDiffRun = {
      domain: "linear.app",
      pricingDiff: {
        hasChanges: true,
        priceChanges: [{ plan: "Pro", from: "$8", to: "$10" }],
        addedTiers: ["Enterprise"],
        removedTiers: [],
      },
      changelogDiff: {
        hasChanges: true,
        newEntries: [{ title: "Cycles analytics" }],
      },
    };
    const unchangedRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: {
        hasChanges: false,
        pricingChanges: [],
        addedTiers: [],
        removedTiers: [],
        changelogEntries: [],
      },
    };
    const firstRun = {
      domain: "linear.app",
      url: "https://linear.app/pricing",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: changedRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: splitDiffRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ROCKETCHAT_WEBHOOK_URL: "https://chat.example.com/hooks/abc123/xyz789" },
      }),
      "https://chat.example.com/hooks/abc123/xyz789"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: changedRun }));
    assert.equal(payload.alias, "SaaS Pricing Monitor");
    assert.ok(
      payload.text.includes("[Pricing/Changelog Update] linear.app") &&
        payload.text.includes("Plus: $12 -> $14") &&
        payload.text.includes("Roadmap timeline filters"),
      `Unexpected Rocket.Chat text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#2563EB");
    assert.equal(payload.attachments[0].fields[0].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");

    const splitPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: splitDiffRun }));
    assert.ok(
      splitPayload.text.includes("Pro: $8 -> $10") &&
        splitPayload.text.includes("Enterprise") &&
        splitPayload.text.includes("Cycles analytics"),
      `Unexpected splitDiff Rocket.Chat text: ${splitPayload.text}`
    );
    assert.equal(splitPayload.attachments[0].fields[1].value, "1");
  } else if (fileName === "status-page-sla-rocketchat.json") {
    assert.ok(webhookDestNode, `Expected Rocket.Chat webhook node in ${fileName}`);
    const incidentRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "major",
      overallDescription: "Major Service Outage",
      incidents: [{ name: "Git Operations degraded", impact: "major" }],
      diff: {
        hasChanges: true,
        newIncidents: [{ name: "Git Operations degraded", impact: "major" }],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [
          { name: "Git Operations", previousStatus: "operational", currentStatus: "major_outage" },
        ],
      },
    };
    const resolvedOnlyRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: true,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [{ name: "Git Operations degraded" }],
        componentChanges: [],
      },
    };
    const unchangedRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: {
        hasChanges: false,
        newIncidents: [],
        updatedIncidents: [],
        resolvedIncidents: [],
        componentChanges: [],
      },
    };
    const firstRun = {
      pageName: "GitHub Status",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: incidentRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: resolvedOnlyRun }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: unchangedRun }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ROCKETCHAT_WEBHOOK_URL: "https://chat.example.com/hooks/abc123/xyz789" },
      }),
      "https://chat.example.com/hooks/abc123/xyz789"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: incidentRun }));
    assert.equal(payload.alias, "Status Page SLA Monitor");
    assert.ok(
      payload.text.includes("[Status Alert] GitHub Status (major)") &&
        payload.text.includes("Git Operations degraded [major]") &&
        payload.text.includes("Git Operations: operational -> major_outage"),
      `Unexpected Rocket.Chat text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#DC2626");
    assert.equal(payload.attachments[0].fields[0].value, "major");
    assert.equal(payload.attachments[0].fields[1].value, "1");
    assert.equal(payload.attachments[0].fields[2].value, "1");
    assert.equal(payload.attachments[0].fields[3].value, "1");
  } else if (fileName === "shopify-catalog-rocketchat.json") {
    assert.ok(webhookDestNode, `Expected Rocket.Chat webhook node in ${fileName}`);
    const catalogHit = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 42,
      onSaleCount: 5,
      detectedApps: ["Klaviyo", "Yotpo"],
      diff: {
        priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
        newProducts: [{ title: "Tree Dasher 2" }],
      },
    };
    const appsOnlyHit = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 0,
      onSaleCount: 0,
      detectedApps: ["Klaviyo"],
    };
    const emptyRun = {
      storeName: "PlainStore",
      storeUrl: "https://plainstore.example.com",
      productCount: 0,
      onSaleCount: 0,
      detectedApps: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: catalogHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: appsOnlyHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: emptyRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ROCKETCHAT_WEBHOOK_URL: "https://chat.example.com/hooks/abc123/xyz789" },
      }),
      "https://chat.example.com/hooks/abc123/xyz789"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: catalogHit }));
    assert.equal(payload.alias, "Shopify Catalog Monitor");
    assert.ok(
      payload.text.includes("[Shopify Alert] Allbirds") &&
        payload.text.includes("Products: **42**") &&
        payload.text.includes("On sale: **5**") &&
        payload.text.includes("Detected apps: **2**") &&
        payload.text.includes("Klaviyo, Yotpo") &&
        payload.text.includes("Wool Runner: 98 -> 78") &&
        payload.text.includes("Tree Dasher 2"),
      `Unexpected Rocket.Chat text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#059669");
    assert.equal(payload.attachments[0].fields[0].value, "42");
    assert.equal(payload.attachments[0].fields[1].value, "5");
    assert.equal(payload.attachments[0].fields[2].value, "2");
    assert.equal(payload.attachments[0].fields[3].value, "1");
  } else if (fileName === "regulatory-feed-rocketchat.json") {
    assert.ok(webhookDestNode, `Expected Rocket.Chat webhook node in ${fileName}`);
    const newAlertsHit = {
      source: "sec-edgar",
      target: "0000320193",
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const alertsCountHit = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      totalAlerts: 1,
      alerts: [
        {
          title: "Proposed Rule on Cybersecurity Disclosures",
          category: "Proposed Rule",
          publishedDate: "2026-12-29",
          url: "https://www.federalregister.gov/d/2026-12345",
        },
      ],
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlertsHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: alertsCountHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    assert.equal(
      evalN8nExpr(webhookDestNode.parameters.url, {
        $env: { ROCKETCHAT_WEBHOOK_URL: "https://chat.example.com/hooks/abc123/xyz789" },
      }),
      "https://chat.example.com/hooks/abc123/xyz789"
    );
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlertsHit }));
    assert.equal(payload.alias, "Regulatory Feed Monitor");
    assert.ok(
      payload.text.includes("[Regulatory Alert] sec-edgar / 0000320193") &&
        payload.text.includes("New alerts: **2**") &&
        payload.text.includes("Unchanged: **18**") &&
        payload.text.includes("Apple Inc. Form 8-K Current Report") &&
        payload.text.includes("Apple Inc. Form 10-Q Quarterly Report"),
      `Unexpected Rocket.Chat text: ${payload.text}`
    );
    assert.equal(payload.attachments[0].color, "#D97706");
    assert.equal(payload.attachments[0].fields[0].value, "sec-edgar");
    assert.equal(payload.attachments[0].fields[1].value, "0000320193");
    assert.equal(payload.attachments[0].fields[2].value, "2");
    assert.equal(payload.attachments[0].fields[3].value, "18");
  } else if (fileName === "openapi-breaking-change-gitlab-issue.json") {
    assert.ok(gitlabIssueDestNode, `Expected GitLab Issue httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: { hasChanges: true, hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 },
    };
    const countOnlyBreaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.3" },
      diff: { hasChanges: true, hasBreakingChanges: false, breakingCount: 1, nonBreakingCount: 0 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0 },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.0" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: countOnlyBreaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = { GITLAB_PROJECT_ID: "acme/api-specs", GITLAB_TOKEN: "gl_test" };
    const issueUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://gitlab.com/api/v4/projects/acme%2Fapi-specs/issues");
    const customUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, {
      $env: { GITLAB_BASE_URL: "https://gitlab.internal.example", GITLAB_PROJECT_ID: "42", GITLAB_TOKEN: "gl_test" },
    });
    assert.equal(customUrl, "https://gitlab.internal.example/api/v4/projects/42/issues");
    const glAuth = (gitlabIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "PRIVATE-TOKEN");
    assert.ok(glAuth && String(glAuth.value).includes("$env.GITLAB_TOKEN"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.ok(payload.title.includes("Swagger Petstore") && payload.title.includes("1.0.2"), `Unexpected issue title: ${payload.title}`);
    assert.ok(
      payload.description.includes("Breaking changes: 2") && payload.description.includes("Non-breaking changes: 1"),
      `Unexpected issue description: ${payload.description}`
    );
    assert.equal(payload.labels, "openapi,breaking-change");
  } else if (fileName === "status-page-sla-gitlab-issue.json") {
    assert.ok(gitlabIssueDestNode, `Expected GitLab Issue httpRequest node in ${fileName}`);
    const degraded = {
      pageName: "GitHub",
      overallIndicator: "minor",
      overallDescription: "Partial System Outage",
      incidents: [{ id: "inc-1", name: "Git Operations degraded" }],
      diff: { hasChanges: true },
    };
    const diffOnly = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: true },
    };
    const healthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: { hasChanges: false },
    };
    const firstRunHealthy = {
      pageName: "GitHub",
      overallIndicator: "none",
      overallDescription: "All Systems Operational",
      incidents: [],
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: degraded }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: healthy }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRunHealthy }), false);
    const env = { GITLAB_PROJECT_ID: "acme/ops-alerts", GITLAB_TOKEN: "gl_test" };
    const issueUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://gitlab.com/api/v4/projects/acme%2Fops-alerts/issues");
    const customUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, {
      $env: { GITLAB_BASE_URL: "https://gitlab.internal.example", GITLAB_PROJECT_ID: "42", GITLAB_TOKEN: "gl_test" },
    });
    assert.equal(customUrl, "https://gitlab.internal.example/api/v4/projects/42/issues");
    const glAuth = (gitlabIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "PRIVATE-TOKEN");
    assert.ok(glAuth && String(glAuth.value).includes("$env.GITLAB_TOKEN"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: degraded }));
    assert.ok(payload.title.includes("GitHub") && payload.title.includes("minor"), `Unexpected issue title: ${payload.title}`);
    assert.ok(
      payload.description.includes("Partial System Outage") && payload.description.includes("Active incidents: 1"),
      `Unexpected issue description: ${payload.description}`
    );
    assert.equal(payload.labels, "status-page,sla-incident");
  } else if (fileName === "shopify-catalog-gitlab-issue.json") {
    const gitlabIssueDestNode = workflow.nodes.find((n) => n.name === "Create GitLab Issue");
    assert.ok(gitlabIssueDestNode, "Missing Create GitLab Issue node");
    const storeAlert = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22,
      detectedApps: ["Klaviyo", "Recharge"],
    };
    const productDrop = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const quietStore = {
      recordType: "store-summary",
      storeName: "QuietStore",
      storeUrl: "https://quiet.example.com",
      discountedCount: 0,
      detectedApps: [],
      diff: { hasChanges: false },
      priceChanges: [],
    };
    const fullPriceProduct = {
      recordType: "product",
      title: "Full Price Shoe",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDrop }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietStore }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: fullPriceProduct }), false);
    const env = { GITLAB_PROJECT_ID: "acme/ecom-intel", GITLAB_TOKEN: "gl_test" };
    const issueUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://gitlab.com/api/v4/projects/acme%2Fecom-intel/issues");
    const customUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, {
      $env: { GITLAB_BASE_URL: "https://gitlab.internal.example", GITLAB_PROJECT_ID: "42", GITLAB_TOKEN: "gl_test" },
    });
    assert.equal(customUrl, "https://gitlab.internal.example/api/v4/projects/42/issues");
    const glAuth = (gitlabIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "PRIVATE-TOKEN");
    assert.ok(glAuth && String(glAuth.value).includes("$env.GITLAB_TOKEN"));
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeAlert }));
    assert.ok(storePayload.title.includes("Allbirds") && storePayload.title.includes("4 discounted"));
    assert.ok(storePayload.description.includes("Klaviyo, Recharge"));
    assert.equal(storePayload.labels, "shopify-monitor,catalog-signal");
    const prodPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productDrop }));
    assert.ok(prodPayload.title.includes("Wool Runner") && prodPayload.title.includes("20% off"));
    assert.equal(prodPayload.labels, "shopify-monitor,catalog-signal");
  } else if (fileName === "regulatory-feed-gitlab-issue.json") {
    assert.ok(gitlabIssueDestNode, `Expected GitLab Issue httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      alertsCount: 2,
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const countOnlyAlerts = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      alertsCount: 3,
      diff: { hasChanges: true, unchangedCount: 5 },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      alertsCount: 0,
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: countOnlyAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const env = { GITLAB_PROJECT_ID: "acme/compliance-log", GITLAB_TOKEN: "gl_test" };
    const issueUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, { $env: env });
    assert.equal(issueUrl, "https://gitlab.com/api/v4/projects/acme%2Fcompliance-log/issues");
    const customUrl = evalN8nExpr(gitlabIssueDestNode.parameters.url, {
      $env: { GITLAB_BASE_URL: "https://gitlab.internal.example", GITLAB_PROJECT_ID: "42", GITLAB_TOKEN: "gl_test" },
    });
    assert.equal(customUrl, "https://gitlab.internal.example/api/v4/projects/42/issues");
    const glAuth = (gitlabIssueDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "PRIVATE-TOKEN");
    assert.ok(glAuth && String(glAuth.value).includes("$env.GITLAB_TOKEN"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.ok(payload.title.includes("sec-edgar") && payload.title.includes("0000320193") && payload.title.includes("2 new items"), `Unexpected issue title: ${payload.title}`);
    assert.ok(payload.description.includes("Apple Inc. Form 8-K Current Report") && payload.description.includes("[8-K]") && payload.description.includes("Unchanged: 18"), `Unexpected issue description: ${payload.description}`);
    assert.equal(payload.labels, "regulatory-monitor,compliance-alert");
    const countPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: countOnlyAlerts }));
    assert.ok(countPayload.title.includes("federal-register") && countPayload.title.includes("3 new items"), `Unexpected count-only title: ${countPayload.title}`);
  } else if (fileName === "openapi-breaking-change-matrix.json") {
    assert.ok(matrixDestNode, `Expected Matrix httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.2" },
      diff: {
        hasChanges: true,
        hasBreakingChanges: true,
        breakingCount: 2,
        nonBreakingCount: 1,
        breakingChanges: [
          { method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" },
          { method: "POST", path: "/pet", reason: "Required field added" },
        ],
      },
    };
    const countOnlyBreaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.3" },
      diff: { hasChanges: true, hasBreakingChanges: false, breakingCount: 1, nonBreakingCount: 0 },
    };
    const safe = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.1" },
      diff: { hasChanges: false, hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 0, breakingChanges: [] },
    };
    const firstRun = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      spec: { title: "Swagger Petstore", version: "1.0.0" },
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: countOnlyBreaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: safe }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: { MATRIX_ROOM_ID: "!api-alerts:matrix.org", MATRIX_ACCESS_TOKEN: "mx_test" },
    });
    assert.equal(defaultUrl, "https://matrix.org/_matrix/client/v3/rooms/!api-alerts%3Amatrix.org/send/m.room.message");
    const customUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: {
        MATRIX_HOMESERVER_URL: "https://matrix.internal.example/",
        MATRIX_ROOM_ID: "!eng:internal.example",
        MATRIX_ACCESS_TOKEN: "mx_test",
      },
    });
    assert.equal(customUrl, "https://matrix.internal.example/_matrix/client/v3/rooms/!eng%3Ainternal.example/send/m.room.message");
    const mxAuth = (matrixDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(mxAuth && String(mxAuth.value).includes("$env.MATRIX_ACCESS_TOKEN") && String(mxAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.equal(payload.msgtype, "m.text");
    assert.ok(payload.body.includes("Swagger Petstore") && payload.body.includes("1.0.2"), `Unexpected Matrix body: ${payload.body}`);
    assert.ok(payload.body.includes("Breaking changes: 2 | Non-breaking: 1"), `Missing counts in Matrix body: ${payload.body}`);
    assert.ok(payload.body.includes("DELETE /pet/{petId}: Endpoint removed"), `Missing top change in Matrix body: ${payload.body}`);
  } else if (fileName === "shopify-catalog-matrix.json") {
    assert.ok(matrixDestNode, `Expected Matrix httpRequest node in ${fileName}`);
    const storeAlert = {
      recordType: "store-summary",
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productsExtracted: 50,
      themeName: "Dawn",
      discountedCount: 4,
      avgDiscountPercent: 22,
      detectedApps: ["Klaviyo", "Recharge"],
    };
    const productDrop = {
      recordType: "product",
      title: "Wool Runner",
      storeUrl: "https://allbirds.com",
      minPrice: 78,
      compareAtMaxPrice: 98,
      discountPercent: 20,
      url: "https://allbirds.com/products/wool-runner",
    };
    const diffHit = {
      storeName: "Allbirds",
      storeUrl: "https://allbirds.com",
      productCount: 50,
      diff: {
        hasChanges: true,
        priceDrops: [{ title: "Wool Runner", from: 98, to: 78 }],
        newProducts: [{ title: "Tree Dasher 2" }],
        appsAdded: ["Klaviyo"],
        appsRemoved: [],
      },
    };
    const quietStore = {
      recordType: "store-summary",
      storeName: "QuietStore",
      storeUrl: "https://quiet.example.com",
      discountedCount: 0,
      detectedApps: [],
      diff: { hasChanges: false },
      priceDrops: [],
    };
    const fullPriceProduct = {
      recordType: "product",
      title: "Full Price Shoe",
      discountPercent: 0,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: storeAlert }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: productDrop }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: diffHit }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: quietStore }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: fullPriceProduct }), false);
    const defaultUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: { MATRIX_ROOM_ID: "!ecom-intel:matrix.org", MATRIX_ACCESS_TOKEN: "mx_test" },
    });
    assert.equal(defaultUrl, "https://matrix.org/_matrix/client/v3/rooms/!ecom-intel%3Amatrix.org/send/m.room.message");
    const customUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: {
        MATRIX_HOMESERVER_URL: "https://matrix.internal.example/",
        MATRIX_ROOM_ID: "!merch:internal.example",
        MATRIX_ACCESS_TOKEN: "mx_test",
      },
    });
    assert.equal(customUrl, "https://matrix.internal.example/_matrix/client/v3/rooms/!merch%3Ainternal.example/send/m.room.message");
    const mxAuth = (matrixDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(mxAuth && String(mxAuth.value).includes("$env.MATRIX_ACCESS_TOKEN") && String(mxAuth.value).includes("Bearer"));
    const storePayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: storeAlert }));
    assert.equal(storePayload.msgtype, "m.text");
    assert.ok(storePayload.body.includes("Allbirds") && storePayload.body.includes("Klaviyo, Recharge"));
    const prodPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: productDrop }));
    assert.equal(prodPayload.msgtype, "m.text");
    assert.ok(prodPayload.body.includes("Wool Runner") && prodPayload.body.includes("20% off"));
    const diffPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: diffHit }));
    assert.equal(diffPayload.msgtype, "m.text");
    assert.ok(diffPayload.body.includes("Price drops: 1 | New products: 1 | Apps added: 1"));
    assert.ok(diffPayload.body.includes("- Wool Runner: 98 -> 78"));
  } else if (fileName === "regulatory-feed-matrix.json") {
    assert.ok(matrixDestNode, `Expected Matrix httpRequest node in ${fileName}`);
    const newAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      alertsCount: 2,
      diff: {
        hasChanges: true,
        unchangedCount: 18,
        newAlerts: [
          {
            title: "Apple Inc. Form 8-K Current Report",
            category: "8-K",
            publishedDate: "2026-12-24",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000100/a8k.htm",
          },
          {
            title: "Apple Inc. Form 10-Q Quarterly Report",
            category: "10-Q",
            publishedDate: "2026-12-20",
            url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000099/a10q.htm",
          },
        ],
      },
    };
    const countOnlyAlerts = {
      source: "federal-register",
      target: "securities-and-exchange-commission",
      alertsCount: 3,
      diff: { hasChanges: true, unchangedCount: 5 },
    };
    const noAlerts = {
      source: "sec-edgar",
      target: "0000320193",
      alertsCount: 0,
      diff: { hasChanges: false, unchangedCount: 20, newAlerts: [] },
    };
    const firstRun = {
      source: "sec-edgar",
      target: "0000320193",
      diff: null,
    };
    assert.equal(evalN8nExpr(alertCond, { $json: newAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: countOnlyAlerts }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noAlerts }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);
    const defaultUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: { MATRIX_ROOM_ID: "!compliance:matrix.org", MATRIX_ACCESS_TOKEN: "mx_test" },
    });
    assert.equal(defaultUrl, "https://matrix.org/_matrix/client/v3/rooms/!compliance%3Amatrix.org/send/m.room.message");
    const customUrl = evalN8nExpr(matrixDestNode.parameters.url, {
      $env: {
        MATRIX_HOMESERVER_URL: "https://matrix.internal.example/",
        MATRIX_ROOM_ID: "!reg-alerts:internal.example",
        MATRIX_ACCESS_TOKEN: "mx_test",
      },
    });
    assert.equal(customUrl, "https://matrix.internal.example/_matrix/client/v3/rooms/!reg-alerts%3Ainternal.example/send/m.room.message");
    const mxAuth = (matrixDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(mxAuth && String(mxAuth.value).includes("$env.MATRIX_ACCESS_TOKEN") && String(mxAuth.value).includes("Bearer"));
    const payload = JSON.parse(evalN8nExpr(bodyExpr, { $json: newAlerts }));
    assert.equal(payload.msgtype, "m.text");
    assert.ok(
      payload.body.includes("[Regulatory Feed Alert] sec-edgar / 0000320193") &&
        payload.body.includes("New alerts: 2 | Unchanged: 18") &&
        payload.body.includes("- [8-K] Apple Inc. Form 8-K Current Report (2026-12-24)"),
      `Unexpected Matrix body: ${payload.body}`
    );
    const countPayload = JSON.parse(evalN8nExpr(bodyExpr, { $json: countOnlyAlerts }));
    assert.equal(countPayload.msgtype, "m.text");
    assert.ok(countPayload.body.includes("federal-register / securities-and-exchange-commission") && countPayload.body.includes("New alerts: 3 | Unchanged: 5"));
  } else if (fileName === "openapi-breaking-change-supabase.json") {
    assert.ok(supabaseDestNode, `Expected Supabase PostgREST httpRequest node in ${fileName}`);
    const breaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      snapshotKey: "openapi-petstore-supabase-snapshot",
      spec: { title: "Swagger Petstore", version: "1.0.20" },
      diff: {
        hasBreakingChanges: true,
        breakingCount: 1,
        nonBreakingCount: 2,
        summary: "1 breaking change, 2 non-breaking changes",
        breakingChanges: [{ method: "DELETE", path: "/pet/{petId}", reason: "Endpoint removed" }],
      },
    };
    const summaryOnly = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      diff: { summary: "2 breaking changes detected" },
    };
    const noBreaking = {
      source: "https://petstore3.swagger.io/api/v3/openapi.json",
      diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 1, summary: "0 breaking changes", breakingChanges: [] },
    };
    const firstRun = { source: "https://petstore3.swagger.io/api/v3/openapi.json", diff: null };
    assert.equal(evalN8nExpr(alertCond, { $json: breaking }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: summaryOnly }), true);
    assert.equal(evalN8nExpr(alertCond, { $json: noBreaking }), false);
    assert.equal(evalN8nExpr(alertCond, { $json: firstRun }), false);

    const defaultTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co/" },
    });
    assert.equal(defaultTableUrl, "https://xyzcompany.supabase.co/rest/v1/openapi_breaking_changes");
    const customTableUrl = evalN8nExpr(supabaseDestNode.parameters.url, {
      $env: { SUPABASE_URL: "https://xyzcompany.supabase.co", SUPABASE_TABLE: "api_diff_events" },
    });
    assert.equal(customTableUrl, "https://xyzcompany.supabase.co/rest/v1/api_diff_events");

    const apiKeyHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "apikey");
    const authHdr = (supabaseDestNode.parameters.headerParameters?.parameters || []).find((p) => p.name === "Authorization");
    assert.ok(apiKeyHdr && String(apiKeyHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY"));
    assert.ok(authHdr && String(authHdr.value).includes("$env.SUPABASE_SERVICE_ROLE_KEY") && String(authHdr.value).includes("Bearer"));

    const row = JSON.parse(evalN8nExpr(bodyExpr, { $json: breaking }));
    assert.equal(row.source_url, "https://petstore3.swagger.io/api/v3/openapi.json");
    assert.equal(row.snapshot_key, "openapi-petstore-supabase-snapshot");
    assert.equal(row.spec_title, "Swagger Petstore");
    assert.equal(row.spec_version, "1.0.20");
    assert.equal(row.breaking_count, 1);
    assert.equal(row.non_breaking_count, 2);
    assert.equal(row.summary, "1 breaking change, 2 non-breaking changes");
    assert.ok(Array.isArray(row.breaking_changes) && row.breaking_changes.length === 1);
    assert.ok(typeof row.detected_at === "string" && row.detected_at.length > 0);
  } else {
    throw new Error(`No simulation case defined for ${fileName}`);
  }
}

const files = fs.readdirSync(__dirname).filter((f) => f.endsWith(".json")).sort();
assert.ok(files.length >= 8, `Expected >=8 n8n workflow JSON files, got ${files.length}`);

for (const fileName of files) {
  const fullPath = path.join(__dirname, fileName);
  const rawText = fs.readFileSync(fullPath, "utf8");
  const workflow = JSON.parse(rawText);
  validateWorkflowStructure(fileName, rawText, workflow);
  simulateWorkflow(fileName, workflow);
}

console.log(`N8N_WORKFLOWS_TEST_OK count=${files.length} sims=passed`);
