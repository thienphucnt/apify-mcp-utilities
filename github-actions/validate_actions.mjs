import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compositePath = path.join(__dirname, "openapi-diff-composite", "action.yml");
const pricingDigestPath = path.join(__dirname, "saas-pricing-issue-digest.yml");
const pricingPrSummaryPath = path.join(__dirname, "saas-pricing-pr-summary.yml");
const pricingReleaseNotesPath = path.join(__dirname, "saas-pricing-release-notes.yml");
const pricingSlackPath = path.join(__dirname, "saas-pricing-slack-alert.yml");
const pricingTeamsPath = path.join(__dirname, "saas-pricing-teams-alert.yml");
const pricingDiscordPath = path.join(__dirname, "saas-pricing-discord-alert.yml");
const pricingPagerdutyPath = path.join(__dirname, "saas-pricing-pagerduty.yml");
const pricingDatadogPath = path.join(__dirname, "saas-pricing-datadog.yml");
const pricingOpsgeniePath = path.join(__dirname, "saas-pricing-opsgenie.yml");
const pricingGrafanaPath = path.join(__dirname, "saas-pricing-grafana.yml");
const pricingGchatPath = path.join(__dirname, "saas-pricing-gchat.yml");
const pricingTelegramPath = path.join(__dirname, "saas-pricing-telegram.yml");
const pricingResendPath = path.join(__dirname, "saas-pricing-resend.yml");
const pricingNtfyPath = path.join(__dirname, "saas-pricing-ntfy.yml");
const pricingMattermostPath = path.join(__dirname, "saas-pricing-mattermost.yml");
const pricingZulipPath = path.join(__dirname, "saas-pricing-zulip.yml");
const pricingRocketchatPath = path.join(__dirname, "saas-pricing-rocketchat.yml");
const pricingGitlabIssuePath = path.join(__dirname, "saas-pricing-gitlab-issue.yml");
const pricingMatrixPath = path.join(__dirname, "saas-pricing-matrix.yml");
const pricingAirtablePath = path.join(__dirname, "saas-pricing-airtable.yml");
const openapiSlackPath = path.join(__dirname, "openapi-breaking-change-slack.yml");
const openapiTeamsPath = path.join(__dirname, "openapi-breaking-change-teams.yml");
const openapiDiscordPath = path.join(__dirname, "openapi-breaking-change-discord.yml");
const openapiPagerdutyPath = path.join(__dirname, "openapi-breaking-change-pagerduty.yml");
const openapiDatadogPath = path.join(__dirname, "openapi-breaking-change-datadog.yml");
const openapiOpsgeniePath = path.join(__dirname, "openapi-breaking-change-opsgenie.yml");
const openapiGrafanaPath = path.join(__dirname, "openapi-breaking-change-grafana.yml");
const openapiGchatPath = path.join(__dirname, "openapi-breaking-change-gchat.yml");
const openapiTelegramPath = path.join(__dirname, "openapi-breaking-change-telegram.yml");
const openapiResendPath = path.join(__dirname, "openapi-breaking-change-resend.yml");
const openapiNtfyPath = path.join(__dirname, "openapi-breaking-change-ntfy.yml");
const openapiMattermostPath = path.join(__dirname, "openapi-breaking-change-mattermost.yml");
const openapiZulipPath = path.join(__dirname, "openapi-breaking-change-zulip.yml");
const openapiRocketchatPath = path.join(__dirname, "openapi-breaking-change-rocketchat.yml");
const openapiGitlabIssuePath = path.join(__dirname, "openapi-breaking-change-gitlab-issue.yml");
const openapiMatrixPath = path.join(__dirname, "openapi-breaking-change-matrix.yml");
const openapiAirtablePath = path.join(__dirname, "openapi-breaking-change-airtable.yml");
const openapiSupabasePath = path.join(__dirname, "openapi-breaking-change-supabase.yml");
const saasPricingSupabasePath = path.join(__dirname, "saas-pricing-supabase.yml");
const statusPageSlaSupabasePath = path.join(__dirname, "status-page-sla-supabase.yml");
const openapiIssuePath = path.join(__dirname, "openapi-breaking-change-issue.yml");
const openapiChangelogPrPath = path.join(__dirname, "openapi-changelog-pr-summary.yml");
const openapiSarifPath = path.join(__dirname, "openapi-breaking-change-sarif.yml");
const slaDigestPath = path.join(__dirname, "status-page-sla-weekly-digest.yml");
const slaPrSummaryPath = path.join(__dirname, "status-page-sla-pr-summary.yml");
const slaIssueDigestPath = path.join(__dirname, "status-page-sla-issue-digest.yml");
const slaTeamsPath = path.join(__dirname, "status-page-sla-teams-alert.yml");
const slaReleaseGatePath = path.join(__dirname, "status-page-sla-release-gate.yml");
const slaPagerdutyPath = path.join(__dirname, "status-page-sla-pagerduty.yml");
const slaDatadogPath = path.join(__dirname, "status-page-sla-datadog.yml");
const slaOpsgeniePath = path.join(__dirname, "status-page-sla-opsgenie.yml");
const slaGrafanaPath = path.join(__dirname, "status-page-sla-grafana.yml");
const slaGchatPath = path.join(__dirname, "status-page-sla-gchat.yml");
const slaTelegramPath = path.join(__dirname, "status-page-sla-telegram.yml");
const slaResendPath = path.join(__dirname, "status-page-sla-resend.yml");
const slaNtfyPath = path.join(__dirname, "status-page-sla-ntfy.yml");
const slaAirtablePath = path.join(__dirname, "status-page-sla-airtable.yml");
const slaSlackPath = path.join(__dirname, "status-page-sla-slack-alert.yml");
const slaDiscordPath = path.join(__dirname, "status-page-sla-discord-alert.yml");
const slaMattermostPath = path.join(__dirname, "status-page-sla-mattermost.yml");
const slaZulipPath = path.join(__dirname, "status-page-sla-zulip.yml");
const slaRocketchatPath = path.join(__dirname, "status-page-sla-rocketchat.yml");
const slaGitlabIssuePath = path.join(__dirname, "status-page-sla-gitlab-issue.yml");
const slaMatrixPath = path.join(__dirname, "status-page-sla-matrix.yml");
const regulatoryDigestPath = path.join(__dirname, "regulatory-feed-weekly-digest.yml");
const regulatoryPrSummaryPath = path.join(__dirname, "regulatory-feed-pr-summary.yml");
const regulatoryIssueDigestPath = path.join(__dirname, "regulatory-feed-issue-digest.yml");
const regulatoryDiscordPath = path.join(__dirname, "regulatory-feed-discord-alert.yml");
const regulatorySlackPath = path.join(__dirname, "regulatory-feed-slack-alert.yml");
const regulatoryTeamsPath = path.join(__dirname, "regulatory-feed-teams-alert.yml");
const regulatoryPagerdutyPath = path.join(__dirname, "regulatory-feed-pagerduty.yml");
const regulatoryDatadogPath = path.join(__dirname, "regulatory-feed-datadog.yml");
const regulatoryOpsgeniePath = path.join(__dirname, "regulatory-feed-opsgenie.yml");
const regulatoryGrafanaPath = path.join(__dirname, "regulatory-feed-grafana.yml");
const regulatoryGchatPath = path.join(__dirname, "regulatory-feed-gchat.yml");
const regulatoryTelegramPath = path.join(__dirname, "regulatory-feed-telegram.yml");
const regulatoryResendPath = path.join(__dirname, "regulatory-feed-resend.yml");
const regulatoryNtfyPath = path.join(__dirname, "regulatory-feed-ntfy.yml");
const regulatoryMattermostPath = path.join(__dirname, "regulatory-feed-mattermost.yml");
const regulatoryZulipPath = path.join(__dirname, "regulatory-feed-zulip.yml");
const regulatoryRocketchatPath = path.join(__dirname, "regulatory-feed-rocketchat.yml");
const regulatoryAirtablePath = path.join(__dirname, "regulatory-feed-airtable.yml");
const regulatoryGitlabIssuePath = path.join(__dirname, "regulatory-feed-gitlab-issue.yml");
const regulatoryComplianceGatePath = path.join(__dirname, "regulatory-feed-compliance-gate.yml");
const shopifyDigestPath = path.join(__dirname, "shopify-catalog-weekly-digest.yml");
const shopifyReleaseNotesPath = path.join(__dirname, "shopify-catalog-release-notes.yml");
const shopifyPrSummaryPath = path.join(__dirname, "shopify-catalog-pr-summary.yml");
const shopifyIssueDigestPath = path.join(__dirname, "shopify-catalog-issue-digest.yml");
const shopifySlackPath = path.join(__dirname, "shopify-catalog-slack-alert.yml");
const shopifyDiscordPath = path.join(__dirname, "shopify-catalog-discord-alert.yml");
const shopifyTeamsPath = path.join(__dirname, "shopify-catalog-teams-alert.yml");
const shopifyPagerdutyPath = path.join(__dirname, "shopify-catalog-pagerduty.yml");
const shopifyDatadogPath = path.join(__dirname, "shopify-catalog-datadog.yml");
const shopifyOpsgeniePath = path.join(__dirname, "shopify-catalog-opsgenie.yml");
const shopifyGrafanaPath = path.join(__dirname, "shopify-catalog-grafana.yml");
const shopifyGchatPath = path.join(__dirname, "shopify-catalog-gchat.yml");
const shopifyTelegramPath = path.join(__dirname, "shopify-catalog-telegram.yml");
const shopifyResendPath = path.join(__dirname, "shopify-catalog-resend.yml");
const shopifyNtfyPath = path.join(__dirname, "shopify-catalog-ntfy.yml");
const shopifyMattermostPath = path.join(__dirname, "shopify-catalog-mattermost.yml");
const shopifyZulipPath = path.join(__dirname, "shopify-catalog-zulip.yml");
const shopifyRocketchatPath = path.join(__dirname, "shopify-catalog-rocketchat.yml");
const shopifyAirtablePath = path.join(__dirname, "shopify-catalog-airtable.yml");
const shopifyGitlabIssuePath = path.join(__dirname, "shopify-catalog-gitlab-issue.yml");
const shopifyMatrixPath = path.join(__dirname, "shopify-catalog-matrix.yml");
const regulatoryMatrixPath = path.join(__dirname, "regulatory-feed-matrix.yml");
const releaseNotesPath = path.join(__dirname, "openapi-release-notes.yml");
const openapiMultiEnvPath = path.join(__dirname, "openapi-multi-env-diff.yml");
const pricingArchivePath = path.join(__dirname, "saas-pricing-json-archive-commit.yml");
const shopifyArchivePath = path.join(__dirname, "shopify-catalog-json-archive-commit.yml");
const slaArchivePath = path.join(__dirname, "status-page-sla-json-archive-commit.yml");
const regulatoryArchivePath = path.join(__dirname, "regulatory-feed-json-archive-commit.yml");
const openapiArchivePath = path.join(__dirname, "openapi-json-archive-commit.yml");
const readmePath = path.join(__dirname, "README.md");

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

function validateSaasPricingPrSummary() {
  assert.ok(fs.existsSync(pricingPrSummaryPath), `Missing ${pricingPrSummaryPath}`);
  const yml = fs.readFileSync(pricingPrSummaryPath, "utf8");
  checkSafety(pricingPrSummaryPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-pr-summary.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-pr-summary.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-pr-summary.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-pr-summary.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-pr-summary.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/pull-requests:\s*write/i.test(yml), "saas-pricing-pr-summary.yml must request pull-requests: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-pr-summary.yml must support pull_request and workflow_dispatch");
}

function validateSaasPricingReleaseNotes() {
  assert.ok(fs.existsSync(pricingReleaseNotesPath), `Missing ${pricingReleaseNotesPath}`);
  const yml = fs.readFileSync(pricingReleaseNotesPath, "utf8");
  checkSafety(pricingReleaseNotesPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-release-notes.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-release-notes.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-release-notes.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-release-notes.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-release-notes.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "saas-pricing-release-notes.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-release-notes.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaPrSummary() {
  assert.ok(fs.existsSync(slaPrSummaryPath), `Missing ${slaPrSummaryPath}`);
  const yml = fs.readFileSync(slaPrSummaryPath, "utf8");
  checkSafety(slaPrSummaryPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-pr-summary.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-pr-summary.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-pr-summary.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-pr-summary.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-pr-summary.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/pull-requests:\s*write/i.test(yml), "status-page-sla-pr-summary.yml must request pull-requests: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-pr-summary.yml must support pull_request and workflow_dispatch");
}

function validateShopifyCatalogPrSummary() {
  assert.ok(fs.existsSync(shopifyPrSummaryPath), `Missing ${shopifyPrSummaryPath}`);
  const yml = fs.readFileSync(shopifyPrSummaryPath, "utf8");
  checkSafety(shopifyPrSummaryPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-pr-summary.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-pr-summary.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-pr-summary.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-pr-summary.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-pr-summary.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/pull-requests:\s*write/i.test(yml), "shopify-catalog-pr-summary.yml must request pull-requests: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-pr-summary.yml must support pull_request and workflow_dispatch");
}

function validateShopifyCatalogReleaseNotes() {
  assert.ok(fs.existsSync(shopifyReleaseNotesPath), `Missing ${shopifyReleaseNotesPath}`);
  const yml = fs.readFileSync(shopifyReleaseNotesPath, "utf8");
  checkSafety(shopifyReleaseNotesPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-release-notes.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-release-notes.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-release-notes.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-release-notes.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-release-notes.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "shopify-catalog-release-notes.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-release-notes.yml must support schedule and workflow_dispatch");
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

function validateSaasPricingPagerdutyAlert() {
  assert.ok(fs.existsSync(pricingPagerdutyPath), `Missing ${pricingPagerdutyPath}`);
  const yml = fs.readFileSync(pricingPagerdutyPath, "utf8");
  checkSafety(pricingPagerdutyPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-pagerduty.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-pagerduty.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-pagerduty.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-pagerduty.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-pagerduty.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("PAGERDUTY_ROUTING_KEY"), "saas-pricing-pagerduty.yml must support optional PAGERDUTY_ROUTING_KEY");
  assert.ok(yml.includes("events.pagerduty.com/v2/enqueue"), "saas-pricing-pagerduty.yml must target PagerDuty Events API v2");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-pagerduty.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-pagerduty.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingDatadogEvent() {
  assert.ok(fs.existsSync(pricingDatadogPath), `Missing ${pricingDatadogPath}`);
  const yml = fs.readFileSync(pricingDatadogPath, "utf8");
  checkSafety(pricingDatadogPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-datadog.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-datadog.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-datadog.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-datadog.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-datadog.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DATADOG_API_KEY"), "saas-pricing-datadog.yml must support optional DATADOG_API_KEY");
  assert.ok(yml.includes("DD-API-KEY"), "saas-pricing-datadog.yml must send DD-API-KEY header");
  assert.ok(yml.includes("/api/v1/events"), "saas-pricing-datadog.yml must target Datadog Events API v1");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-datadog.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-datadog.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingOpsgenieAlert() {
  assert.ok(fs.existsSync(pricingOpsgeniePath), `Missing ${pricingOpsgeniePath}`);
  const yml = fs.readFileSync(pricingOpsgeniePath, "utf8");
  checkSafety(pricingOpsgeniePath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-opsgenie.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-opsgenie.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-opsgenie.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-opsgenie.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-opsgenie.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("OPSGENIE_API_KEY"), "saas-pricing-opsgenie.yml must support optional OPSGENIE_API_KEY");
  assert.ok(yml.includes("GenieKey"), "saas-pricing-opsgenie.yml must send Authorization: GenieKey header");
  assert.ok(yml.includes("api.opsgenie.com/v2/alerts"), "saas-pricing-opsgenie.yml must target Opsgenie Alerts API v2");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-opsgenie.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-opsgenie.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingGrafanaAnnotation() {
  assert.ok(fs.existsSync(pricingGrafanaPath), `Missing ${pricingGrafanaPath}`);
  const yml = fs.readFileSync(pricingGrafanaPath, "utf8");
  checkSafety(pricingGrafanaPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-grafana.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-grafana.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-grafana.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-grafana.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-grafana.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GRAFANA_URL"), "saas-pricing-grafana.yml must support optional GRAFANA_URL");
  assert.ok(yml.includes("GRAFANA_API_TOKEN"), "saas-pricing-grafana.yml must support optional GRAFANA_API_TOKEN");
  assert.ok(yml.includes("/api/annotations"), "saas-pricing-grafana.yml must target Grafana /api/annotations");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-grafana.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-grafana.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingGchatAlert() {
  assert.ok(fs.existsSync(pricingGchatPath), `Missing ${pricingGchatPath}`);
  const yml = fs.readFileSync(pricingGchatPath, "utf8");
  checkSafety(pricingGchatPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-gchat.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-gchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-gchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-gchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-gchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-gchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GOOGLE_CHAT_WEBHOOK_URL"), "saas-pricing-gchat.yml must support optional GOOGLE_CHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-gchat.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-gchat.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingTelegramAlert() {
  assert.ok(fs.existsSync(pricingTelegramPath), `Missing ${pricingTelegramPath}`);
  const yml = fs.readFileSync(pricingTelegramPath, "utf8");
  checkSafety(pricingTelegramPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-telegram.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-telegram.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-telegram.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-telegram.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-telegram.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-telegram.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("TELEGRAM_BOT_TOKEN"), "saas-pricing-telegram.yml must support optional TELEGRAM_BOT_TOKEN");
  assert.ok(yml.includes("TELEGRAM_CHAT_ID"), "saas-pricing-telegram.yml must support optional TELEGRAM_CHAT_ID");
  assert.ok(yml.includes("api.telegram.org/bot"), "saas-pricing-telegram.yml must target api.telegram.org/bot");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-telegram.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-telegram.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingResendAlert() {
  assert.ok(fs.existsSync(pricingResendPath), `Missing ${pricingResendPath}`);
  const yml = fs.readFileSync(pricingResendPath, "utf8");
  checkSafety(pricingResendPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-resend.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-resend.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-resend.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-resend.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-resend.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-resend.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("RESEND_API_KEY"), "saas-pricing-resend.yml must support optional RESEND_API_KEY");
  assert.ok(yml.includes("RESEND_TO_EMAIL"), "saas-pricing-resend.yml must support optional RESEND_TO_EMAIL");
  assert.ok(yml.includes("api.resend.com/emails"), "saas-pricing-resend.yml must target api.resend.com/emails");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-resend.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-resend.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingNtfyAlert() {
  assert.ok(fs.existsSync(pricingNtfyPath), `Missing ${pricingNtfyPath}`);
  const yml = fs.readFileSync(pricingNtfyPath, "utf8");
  checkSafety(pricingNtfyPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-ntfy.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-ntfy.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-ntfy.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-ntfy.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-ntfy.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-ntfy.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("NTFY_TOPIC"), "saas-pricing-ntfy.yml must support optional NTFY_TOPIC");
  assert.ok(yml.includes("NTFY_BASE_URL"), "saas-pricing-ntfy.yml must support optional NTFY_BASE_URL");
  assert.ok(yml.includes("NTFY_TOKEN"), "saas-pricing-ntfy.yml must support optional NTFY_TOKEN");
  assert.ok(yml.includes("ntfy.sh"), "saas-pricing-ntfy.yml must default to ntfy.sh");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-ntfy.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-ntfy.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingMattermostAlert() {
  assert.ok(fs.existsSync(pricingMattermostPath), `Missing ${pricingMattermostPath}`);
  const yml = fs.readFileSync(pricingMattermostPath, "utf8");
  checkSafety(pricingMattermostPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-mattermost.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-mattermost.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-mattermost.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-mattermost.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-mattermost.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-mattermost.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATTERMOST_WEBHOOK_URL"), "saas-pricing-mattermost.yml must support optional MATTERMOST_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-mattermost.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-mattermost.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingZulipAlert() {
  assert.ok(fs.existsSync(pricingZulipPath), `Missing ${pricingZulipPath}`);
  const yml = fs.readFileSync(pricingZulipPath, "utf8");
  checkSafety(pricingZulipPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-zulip.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-zulip.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-zulip.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-zulip.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-zulip.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-zulip.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ZULIP_WEBHOOK_URL"), "saas-pricing-zulip.yml must support optional ZULIP_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-zulip.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-zulip.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingRocketchatAlert() {
  assert.ok(fs.existsSync(pricingRocketchatPath), `Missing ${pricingRocketchatPath}`);
  const yml = fs.readFileSync(pricingRocketchatPath, "utf8");
  checkSafety(pricingRocketchatPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-rocketchat.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-rocketchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-rocketchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-rocketchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-rocketchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-rocketchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ROCKETCHAT_WEBHOOK_URL"), "saas-pricing-rocketchat.yml must support optional ROCKETCHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-rocketchat.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-rocketchat.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingGitlabIssueAlert() {
  assert.ok(fs.existsSync(pricingGitlabIssuePath), `Missing ${pricingGitlabIssuePath}`);
  const yml = fs.readFileSync(pricingGitlabIssuePath, "utf8");
  checkSafety(pricingGitlabIssuePath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-gitlab-issue.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-gitlab-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-gitlab-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-gitlab-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-gitlab-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-gitlab-issue.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GITLAB_PROJECT_ID"), "saas-pricing-gitlab-issue.yml must support GITLAB_PROJECT_ID");
  assert.ok(yml.includes("GITLAB_TOKEN"), "saas-pricing-gitlab-issue.yml must support GITLAB_TOKEN");
  assert.ok(yml.includes("/api/v4/projects/"), "saas-pricing-gitlab-issue.yml must target GitLab Issues API v4");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-gitlab-issue.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-gitlab-issue.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaGitlabIssueAlert() {
  assert.ok(fs.existsSync(slaGitlabIssuePath), `Missing ${slaGitlabIssuePath}`);
  const yml = fs.readFileSync(slaGitlabIssuePath, "utf8");
  checkSafety(slaGitlabIssuePath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-gitlab-issue.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-gitlab-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-gitlab-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-gitlab-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-gitlab-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-gitlab-issue.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GITLAB_PROJECT_ID"), "status-page-sla-gitlab-issue.yml must support GITLAB_PROJECT_ID");
  assert.ok(yml.includes("GITLAB_TOKEN"), "status-page-sla-gitlab-issue.yml must support GITLAB_TOKEN");
  assert.ok(yml.includes("/api/v4/projects/"), "status-page-sla-gitlab-issue.yml must target GitLab Issues API v4");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-gitlab-issue.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-gitlab-issue.yml must support schedule and workflow_dispatch");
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

function validateOpenapiDiscordAlert() {
  assert.ok(fs.existsSync(openapiDiscordPath), `Missing ${openapiDiscordPath}`);
  const yml = fs.readFileSync(openapiDiscordPath, "utf8");
  checkSafety(openapiDiscordPath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-breaking-change-discord.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-discord.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer") || yml.includes("\"Authorization\": `Bearer"), "openapi-breaking-change-discord.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-discord.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-discord.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DISCORD_WEBHOOK_URL"), "openapi-breaking-change-discord.yml must support optional DISCORD_WEBHOOK_URL");
  assert.ok(yml.includes("embeds:"), "openapi-breaking-change-discord.yml must format Discord embeds payload");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-discord.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiPagerdutyAlert() {
  assert.ok(fs.existsSync(openapiPagerdutyPath), `Missing ${openapiPagerdutyPath}`);
  const yml = fs.readFileSync(openapiPagerdutyPath, "utf8");
  checkSafety(openapiPagerdutyPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-pagerduty.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-pagerduty.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-pagerduty.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-pagerduty.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-pagerduty.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("PAGERDUTY_ROUTING_KEY"), "openapi-breaking-change-pagerduty.yml must support optional PAGERDUTY_ROUTING_KEY");
  assert.ok(yml.includes("events.pagerduty.com/v2/enqueue"), "openapi-breaking-change-pagerduty.yml must target PagerDuty Events API v2");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-pagerduty.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-pagerduty.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiDatadogEvent() {
  assert.ok(fs.existsSync(openapiDatadogPath), `Missing ${openapiDatadogPath}`);
  const yml = fs.readFileSync(openapiDatadogPath, "utf8");
  checkSafety(openapiDatadogPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-datadog.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-datadog.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-datadog.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-datadog.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-datadog.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DATADOG_API_KEY"), "openapi-breaking-change-datadog.yml must support optional DATADOG_API_KEY");
  assert.ok(yml.includes("DD-API-KEY"), "openapi-breaking-change-datadog.yml must send DD-API-KEY header");
  assert.ok(yml.includes("/api/v1/events"), "openapi-breaking-change-datadog.yml must target Datadog Events API v1");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-datadog.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-datadog.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiOpsgenieAlert() {
  assert.ok(fs.existsSync(openapiOpsgeniePath), `Missing ${openapiOpsgeniePath}`);
  const yml = fs.readFileSync(openapiOpsgeniePath, "utf8");
  checkSafety(openapiOpsgeniePath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-opsgenie.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-opsgenie.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-opsgenie.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-opsgenie.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-opsgenie.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("OPSGENIE_API_KEY"), "openapi-breaking-change-opsgenie.yml must support optional OPSGENIE_API_KEY");
  assert.ok(yml.includes("GenieKey"), "openapi-breaking-change-opsgenie.yml must send Authorization: GenieKey header");
  assert.ok(yml.includes("api.opsgenie.com/v2/alerts"), "openapi-breaking-change-opsgenie.yml must target Opsgenie Alerts API v2");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-opsgenie.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-opsgenie.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiGrafanaAnnotation() {
  assert.ok(fs.existsSync(openapiGrafanaPath), `Missing ${openapiGrafanaPath}`);
  const yml = fs.readFileSync(openapiGrafanaPath, "utf8");
  checkSafety(openapiGrafanaPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-grafana.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-grafana.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-grafana.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-grafana.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-grafana.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GRAFANA_URL"), "openapi-breaking-change-grafana.yml must support optional GRAFANA_URL");
  assert.ok(yml.includes("GRAFANA_API_TOKEN"), "openapi-breaking-change-grafana.yml must support optional GRAFANA_API_TOKEN");
  assert.ok(yml.includes("/api/annotations"), "openapi-breaking-change-grafana.yml must target Grafana /api/annotations");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-grafana.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-grafana.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiTelegramAlert() {
  assert.ok(fs.existsSync(openapiTelegramPath), `Missing ${openapiTelegramPath}`);
  const yml = fs.readFileSync(openapiTelegramPath, "utf8");
  checkSafety(openapiTelegramPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-telegram.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-telegram.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-telegram.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-telegram.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-telegram.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-telegram.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("TELEGRAM_BOT_TOKEN"), "openapi-breaking-change-telegram.yml must support optional TELEGRAM_BOT_TOKEN");
  assert.ok(yml.includes("TELEGRAM_CHAT_ID"), "openapi-breaking-change-telegram.yml must support optional TELEGRAM_CHAT_ID");
  assert.ok(yml.includes("api.telegram.org/bot"), "openapi-breaking-change-telegram.yml must target api.telegram.org/bot");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-telegram.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-telegram.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiResendAlert() {
  assert.ok(fs.existsSync(openapiResendPath), `Missing ${openapiResendPath}`);
  const yml = fs.readFileSync(openapiResendPath, "utf8");
  checkSafety(openapiResendPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-resend.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-resend.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-resend.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-resend.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-resend.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-resend.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("RESEND_API_KEY"), "openapi-breaking-change-resend.yml must support optional RESEND_API_KEY");
  assert.ok(yml.includes("RESEND_TO_EMAIL"), "openapi-breaking-change-resend.yml must support optional RESEND_TO_EMAIL");
  assert.ok(yml.includes("api.resend.com/emails"), "openapi-breaking-change-resend.yml must target api.resend.com/emails");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-resend.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-resend.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiNtfyAlert() {
  assert.ok(fs.existsSync(openapiNtfyPath), `Missing ${openapiNtfyPath}`);
  const yml = fs.readFileSync(openapiNtfyPath, "utf8");
  checkSafety(openapiNtfyPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-ntfy.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-ntfy.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-ntfy.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-ntfy.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-ntfy.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-ntfy.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("NTFY_TOPIC"), "openapi-breaking-change-ntfy.yml must support optional NTFY_TOPIC");
  assert.ok(yml.includes("NTFY_BASE_URL"), "openapi-breaking-change-ntfy.yml must support optional NTFY_BASE_URL");
  assert.ok(yml.includes("NTFY_TOKEN"), "openapi-breaking-change-ntfy.yml must support optional NTFY_TOKEN");
  assert.ok(yml.includes("ntfy.sh"), "openapi-breaking-change-ntfy.yml must default to ntfy.sh");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-ntfy.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-ntfy.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiMattermostAlert() {
  assert.ok(fs.existsSync(openapiMattermostPath), `Missing ${openapiMattermostPath}`);
  const yml = fs.readFileSync(openapiMattermostPath, "utf8");
  checkSafety(openapiMattermostPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-mattermost.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-mattermost.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-mattermost.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-mattermost.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-mattermost.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-mattermost.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATTERMOST_WEBHOOK_URL"), "openapi-breaking-change-mattermost.yml must support optional MATTERMOST_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-mattermost.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-mattermost.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiZulipAlert() {
  assert.ok(fs.existsSync(openapiZulipPath), `Missing ${openapiZulipPath}`);
  const yml = fs.readFileSync(openapiZulipPath, "utf8");
  checkSafety(openapiZulipPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-zulip.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-zulip.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-zulip.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-zulip.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-zulip.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-zulip.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ZULIP_WEBHOOK_URL"), "openapi-breaking-change-zulip.yml must support optional ZULIP_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-zulip.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-zulip.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiRocketchatAlert() {
  assert.ok(fs.existsSync(openapiRocketchatPath), `Missing ${openapiRocketchatPath}`);
  const yml = fs.readFileSync(openapiRocketchatPath, "utf8");
  checkSafety(openapiRocketchatPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-rocketchat.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-rocketchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-rocketchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-rocketchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-rocketchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-rocketchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ROCKETCHAT_WEBHOOK_URL"), "openapi-breaking-change-rocketchat.yml must support optional ROCKETCHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-rocketchat.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-rocketchat.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiGitlabIssueAlert() {
  assert.ok(fs.existsSync(openapiGitlabIssuePath), `Missing ${openapiGitlabIssuePath}`);
  const yml = fs.readFileSync(openapiGitlabIssuePath, "utf8");
  checkSafety(openapiGitlabIssuePath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-gitlab-issue.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-gitlab-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-gitlab-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-gitlab-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-gitlab-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-gitlab-issue.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GITLAB_PROJECT_ID"), "openapi-breaking-change-gitlab-issue.yml must support GITLAB_PROJECT_ID");
  assert.ok(yml.includes("GITLAB_TOKEN"), "openapi-breaking-change-gitlab-issue.yml must support GITLAB_TOKEN");
  assert.ok(yml.includes("/api/v4/projects/"), "openapi-breaking-change-gitlab-issue.yml must target GitLab Issues API v4");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-gitlab-issue.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-gitlab-issue.yml must support pull_request and workflow_dispatch");
}

function validateOpenApiMatrixAlert() {
  assert.ok(fs.existsSync(openapiMatrixPath), `Missing ${openapiMatrixPath}`);
  const yml = fs.readFileSync(openapiMatrixPath, "utf8");
  checkSafety(openapiMatrixPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-matrix.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-matrix.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-matrix.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-matrix.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-matrix.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-matrix.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATRIX_HOMESERVER_URL"), "openapi-breaking-change-matrix.yml must support MATRIX_HOMESERVER_URL");
  assert.ok(yml.includes("MATRIX_ROOM_ID"), "openapi-breaking-change-matrix.yml must support MATRIX_ROOM_ID");
  assert.ok(yml.includes("MATRIX_ACCESS_TOKEN"), "openapi-breaking-change-matrix.yml must support MATRIX_ACCESS_TOKEN");
  assert.ok(yml.includes("/_matrix/client/v3/rooms/"), "openapi-breaking-change-matrix.yml must target Matrix Client-Server API v3");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-matrix.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-matrix.yml must support pull_request and workflow_dispatch");
}

function validateSaasPricingMatrixAlert() {
  assert.ok(fs.existsSync(pricingMatrixPath), `Missing ${pricingMatrixPath}`);
  const yml = fs.readFileSync(pricingMatrixPath, "utf8");
  checkSafety(pricingMatrixPath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-matrix.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-matrix.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-matrix.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-matrix.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-matrix.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-matrix.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATRIX_HOMESERVER_URL"), "saas-pricing-matrix.yml must support MATRIX_HOMESERVER_URL");
  assert.ok(yml.includes("MATRIX_ROOM_ID"), "saas-pricing-matrix.yml must support MATRIX_ROOM_ID");
  assert.ok(yml.includes("MATRIX_ACCESS_TOKEN"), "saas-pricing-matrix.yml must support MATRIX_ACCESS_TOKEN");
  assert.ok(yml.includes("/_matrix/client/v3/rooms/"), "saas-pricing-matrix.yml must target Matrix Client-Server API v3");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-matrix.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-matrix.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaMatrixAlert() {
  assert.ok(fs.existsSync(slaMatrixPath), `Missing ${slaMatrixPath}`);
  const yml = fs.readFileSync(slaMatrixPath, "utf8");
  checkSafety(slaMatrixPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-matrix.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-matrix.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-matrix.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-matrix.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-matrix.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-matrix.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATRIX_HOMESERVER_URL"), "status-page-sla-matrix.yml must support MATRIX_HOMESERVER_URL");
  assert.ok(yml.includes("MATRIX_ROOM_ID"), "status-page-sla-matrix.yml must support MATRIX_ROOM_ID");
  assert.ok(yml.includes("MATRIX_ACCESS_TOKEN"), "status-page-sla-matrix.yml must support MATRIX_ACCESS_TOKEN");
  assert.ok(yml.includes("/_matrix/client/v3/rooms/"), "status-page-sla-matrix.yml must target Matrix Client-Server API v3");
  assert.ok(yml.includes("fail_on_incidents"), "status-page-sla-matrix.yml must support fail_on_incidents gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-matrix.yml must support schedule and workflow_dispatch");
}

function validateOpenApiGchatAlert() {
  assert.ok(fs.existsSync(openapiGchatPath), `Missing ${openapiGchatPath}`);
  const yml = fs.readFileSync(openapiGchatPath, "utf8");
  checkSafety(openapiGchatPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-gchat.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-gchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-gchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-gchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-gchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-gchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GOOGLE_CHAT_WEBHOOK_URL"), "openapi-breaking-change-gchat.yml must support optional GOOGLE_CHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-gchat.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-gchat.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiAirtableSync() {
  assert.ok(fs.existsSync(openapiAirtablePath), `Missing ${openapiAirtablePath}`);
  const yml = fs.readFileSync(openapiAirtablePath, "utf8");
  checkSafety(openapiAirtablePath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-airtable.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-airtable.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-airtable.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-airtable.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-airtable.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("AIRTABLE_TOKEN"), "openapi-breaking-change-airtable.yml must support optional AIRTABLE_TOKEN");
  assert.ok(yml.includes("AIRTABLE_BASE_ID"), "openapi-breaking-change-airtable.yml must support optional AIRTABLE_BASE_ID");
  assert.ok(yml.includes("api.airtable.com/v0"), "openapi-breaking-change-airtable.yml must target Airtable REST API v0");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-airtable.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-airtable.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiIssueAlert() {
  assert.ok(fs.existsSync(openapiIssuePath), `Missing ${openapiIssuePath}`);
  const yml = fs.readFileSync(openapiIssuePath, "utf8");
  checkSafety(openapiIssuePath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-breaking-change-issue.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/issues:\s*write/i.test(yml), "openapi-breaking-change-issue.yml must request issues: write permission");
  assert.ok(/push:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-issue.yml must support push and workflow_dispatch");
}

function validateOpenapiChangelogPrSummary() {
  assert.ok(fs.existsSync(openapiChangelogPrPath), `Missing ${openapiChangelogPrPath}`);
  const yml = fs.readFileSync(openapiChangelogPrPath, "utf8");
  checkSafety(openapiChangelogPrPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-changelog-pr-summary.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-changelog-pr-summary.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-changelog-pr-summary.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-changelog-pr-summary.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-changelog-pr-summary.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/pull-requests:\s*write/i.test(yml), "openapi-changelog-pr-summary.yml must request pull-requests: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-changelog-pr-summary.yml must support pull_request and workflow_dispatch");
}

function validateOpenapiSarif() {
  assert.ok(fs.existsSync(openapiSarifPath), `Missing ${openapiSarifPath}`);
  const yml = fs.readFileSync(openapiSarifPath, "utf8");
  checkSafety(openapiSarifPath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-sarif.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-sarif.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-sarif.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-sarif.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-sarif.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("upload-sarif"), "openapi-breaking-change-sarif.yml must use upload-sarif");
  assert.ok(yml.includes("sarif-2.1.0"), "openapi-breaking-change-sarif.yml must generate SARIF 2.1.0");
  assert.ok(/security-events:\s*write/i.test(yml), "openapi-breaking-change-sarif.yml must request security-events: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-sarif.yml must support pull_request and workflow_dispatch");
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

function validateSlaTeamsAlert() {
  assert.ok(fs.existsSync(slaTeamsPath), `Missing ${slaTeamsPath}`);
  const yml = fs.readFileSync(slaTeamsPath, "utf8");
  checkSafety(slaTeamsPath, yml);

  assert.ok(yml.includes("status-page-sla-monitor"), "status-page-sla-teams-alert.yml must target status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-teams-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-teams-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-teams-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-teams-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("TEAMS_WEBHOOK_URL"), "status-page-sla-teams-alert.yml must support optional TEAMS_WEBHOOK_URL");
  assert.ok(yml.includes("MessageCard"), "status-page-sla-teams-alert.yml must format Teams MessageCard payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-teams-alert.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaReleaseGate() {
  assert.ok(fs.existsSync(slaReleaseGatePath), `Missing ${slaReleaseGatePath}`);
  const yml = fs.readFileSync(slaReleaseGatePath, "utf8");
  checkSafety(slaReleaseGatePath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-release-gate.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-release-gate.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-release-gate.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-release-gate.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-release-gate.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-release-gate.yml must expose fail_on_degraded input");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-release-gate.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaPagerdutyAlert() {
  assert.ok(fs.existsSync(slaPagerdutyPath), `Missing ${slaPagerdutyPath}`);
  const yml = fs.readFileSync(slaPagerdutyPath, "utf8");
  checkSafety(slaPagerdutyPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-pagerduty.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-pagerduty.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-pagerduty.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-pagerduty.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-pagerduty.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("PAGERDUTY_ROUTING_KEY"), "status-page-sla-pagerduty.yml must support optional PAGERDUTY_ROUTING_KEY");
  assert.ok(yml.includes("events.pagerduty.com/v2/enqueue"), "status-page-sla-pagerduty.yml must target PagerDuty Events API v2");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-pagerduty.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-pagerduty.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaDatadogEvent() {
  assert.ok(fs.existsSync(slaDatadogPath), `Missing ${slaDatadogPath}`);
  const yml = fs.readFileSync(slaDatadogPath, "utf8");
  checkSafety(slaDatadogPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-datadog.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-datadog.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-datadog.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-datadog.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-datadog.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DATADOG_API_KEY"), "status-page-sla-datadog.yml must support optional DATADOG_API_KEY");
  assert.ok(yml.includes("DD-API-KEY"), "status-page-sla-datadog.yml must send DD-API-KEY header");
  assert.ok(yml.includes("/api/v1/events"), "status-page-sla-datadog.yml must target Datadog Events API v1");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-datadog.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-datadog.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaOpsgenieAlert() {
  assert.ok(fs.existsSync(slaOpsgeniePath), `Missing ${slaOpsgeniePath}`);
  const yml = fs.readFileSync(slaOpsgeniePath, "utf8");
  checkSafety(slaOpsgeniePath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-opsgenie.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-opsgenie.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-opsgenie.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-opsgenie.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-opsgenie.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("OPSGENIE_API_KEY"), "status-page-sla-opsgenie.yml must support optional OPSGENIE_API_KEY");
  assert.ok(yml.includes("GenieKey"), "status-page-sla-opsgenie.yml must send Authorization: GenieKey header");
  assert.ok(yml.includes("api.opsgenie.com/v2/alerts"), "status-page-sla-opsgenie.yml must target Opsgenie Alerts API v2");
  assert.ok(yml.includes("fail_on_incidents"), "status-page-sla-opsgenie.yml must support fail_on_incidents gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-opsgenie.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaGrafanaAnnotation() {
  assert.ok(fs.existsSync(slaGrafanaPath), `Missing ${slaGrafanaPath}`);
  const yml = fs.readFileSync(slaGrafanaPath, "utf8");
  checkSafety(slaGrafanaPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-grafana.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-grafana.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-grafana.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-grafana.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-grafana.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GRAFANA_URL"), "status-page-sla-grafana.yml must support optional GRAFANA_URL");
  assert.ok(yml.includes("GRAFANA_API_TOKEN"), "status-page-sla-grafana.yml must support optional GRAFANA_API_TOKEN");
  assert.ok(yml.includes("/api/annotations"), "status-page-sla-grafana.yml must target Grafana /api/annotations");
  assert.ok(yml.includes("fail_on_incidents"), "status-page-sla-grafana.yml must support fail_on_incidents gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-grafana.yml must support schedule and workflow_dispatch");
}

function validateSlaSlackAlert() {
  assert.ok(fs.existsSync(slaSlackPath), `Missing ${slaSlackPath}`);
  const yml = fs.readFileSync(slaSlackPath, "utf8");
  checkSafety(slaSlackPath, yml);

  assert.ok(yml.includes("status-page-sla-monitor"), "status-page-sla-slack-alert.yml must target status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-slack-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-slack-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-slack-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-slack-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("SLACK_WEBHOOK_URL"), "status-page-sla-slack-alert.yml must support optional SLACK_WEBHOOK_URL");
  assert.ok(yml.includes("blocks:"), "status-page-sla-slack-alert.yml must format Slack Block Kit payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-slack-alert.yml must support schedule and workflow_dispatch");
}

function validateSlaDiscordAlert() {
  assert.ok(fs.existsSync(slaDiscordPath), `Missing ${slaDiscordPath}`);
  const yml = fs.readFileSync(slaDiscordPath, "utf8");
  checkSafety(slaDiscordPath, yml);

  assert.ok(yml.includes("status-page-sla-monitor"), "status-page-sla-discord-alert.yml must target status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-discord-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-discord-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-discord-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-discord-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DISCORD_WEBHOOK_URL"), "status-page-sla-discord-alert.yml must support optional DISCORD_WEBHOOK_URL");
  assert.ok(yml.includes("embeds:"), "status-page-sla-discord-alert.yml must format Discord embeds payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-discord-alert.yml must support schedule and workflow_dispatch");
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

function validateRegulatoryDiscordAlert() {
  assert.ok(fs.existsSync(regulatoryDiscordPath), `Missing ${regulatoryDiscordPath}`);
  const yml = fs.readFileSync(regulatoryDiscordPath, "utf8");
  checkSafety(regulatoryDiscordPath, yml);

  assert.ok(yml.includes("regulatory-feed-structurer"), "regulatory-feed-discord-alert.yml must target regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-discord-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-discord-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-discord-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-discord-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DISCORD_WEBHOOK_URL"), "regulatory-feed-discord-alert.yml must support optional DISCORD_WEBHOOK_URL");
  assert.ok(yml.includes("embeds:"), "regulatory-feed-discord-alert.yml must format Discord embeds payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-discord-alert.yml must support schedule and workflow_dispatch");
}

function validateRegulatorySlackAlert() {
  assert.ok(fs.existsSync(regulatorySlackPath), `Missing ${regulatorySlackPath}`);
  const yml = fs.readFileSync(regulatorySlackPath, "utf8");
  checkSafety(regulatorySlackPath, yml);

  assert.ok(yml.includes("regulatory-feed-structurer"), "regulatory-feed-slack-alert.yml must target regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-slack-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-slack-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-slack-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-slack-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("SLACK_WEBHOOK_URL"), "regulatory-feed-slack-alert.yml must support optional SLACK_WEBHOOK_URL");
  assert.ok(yml.includes("blocks:"), "regulatory-feed-slack-alert.yml must format Slack Block Kit payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-slack-alert.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryTeamsAlert() {
  assert.ok(fs.existsSync(regulatoryTeamsPath), `Missing ${regulatoryTeamsPath}`);
  const yml = fs.readFileSync(regulatoryTeamsPath, "utf8");
  checkSafety(regulatoryTeamsPath, yml);

  assert.ok(yml.includes("regulatory-feed-structurer"), "regulatory-feed-teams-alert.yml must target regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-teams-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-teams-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-teams-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-teams-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("TEAMS_WEBHOOK_URL"), "regulatory-feed-teams-alert.yml must support optional TEAMS_WEBHOOK_URL");
  assert.ok(yml.includes("MessageCard"), "regulatory-feed-teams-alert.yml must format Teams MessageCard payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-teams-alert.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryPagerdutyAlert() {
  assert.ok(fs.existsSync(regulatoryPagerdutyPath), `Missing ${regulatoryPagerdutyPath}`);
  const yml = fs.readFileSync(regulatoryPagerdutyPath, "utf8");
  checkSafety(regulatoryPagerdutyPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-pagerduty.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-pagerduty.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-pagerduty.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-pagerduty.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-pagerduty.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-pagerduty.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("PAGERDUTY_ROUTING_KEY"), "regulatory-feed-pagerduty.yml must support optional PAGERDUTY_ROUTING_KEY");
  assert.ok(yml.includes("events.pagerduty.com/v2/enqueue"), "regulatory-feed-pagerduty.yml must target PagerDuty Events API v2");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-pagerduty.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-pagerduty.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryDatadogEvent() {
  assert.ok(fs.existsSync(regulatoryDatadogPath), `Missing ${regulatoryDatadogPath}`);
  const yml = fs.readFileSync(regulatoryDatadogPath, "utf8");
  checkSafety(regulatoryDatadogPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-datadog.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-datadog.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-datadog.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-datadog.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-datadog.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-datadog.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("DATADOG_API_KEY"), "regulatory-feed-datadog.yml must support optional DATADOG_API_KEY");
  assert.ok(yml.includes("DD-API-KEY"), "regulatory-feed-datadog.yml must send DD-API-KEY header");
  assert.ok(yml.includes("/api/v1/events"), "regulatory-feed-datadog.yml must target Datadog Events API v1");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-datadog.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-datadog.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedOpsgenieAlert() {
  assert.ok(fs.existsSync(regulatoryOpsgeniePath), `Missing ${regulatoryOpsgeniePath}`);
  const yml = fs.readFileSync(regulatoryOpsgeniePath, "utf8");
  checkSafety(regulatoryOpsgeniePath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-opsgenie.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-opsgenie.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-opsgenie.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-opsgenie.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-opsgenie.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-opsgenie.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("OPSGENIE_API_KEY"), "regulatory-feed-opsgenie.yml must support optional OPSGENIE_API_KEY");
  assert.ok(yml.includes("GenieKey"), "regulatory-feed-opsgenie.yml must send Authorization: GenieKey header");
  assert.ok(yml.includes("api.opsgenie.com/v2/alerts"), "regulatory-feed-opsgenie.yml must target Opsgenie Alerts API v2");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-opsgenie.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-opsgenie.yml must support schedule and workflow_dispatch");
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

function validateShopifySlackAlert() {
  assert.ok(fs.existsSync(shopifySlackPath), `Missing ${shopifySlackPath}`);
  const yml = fs.readFileSync(shopifySlackPath, "utf8");
  checkSafety(shopifySlackPath, yml);

  assert.ok(yml.includes("shopify-catalog-techstack-mcp"), "shopify-catalog-slack-alert.yml must target shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-slack-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-slack-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-slack-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-slack-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("SLACK_WEBHOOK_URL"), "shopify-catalog-slack-alert.yml must support optional SLACK_WEBHOOK_URL");
  assert.ok(yml.includes("blocks:"), "shopify-catalog-slack-alert.yml must format Slack Block Kit payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-slack-alert.yml must support schedule and workflow_dispatch");
}

function validateShopifyDiscordAlert() {
  assert.ok(fs.existsSync(shopifyDiscordPath), `Missing ${shopifyDiscordPath}`);
  const yml = fs.readFileSync(shopifyDiscordPath, "utf8");
  checkSafety(shopifyDiscordPath, yml);

  assert.ok(yml.includes("shopify-catalog-techstack-mcp"), "shopify-catalog-discord-alert.yml must target shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-discord-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-discord-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-discord-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-discord-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("DISCORD_WEBHOOK_URL"), "shopify-catalog-discord-alert.yml must support optional DISCORD_WEBHOOK_URL");
  assert.ok(yml.includes("embeds:"), "shopify-catalog-discord-alert.yml must format Discord embeds payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-discord-alert.yml must support schedule and workflow_dispatch");
}

function validateShopifyTeamsAlert() {
  assert.ok(fs.existsSync(shopifyTeamsPath), `Missing ${shopifyTeamsPath}`);
  const yml = fs.readFileSync(shopifyTeamsPath, "utf8");
  checkSafety(shopifyTeamsPath, yml);

  assert.ok(yml.includes("shopify-catalog-techstack-mcp"), "shopify-catalog-teams-alert.yml must target shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-teams-alert.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-teams-alert.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-teams-alert.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-teams-alert.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("TEAMS_WEBHOOK_URL"), "shopify-catalog-teams-alert.yml must support optional TEAMS_WEBHOOK_URL");
  assert.ok(yml.includes("MessageCard"), "shopify-catalog-teams-alert.yml must format Teams MessageCard payload");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-teams-alert.yml must support schedule and workflow_dispatch");
}

function validateShopifyPagerdutyAlert() {
  assert.ok(fs.existsSync(shopifyPagerdutyPath), `Missing ${shopifyPagerdutyPath}`);
  const yml = fs.readFileSync(shopifyPagerdutyPath, "utf8");
  checkSafety(shopifyPagerdutyPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-pagerduty.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-pagerduty.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-pagerduty.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-pagerduty.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-pagerduty.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-pagerduty.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("PAGERDUTY_ROUTING_KEY"), "shopify-catalog-pagerduty.yml must support optional PAGERDUTY_ROUTING_KEY");
  assert.ok(yml.includes("events.pagerduty.com/v2/enqueue"), "shopify-catalog-pagerduty.yml must target PagerDuty Events API v2");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-pagerduty.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-pagerduty.yml must support schedule and workflow_dispatch");
}

function validateShopifyDatadogEvent() {
  assert.ok(fs.existsSync(shopifyDatadogPath), `Missing ${shopifyDatadogPath}`);
  const yml = fs.readFileSync(shopifyDatadogPath, "utf8");
  checkSafety(shopifyDatadogPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-datadog.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-datadog.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-datadog.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-datadog.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-datadog.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-datadog.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("DATADOG_API_KEY"), "shopify-catalog-datadog.yml must support optional DATADOG_API_KEY");
  assert.ok(yml.includes("DD-API-KEY"), "shopify-catalog-datadog.yml must send DD-API-KEY header");
  assert.ok(yml.includes("/api/v1/events"), "shopify-catalog-datadog.yml must target Datadog Events API v1");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-datadog.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-datadog.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogOpsgenieAlert() {
  assert.ok(fs.existsSync(shopifyOpsgeniePath), `Missing ${shopifyOpsgeniePath}`);
  const yml = fs.readFileSync(shopifyOpsgeniePath, "utf8");
  checkSafety(shopifyOpsgeniePath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-opsgenie.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-opsgenie.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-opsgenie.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-opsgenie.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-opsgenie.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-opsgenie.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("OPSGENIE_API_KEY"), "shopify-catalog-opsgenie.yml must support optional OPSGENIE_API_KEY");
  assert.ok(yml.includes("GenieKey"), "shopify-catalog-opsgenie.yml must send Authorization: GenieKey header");
  assert.ok(yml.includes("api.opsgenie.com/v2/alerts"), "shopify-catalog-opsgenie.yml must target Opsgenie Alerts API v2");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-opsgenie.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-opsgenie.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogGrafanaAnnotation() {
  assert.ok(fs.existsSync(shopifyGrafanaPath), `Missing ${shopifyGrafanaPath}`);
  const yml = fs.readFileSync(shopifyGrafanaPath, "utf8");
  checkSafety(shopifyGrafanaPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-grafana.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-grafana.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-grafana.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-grafana.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-grafana.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-grafana.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GRAFANA_URL"), "shopify-catalog-grafana.yml must support optional GRAFANA_URL");
  assert.ok(yml.includes("GRAFANA_API_TOKEN"), "shopify-catalog-grafana.yml must support optional GRAFANA_API_TOKEN");
  assert.ok(yml.includes("/api/annotations"), "shopify-catalog-grafana.yml must target Grafana /api/annotations");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-grafana.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-grafana.yml must support schedule and workflow_dispatch");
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

function validateOpenapiMultiEnvDiff() {
  assert.ok(fs.existsSync(openapiMultiEnvPath), `Missing ${openapiMultiEnvPath}`);
  const yml = fs.readFileSync(openapiMultiEnvPath, "utf8");
  checkSafety(openapiMultiEnvPath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-multi-env-diff.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-multi-env-diff.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-multi-env-diff.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-multi-env-diff.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-multi-env-diff.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-multi-env-diff.yml must expose fail_on_breaking guard");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-multi-env-diff.yml must support schedule and workflow_dispatch");
}

function validateSaasPricingAirtableSync() {
  assert.ok(fs.existsSync(pricingAirtablePath), `Missing ${pricingAirtablePath}`);
  const yml = fs.readFileSync(pricingAirtablePath, "utf8");
  checkSafety(pricingAirtablePath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-airtable.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-airtable.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-airtable.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-airtable.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-airtable.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("AIRTABLE_TOKEN"), "saas-pricing-airtable.yml must support optional AIRTABLE_TOKEN");
  assert.ok(yml.includes("AIRTABLE_BASE_ID"), "saas-pricing-airtable.yml must support optional AIRTABLE_BASE_ID");
  assert.ok(yml.includes("api.airtable.com/v0"), "saas-pricing-airtable.yml must target Airtable REST API v0");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-airtable.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-airtable.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaGchatAlert() {
  assert.ok(fs.existsSync(slaGchatPath), `Missing ${slaGchatPath}`);
  const yml = fs.readFileSync(slaGchatPath, "utf8");
  checkSafety(slaGchatPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-gchat.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-gchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-gchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-gchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-gchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-gchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GOOGLE_CHAT_WEBHOOK_URL"), "status-page-sla-gchat.yml must support optional GOOGLE_CHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-gchat.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-gchat.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaTelegramAlert() {
  assert.ok(fs.existsSync(slaTelegramPath), `Missing ${slaTelegramPath}`);
  const yml = fs.readFileSync(slaTelegramPath, "utf8");
  checkSafety(slaTelegramPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-telegram.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-telegram.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-telegram.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-telegram.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-telegram.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-telegram.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("TELEGRAM_BOT_TOKEN"), "status-page-sla-telegram.yml must support optional TELEGRAM_BOT_TOKEN");
  assert.ok(yml.includes("TELEGRAM_CHAT_ID"), "status-page-sla-telegram.yml must support optional TELEGRAM_CHAT_ID");
  assert.ok(yml.includes("api.telegram.org/bot"), "status-page-sla-telegram.yml must call Telegram Bot API sendMessage");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-telegram.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-telegram.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaResendAlert() {
  assert.ok(fs.existsSync(slaResendPath), `Missing ${slaResendPath}`);
  const yml = fs.readFileSync(slaResendPath, "utf8");
  checkSafety(slaResendPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-resend.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-resend.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-resend.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-resend.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-resend.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-resend.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("RESEND_API_KEY"), "status-page-sla-resend.yml must support optional RESEND_API_KEY");
  assert.ok(yml.includes("RESEND_TO_EMAIL"), "status-page-sla-resend.yml must support optional RESEND_TO_EMAIL");
  assert.ok(yml.includes("api.resend.com/emails"), "status-page-sla-resend.yml must target api.resend.com/emails");
  assert.ok(yml.includes("fail_on_changes"), "status-page-sla-resend.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-resend.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaNtfyAlert() {
  assert.ok(fs.existsSync(slaNtfyPath), `Missing ${slaNtfyPath}`);
  const yml = fs.readFileSync(slaNtfyPath, "utf8");
  checkSafety(slaNtfyPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-ntfy.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-ntfy.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-ntfy.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-ntfy.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-ntfy.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-ntfy.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("NTFY_TOPIC"), "status-page-sla-ntfy.yml must support optional NTFY_TOPIC");
  assert.ok(yml.includes("NTFY_BASE_URL"), "status-page-sla-ntfy.yml must support optional NTFY_BASE_URL");
  assert.ok(yml.includes("NTFY_TOKEN"), "status-page-sla-ntfy.yml must support optional NTFY_TOKEN");
  assert.ok(yml.includes("ntfy.sh"), "status-page-sla-ntfy.yml must default to ntfy.sh");
  assert.ok(yml.includes("fail_on_incidents"), "status-page-sla-ntfy.yml must support fail_on_incidents gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-ntfy.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaAirtableSync() {
  assert.ok(fs.existsSync(slaAirtablePath), `Missing ${slaAirtablePath}`);
  const yml = fs.readFileSync(slaAirtablePath, "utf8");
  checkSafety(slaAirtablePath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-airtable.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-airtable.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-airtable.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-airtable.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-airtable.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("AIRTABLE_TOKEN"), "status-page-sla-airtable.yml must support optional AIRTABLE_TOKEN");
  assert.ok(yml.includes("AIRTABLE_BASE_ID"), "status-page-sla-airtable.yml must support optional AIRTABLE_BASE_ID");
  assert.ok(yml.includes("api.airtable.com/v0"), "status-page-sla-airtable.yml must target Airtable REST API v0");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-airtable.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-airtable.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogGchatAlert() {
  assert.ok(fs.existsSync(shopifyGchatPath), `Missing ${shopifyGchatPath}`);
  const yml = fs.readFileSync(shopifyGchatPath, "utf8");
  checkSafety(shopifyGchatPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-gchat.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-gchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-gchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-gchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-gchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-gchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GOOGLE_CHAT_WEBHOOK_URL"), "shopify-catalog-gchat.yml must support optional GOOGLE_CHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-gchat.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-gchat.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogTelegramAlert() {
  assert.ok(fs.existsSync(shopifyTelegramPath), `Missing ${shopifyTelegramPath}`);
  const yml = fs.readFileSync(shopifyTelegramPath, "utf8");
  checkSafety(shopifyTelegramPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-telegram.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-telegram.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-telegram.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-telegram.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-telegram.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-telegram.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("TELEGRAM_BOT_TOKEN"), "shopify-catalog-telegram.yml must support optional TELEGRAM_BOT_TOKEN");
  assert.ok(yml.includes("TELEGRAM_CHAT_ID"), "shopify-catalog-telegram.yml must support optional TELEGRAM_CHAT_ID");
  assert.ok(yml.includes("api.telegram.org/bot"), "shopify-catalog-telegram.yml must call Telegram Bot API sendMessage");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-telegram.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-telegram.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogResendAlert() {
  assert.ok(fs.existsSync(shopifyResendPath), `Missing ${shopifyResendPath}`);
  const yml = fs.readFileSync(shopifyResendPath, "utf8");
  checkSafety(shopifyResendPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-resend.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-resend.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-resend.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-resend.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-resend.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-resend.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("RESEND_API_KEY"), "shopify-catalog-resend.yml must support optional RESEND_API_KEY");
  assert.ok(yml.includes("RESEND_TO_EMAIL"), "shopify-catalog-resend.yml must support optional RESEND_TO_EMAIL");
  assert.ok(yml.includes("api.resend.com/emails"), "shopify-catalog-resend.yml must target api.resend.com/emails");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-resend.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-resend.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogNtfyAlert() {
  assert.ok(fs.existsSync(shopifyNtfyPath), `Missing ${shopifyNtfyPath}`);
  const yml = fs.readFileSync(shopifyNtfyPath, "utf8");
  checkSafety(shopifyNtfyPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-ntfy.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-ntfy.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-ntfy.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-ntfy.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-ntfy.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-ntfy.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("NTFY_TOPIC"), "shopify-catalog-ntfy.yml must support optional NTFY_TOPIC");
  assert.ok(yml.includes("NTFY_BASE_URL"), "shopify-catalog-ntfy.yml must support optional NTFY_BASE_URL");
  assert.ok(yml.includes("NTFY_TOKEN"), "shopify-catalog-ntfy.yml must support optional NTFY_TOKEN");
  assert.ok(yml.includes("ntfy.sh"), "shopify-catalog-ntfy.yml must default to ntfy.sh");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-ntfy.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-ntfy.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogAirtableSync() {
  assert.ok(fs.existsSync(shopifyAirtablePath), `Missing ${shopifyAirtablePath}`);
  const yml = fs.readFileSync(shopifyAirtablePath, "utf8");
  checkSafety(shopifyAirtablePath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-airtable.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-airtable.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-airtable.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-airtable.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-airtable.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("AIRTABLE_TOKEN"), "shopify-catalog-airtable.yml must support optional AIRTABLE_TOKEN");
  assert.ok(yml.includes("AIRTABLE_BASE_ID"), "shopify-catalog-airtable.yml must support optional AIRTABLE_BASE_ID");
  assert.ok(yml.includes("api.airtable.com/v0"), "shopify-catalog-airtable.yml must target Airtable REST API v0");
  assert.ok(yml.includes("fail_on_alerts"), "shopify-catalog-airtable.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-airtable.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogMattermostAlert() {
  assert.ok(fs.existsSync(shopifyMattermostPath), `Missing ${shopifyMattermostPath}`);
  const yml = fs.readFileSync(shopifyMattermostPath, "utf8");
  checkSafety(shopifyMattermostPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-mattermost.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-mattermost.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-mattermost.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-mattermost.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-mattermost.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-mattermost.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATTERMOST_WEBHOOK_URL"), "shopify-catalog-mattermost.yml must support optional MATTERMOST_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-mattermost.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-mattermost.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogZulipAlert() {
  assert.ok(fs.existsSync(shopifyZulipPath), `Missing ${shopifyZulipPath}`);
  const yml = fs.readFileSync(shopifyZulipPath, "utf8");
  checkSafety(shopifyZulipPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-zulip.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-zulip.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-zulip.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-zulip.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-zulip.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-zulip.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ZULIP_WEBHOOK_URL"), "shopify-catalog-zulip.yml must support optional ZULIP_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_discounts"), "shopify-catalog-zulip.yml must support fail_on_discounts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-zulip.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedGrafanaAnnotation() {
  assert.ok(fs.existsSync(regulatoryGrafanaPath), `Missing ${regulatoryGrafanaPath}`);
  const yml = fs.readFileSync(regulatoryGrafanaPath, "utf8");
  checkSafety(regulatoryGrafanaPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-grafana.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-grafana.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-grafana.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-grafana.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-grafana.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-grafana.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GRAFANA_URL"), "regulatory-feed-grafana.yml must support optional GRAFANA_URL");
  assert.ok(yml.includes("GRAFANA_API_TOKEN"), "regulatory-feed-grafana.yml must support optional GRAFANA_API_TOKEN");
  assert.ok(yml.includes("/api/annotations"), "regulatory-feed-grafana.yml must target Grafana /api/annotations");
  assert.ok(yml.includes("fail_on_changes"), "regulatory-feed-grafana.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-grafana.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedGchatAlert() {
  assert.ok(fs.existsSync(regulatoryGchatPath), `Missing ${regulatoryGchatPath}`);
  const yml = fs.readFileSync(regulatoryGchatPath, "utf8");
  checkSafety(regulatoryGchatPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-gchat.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-gchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-gchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-gchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-gchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-gchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GOOGLE_CHAT_WEBHOOK_URL"), "regulatory-feed-gchat.yml must support optional GOOGLE_CHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_new_alerts"), "regulatory-feed-gchat.yml must support fail_on_new_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-gchat.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedTelegramAlert() {
  assert.ok(fs.existsSync(regulatoryTelegramPath), `Missing ${regulatoryTelegramPath}`);
  const yml = fs.readFileSync(regulatoryTelegramPath, "utf8");
  checkSafety(regulatoryTelegramPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-telegram.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-telegram.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-telegram.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-telegram.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-telegram.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-telegram.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("TELEGRAM_BOT_TOKEN"), "regulatory-feed-telegram.yml must support optional TELEGRAM_BOT_TOKEN");
  assert.ok(yml.includes("TELEGRAM_CHAT_ID"), "regulatory-feed-telegram.yml must support optional TELEGRAM_CHAT_ID");
  assert.ok(yml.includes("api.telegram.org/bot"), "regulatory-feed-telegram.yml must call Telegram Bot API sendMessage");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-telegram.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-telegram.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedResendAlert() {
  assert.ok(fs.existsSync(regulatoryResendPath), `Missing ${regulatoryResendPath}`);
  const yml = fs.readFileSync(regulatoryResendPath, "utf8");
  checkSafety(regulatoryResendPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-resend.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-resend.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-resend.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-resend.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-resend.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-resend.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("RESEND_API_KEY"), "regulatory-feed-resend.yml must support optional RESEND_API_KEY");
  assert.ok(yml.includes("RESEND_TO_EMAIL"), "regulatory-feed-resend.yml must support optional RESEND_TO_EMAIL");
  assert.ok(yml.includes("api.resend.com/emails"), "regulatory-feed-resend.yml must target api.resend.com/emails");
  assert.ok(yml.includes("fail_on_changes"), "regulatory-feed-resend.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-resend.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedNtfyAlert() {
  assert.ok(fs.existsSync(regulatoryNtfyPath), `Missing ${regulatoryNtfyPath}`);
  const yml = fs.readFileSync(regulatoryNtfyPath, "utf8");
  checkSafety(regulatoryNtfyPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-ntfy.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-ntfy.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-ntfy.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-ntfy.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-ntfy.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-ntfy.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("NTFY_TOPIC"), "regulatory-feed-ntfy.yml must support optional NTFY_TOPIC");
  assert.ok(yml.includes("NTFY_BASE_URL"), "regulatory-feed-ntfy.yml must support optional NTFY_BASE_URL");
  assert.ok(yml.includes("NTFY_TOKEN"), "regulatory-feed-ntfy.yml must support optional NTFY_TOKEN");
  assert.ok(yml.includes("ntfy.sh"), "regulatory-feed-ntfy.yml must default to ntfy.sh");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-ntfy.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-ntfy.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedMattermostAlert() {
  assert.ok(fs.existsSync(regulatoryMattermostPath), `Missing ${regulatoryMattermostPath}`);
  const yml = fs.readFileSync(regulatoryMattermostPath, "utf8");
  checkSafety(regulatoryMattermostPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-mattermost.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-mattermost.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-mattermost.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-mattermost.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-mattermost.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-mattermost.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATTERMOST_WEBHOOK_URL"), "regulatory-feed-mattermost.yml must support optional MATTERMOST_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-mattermost.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-mattermost.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedZulipAlert() {
  assert.ok(fs.existsSync(regulatoryZulipPath), `Missing ${regulatoryZulipPath}`);
  const yml = fs.readFileSync(regulatoryZulipPath, "utf8");
  checkSafety(regulatoryZulipPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-zulip.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-zulip.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-zulip.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-zulip.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-zulip.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-zulip.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ZULIP_WEBHOOK_URL"), "regulatory-feed-zulip.yml must support optional ZULIP_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-zulip.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-zulip.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedRocketchatAlert() {
  assert.ok(fs.existsSync(regulatoryRocketchatPath), `Missing ${regulatoryRocketchatPath}`);
  const yml = fs.readFileSync(regulatoryRocketchatPath, "utf8");
  checkSafety(regulatoryRocketchatPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-rocketchat.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-rocketchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-rocketchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-rocketchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-rocketchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-rocketchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ROCKETCHAT_WEBHOOK_URL"), "regulatory-feed-rocketchat.yml must support optional ROCKETCHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-rocketchat.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-rocketchat.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedAirtableSync() {
  assert.ok(fs.existsSync(regulatoryAirtablePath), `Missing ${regulatoryAirtablePath}`);
  const yml = fs.readFileSync(regulatoryAirtablePath, "utf8");
  checkSafety(regulatoryAirtablePath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-airtable.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-airtable.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-airtable.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-airtable.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-airtable.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-airtable.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("AIRTABLE_TOKEN"), "regulatory-feed-airtable.yml must support optional AIRTABLE_TOKEN");
  assert.ok(yml.includes("AIRTABLE_BASE_ID"), "regulatory-feed-airtable.yml must support optional AIRTABLE_BASE_ID");
  assert.ok(yml.includes("api.airtable.com/v0"), "regulatory-feed-airtable.yml must target Airtable REST API v0");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-airtable.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-airtable.yml must support schedule and workflow_dispatch");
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
  assert.ok(readme.includes("saas-pricing-pagerduty.yml"), "README.md must document saas-pricing-pagerduty.yml");
  assert.ok(readme.includes("saas-pricing-datadog.yml"), "README.md must document saas-pricing-datadog.yml");
  assert.ok(readme.includes("saas-pricing-opsgenie.yml"), "README.md must document saas-pricing-opsgenie.yml");
  assert.ok(readme.includes("saas-pricing-grafana.yml"), "README.md must document saas-pricing-grafana.yml");
  assert.ok(readme.includes("saas-pricing-telegram.yml"), "README.md must document saas-pricing-telegram.yml");
  assert.ok(readme.includes("saas-pricing-resend.yml"), "README.md must document saas-pricing-resend.yml");
  assert.ok(readme.includes("saas-pricing-ntfy.yml"), "README.md must document saas-pricing-ntfy.yml");
  assert.ok(readme.includes("saas-pricing-mattermost.yml"), "README.md must document saas-pricing-mattermost.yml");
  assert.ok(readme.includes("saas-pricing-zulip.yml"), "README.md must document saas-pricing-zulip.yml");
  assert.ok(readme.includes("saas-pricing-rocketchat.yml"), "README.md must document saas-pricing-rocketchat.yml");
  assert.ok(readme.includes("saas-pricing-gitlab-issue.yml"), "README.md must document saas-pricing-gitlab-issue.yml");
  assert.ok(readme.includes("saas-pricing-matrix.yml"), "README.md must document saas-pricing-matrix.yml");
  assert.ok(readme.includes("status-page-sla-gitlab-issue.yml"), "README.md must document status-page-sla-gitlab-issue.yml");
  assert.ok(readme.includes("shopify-catalog-telegram.yml"), "README.md must document shopify-catalog-telegram.yml");
  assert.ok(readme.includes("shopify-catalog-resend.yml"), "README.md must document shopify-catalog-resend.yml");
  assert.ok(readme.includes("shopify-catalog-ntfy.yml"), "README.md must document shopify-catalog-ntfy.yml");
  assert.ok(readme.includes("shopify-catalog-mattermost.yml"), "README.md must document shopify-catalog-mattermost.yml");
  assert.ok(readme.includes("shopify-catalog-zulip.yml"), "README.md must document shopify-catalog-zulip.yml");
  assert.ok(readme.includes("shopify-catalog-rocketchat.yml"), "README.md must document shopify-catalog-rocketchat.yml");
  assert.ok(readme.includes("shopify-catalog-gitlab-issue.yml"), "README.md must document shopify-catalog-gitlab-issue.yml");
  assert.ok(readme.includes("regulatory-feed-rocketchat.yml"), "README.md must document regulatory-feed-rocketchat.yml");
  assert.ok(readme.includes("regulatory-feed-gitlab-issue.yml"), "README.md must document regulatory-feed-gitlab-issue.yml");
  assert.ok(readme.includes("openapi-breaking-change-slack.yml"), "README.md must document openapi-breaking-change-slack.yml");
  assert.ok(readme.includes("openapi-breaking-change-teams.yml"), "README.md must document openapi-breaking-change-teams.yml");
  assert.ok(readme.includes("openapi-breaking-change-discord.yml"), "README.md must document openapi-breaking-change-discord.yml");
  assert.ok(readme.includes("openapi-breaking-change-mattermost.yml"), "README.md must document openapi-breaking-change-mattermost.yml");
  assert.ok(readme.includes("openapi-breaking-change-issue.yml"), "README.md must document openapi-breaking-change-issue.yml");
  assert.ok(readme.includes("openapi-breaking-change-gitlab-issue.yml"), "README.md must document openapi-breaking-change-gitlab-issue.yml");
  assert.ok(readme.includes("openapi-breaking-change-matrix.yml"), "README.md must document openapi-breaking-change-matrix.yml");
  assert.ok(readme.includes("openapi-breaking-change-airtable.yml"), "README.md must document openapi-breaking-change-airtable.yml");
  assert.ok(readme.includes("openapi-breaking-change-supabase.yml"), "README.md must document openapi-breaking-change-supabase.yml");
  assert.ok(readme.includes("openapi-breaking-change-datadog.yml"), "README.md must document openapi-breaking-change-datadog.yml");
  assert.ok(readme.includes("openapi-breaking-change-opsgenie.yml"), "README.md must document openapi-breaking-change-opsgenie.yml");
  assert.ok(readme.includes("openapi-breaking-change-grafana.yml"), "README.md must document openapi-breaking-change-grafana.yml");
  assert.ok(readme.includes("openapi-breaking-change-telegram.yml"), "README.md must document openapi-breaking-change-telegram.yml");
  assert.ok(readme.includes("openapi-breaking-change-resend.yml"), "README.md must document openapi-breaking-change-resend.yml");
  assert.ok(readme.includes("openapi-changelog-pr-summary.yml"), "README.md must document openapi-changelog-pr-summary.yml");
  assert.ok(readme.includes("openapi-breaking-change-sarif.yml"), "README.md must document openapi-breaking-change-sarif.yml");
  assert.ok(readme.includes("status-page-sla-weekly-digest.yml"), "README.md must document status-page-sla-weekly-digest.yml");
  assert.ok(readme.includes("status-page-sla-datadog.yml"), "README.md must document status-page-sla-datadog.yml");
  assert.ok(readme.includes("status-page-sla-airtable.yml"), "README.md must document status-page-sla-airtable.yml");
  assert.ok(readme.includes("status-page-sla-issue-digest.yml"), "README.md must document status-page-sla-issue-digest.yml");
  assert.ok(readme.includes("status-page-sla-teams-alert.yml"), "README.md must document status-page-sla-teams-alert.yml");
  assert.ok(readme.includes("status-page-sla-slack-alert.yml"), "README.md must document status-page-sla-slack-alert.yml");
  assert.ok(readme.includes("status-page-sla-mattermost.yml"), "README.md must document status-page-sla-mattermost.yml");
  assert.ok(readme.includes("status-page-sla-rocketchat.yml"), "README.md must document status-page-sla-rocketchat.yml");
  assert.ok(readme.includes("regulatory-feed-weekly-digest.yml"), "README.md must document regulatory-feed-weekly-digest.yml");
  assert.ok(readme.includes("regulatory-feed-pr-summary.yml"), "README.md must document regulatory-feed-pr-summary.yml");
  assert.ok(readme.includes("regulatory-feed-discord-alert.yml"), "README.md must document regulatory-feed-discord-alert.yml");
  assert.ok(readme.includes("regulatory-feed-slack-alert.yml"), "README.md must document regulatory-feed-slack-alert.yml");
  assert.ok(readme.includes("regulatory-feed-teams-alert.yml"), "README.md must document regulatory-feed-teams-alert.yml");
  assert.ok(readme.includes("regulatory-feed-pagerduty.yml"), "README.md must document regulatory-feed-pagerduty.yml");
  assert.ok(readme.includes("regulatory-feed-grafana.yml"), "README.md must document regulatory-feed-grafana.yml");
  assert.ok(readme.includes("regulatory-feed-airtable.yml"), "README.md must document regulatory-feed-airtable.yml");
  assert.ok(readme.includes("regulatory-feed-ntfy.yml"), "README.md must document regulatory-feed-ntfy.yml");
  assert.ok(readme.includes("regulatory-feed-mattermost.yml"), "README.md must document regulatory-feed-mattermost.yml");
  assert.ok(readme.includes("regulatory-feed-compliance-gate.yml"), "README.md must document regulatory-feed-compliance-gate.yml");
  assert.ok(readme.includes("shopify-catalog-weekly-digest.yml"), "README.md must document shopify-catalog-weekly-digest.yml");
  assert.ok(readme.includes("shopify-catalog-slack-alert.yml"), "README.md must document shopify-catalog-slack-alert.yml");
  assert.ok(readme.includes("shopify-catalog-discord-alert.yml"), "README.md must document shopify-catalog-discord-alert.yml");
  assert.ok(readme.includes("shopify-catalog-teams-alert.yml"), "README.md must document shopify-catalog-teams-alert.yml");
  assert.ok(readme.includes("shopify-catalog-pagerduty.yml"), "README.md must document shopify-catalog-pagerduty.yml");
  assert.ok(readme.includes("shopify-catalog-datadog.yml"), "README.md must document shopify-catalog-datadog.yml");
  assert.ok(readme.includes("shopify-catalog-opsgenie.yml"), "README.md must document shopify-catalog-opsgenie.yml");
  assert.ok(readme.includes("shopify-catalog-grafana.yml"), "README.md must document shopify-catalog-grafana.yml");
  assert.ok(readme.includes("openapi-release-notes.yml"), "README.md must document openapi-release-notes.yml");
  assert.ok(readme.includes("openapi-multi-env-diff.yml"), "README.md must document openapi-multi-env-diff.yml");
  assert.ok(readme.includes("saas-pricing-json-archive-commit.yml"), "README.md must document saas-pricing-json-archive-commit.yml");
  assert.ok(readme.includes("shopify-catalog-json-archive-commit.yml"), "README.md must document shopify-catalog-json-archive-commit.yml");
  assert.ok(readme.includes("status-page-sla-json-archive-commit.yml"), "README.md must document status-page-sla-json-archive-commit.yml");
  assert.ok(readme.includes("regulatory-feed-json-archive-commit.yml"), "README.md must document regulatory-feed-json-archive-commit.yml");
  assert.ok(readme.includes("openapi-json-archive-commit.yml"), "README.md must document openapi-json-archive-commit.yml");
}

function validateRegulatoryFeedPrSummary() {
  assert.ok(fs.existsSync(regulatoryPrSummaryPath), `Missing ${regulatoryPrSummaryPath}`);
  const yml = fs.readFileSync(regulatoryPrSummaryPath, "utf8");
  checkSafety(regulatoryPrSummaryPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-pr-summary.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-pr-summary.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-pr-summary.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-pr-summary.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-pr-summary.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/pull-requests:\s*write/i.test(yml), "regulatory-feed-pr-summary.yml must request pull-requests: write permission");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-pr-summary.yml must support pull_request and workflow_dispatch");
}

function validateRegulatoryFeedComplianceGate() {
  assert.ok(fs.existsSync(regulatoryComplianceGatePath), `Missing ${regulatoryComplianceGatePath}`);
  const yml = fs.readFileSync(regulatoryComplianceGatePath, "utf8");
  checkSafety(regulatoryComplianceGatePath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-compliance-gate.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-compliance-gate.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-compliance-gate.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-compliance-gate.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-compliance-gate.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("fail_on_new_alerts"), "regulatory-feed-compliance-gate.yml must expose fail_on_new_alerts input");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-compliance-gate.yml must support schedule and workflow_dispatch");
}

function validatePricingArchiveCommit() {
  assert.ok(fs.existsSync(pricingArchivePath), `Missing ${pricingArchivePath}`);
  const yml = fs.readFileSync(pricingArchivePath, "utf8");
  checkSafety(pricingArchivePath, yml);

  assert.ok(yml.includes("saas-pricing-changelog-monitor"), "saas-pricing-json-archive-commit.yml must target saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-json-archive-commit.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-json-archive-commit.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-json-archive-commit.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-json-archive-commit.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "saas-pricing-json-archive-commit.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-json-archive-commit.yml must support schedule and workflow_dispatch");
}

function validateShopifyArchiveCommit() {
  assert.ok(fs.existsSync(shopifyArchivePath), `Missing ${shopifyArchivePath}`);
  const yml = fs.readFileSync(shopifyArchivePath, "utf8");
  checkSafety(shopifyArchivePath, yml);

  assert.ok(yml.includes("shopify-catalog-techstack-mcp"), "shopify-catalog-json-archive-commit.yml must target shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-json-archive-commit.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-json-archive-commit.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-json-archive-commit.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-json-archive-commit.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "shopify-catalog-json-archive-commit.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-json-archive-commit.yml must support schedule and workflow_dispatch");
}

function validateSlaArchiveCommit() {
  assert.ok(fs.existsSync(slaArchivePath), `Missing ${slaArchivePath}`);
  const yml = fs.readFileSync(slaArchivePath, "utf8");
  checkSafety(slaArchivePath, yml);

  assert.ok(yml.includes("status-page-sla-monitor"), "status-page-sla-json-archive-commit.yml must target status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-json-archive-commit.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-json-archive-commit.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-json-archive-commit.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-json-archive-commit.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "status-page-sla-json-archive-commit.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-json-archive-commit.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryArchiveCommit() {
  assert.ok(fs.existsSync(regulatoryArchivePath), `Missing ${regulatoryArchivePath}`);
  const yml = fs.readFileSync(regulatoryArchivePath, "utf8");
  checkSafety(regulatoryArchivePath, yml);

  assert.ok(yml.includes("regulatory-feed-structurer"), "regulatory-feed-json-archive-commit.yml must target regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-json-archive-commit.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-json-archive-commit.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-json-archive-commit.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-json-archive-commit.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "regulatory-feed-json-archive-commit.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-json-archive-commit.yml must support schedule and workflow_dispatch");
}

function validateOpenapiArchiveCommit() {
  assert.ok(fs.existsSync(openapiArchivePath), `Missing ${openapiArchivePath}`);
  const yml = fs.readFileSync(openapiArchivePath, "utf8");
  checkSafety(openapiArchivePath, yml);

  assert.ok(yml.includes("openapi-docs-diff-mcp"), "openapi-json-archive-commit.yml must target openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-json-archive-commit.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-json-archive-commit.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-json-archive-commit.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-json-archive-commit.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/contents:\s*write/i.test(yml), "openapi-json-archive-commit.yml must request contents: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-json-archive-commit.yml must support schedule and workflow_dispatch");
}

function validateShopifyIssueDigest() {
  assert.ok(fs.existsSync(shopifyIssueDigestPath), `Missing ${shopifyIssueDigestPath}`);
  const yml = fs.readFileSync(shopifyIssueDigestPath, "utf8");
  checkSafety(shopifyIssueDigestPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-issue-digest.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-issue-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-issue-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-issue-digest.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-issue-digest.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/issues:\s*write/i.test(yml), "shopify-catalog-issue-digest.yml must request issues: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-issue-digest.yml must support schedule and workflow_dispatch");
}

function validateSlaIssueDigest() {
  assert.ok(fs.existsSync(slaIssueDigestPath), `Missing ${slaIssueDigestPath}`);
  const yml = fs.readFileSync(slaIssueDigestPath, "utf8");
  checkSafety(slaIssueDigestPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-issue-digest.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-issue-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-issue-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-issue-digest.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-issue-digest.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/issues:\s*write/i.test(yml), "status-page-sla-issue-digest.yml must request issues: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-issue-digest.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryIssueDigest() {
  assert.ok(fs.existsSync(regulatoryIssueDigestPath), `Missing ${regulatoryIssueDigestPath}`);
  const yml = fs.readFileSync(regulatoryIssueDigestPath, "utf8");
  checkSafety(regulatoryIssueDigestPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-issue-digest.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-issue-digest.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-issue-digest.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-issue-digest.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-issue-digest.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(/issues:\s*write/i.test(yml), "regulatory-feed-issue-digest.yml must request issues: write permission");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-issue-digest.yml must support schedule and workflow_dispatch");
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
validateSaasPricingPrSummary();
validateSaasPricingReleaseNotes();
validatePricingIssueDigest();
validatePricingSlackAlert();
validatePricingTeamsAlert();
validatePricingDiscordAlert();
validateSaasPricingPagerdutyAlert();
validateSaasPricingDatadogEvent();
validateSaasPricingOpsgenieAlert();
validateSaasPricingGrafanaAnnotation();
validateSaasPricingGchatAlert();
validateSaasPricingTelegramAlert();
validateSaasPricingResendAlert();
validateSaasPricingNtfyAlert();
validateSaasPricingMattermostAlert();
validateSaasPricingZulipAlert();
validateSaasPricingRocketchatAlert();
validateSaasPricingAirtableSync();
function validateStatusPageSlaMattermostAlert() {
  assert.ok(fs.existsSync(slaMattermostPath), `Missing ${slaMattermostPath}`);
  const yml = fs.readFileSync(slaMattermostPath, "utf8");
  checkSafety(slaMattermostPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-mattermost.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-mattermost.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-mattermost.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-mattermost.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-mattermost.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-mattermost.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATTERMOST_WEBHOOK_URL"), "status-page-sla-mattermost.yml must support optional MATTERMOST_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_incident"), "status-page-sla-mattermost.yml must support fail_on_incident gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-mattermost.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaZulipAlert() {
  assert.ok(fs.existsSync(slaZulipPath), `Missing ${slaZulipPath}`);
  const yml = fs.readFileSync(slaZulipPath, "utf8");
  checkSafety(slaZulipPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-zulip.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-zulip.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-zulip.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-zulip.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-zulip.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-zulip.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ZULIP_WEBHOOK_URL"), "status-page-sla-zulip.yml must support optional ZULIP_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_incidents"), "status-page-sla-zulip.yml must support fail_on_incidents gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-zulip.yml must support schedule and workflow_dispatch");
}

function validateStatusPageRocketchatAlert() {
  assert.ok(fs.existsSync(slaRocketchatPath), `Missing ${slaRocketchatPath}`);
  const yml = fs.readFileSync(slaRocketchatPath, "utf8");
  checkSafety(slaRocketchatPath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-rocketchat.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-rocketchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-rocketchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-rocketchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-rocketchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-rocketchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ROCKETCHAT_WEBHOOK_URL"), "status-page-sla-rocketchat.yml must support optional ROCKETCHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-rocketchat.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-rocketchat.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogRocketchatAlert() {
  assert.ok(fs.existsSync(shopifyRocketchatPath), `Missing ${shopifyRocketchatPath}`);
  const yml = fs.readFileSync(shopifyRocketchatPath, "utf8");
  checkSafety(shopifyRocketchatPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-rocketchat.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-rocketchat.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-rocketchat.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-rocketchat.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-rocketchat.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-rocketchat.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("ROCKETCHAT_WEBHOOK_URL"), "shopify-catalog-rocketchat.yml must support optional ROCKETCHAT_WEBHOOK_URL");
  assert.ok(yml.includes("fail_on_discounts"), "shopify-catalog-rocketchat.yml must support fail_on_discounts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-rocketchat.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogGitlabIssueAlert() {
  assert.ok(fs.existsSync(shopifyGitlabIssuePath), `Missing ${shopifyGitlabIssuePath}`);
  const yml = fs.readFileSync(shopifyGitlabIssuePath, "utf8");
  checkSafety(shopifyGitlabIssuePath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-gitlab-issue.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-gitlab-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-gitlab-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-gitlab-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-gitlab-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-gitlab-issue.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GITLAB_PROJECT_ID"), "shopify-catalog-gitlab-issue.yml must support GITLAB_PROJECT_ID");
  assert.ok(yml.includes("GITLAB_TOKEN"), "shopify-catalog-gitlab-issue.yml must support GITLAB_TOKEN");
  assert.ok(yml.includes("/api/v4/projects/"), "shopify-catalog-gitlab-issue.yml must target GitLab Issues API v4");
  assert.ok(yml.includes("fail_on_changes"), "shopify-catalog-gitlab-issue.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-gitlab-issue.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedGitlabIssueAlert() {
  assert.ok(fs.existsSync(regulatoryGitlabIssuePath), `Missing ${regulatoryGitlabIssuePath}`);
  const yml = fs.readFileSync(regulatoryGitlabIssuePath, "utf8");
  checkSafety(regulatoryGitlabIssuePath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-gitlab-issue.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-gitlab-issue.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-gitlab-issue.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-gitlab-issue.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-gitlab-issue.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-gitlab-issue.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("GITLAB_PROJECT_ID"), "regulatory-feed-gitlab-issue.yml must support GITLAB_PROJECT_ID");
  assert.ok(yml.includes("GITLAB_TOKEN"), "regulatory-feed-gitlab-issue.yml must support GITLAB_TOKEN");
  assert.ok(yml.includes("/api/v4/projects/"), "regulatory-feed-gitlab-issue.yml must target GitLab Issues API v4");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-gitlab-issue.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-gitlab-issue.yml must support schedule and workflow_dispatch");
}

function validateShopifyCatalogMatrixAlert() {
  assert.ok(fs.existsSync(shopifyMatrixPath), `Missing ${shopifyMatrixPath}`);
  const yml = fs.readFileSync(shopifyMatrixPath, "utf8");
  checkSafety(shopifyMatrixPath, yml);

  assert.ok(yml.includes("thienphucnt~shopify-catalog-techstack-mcp"), "shopify-catalog-matrix.yml must target thienphucnt~shopify-catalog-techstack-mcp");
  assert.ok(yml.includes("memory=256"), "shopify-catalog-matrix.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "shopify-catalog-matrix.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "shopify-catalog-matrix.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "shopify-catalog-matrix.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "shopify-catalog-matrix.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATRIX_HOMESERVER_URL"), "shopify-catalog-matrix.yml must support MATRIX_HOMESERVER_URL");
  assert.ok(yml.includes("MATRIX_ROOM_ID"), "shopify-catalog-matrix.yml must support MATRIX_ROOM_ID");
  assert.ok(yml.includes("MATRIX_ACCESS_TOKEN"), "shopify-catalog-matrix.yml must support MATRIX_ACCESS_TOKEN");
  assert.ok(yml.includes("/_matrix/client/v3/rooms/"), "shopify-catalog-matrix.yml must target Matrix Client-Server API v3");
  assert.ok(yml.includes("fail_on_discounts"), "shopify-catalog-matrix.yml must support fail_on_discounts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "shopify-catalog-matrix.yml must support schedule and workflow_dispatch");
}

function validateRegulatoryFeedMatrixAlert() {
  assert.ok(fs.existsSync(regulatoryMatrixPath), `Missing ${regulatoryMatrixPath}`);
  const yml = fs.readFileSync(regulatoryMatrixPath, "utf8");
  checkSafety(regulatoryMatrixPath, yml);

  assert.ok(yml.includes("thienphucnt~regulatory-feed-structurer"), "regulatory-feed-matrix.yml must target thienphucnt~regulatory-feed-structurer");
  assert.ok(yml.includes("memory=256"), "regulatory-feed-matrix.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "regulatory-feed-matrix.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "regulatory-feed-matrix.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "regulatory-feed-matrix.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "regulatory-feed-matrix.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("MATRIX_HOMESERVER_URL"), "regulatory-feed-matrix.yml must support MATRIX_HOMESERVER_URL");
  assert.ok(yml.includes("MATRIX_ROOM_ID"), "regulatory-feed-matrix.yml must support MATRIX_ROOM_ID");
  assert.ok(yml.includes("MATRIX_ACCESS_TOKEN"), "regulatory-feed-matrix.yml must support MATRIX_ACCESS_TOKEN");
  assert.ok(yml.includes("/_matrix/client/v3/rooms/"), "regulatory-feed-matrix.yml must target Matrix Client-Server API v3");
  assert.ok(yml.includes("fail_on_alerts"), "regulatory-feed-matrix.yml must support fail_on_alerts gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "regulatory-feed-matrix.yml must support schedule and workflow_dispatch");
}

function validateOpenapiSupabaseSync() {
  assert.ok(fs.existsSync(openapiSupabasePath), `Missing ${openapiSupabasePath}`);
  const yml = fs.readFileSync(openapiSupabasePath, "utf8");
  checkSafety(openapiSupabasePath, yml);

  assert.ok(yml.includes("thienphucnt~openapi-docs-diff-mcp"), "openapi-breaking-change-supabase.yml must target thienphucnt~openapi-docs-diff-mcp");
  assert.ok(yml.includes("memory=256"), "openapi-breaking-change-supabase.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "openapi-breaking-change-supabase.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "openapi-breaking-change-supabase.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "openapi-breaking-change-supabase.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "openapi-breaking-change-supabase.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("SUPABASE_URL"), "openapi-breaking-change-supabase.yml must support SUPABASE_URL");
  assert.ok(yml.includes("SUPABASE_SERVICE_ROLE_KEY"), "openapi-breaking-change-supabase.yml must support SUPABASE_SERVICE_ROLE_KEY");
  assert.ok(yml.includes("SUPABASE_TABLE"), "openapi-breaking-change-supabase.yml must support SUPABASE_TABLE");
  assert.ok(yml.includes("/rest/v1/"), "openapi-breaking-change-supabase.yml must target Supabase PostgREST /rest/v1/");
  assert.ok(yml.includes("fail_on_breaking"), "openapi-breaking-change-supabase.yml must support fail_on_breaking gate");
  assert.ok(/pull_request:/m.test(yml) && /workflow_dispatch:/m.test(yml), "openapi-breaking-change-supabase.yml must support pull_request and workflow_dispatch");
}

function validateSaasPricingSupabaseSync() {
  assert.ok(fs.existsSync(saasPricingSupabasePath), `Missing ${saasPricingSupabasePath}`);
  const yml = fs.readFileSync(saasPricingSupabasePath, "utf8");
  checkSafety(saasPricingSupabasePath, yml);

  assert.ok(yml.includes("thienphucnt~saas-pricing-changelog-monitor"), "saas-pricing-supabase.yml must target thienphucnt~saas-pricing-changelog-monitor");
  assert.ok(yml.includes("memory=256"), "saas-pricing-supabase.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "saas-pricing-supabase.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "saas-pricing-supabase.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "saas-pricing-supabase.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "saas-pricing-supabase.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("SUPABASE_URL"), "saas-pricing-supabase.yml must support SUPABASE_URL");
  assert.ok(yml.includes("SUPABASE_SERVICE_ROLE_KEY"), "saas-pricing-supabase.yml must support SUPABASE_SERVICE_ROLE_KEY");
  assert.ok(yml.includes("SUPABASE_TABLE"), "saas-pricing-supabase.yml must support SUPABASE_TABLE");
  assert.ok(yml.includes("/rest/v1/"), "saas-pricing-supabase.yml must target Supabase PostgREST /rest/v1/");
  assert.ok(yml.includes("fail_on_changes"), "saas-pricing-supabase.yml must support fail_on_changes gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "saas-pricing-supabase.yml must support schedule and workflow_dispatch");
}

function validateStatusPageSlaSupabaseSync() {
  assert.ok(fs.existsSync(statusPageSlaSupabasePath), `Missing ${statusPageSlaSupabasePath}`);
  const yml = fs.readFileSync(statusPageSlaSupabasePath, "utf8");
  checkSafety(statusPageSlaSupabasePath, yml);

  assert.ok(yml.includes("thienphucnt~status-page-sla-monitor"), "status-page-sla-supabase.yml must target thienphucnt~status-page-sla-monitor");
  assert.ok(yml.includes("memory=256"), "status-page-sla-supabase.yml must pin memory=256");
  assert.ok(yml.includes("Authorization: Bearer"), "status-page-sla-supabase.yml must use Authorization: Bearer header");
  assert.ok(!yml.includes("?token="), "status-page-sla-supabase.yml must not pass token in query string");
  assert.ok(yml.includes("GITHUB_STEP_SUMMARY"), "status-page-sla-supabase.yml must write to GITHUB_STEP_SUMMARY");
  assert.ok(yml.includes("GITHUB_OUTPUT"), "status-page-sla-supabase.yml must write to GITHUB_OUTPUT");
  assert.ok(yml.includes("SUPABASE_URL"), "status-page-sla-supabase.yml must support SUPABASE_URL");
  assert.ok(yml.includes("SUPABASE_SERVICE_ROLE_KEY"), "status-page-sla-supabase.yml must support SUPABASE_SERVICE_ROLE_KEY");
  assert.ok(yml.includes("SUPABASE_TABLE"), "status-page-sla-supabase.yml must support SUPABASE_TABLE");
  assert.ok(yml.includes("/rest/v1/"), "status-page-sla-supabase.yml must target Supabase PostgREST /rest/v1/");
  assert.ok(yml.includes("fail_on_degraded"), "status-page-sla-supabase.yml must support fail_on_degraded gate");
  assert.ok(/schedule:/m.test(yml) && /workflow_dispatch:/m.test(yml), "status-page-sla-supabase.yml must support schedule and workflow_dispatch");
}

validateOpenapiSlackAlert();
validateOpenapiTeamsAlert();
validateOpenapiDiscordAlert();
validateOpenapiPagerdutyAlert();
validateOpenapiDatadogEvent();
validateOpenapiOpsgenieAlert();
validateOpenapiGrafanaAnnotation();
validateOpenApiGchatAlert();
validateOpenApiTelegramAlert();
validateOpenApiResendAlert();
validateOpenApiNtfyAlert();
validateOpenapiAirtableSync();
validateOpenapiIssueAlert();
validateOpenapiChangelogPrSummary();
validateOpenapiSarif();
validateSlaWeeklyDigest();
validateStatusPageSlaPrSummary();
validateSlaIssueDigest();
validateSlaTeamsAlert();
validateStatusPageSlaReleaseGate();
validateStatusPageSlaPagerdutyAlert();
validateStatusPageSlaDatadogEvent();
validateStatusPageSlaOpsgenieAlert();
validateStatusPageSlaGrafanaAnnotation();
validateStatusPageSlaGchatAlert();
validateStatusPageSlaTelegramAlert();
validateStatusPageSlaResendAlert();
validateStatusPageSlaNtfyAlert();
validateStatusPageSlaAirtableSync();
validateSlaSlackAlert();
validateSlaDiscordAlert();
validateStatusPageSlaMattermostAlert();
validateStatusPageSlaZulipAlert();
validateStatusPageRocketchatAlert();
validateRegulatoryWeeklyDigest();
validateRegulatoryFeedPrSummary();
validateRegulatoryFeedComplianceGate();
validateRegulatoryIssueDigest();
validateRegulatoryDiscordAlert();
validateRegulatorySlackAlert();
validateRegulatoryTeamsAlert();
validateRegulatoryPagerdutyAlert();
validateRegulatoryDatadogEvent();
validateRegulatoryFeedOpsgenieAlert();
validateRegulatoryFeedGrafanaAnnotation();
validateRegulatoryFeedGchatAlert();
validateRegulatoryFeedTelegramAlert();
validateRegulatoryFeedResendAlert();
validateRegulatoryFeedNtfyAlert();
validateRegulatoryFeedMattermostAlert();
validateRegulatoryFeedZulipAlert();
validateRegulatoryFeedRocketchatAlert();
validateRegulatoryFeedAirtableSync();
validateShopifyWeeklyDigest();
validateShopifyCatalogReleaseNotes();
validateShopifyCatalogPrSummary();
validateShopifyIssueDigest();
validateShopifySlackAlert();
validateShopifyDiscordAlert();
validateShopifyTeamsAlert();
validateShopifyPagerdutyAlert();
validateShopifyDatadogEvent();
validateShopifyCatalogOpsgenieAlert();
validateShopifyCatalogGrafanaAnnotation();
validateShopifyCatalogGchatAlert();
validateShopifyCatalogTelegramAlert();
validateShopifyCatalogResendAlert();
validateShopifyCatalogNtfyAlert();
validateShopifyCatalogMattermostAlert();
validateShopifyCatalogZulipAlert();
validateShopifyCatalogRocketchatAlert();
validateShopifyCatalogAirtableSync();
validateReleaseNotesWorkflow();
validateOpenapiMultiEnvDiff();
validatePricingArchiveCommit();
validateShopifyArchiveCommit();
validateSlaArchiveCommit();
validateRegulatoryArchiveCommit();
validateOpenapiArchiveCommit();
validateOpenApiMattermostAlert();
validateOpenApiZulipAlert();
validateOpenApiRocketchatAlert();
validateOpenApiGitlabIssueAlert();
validateOpenApiMatrixAlert();
validateSaasPricingMatrixAlert();
validateStatusPageSlaMatrixAlert();
validateSaasPricingGitlabIssueAlert();
validateStatusPageSlaGitlabIssueAlert();
validateShopifyCatalogGitlabIssueAlert();
validateRegulatoryFeedGitlabIssueAlert();
validateShopifyCatalogMatrixAlert();
validateRegulatoryFeedMatrixAlert();
validateOpenapiSupabaseSync();
validateSaasPricingSupabaseSync();
validateStatusPageSlaSupabaseSync();
const workflowCount = validateWorkflows();
validateReadme();
validateDiffLogicOffline();
validatePricingDigestOffline();
validateRegulatoryDigestOffline();
validateShopifyDigestOffline();
validateReleaseNotesOffline();

console.log(`ACTIONS_VALIDATOR_OK workflows=${workflowCount} composite=ok pricing_pr_summary=ok pricing_release_notes=ok status_page_sla_pr_summary=ok shopify_catalog_pr_summary=ok shopify_release_notes=ok regulatory_feed_pr_summary=ok regulatory_compliance_gate=ok pricing_digest=ok pricing_slack=ok pricing_teams=ok pricing_discord=ok pricing_pagerduty=ok pricing_datadog=ok pricing_opsgenie=ok pricing_grafana=ok pricing_gchat=ok pricing_telegram=ok pricing_resend=ok pricing_ntfy=ok pricing_mattermost=ok pricing_zulip=ok pricing_rocketchat=ok pricing_gitlab_issue=ok pricing_matrix=ok pricing_airtable=ok pricing_supabase=ok openapi_slack=ok openapi_teams=ok openapi_discord=ok openapi_pagerduty=ok openapi_datadog=ok openapi_opsgenie=ok openapi_grafana=ok openapi_gchat=ok openapi_telegram=ok openapi_resend=ok openapi_ntfy=ok openapi_mattermost=ok openapi_zulip=ok openapi_rocketchat=ok openapi_gitlab_issue=ok openapi_matrix=ok openapi_airtable=ok openapi_supabase=ok openapi_issue=ok openapi_changelog_pr_summary=ok openapi_sarif=ok sla_digest=ok sla_issue_digest=ok sla_teams=ok sla_release_gate=ok sla_pagerduty=ok sla_datadog=ok sla_opsgenie=ok sla_grafana=ok sla_gchat=ok sla_telegram=ok sla_resend=ok sla_ntfy=ok sla_airtable=ok sla_slack=ok sla_discord=ok sla_mattermost=ok sla_zulip=ok sla_rocketchat=ok sla_gitlab_issue=ok sla_matrix=ok sla_supabase=ok regulatory_digest=ok regulatory_issue_digest=ok regulatory_discord=ok regulatory_slack=ok regulatory_teams=ok regulatory_pagerduty=ok regulatory_datadog=ok regulatory_opsgenie=ok regulatory_grafana=ok regulatory_gchat=ok regulatory_telegram=ok regulatory_airtable=ok regulatory_ntfy=ok regulatory_mattermost=ok regulatory_zulip=ok regulatory_rocketchat=ok shopify_digest=ok shopify_issue_digest=ok shopify_slack=ok shopify_discord=ok shopify_teams=ok shopify_pagerduty=ok shopify_datadog=ok shopify_opsgenie=ok shopify_grafana=ok shopify_gchat=ok shopify_telegram=ok shopify_resend=ok shopify_ntfy=ok shopify_mattermost=ok shopify_zulip=ok shopify_rocketchat=ok shopify_airtable=ok shopify_gitlab_issue=ok shopify_matrix=ok regulatory_gitlab_issue=ok regulatory_matrix=ok release_notes=ok openapi_multi_env=ok pricing_archive=ok shopify_archive=ok sla_archive=ok regulatory_archive=ok openapi_archive=ok offline_logic=ok`);
