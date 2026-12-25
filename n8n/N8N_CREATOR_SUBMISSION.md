# n8n Creator Hub Submission Pack

New n8n creators can submit **1 workflow template at a time** (~1 week review). After 3 templates are approved, you unlock **Verified Creator** status (up to 4 parallel submissions and paid template eligibility).

Submit these 7 templates in order via the n8n Creator Portal (`https://creators.n8n.io/`):

---

## Submission #1 (Week 1): SaaS Pricing & Changelog Diff Slack Alert
- **File:** `n8n/saas-pricing-slack-alert.json`
- **Category:** Sales / Competitive Intelligence / DevOps
- **Title:** Daily B2B SaaS Pricing & Changelog Diff Alerts to Slack
- **Short Summary:** Monitor public competitor SaaS pricing pages and changelogs every 24 hours with deterministic semantic JSON diffing and send Slack alerts only when plans, prices, or changelog entries actually change.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters out unchanged runs (`diff.hasChanged === true`).
  4. Posts a concise price-change and new-entry summary to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`

---

## Submission #2 (Week 2): Vendor Status Page & SLA Incident Alert
- **File:** `n8n/status-page-sla-incident-alert.json`
- **Category:** DevOps / IT Operations / Engineering
- **Title:** Vendor Status Page & SLA Incident Alerts to Slack (15-Min Poll)
- **Short Summary:** Poll public vendor status pages (Statuspage.io, Instatus, or RSS/Atom) every 15 minutes with Apify Key-Value Store diffing and send Slack alerts only when an incident opens, escalates, or degrades.
- **How It Works:**
  1. Triggers every 15 minutes via Schedule Trigger.
  2. Calls `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanges === true` or `overallIndicator !== 'none'`.
  4. Posts the affected vendor, status indicator, and active incident count to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` (public Statuspage.io JSON). Run once manually to seed `STATUS_SNAPSHOTS` in Apify Key-Value Store.

---

## Submission #3 (Week 3): SEC EDGAR & Federal Register Async Webhook Digest
- **File:** `n8n/sec-edgar-async-webhook-digest.json`
- **Category:** Compliance / Legal Ops / Finance
- **Title:** SEC EDGAR & Federal Register Compliance Digest (Async Webhook + Secret Validation)
- **Short Summary:** Start a scheduled regulatory scan asynchronously on Apify without holding open HTTP connections, verify the incoming webhook secret header and dataset ID format, fetch normalized alerts, and post only new filings/rules to Slack.
- **How It Works:**
  1. Starts `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) asynchronously with an `ACTOR.RUN.SUCCEEDED` webhook.
  2. Validates `x-apify-webhook-secret`, `eventType`, and `defaultDatasetId` before making any downstream request.
  3. Fetches normalized items from Apify Dataset API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}` and filters for `diff.hasChanges === true`.
  4. Posts a compact digest to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Replace `secUserAgent` in the HTTP Request JSON body with your organization name and contact email per SEC EDGAR fair-access policy.

---

## Submission #4 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Slack Alert
- **File:** `n8n/shopify-catalog-price-drop-alert.json`
- **Category:** E-commerce / Merchandising / Competitive Intelligence
- **Title:** Daily Shopify Price-Drop & App-Stack Change Alerts to Slack
- **Short Summary:** Scan public Shopify storefronts without headless browsers to catch product discounts, theme metadata, and detected public apps/pixels (Klaviyo, Recharge, Yotpo, Judge.me, Gorgias), then alert your Slack channel.
- **How It Works:**
  1. Runs daily on a schedule.
  2. Calls `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) via `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for store summaries with discounts/apps or individual discounted products.
  4. Formats and sends a Slack alert with prices, discount percentage, and detected storefront apps.
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`

---

## Submission #5 (Post-Verification): SaaS Pricing & Changelog Discord Alert
- **File:** `n8n/saas-pricing-discord-alert.json`
- **Category:** Sales / Competitive Intelligence / DevOps
- **Title:** Daily B2B SaaS Pricing & Changelog Diff Alerts to Discord
- **Short Summary:** Monitor public competitor SaaS pricing pages and changelogs every 24 hours with deterministic JSON diffing and send Discord channel alerts only when plans, prices, or changelog entries change.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters out unchanged runs (`diff.hasChanged === true`).
  4. Posts a concise price-change and new-entry summary to Discord (`$env.DISCORD_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL`

---

## Submission #6 (Post-Verification): Vendor Status Page & SLA MS Teams Alert
- **File:** `n8n/status-page-teams-alert.json`
- **Category:** DevOps / IT Operations / Engineering
- **Title:** Vendor Status Page & SLA Incident Alerts to MS Teams (15-Min Poll)
- **Short Summary:** Poll public vendor status pages (Statuspage.io, Instatus, or RSS/Atom) every 15 minutes with Apify Key-Value Store diffing and send Microsoft Teams alerts only when an incident opens, escalates, or degrades.
- **How It Works:**
  1. Triggers every 15 minutes via Schedule Trigger.
  2. Calls `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanges === true` or `overallIndicator !== 'none'`.
  4. Posts the affected vendor, status indicator, and active incident count to Microsoft Teams (`$env.TEAMS_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` (public Statuspage.io JSON). Run once manually to seed `STATUS_SNAPSHOTS` in Apify Key-Value Store.

---

## Submission #7 (Post-Verification): SEC EDGAR & Federal Register Sync Compliance Digest
- **File:** `n8n/sec-edgar-compliance-digest.json`
- **Category:** Compliance / Legal Ops / Finance
- **Title:** SEC EDGAR & Federal Register Compliance Digest to Slack (Sync)
- **Short Summary:** Run a daily synchronous regulatory scan against public Federal Register and SEC EDGAR feeds with Apify Key-Value Store diffing and post only new filings or rules to Slack.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanges === true` so duplicate filings are ignored.
  4. Posts the source, target, and new alert count to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Replace `secUserAgent` in the HTTP Request JSON body with your organization name and contact email per SEC EDGAR fair-access policy.
