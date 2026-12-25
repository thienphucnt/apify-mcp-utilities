# n8n Creator Hub Submission Pack

New n8n creators can submit **1 workflow template at a time** (~1 week review). After 3 templates are approved, you unlock **Verified Creator** status (up to 4 parallel submissions and paid template eligibility).

Submit these 8 templates in order via the n8n Creator Portal (`https://creators.n8n.io/`):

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

## Submission #8 (Post-Verification): OpenAPI Breaking-Change Alert to Slack
- **File:** `n8n/openapi-breaking-change-alert.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Slack
- **Short Summary:** Monitor a public OpenAPI or Swagger specification on a schedule (or compare against `baselineSpecUrl`) and post a Slack alert only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasBreakingChanges === true` so non-breaking additions or unchanged runs stay silent.
  4. Posts the API title, version, breaking count, and non-breaking count to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-snapshot"`. Run once manually to save the initial snapshot in Apify Key-Value Store.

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

---

## Submission #8 (Post-Verification): OpenAPI Breaking-Change Alert to Slack
- **File:** `n8n/openapi-breaking-change-alert.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Slack
- **Short Summary:** Monitor a public OpenAPI or Swagger specification on a schedule (or compare against `baselineSpecUrl`) and post a Slack alert only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasBreakingChanges === true` so non-breaking additions or unchanged runs stay silent.
  4. Posts the API title, version, breaking count, and non-breaking count to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-snapshot"`. Run once manually to save the initial snapshot in Apify Key-Value Store.

---

## Submission #9 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Discord Alert
- **File:** `n8n/shopify-catalog-discord-alert.json`
- **Category:** E-Commerce / Competitive Intelligence / Merchandising
- **Title:** Daily Shopify Price-Drop & App-Stack Alerts to Discord
- **Short Summary:** Scan public Shopify storefronts on a daily schedule without headless browsers and post Discord alerts when discounted products or installed public apps/themes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `store-summary` records with discounts or detected apps, or `product` records with `discountPercent > 0`.
  4. Posts the store summary or discounted product link to Discord (`$env.DISCORD_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` with `maxProductsPerStore: 50`. Replace `storeUrls` with any public Shopify storefront URL.

---

## Submission #10 (Post-Verification): OpenAPI Breaking-Change Alert to Discord
- **File:** `n8n/openapi-breaking-change-discord-alert.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Discord
- **Short Summary:** Monitor a public OpenAPI or Swagger specification on a daily schedule (or compare against `baselineSpecUrl`) and post a formatted Discord embed alert only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasBreakingChanges === true` so non-breaking additions or unchanged runs stay silent.
  4. Posts a Discord embed with API title, version, breaking count, non-breaking count, and spec source (`$env.DISCORD_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-snapshot"`. Run once manually to save the initial snapshot in Apify Key-Value Store.

---

## Submission #11 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to Slack
- **File:** `n8n/regulatory-feed-slack-alert.json`
- **Category:** Compliance / Legal / Finance / Regulatory Monitoring
- **Title:** Daily Federal Register & SEC EDGAR Filing Alerts to Slack
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) on a daily schedule and post a Slack Block Kit alert only when new filings or documents appear.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanges === true` and `diff.newAlerts.length > 0` so unchanged runs stay silent.
  4. Posts a Slack Block Kit message with new/unchanged counts and direct links for up to 3 new alerts (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default targets are agency `securities-and-exchange-commission` and CIK `0000320193` with `forms: ["10-K", "10-Q", "8-K"]`. Set a descriptive `secUserAgent` with your app name and contact email before running.

---

## Submission #12 (Post-Verification): Status Page & SLA Incident Alert to Discord
- **File:** `n8n/status-page-sla-discord-alert.json`
- **Category:** DevOps / SRE / Incident Management
- **Title:** 15-Minute Vendor Status Page & SLA Alerts to Discord
- **Short Summary:** Monitor public Statuspage.io, Instatus, or RSS/Atom vendor status pages every 15 minutes and post a color-coded Discord embed when status changes or degrades.
- **How It Works:**
  1. Triggers every 15 minutes via Schedule Trigger.
  2. Calls `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanges === true` or `overallIndicator !== 'none'` so healthy unchanged checks stay silent.
  4. Posts a Discord embed with vendor name, description, indicator severity, active incident count, and change flag (`$env.DISCORD_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "STATUS_SNAPSHOTS"`. Run once manually to save the initial snapshot in Apify Key-Value Store.

---

## Submission #13 (Post-Verification): SaaS Pricing & Changelog Diff Alert to Microsoft Teams
- **File:** `n8n/saas-pricing-teams-alert.json`
- **Category:** Product / Competitive Intelligence / Revenue Operations
- **Title:** Daily SaaS Pricing & Changelog Diff Alerts to Microsoft Teams
- **Short Summary:** Monitor competitor public B2B SaaS pricing pages and changelogs every 24 hours with semantic JSON diffing and post a Microsoft Teams MessageCard only when plans or release notes change.
- **How It Works:**
  1. Triggers every 24 hours via Schedule Trigger.
  2. Calls `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasChanged === true` so unchanged runs stay silent.
  4. Posts a formatted Microsoft Teams MessageCard with domain, price-change count, and new changelog entry count (`$env.TEAMS_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `linear.app` with `snapshotStoreKey: "saas-pricing-changelog-snapshots"`. Run once manually to save the baseline snapshot in Apify Key-Value Store before enabling the schedule.

---

## Submission #14 (Post-Verification): OpenAPI Breaking-Change Alert to Microsoft Teams
- **File:** `n8n/openapi-breaking-change-teams-alert.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Microsoft Teams
- **Short Summary:** Monitor a public OpenAPI or Swagger specification on a daily schedule (or compare against `baselineSpecUrl`) and post a Microsoft Teams MessageCard only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters for `diff.hasBreakingChanges === true` so non-breaking additions or unchanged runs stay silent.
  4. Posts a formatted Microsoft Teams MessageCard with API title, version, breaking count, and non-breaking count (`$env.TEAMS_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-snapshot"`. Run once manually to save the initial snapshot in Apify Key-Value Store before enabling the schedule.

---

## Submission #17 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Async Webhook Alert
- **File:** `n8n/shopify-catalog-async-webhook-alert.json`
- **Category:** E-commerce / Competitive Intelligence / Marketing Ops
- **Title:** Daily Shopify Price-Drop & App-Stack Alerts to Slack (Async Webhook)
- **Short Summary:** Start a scheduled public Shopify storefront scan asynchronously on Apify without holding open HTTP connections, verify the incoming webhook secret header and dataset ID format, fetch normalized catalog and app-stack items, and post discounted products or store summaries to Slack.
- **How It Works:**
  1. Starts `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) asynchronously with an `ACTOR.RUN.SUCCEEDED` webhook.
  2. Validates `x-apify-webhook-secret`, `eventType`, and `defaultDatasetId` before making any downstream request.
  3. Fetches normalized items from Apify Dataset API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}` and filters for `store-summary` signals or `product` records with `discountPercent > 0`.
  4. Posts a concise summary or price-drop alert to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` with `maxProductsPerStore: 50`. Replace `storeUrls` in **Start Apify Run (Async)** with any public Shopify storefront URLs before activating the schedule.

---

## Submission #15 (Post-Verification): SaaS Pricing & Changelog Async Webhook Alert
- **File:** `n8n/saas-pricing-async-webhook-alert.json`
- **Category:** Sales / Competitive Intelligence / DevOps
- **Title:** Daily SaaS Pricing & Changelog Diff Alerts to Slack (Async Webhook)
- **Short Summary:** Start a scheduled SaaS pricing and changelog scan asynchronously on Apify without holding open HTTP connections, verify the incoming webhook secret header and dataset ID format, fetch normalized diffs, and post only actual changes to Slack.
- **How It Works:**
  1. Starts `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) asynchronously with an `ACTOR.RUN.SUCCEEDED` webhook.
  2. Validates `x-apify-webhook-secret`, `eventType`, and `defaultDatasetId` before making any downstream request.
  3. Fetches normalized items from Apify Dataset API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}` and filters for `diff.hasChanged === true`.
  4. Posts a concise price-change and new-entry summary to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `linear.app` with `snapshotStoreKey: "saas-pricing-changelog-snapshots"`. Run once manually to save the baseline snapshot in Apify Key-Value Store before enabling the schedule.

---

## Submission #16 (Post-Verification): OpenAPI Breaking-Change Async Webhook Alert
- **File:** `n8n/openapi-breaking-change-async-webhook.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Slack (Async Webhook)
- **Short Summary:** Start a scheduled OpenAPI spec diff asynchronously on Apify without holding open HTTP connections, verify the incoming webhook secret header and dataset ID format, fetch normalized diff items, and post breaking-change alerts to Slack.
- **How It Works:**
  1. Starts `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) asynchronously with an `ACTOR.RUN.SUCCEEDED` webhook.
  2. Validates `x-apify-webhook-secret`, `eventType`, and `defaultDatasetId` before making any downstream request.
  3. Fetches normalized items from Apify Dataset API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}` and filters for `diff.hasBreakingChanges === true`.
  4. Posts a concise breaking and non-breaking count summary to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-snapshot"`. Run once manually to save the baseline snapshot in Apify Key-Value Store before enabling the schedule.
