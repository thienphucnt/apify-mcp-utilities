import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compositePath = path.join(__dirname, "openapi-diff-composite", "action.yml");
const pricingDigestPath = path.join(__dirname, "saas-pricing-issue-digest.yml");
const readmePath = path.join(__dirname, "README.md");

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

function checkSafety(filePath, text) {
  assert.ok(text.length >= 200, `File too short: ${filePath}`);
  assert.ok(!secretPattern.test(text), `Secret or PII leak detected in ${filePath}`);
  assert.ok(!aiTellPattern.test(text), `AI-tell copy detected in ${filePath}`);
}

function validateCompositeAction() {
  assert.ok(fs.existsSync(compositePath), `Missing ${compositePath}`);
  const yml = fs.readFileSync(compositePath, "utf8");
  checkSafety(compositePath, yml);

  assert.ok(/using:\s*["']?composite["']?/i.test(yml), "action.yml must use composite runner");
  assert.ok(yml.includes("openapi-docs-diff-mcp"), "action.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256") || /default:\s*["']?256["']?/.test(yml), "action.yml must default to memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "action.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "action.yml must not pass token in query string");

  for (const requiredKey of ["inputs:", "outputs:", "runs:", "apify_token:", "spec_path:", "fail_on_breaking:"]) {
    assert.ok(yml.includes(requiredKey), `action.yml missing key ${requiredKey}`);
  }
}

function validateWorkflows() {
  const entries = fs.readdirSync(__dirname).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));
  assert.ok(entries.length >= 4, `Expected >=4 workflow files, got ${entries.length}`);

  for (const file of entries) {
    const full = path.join(__dirname, file);
    const content = fs.readFileSync(full, "utf8");
    checkSafety(full, content);
    assert.ok(/^name:/m.test(content), `Missing name: in ${file}`);
    assert.ok(/^on:/m.test(content), `Missing on: in ${file}`);
    assert.ok(/^jobs:/m.test(content), `Missing jobs: in ${file}`);
    assert.ok(content.includes("memory=256"), `Missing memory=256 in ${file}`);
    assert.ok(
      content.includes("Authorization: `Bearer") || content.includes("Authorization: Bearer"),
      `Missing Authorization: Bearer header auth in ${file}`
    );
    assert.ok(!content.includes("?token="), `Must not pass token in query string in ${file}`);
  }
  return entries.length;
}

function validatePricingIssueDigest() {
  assert.ok(fs.existsSync(pricingDigestPath), `Missing ${pricingDigestPath}`);
  const yml = fs.readFileSync(pricingDigestPath, "utf8");
  checkSafety(pricingDigestPath, yml);

  assert.ok(yml.includes("saas-pricing-changelog-monitor"), "saas-pricing-issue-digest.yml must target saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-issue-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "saas-pricing-issue-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-issue-digest.yml must not pass token in query string");
  assert.ok(/issues:\s*write/i.test(yml), "saas-pricing-issue-digest.yml must request issues: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-issue-digest.yml must support schedule and workflow_dispatch");
}

function validateReadme() {
  assert.ok(fs.existsSync(readmePath), `Missing ${readmePath}`);
  const readme = fs.readFileSync(readmePath, "utf8");
  checkSafety(readmePath, readme);
  assert.ok(readme.includes("openapi-diff-composite/action.yml"), "README.md must document openapi-diff-composite/action.yml");
  assert.ok(readme.includes("saas-pricing-issue-digest.yml"), "README.md must document saas-pricing-issue-digest.yml");
}

function validateDiffLogicOffline() {
  const parseResponse = (items, hasBaseline, failOnBreaking) => {
    const first = Array.isArray(items) ? items[0] : null;
    const summary = first && first.summary ? first.summary : {};
    const diff = first && first.diff ? first.diff : null;
    const hasBreaking = Boolean(hasBaseline && diff && diff.hasBreakingChanges);
    const shouldFail = hasBreaking && failOnBreaking !== "false";
    return {
      endpointCount: Number(summary.endpointCount ?? 0),
      breakingCount: diff ? Number(diff.breakingCount ?? 0) : 0,
      nonBreakingCount: diff ? Number(diff.nonBreakingCount ?? 0) : 0,
      hasBreaking,
      shouldFail,
    };
  };

  const breaking = parseResponse(
    [{ summary: { endpointCount: 12 }, diff: { hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 } }],
    true,
    "true"
  );
  assert.equal(breaking.hasBreaking, true);
  assert.equal(breaking.shouldFail, true);
  assert.equal(breaking.breakingCount, 2);

  const warnOnly = parseResponse(
    [{ summary: { endpointCount: 12 }, diff: { hasBreakingChanges: true, breakingCount: 2, nonBreakingCount: 1 } }],
    true,
    "false"
  );
  assert.equal(warnOnly.hasBreaking, true);
  assert.equal(warnOnly.shouldFail, false);

  const parseOnly = parseResponse(
    [{ summary: { endpointCount: 5 }, diff: null }],
    false,
    "true"
  );
  assert.equal(parseOnly.hasBreaking, false);
  assert.equal(parseOnly.shouldFail, false);
  assert.equal(parseOnly.endpointCount, 5);
}

function validatePricingDigestOffline() {
  const shouldUpsertIssue = (items, mode) => {
    const anyChanged = items.some((item) => Boolean(item && item.diff && item.diff.hasChanged));
    return mode === "always" || anyChanged;
  };

  assert.equal(shouldUpsertIssue([{ domain: "linear.app", diff: { hasChanged: false } }], "changes-only"), false);
  assert.equal(shouldUpsertIssue([{ domain: "linear.app", diff: { hasChanged: true } }], "changes-only"), true);
  assert.equal(shouldUpsertIssue([{ domain: "linear.app", diff: { hasChanged: false } }], "always"), true);
}

validateCompositeAction();
validatePricingIssueDigest();
const workflowCount = validateWorkflows();
validateReadme();
validateDiffLogicOffline();
validatePricingDigestOffline();

console.log(`ACTIONS_VALIDATOR_OK workflows=${workflowCount} composite=ok pricing_digest=ok offline_logic=ok`);
