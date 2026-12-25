import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compositePath = path.join(__dirname, "openapi-diff-composite", "action.yml");
const pricingDigestPath = path.join(__dirname, "saas-pricing-issue-digest.yml");
const pricingSlackPath = path.join(__dirname, "saas-pricing-slack-alert.yml");
const pricingTeamsPath = path.join(__dirname, "saas-pricing-teams-alert.yml");
const pricingDiscordPath = path.join(__dirname, "saas-pricing-discord-alert.yml");
const openapiSlackPath = path.join(__dirname, "openapi-breaking-change-slack.yml");
const openapiTeamsPath = path.join(__dirname, "openapi-breaking-change-teams.yml");
const slaDigestPath = path.join(__dirname, "status-page-sla-weekly-digest.yml");
const regulatoryDigestPath = path.join(__dirname, "regulatory-feed-weekly-digest.yml");
const shopifyDigestPath = path.join(__dirname, "shopify-catalog-weekly-digest.yml");
const releaseNotesPath = path.join(__dirname, "openapi-release-notes.yml");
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

function validatePricingSlackAlert() {
  assert.ok(fs.existsSync(pricingSlackPath), `Missing ${pricingSlackPath}`);
  const yml = fs.readFileSync(pricingSlackPath, "utf8");
  checkSafety(pricingSlackPath, yml);

  assert.ok(yml.includes("saas-pricing-changelog-monitor"), "saas-pricing-slack-alert.yml must target saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-slack-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-slack-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-slack-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-slack-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("SLACK_WEBHOOK_URL"), "saas-pricing-slack-alert.yml must support optional SLACK_WEBHOOK_URL");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-slack-alert.yml must support schedule and workflow_dispatch");
}

function validatePricingTeamsAlert() {
  assert.ok(fs.existsSync(pricingTeamsPath), `Missing ${pricingTeamsPath}`);
  const yml = fs.readFileSync(pricingTeamsPath, "utf8");
  checkSafety(pricingTeamsPath, yml);

  assert.ok(yml.includes("saas-pricing-changelog-monitor"), "saas-pricing-teams-alert.yml must target saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-teams-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-teams-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-teams-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-teams-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("TEAMS_WEBHOOK_URL"), "saas-pricing-teams-alert.yml must support optional TEAMS_WEBHOOK_URL");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-teams-alert.yml must support schedule and workflow_dispatch");
}

function validatePricingDiscordAlert() {
  assert.ok(fs.existsSync(pricingDiscordPath), `Missing ${pricingDiscordPath}`);
  const yml = fs.readFileSync(pricingDiscordPath, "utf8");
  checkSafety(pricingDiscordPath, yml);

  assert.ok(yml.includes("saas-pricing-changelog-monitor"), "saas-pricing-discord-alert.yml must target saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-discord-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-discord-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-discord-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-discord-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DISCORD_WEBHOOK_URL"), "saas-pricing-discord-alert.yml must support optional DISCORD_WEBHOOK_URL");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-discord-alert.yml must support schedule and workflow_dispatch");
}

function validateOpenapiSlackAlert() {
  assert.ok(fs.existsSync(openapiSlackPath), `Missing ${openapiSlackPath}`);
  const yml = fs.readFileSync(openapiSlackPath, "utf8");
  checkSafety(openapiSlackPath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-breaking-change-slack.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-slack.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "openapi-breaking-change-slack.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-slack.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-slack.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("SLACK_WEBHOOK_URL"), "openapi-breaking-change-slack.yml must support optional SLACK_WEBHOOK_URL");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-slack.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiTeamsAlert() {
  assert.ok(fs.existsSync(openapiTeamsPath), `Missing ${openapiTeamsPath}`);
  const yml = fs.readFileSync(openapiTeamsPath, "utf8");
  checkSafety(openapiTeamsPath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-breaking-change-teams.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-teams.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "openapi-breaking-change-teams.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-teams.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-teams.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("TEAMS_WEBHOOK_URL"), "openapi-breaking-change-teams.yml must support optional TEAMS_WEBHOOK_URL");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-teams.yml must support pull_request and workflow_dispatch");
}

function validateSlaWeeklyDigest() {
  assert.ok(fs.existsSync(slaDigestPath), `Missing ${slaDigestPath}`);
  const yml = fs.readFileSync(slaDigestPath, "utf8");
  checkSafety(slaDigestPath, yml);

  assert.ok(yml.includes("status-page-sla-monitor"), "status-page-sla-weekly-digest.yml must target status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-weekly-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "status-page-sla-weekly-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-weekly-digest.yml must not pass token in query string");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-weekly-digest.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryWeeklyDigest() {
  assert.ok(fs.existsSync(regulatoryDigestPath), `Missing ${regulatoryDigestPath}`);
  const yml = fs.readFileSync(regulatoryDigestPath, "utf8");
  checkSafety(regulatoryDigestPath, yml);

  assert.ok(yml.includes("regulatory-feed-structurer"), "regulatory-feed-weekly-digest.yml must target regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-weekly-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "regulatory-feed-weekly-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-weekly-digest.yml must not pass token in query string");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-weekly-digest.yml must support schedule and workflow_dispatch");
}

function validateShopifyWeeklyDigest() {
  assert.ok(fs.existsSync(shopifyDigestPath), `Missing ${shopifyDigestPath}`);
  const yml = fs.readFileSync(shopifyDigestPath, "utf8");
  checkSafety(shopifyDigestPath, yml);

  assert.ok(yml.includes("shopify-catalog-techstack-mcp"), "shopify-catalog-weekly-digest.yml must target shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-weekly-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "shopify-catalog-weekly-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-weekly-digest.yml must not pass token in query string");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-weekly-digest.yml must support schedule and workflow_dispatch");
}

function validateReleaseNotesWorkflow() {
  assert.ok(fs.existsSync(releaseNotesPath), `Missing ${releaseNotesPath}`);
  const yml = fs.readFileSync(releaseNotesPath, "utf8");
  checkSafety(releaseNotesPath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-release-notes.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-release-notes.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-release-notes.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-release-notes.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-release-notes.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/release:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-release-notes.yml must support release and workflow_dispatch");
}

function validateReadme() {
  assert.ok(fs.existsSync(readmePath), `Missing ${readmePath}`);
  const readme = fs.readFileSync(readmePath, "utf8");
  checkSafety(readmePath, readme);
  assert.ok(readme.includes("openapi-diff-composite/action.yml"), "README.md must document openapi-diff-composite/action.yml");
  assert.ok(readme.includes("saas-pricing-issue-digest.yml"), "README.md must document saas-pricing-issue-digest.yml");
  assert.ok(readme.includes("saas-pricing-slack-alert.yml"), "README.md must document saas-pricing-slack-alert.yml");
  assert.ok(readme.includes("saas-pricing-teams-alert.yml"), "README.md must document saas-pricing-teams-alert.yml");
  assert.ok(readme.includes("saas-pricing-discord-alert.yml"), "README.md must document saas-pricing-discord-alert.yml");
  assert.ok(readme.includes("openapi-breaking-change-slack.yml"), "README.md must document openapi-breaking-change-slack.yml");
  assert.ok(readme.includes("openapi-breaking-change-teams.yml"), "README.md must document openapi-breaking-change-teams.yml");
  assert.ok(readme.includes("status-page-sla-weekly-digest.yml"), "README.md must document status-page-sla-weekly-digest.yml");
  assert.ok(readme.includes("regulatory-feed-weekly-digest.yml"), "README.md must document regulatory-feed-weekly-digest.yml");
  assert.ok(readme.includes("shopify-catalog-weekly-digest.yml"), "README.md must document shopify-catalog-weekly-digest.yml");
  assert.ok(readme.includes("openapi-release-notes.yml"), "README.md must document openapi-release-notes.yml");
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

function validateRegulatoryDigestOffline() {
  const summarizeFeeds = (feeds, mode) => {
    let anyChanged = false;
    let newAlertCount = 0;
    for (const feed of feeds) {
      const changed = Boolean(feed && feed.diff && feed.diff.hasChanges);
      if (changed) anyChanged = true;
      const added = feed && feed.diff && Array.isArray(feed.diff.newAlerts) ? feed.diff.newAlerts.length : 0;
      newAlertCount += added;
    }
    return {
      anyChanged,
      newAlertCount,
      shouldNotify: mode === "always" || anyChanged,
    };
  };

  const steady = summarizeFeeds([{ source: "sec-edgar", diff: { hasChanges: false, newAlerts: [] } }], "changes-only");
  assert.equal(steady.anyChanged, false);
  assert.equal(steady.newAlertCount, 0);
  assert.equal(steady.shouldNotify, false);

  const updated = summarizeFeeds(
    [{ source: "federal-register", diff: { hasChanges: true, newAlerts: [{ id: "fr-1" }, { id: "fr-2" }] } }],
    "changes-only"
  );
  assert.equal(updated.anyChanged, true);
  assert.equal(updated.newAlertCount, 2);
  assert.equal(updated.shouldNotify, true);
}

function validateShopifyDigestOffline() {
  const summarizeCatalog = (records, mode) => {
    const summaries = records.filter((r) => r && r.recordType === "store-summary");
    const anyDiscounted = summaries.some((s) => typeof s.discountedCount === "number" && s.discountedCount > 0);
    return {
      storeCount: summaries.length,
      anyDiscounted,
      shouldNotify: mode === "always" || anyDiscounted,
    };
  };

  const fullPrice = summarizeCatalog([{ recordType: "store-summary", discountedCount: 0 }], "discounted-only");
  assert.equal(fullPrice.storeCount, 1);
  assert.equal(fullPrice.anyDiscounted, false);
  assert.equal(fullPrice.shouldNotify, false);

  const onSale = summarizeCatalog([{ recordType: "store-summary", discountedCount: 4 }], "discounted-only");
  assert.equal(onSale.storeCount, 1);
  assert.equal(onSale.anyDiscounted, true);
  assert.equal(onSale.shouldNotify, true);
}

function validateReleaseNotesOffline() {
  const formatChangelog = (first) => {
    const summary = first && first.summary ? first.summary : {};
    const diff = first && first.diff ? first.diff : null;
    const breaking = diff && Array.isArray(diff.breakingChanges) ? diff.breakingChanges : [];
    const nonBreaking = diff && Array.isArray(diff.nonBreakingChanges) ? diff.nonBreakingChanges : [];
    return {
      title: summary.title || "API",
      breakingCount: diff ? Number(diff.breakingCount ?? breaking.length) : 0,
      nonBreakingCount: diff ? Number(diff.nonBreakingCount ?? nonBreaking.length) : 0,
      hasChanges: breaking.length > 0 || nonBreaking.length > 0,
    };
  };

  const changed = formatChangelog({
    summary: { title: "Payments API", version: "2.0.0", totalEndpoints: 18 },
    diff: {
      baselineVersion: "1.9.0",
      currentVersion: "2.0.0",
      breakingCount: 1,
      nonBreakingCount: 2,
      breakingChanges: [{ type: "ENDPOINT_REMOVED", method: "DELETE", path: "/v1/charges/{id}", detail: "Removed" }],
      nonBreakingChanges: [
        { type: "ENDPOINT_ADDED", method: "POST", path: "/v2/refunds", detail: "Added" },
        { type: "VERSION_BUMPED", detail: "1.9.0 -> 2.0.0" },
      ],
    },
  });
  assert.equal(changed.title, "Payments API");
  assert.equal(changed.breakingCount, 1);
  assert.equal(changed.nonBreakingCount, 2);
  assert.equal(changed.hasChanges, true);

  const steady = formatChangelog({
    summary: { title: "Payments API", version: "2.0.0" },
    diff: { breakingCount: 0, nonBreakingCount: 0, breakingChanges: [], nonBreakingChanges: [] },
  });
  assert.equal(steady.hasChanges, false);
}

validateCompositeAction();
validatePricingIssueDigest();
validatePricingSlackAlert();
validatePricingTeamsAlert();
validatePricingDiscordAlert();
validateOpenapiSlackAlert();
validateOpenapiTeamsAlert();
validateSlaWeeklyDigest();
validateRegulatoryWeeklyDigest();
validateShopifyWeeklyDigest();
validateReleaseNotesWorkflow();
const workflowCount = validateWorkflows();
validateReadme();
validateDiffLogicOffline();
validatePricingDigestOffline();
validateRegulatoryDigestOffline();
validateShopifyDigestOffline();
validateReleaseNotesOffline();

console.log(`ACTIONS_VALIDATOR_OK workflows=${workflowCount} composite=ok pricing_digest=ok pricing_slack=ok pricing_teams=ok pricing_discord=ok openapi_slack=ok openapi_teams=ok sla_digest=ok regulatory_digest=ok shopify_digest=ok release_notes=ok offline_logic=ok`);
