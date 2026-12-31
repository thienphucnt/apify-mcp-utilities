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

---

## Submission #18 (Post-Verification): Vendor Status Page & SLA Incident Async Webhook Alert
- **File:** `n8n/status-page-sla-async-webhook-alert.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** Vendor Status Page & SLA Incident Alerts to Slack (Async Webhook)
- **Short Summary:** Start a scheduled public status page scan asynchronously on Apify without holding open HTTP connections, verify the incoming webhook secret header and dataset ID format, fetch normalized incident and component diffs, and post degraded or changed vendor alerts to Slack.
- **How It Works:**
  1. Starts `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) asynchronously with an `ACTOR.RUN.SUCCEEDED` webhook.
  2. Validates `x-apify-webhook-secret`, `eventType`, and `defaultDatasetId` before making any downstream request.
  3. Fetches normalized items from Apify Dataset API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}` and filters for `diff.hasChanges === true` or `overallIndicator !== "none"`.
  4. Posts a concise incident and active-count summary to Slack (`$env.SLACK_WEBHOOK_URL`).
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "STATUS_SNAPSHOTS"`. Run once manually to save the baseline snapshot in Apify Key-Value Store before enabling the 15-minute schedule.

---

## Submission #19 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to Discord
- **File:** `n8n/regulatory-feed-discord-alert.json`
- **Category:** Legal / Compliance / FinTech Ops
- **Title:** Daily Federal Register & SEC EDGAR Alerts to Discord
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings (10-K, 10-Q, 8-K) on a daily schedule, diff against a persistent Apify Key-Value Store baseline, and post a formatted Discord embed only when new regulatory items appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) daily via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasChanges === true` and `diff.newAlerts.length > 0` so unchanged runs stay silent.
  3. Posts a Discord embed listing up to 3 new filings or rules with category tags, dates, links, and unchanged counts to `$env.DISCORD_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors SEC (`securities-and-exchange-commission`) and Apple CIK `0000320193` (`10-K`, `10-Q`, `8-K`). Set a descriptive `secUserAgent` with your app name and contact email, and run once manually to seed the baseline snapshot before enabling the schedule.


---

## Submission #20 (Post-Verification): Shopify Catalog & Tech-Stack Alert to MS Teams
- **File:** `n8n/shopify-catalog-teams-alert.json`
- **Category:** E-Commerce / Competitive Intelligence / Merchandising Ops
- **Title:** Daily Shopify Price-Drop & App-Stack Alerts to MS Teams
- **Short Summary:** Scan public Shopify storefronts daily without headless browsers, detect discounted products, theme changes, and installed apps/pixels, and post a formatted Microsoft Teams MessageCard when signals appear.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) daily via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters for `store-summary` items with discounts or detected apps, or `product` items with `discountPercent > 0`.
  3. Posts a Microsoft Teams MessageCard (`@type: MessageCard`) with store, discount, theme, app-stack facts, and a direct link to `$env.TEAMS_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` with `maxProductsPerStore: 50`. Replace `storeUrls` in **Scan Public Shopify Store (Apify)** with any public Shopify storefront URLs before activating the schedule.

---

## Submission #21 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to MS Teams
- **File:** `n8n/regulatory-feed-teams-alert.json`
- **Category:** Legal / Compliance / FinTech Ops
- **Title:** Daily Federal Register & SEC EDGAR Alerts to MS Teams
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings (10-K, 10-Q, 8-K) on a daily schedule, diff against a persistent Apify Key-Value Store baseline, and post a formatted Microsoft Teams MessageCard only when new regulatory items appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) daily via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasChanges === true` and `diff.newAlerts.length > 0` so unchanged runs stay silent.
  3. Posts a Microsoft Teams MessageCard (`@type: MessageCard`) listing up to 3 new filings or rules with category tags, dates, facts, and a direct link to `$env.TEAMS_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors SEC (`securities-and-exchange-commission`) and Apple CIK `0000320193` (`10-K`, `10-Q`, `8-K`). Set a descriptive `secUserAgent` with your app name and contact email, and run once manually to seed the baseline snapshot before enabling the schedule.


---

## Submission #22 (Post-Verification): OpenAPI Breaking-Change Alert to Email (SMTP)
- **File:** `n8n/openapi-breaking-change-email-alert.json`
- **Category:** Developer Tools / API Governance / DevOps
- **Title:** Daily OpenAPI Breaking-Change Alerts via Email (SMTP)
- **Short Summary:** Monitor any public OpenAPI 2.0/3.0/3.1 spec daily against a persistent Apify Key-Value Store snapshot and send an SMTP email alert only when breaking changes appear.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) daily via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasBreakingChanges === true` so non-breaking or unchanged runs stay silent.
  3. Sends a plain-text SMTP email with API title, version, source URL, and breaking/non-breaking counts from `$env.ALERT_EMAIL_FROM` to `$env.ALERT_EMAIL_TO`.
- **Required Env Vars:** `APIFY_TOKEN`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (plus n8n SMTP credential)
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-snapshot`. Run once manually to seed the baseline snapshot before activating the schedule.


---

## Submission #23 (Post-Verification): SaaS Pricing & Changelog Alert to Email (SMTP)
- **File:** `n8n/saas-pricing-email-alert.json`
- **Category:** Competitive Intelligence / Product Marketing / RevOps
- **Title:** Daily SaaS Pricing & Changelog Alerts via Email (SMTP)
- **Short Summary:** Monitor competitor SaaS pricing pages and changelogs daily using semantic JSON diffing against a persistent Apify Key-Value Store snapshot and send an SMTP email alert only when real changes appear.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) daily via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasChanged === true` so unchanged runs stay silent.
  3. Sends a plain-text SMTP email with target domain, price-change count, and new changelog entry count from `$env.ALERT_EMAIL_FROM` to `$env.ALERT_EMAIL_TO`.
- **Required Env Vars:** `APIFY_TOKEN`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (plus n8n SMTP credential)
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-changelog-snapshots`. Run once manually to seed the baseline snapshot before activating the schedule.


---

## Submission #24 (Post-Verification): Vendor Status Page & SLA Incident Alert to Email (SMTP)
- **File:** `n8n/status-page-sla-email-alert.json`
- **Category:** DevOps / SRE / Incident Management
- **Title:** 15-Minute Vendor Status Page & SLA Alerts via Email (SMTP)
- **Short Summary:** Poll public Statuspage.io, Instatus, or RSS/Atom vendor status pages every 15 minutes against a persistent Apify Key-Value Store baseline and send an SMTP email alert only when status degrades or changes.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters for `diff.hasChanges === true` or `overallIndicator !== 'none'` so healthy unchanged checks stay silent.
  3. Sends a plain-text SMTP email with vendor page name, indicator, description, active incident count, and change flag from `$env.ALERT_EMAIL_FROM` to `$env.ALERT_EMAIL_TO`.
- **Required Env Vars:** `APIFY_TOKEN`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (plus n8n SMTP credential)
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_SNAPSHOTS`. Run once manually to seed the baseline snapshot before activating the 15-minute schedule.


---

## Submission #25 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Alert to Email (SMTP)
- **File:** `n8n/shopify-catalog-email-alert.json`
- **Category:** Ecommerce / Merchandising / Competitive Intelligence
- **Title:** Daily Shopify Price-Drop & App-Stack Alerts via Email (SMTP)
- **Short Summary:** Scan public Shopify storefronts daily without headless browsers to detect discounted products, theme metadata, and installed public apps/pixels, and send an SMTP email alert only when discounts or app signals are found.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters for `store-summary` records with discounts/apps or `product` records with `discountPercent > 0`.
  3. Sends a plain-text SMTP email with store summary or product price-drop details from `$env.ALERT_EMAIL_FROM` to `$env.ALERT_EMAIL_TO`.
- **Required Env Vars:** `APIFY_TOKEN`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (plus n8n SMTP credential)
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Run once manually to verify dataset output before activating the daily schedule.


---

## Submission #26 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to Email (SMTP)
- **File:** `n8n/regulatory-feed-email-alert.json`
- **Category:** Compliance / Legal / Finance
- **Title:** Daily Federal Register & SEC EDGAR Alerts via Email (SMTP)
- **Short Summary:** Monitor public Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) against a persistent Apify Key-Value Store baseline and send an SMTP email alert only when new items appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasChanges === true` and `diff.newAlerts.length > 0` so unchanged runs stay silent.
  3. Sends a plain-text SMTP email with source, target, new alert count, unchanged count, and up to 5 alert items from `$env.ALERT_EMAIL_FROM` to `$env.ALERT_EMAIL_TO`.
- **Required Env Vars:** `APIFY_TOKEN`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (plus n8n SMTP credential)
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register plus CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_ALERT_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email and run once manually to seed the baseline before activating the daily schedule.


---

## Submission #27 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Async Webhook Alert
- **File:** `n8n/regulatory-feed-async-webhook-alert.json`
- **Category:** Compliance / Legal / Finance
- **Title:** Daily Federal Register & SEC EDGAR Async Webhook Alerts to Slack
- **Short Summary:** Start a daily Federal Register and SEC EDGAR scan asynchronously on Apify without holding open HTTP connections, verify `x-apify-webhook-secret` and `defaultDatasetId`, and post Slack Block Kit alerts only when new filings or rules appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) daily via `POST /runs?memory=256` with an `ACTOR.RUN.SUCCEEDED` webhook and `x-apify-webhook-secret` header template.
  2. Validates `x-apify-webhook-secret === $env.APIFY_WEBHOOK_SECRET`, `eventType === 'ACTOR.RUN.SUCCEEDED'`, and `defaultDatasetId` against `/^[A-Za-z0-9_-]{8,64}$/` before fetching dataset items.
  3. Filters for `diff.hasChanges === true` and `diff.newAlerts.length > 0` so unchanged runs stay silent.
  4. Posts a Slack Block Kit alert with new/unchanged counts and up to 3 filing or rule links to `$env.SLACK_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register plus CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_ALERT_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email and run once manually to seed the baseline before enabling the schedule.


---

## Submission #28 (Post-Verification): OpenAPI Breaking-Change Alert to GitHub Issue
- **File:** `n8n/openapi-breaking-change-github-issue.json`
- **Category:** DevOps / API Governance / Engineering
- **Title:** Daily OpenAPI Breaking-Change Alerts as GitHub Issues
- **Short Summary:** Monitor public OpenAPI 2.0/3.0/3.1 specs daily against a persistent Apify Key-Value Store snapshot and automatically open a labeled GitHub Issue (`openapi`, `breaking-change`) only when `diff.hasBreakingChanges` is true.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so unchanged or non-breaking runs stay silent.
  3. Posts a new GitHub Issue to `https://api.github.com/repos/$env.GITHUB_OWNER/$env.GITHUB_REPO/issues` using `Authorization: Bearer {{ $env.GITHUB_TOKEN }}` with breaking and non-breaking counts.
- **Required Env Vars:** `APIFY_TOKEN`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` (`snapshotKey: openapi-petstore-snapshot`). Run once manually to seed the baseline before activating the daily schedule.


---

## Submission #29 (Post-Verification): SaaS Pricing & Changelog Diff to GitHub Issue
- **File:** `n8n/saas-pricing-github-issue.json`
- **Category:** Product Marketing / Competitive Intelligence / Engineering
- **Title:** Daily SaaS Pricing & Changelog Alerts as GitHub Issues
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs daily against a persistent Apify Key-Value Store snapshot and automatically open a labeled GitHub Issue (`pricing-monitor`, `competitor-update`) only when `diff.hasChanged` is true.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs stay silent.
  3. Posts a new GitHub Issue to `https://api.github.com/repos/$env.GITHUB_OWNER/$env.GITHUB_REPO/issues` using `Authorization: Bearer {{ $env.GITHUB_TOKEN }}` with price change and new changelog entry counts.
- **Required Env Vars:** `APIFY_TOKEN`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`, `snapshotStoreKey: saas-pricing-changelog-snapshots`). Run once manually to seed the baseline before activating the daily schedule.


---

## Submission #30 (Post-Verification): Vendor Status Page & SLA Diff to GitHub Issue
- **File:** `n8n/status-page-sla-github-issue.json`
- **Category:** DevOps / SRE / Engineering
- **Title:** Vendor Status Page & SLA Incident Alerts as GitHub Issues
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and automatically open a labeled GitHub Issue (`status-monitor`, `vendor-incident`) only when `diff.hasChanges` is true or `overallIndicator !== 'none'`.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none'))` so healthy, unchanged runs stay silent.
  3. Posts a new GitHub Issue to `https://api.github.com/repos/$env.GITHUB_OWNER/$env.GITHUB_REPO/issues` using `Authorization: Bearer {{ $env.GITHUB_TOKEN }}` with active, new, updated, and resolved incident counts.
- **Required Env Vars:** `APIFY_TOKEN`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` (`snapshotStoreKey: STATUS_SNAPSHOTS`). Run once manually to seed the baseline before activating the 15-minute schedule.


---

## Submission #31 (Post-Verification): Shopify Catalog Price-Drop & Tech-Stack to GitHub Issue
- **File:** `n8n/shopify-catalog-github-issue.json`
- **Category:** E-commerce / Competitive Intelligence / Engineering
- **Title:** Daily Shopify Catalog Price-Drop & Tech-Stack Alerts as GitHub Issues
- **Short Summary:** Scan public Shopify storefronts daily without headless browsers and automatically open a labeled GitHub Issue (`shopify-monitor`, `catalog-signal`) when discounted products or installed public apps/pixels are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))` so stores with no discounts or app signals stay silent.
  3. Posts a new GitHub Issue to `https://api.github.com/repos/$env.GITHUB_OWNER/$env.GITHUB_REPO/issues` using `Authorization: Bearer {{ $env.GITHUB_TOKEN }}` with store summary or product discount details.
- **Required Env Vars:** `APIFY_TOKEN`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Run once manually to verify the generated issue payload before activating the daily schedule.


---

## Submission #32 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to GitHub Issue
- **File:** `n8n/regulatory-feed-github-issue.json`
- **Category:** Compliance / Legal Ops / Engineering
- **Title:** Daily Federal Register & SEC EDGAR Alerts as GitHub Issues
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) daily against a persistent Apify Key-Value Store snapshot and automatically open a labeled GitHub Issue (`regulatory-monitor`, `compliance-alert`) only when `diff.hasChanges` is true and new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0)` so unchanged runs stay silent.
  3. Posts a new GitHub Issue to `https://api.github.com/repos/$env.GITHUB_OWNER/$env.GITHUB_REPO/issues` using `Authorization: Bearer {{ $env.GITHUB_TOKEN }}` with new/unchanged counts and up to 5 alert links.
- **Required Env Vars:** `APIFY_TOKEN`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register plus CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_ALERT_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email and run once manually to seed the baseline before activating the daily schedule.


---

## Submission #33 (Post-Verification): SaaS Pricing & Changelog Diff to Notion Database
- **File:** `n8n/saas-pricing-notion-database.json`
- **Category:** Product Marketing / Competitive Intelligence / Operations
- **Title:** Daily SaaS Pricing & Changelog Sync to Notion Database
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs daily against a persistent Apify Key-Value Store snapshot and automatically create a structured Notion database page (`Name`, `Domain`, `Price Changes`, `Changelog Entries`) only when `diff.hasChanged` is true.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs stay silent.
  3. Creates a new page in `https://api.notion.com/v1/pages` (`Notion-Version: 2022-06-28`) using `Authorization: Bearer {{ $env.NOTION_TOKEN }}` and `$env.NOTION_DATABASE_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`, `snapshotStoreKey: saas-pricing-changelog-snapshots`). Share your target Notion database with your integration (`Name` Title, `Domain` Text, `Price Changes` Number, `Changelog Entries` Number) and run once manually to seed the baseline before activating the daily schedule.

---

## Submission #34 (Post-Verification): OpenAPI Breaking-Change Alert to Notion Database
- **File:** `n8n/openapi-breaking-change-notion-database.json`
- **Category:** API Governance / DevOps / Engineering
- **Title:** Daily OpenAPI Breaking-Change Sync to Notion Database
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec daily against a persistent Apify Key-Value Store snapshot and automatically create a structured Notion database page (`Name`, `Spec`, `Breaking Changes`, `Non-Breaking Changes`) only when `diff.hasBreakingChanges` is true.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so non-breaking or unchanged runs stay silent.
  3. Creates a new page in `https://api.notion.com/v1/pages` (`Notion-Version: 2022-06-28`) using `Authorization: Bearer {{ $env.NOTION_TOKEN }}` and `$env.NOTION_DATABASE_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` (`snapshotKey: openapi-petstore-snapshot`). Share your target Notion database with your integration (`Name` Title, `Spec` Text, `Breaking Changes` Number, `Non-Breaking Changes` Number) and run once manually to seed the baseline before activating the daily schedule.

---

## Submission #35 (Post-Verification): Shopify Catalog Price-Drop & Tech-Stack to Notion Database
- **File:** `n8n/shopify-catalog-notion-database.json`
- **Category:** E-commerce / Competitive Intelligence / Operations
- **Title:** Daily Shopify Catalog Price-Drop & Tech-Stack Sync to Notion Database
- **Short Summary:** Scan public Shopify storefronts daily without headless browsers and automatically create a structured Notion database page (`Name`, `Store`, `Discounted`, `Apps`) when discounted products or installed public apps/pixels are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))` so stores with no discounts or app signals stay silent.
  3. Creates a new page in `https://api.notion.com/v1/pages` (`Notion-Version: 2022-06-28`) using `Authorization: Bearer {{ $env.NOTION_TOKEN }}` and `$env.NOTION_DATABASE_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Share your target Notion database with your integration (`Name` Title, `Store` Text, `Discounted` Number, `Apps` Text) and run once manually to verify the generated page before activating the daily schedule.


---

## Submission #36 (Post-Verification): Vendor Status Page & SLA Diff to Notion Database
- **File:** `n8n/status-page-sla-notion-database.json`
- **Category:** DevOps / Reliability / Vendor Operations
- **Title:** Vendor Status Page & SLA Diff Sync to Notion Database
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against an Apify Key-Value Store snapshot and automatically create a structured Notion database page (`Name`, `Vendor`, `Status`, `Incidents`) when `diff.hasChanges` is true, `overallIndicator !== 'none'`, or active incidents are detected.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs stay silent.
  3. Creates a new page in `https://api.notion.com/v1/pages` (`Notion-Version: 2022-06-28`) using `Authorization: Bearer {{ $env.NOTION_TOKEN }}` and `$env.NOTION_DATABASE_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` (`snapshotStoreKey: STATUS_SNAPSHOTS`, `computeDiff: true`). Share your target Notion database with your integration (`Name` Title, `Vendor` Text, `Status` Text, `Incidents` Number) and run once manually to seed the baseline before activating the schedule.

---

## Submission #37 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Diff to Notion Database
- **File:** `n8n/regulatory-feed-notion-database.json`
- **Category:** Compliance / Legal Ops / Finance
- **Title:** Daily Regulatory Feed (Federal Register & SEC EDGAR) Sync to Notion Database
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) daily against an Apify Key-Value Store snapshot and automatically create a structured Notion database page (`Name`, `Source`, `Target`, `New Alerts`) only when `diff.hasChanges` is true and new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && ((Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0) || (Array.isArray($json.items) && $json.items.length > 0)))` so unchanged runs stay silent.
  3. Creates a new page in `https://api.notion.com/v1/pages` (`Notion-Version: 2022-06-28`) using `Authorization: Bearer {{ $env.NOTION_TOKEN }}` and `$env.NOTION_DATABASE_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register plus CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_ALERT_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email, share your target Notion database with your integration (`Name` Title, `Source` Text, `Target` Text, `New Alerts` Number), and run once manually to seed the baseline before activating the daily schedule.


---

## Submission #38 (Post-Verification): OpenAPI Breaking-Change Alert to Linear Issue
- **File:** `n8n/openapi-breaking-change-linear-issue.json`
- **Category:** API Governance / DevOps / Engineering
- **Title:** Daily OpenAPI Breaking-Change Sync to Linear Issue
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec daily against a persistent Apify Key-Value Store snapshot and automatically create a Linear issue via GraphQL (`issueCreate`) with breaking-change details only when `diff.hasBreakingChanges` is true.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so non-breaking or unchanged runs stay silent.
  3. Sends a GraphQL `issueCreate` mutation to `https://api.linear.app/graphql` using `Authorization: {{ $env.LINEAR_API_KEY }}` and `$env.LINEAR_TEAM_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `LINEAR_API_KEY`, `LINEAR_TEAM_ID`
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` (`snapshotKey: openapi-petstore-linear-snapshot`). Set `LINEAR_TEAM_ID` to your Linear team UUID and run once manually to seed the baseline before activating the daily schedule.

---

## Submission #39 (Post-Verification): SaaS Pricing & Changelog Diff to Linear Issue
- **File:** `n8n/saas-pricing-linear-issue.json`
- **Category:** Product Marketing / Competitive Intelligence / Engineering
- **Title:** Daily SaaS Pricing & Changelog Sync to Linear Issue
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs daily against a persistent Apify Key-Value Store snapshot and automatically create a Linear issue via GraphQL (`issueCreate`) with price-change and changelog details only when `diff.hasChanged` is true.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges))` so unchanged runs stay silent.
  3. Sends a GraphQL `issueCreate` mutation to `https://api.linear.app/graphql` using `Authorization: {{ $env.LINEAR_API_KEY }}` and `$env.LINEAR_TEAM_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `LINEAR_API_KEY`, `LINEAR_TEAM_ID`
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-linear-snapshots`. Set `LINEAR_TEAM_ID` to your Linear team UUID and run once manually to seed the baseline before activating the daily schedule.

---

## Submission #40 (Post-Verification): Vendor Status Page & SLA Diff to Linear Issue
- **File:** `n8n/status-page-sla-linear-issue.json`
- **Category:** SRE / Incident Response / Engineering
- **Title:** Vendor Status Page & SLA Incident Sync to Linear Issue
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against an Apify Key-Value Store snapshot and automatically create a Linear issue via GraphQL (`issueCreate`) with incident details only when `diff.hasChanges` is true, `overallIndicator !== 'none'`, or active incidents exist.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs stay silent.
  3. Sends a GraphQL `issueCreate` mutation to `https://api.linear.app/graphql` using `Authorization: {{ $env.LINEAR_API_KEY }}` and `$env.LINEAR_TEAM_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `LINEAR_API_KEY`, `LINEAR_TEAM_ID`
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` (`snapshotStoreKey: STATUS_LINEAR_SNAPSHOTS`, `computeDiff: true`). Set `LINEAR_TEAM_ID` to your Linear team UUID and run once manually to seed the baseline before activating the 15-minute schedule.

---

## Submission #41 (Post-Verification): Shopify Catalog Price-Drop & Tech-Stack to Linear Issue
- **File:** `n8n/shopify-catalog-linear-issue.json`
- **Category:** E-Commerce / Competitive Intelligence / Engineering
- **Title:** Daily Shopify Catalog & Tech-Stack Sync to Linear Issue
- **Short Summary:** Scan public Shopify storefronts daily without headless browsers and automatically create a Linear issue via GraphQL (`issueCreate`) when discounted products or detected public apps/pixels are found.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))` so unchanged full-price items stay silent.
  3. Sends a GraphQL `issueCreate` mutation to `https://api.linear.app/graphql` using `Authorization: {{ $env.LINEAR_API_KEY }}` and `$env.LINEAR_TEAM_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `LINEAR_API_KEY`, `LINEAR_TEAM_ID`
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Set `LINEAR_TEAM_ID` to your Linear team UUID and run once manually to verify the Linear issue payload before activating the daily schedule.

---

## Submission #42 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Diff to Linear Issue
- **File:** `n8n/regulatory-feed-linear-issue.json`
- **Category:** Compliance / Legal Ops / Engineering
- **Title:** Daily Regulatory Feed Diff to Linear Issue
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) daily against an Apify Key-Value Store snapshot and automatically create a Linear issue via GraphQL (`issueCreate`) with alert details only when `diff.hasChanges` is true and new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && ((Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0) || (typeof $json.diff.newAlertsCount === 'number' && $json.diff.newAlertsCount > 0) || (Array.isArray($json.alerts) && $json.alerts.length > 0)))` so unchanged runs stay silent.
  3. Sends a GraphQL `issueCreate` mutation to `https://api.linear.app/graphql` using `Authorization: {{ $env.LINEAR_API_KEY }}` and `$env.LINEAR_TEAM_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `LINEAR_API_KEY`, `LINEAR_TEAM_ID`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register plus CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_ALERT_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email, set `LINEAR_TEAM_ID` to your Linear team UUID, and run once manually to seed the baseline before activating the daily schedule.

---

## Submission #43 (Post-Verification): OpenAPI Breaking-Change Alert to Jira Cloud Issue
- **File:** `n8n/openapi-breaking-change-jira-issue.json`
- **Category:** API Governance / Developer Platform / Engineering
- **Title:** OpenAPI Breaking-Change Alert to Jira Cloud Issue
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and automatically create a Jira Cloud issue via REST API v3 (`/rest/api/3/issue`) only when `diff.hasBreakingChanges` is true.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so unchanged specs and first-run baseline snapshots stay silent.
  3. Sends a Jira Cloud REST API v3 Atlassian Document Format (ADF) payload to `{{ $env.JIRA_BASE_URL }}/rest/api/3/issue` using `Authorization: Basic {{ $env.JIRA_BASIC_AUTH }}`, `$env.JIRA_PROJECT_KEY`, and optional `$env.JIRA_ISSUE_TYPE` (defaults to `Bug`).
- **Required Env Vars:** `APIFY_TOKEN`, `JIRA_BASE_URL`, `JIRA_BASIC_AUTH`, `JIRA_PROJECT_KEY` (optional: `JIRA_ISSUE_TYPE`)
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` (`snapshotKey: openapi-petstore-jira-snapshot`, `includeSchemas: false`, `maxEndpoints: 200`). Set `JIRA_BASIC_AUTH` to the base64 encoding of `your-email@example.com:your-jira-api-token` and run once manually to seed the baseline before activating the 24-hour schedule.

---

## Submission #44 (Post-Verification): SaaS Pricing & Changelog Diff to Jira Cloud Issue
- **File:** `n8n/saas-pricing-jira-issue.json`
- **Category:** Competitive Intelligence / Product Marketing / Engineering
- **Title:** SaaS Pricing & Changelog Diff to Jira Cloud Issue
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and automatically create a Jira Cloud issue via REST API v3 (`/rest/api/3/issue`) only when pricing or changelog changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Sends a Jira Cloud REST API v3 Atlassian Document Format (ADF) payload to `{{ $env.JIRA_BASE_URL }}/rest/api/3/issue` using `Authorization: Basic {{ $env.JIRA_BASIC_AUTH }}`, `$env.JIRA_PROJECT_KEY`, and optional `$env.JIRA_ISSUE_TYPE` (defaults to `Task`).
- **Required Env Vars:** `APIFY_TOKEN`, `JIRA_BASE_URL`, `JIRA_BASIC_AUTH`, `JIRA_PROJECT_KEY` (optional: `JIRA_ISSUE_TYPE`)
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-jira-snapshots`. Set `JIRA_BASIC_AUTH` to the base64 encoding of `your-email@example.com:your-jira-api-token` and run once manually to seed the baseline before activating the 24-hour schedule.

---

## Submission #45 (Post-Verification): Status Page & SLA Incident to Jira Cloud Issue
- **File:** `n8n/status-page-sla-jira-issue.json`
- **Category:** SRE / Incident Management / Engineering
- **Title:** Status Page & SLA Incident to Jira Cloud Issue
- **Short Summary:** Poll public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and automatically create a Jira Cloud issue via REST API v3 (`/rest/api/3/issue`) only when a vendor is degraded, experiencing an outage, or has incident changes.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none'))` so healthy status checks stay silent.
  3. Sends a Jira Cloud REST API v3 Atlassian Document Format (ADF) payload to `{{ $env.JIRA_BASE_URL }}/rest/api/3/issue` using `Authorization: Basic {{ $env.JIRA_BASIC_AUTH }}`, `$env.JIRA_PROJECT_KEY`, and optional `$env.JIRA_ISSUE_TYPE` (defaults to `Bug`).
- **Required Env Vars:** `APIFY_TOKEN`, `JIRA_BASE_URL`, `JIRA_BASIC_AUTH`, `JIRA_PROJECT_KEY` (optional: `JIRA_ISSUE_TYPE`)
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_SLA_JIRA_SNAPSHOTS`. Set `JIRA_BASIC_AUTH` to the base64 encoding of `your-email@example.com:your-jira-api-token` and run once manually to seed the baseline before activating the 15-minute schedule.


---

## Submission #46 (Post-Verification): Shopify Catalog Price-Drop & Tech-Stack to Jira Cloud Issue
- **File:** `n8n/shopify-catalog-jira-issue.json`
- **Category:** E-Commerce Intelligence / Competitive Monitoring / Engineering
- **Title:** Shopify Catalog Price-Drop & Tech-Stack to Jira Cloud Issue
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers and automatically create a Jira Cloud issue via REST API v3 (`/rest/api/3/issue`) when discounted products or installed public apps/pixels are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))` so stores with no discounts or detected apps stay silent.
  3. Sends a Jira Cloud REST API v3 Atlassian Document Format (ADF) payload to `{{ $env.JIRA_BASE_URL }}/rest/api/3/issue` using `Authorization: Basic {{ $env.JIRA_BASIC_AUTH }}`, `$env.JIRA_PROJECT_KEY`, and optional `$env.JIRA_ISSUE_TYPE` (defaults to `Task`).
- **Required Env Vars:** `APIFY_TOKEN`, `JIRA_BASE_URL`, `JIRA_BASIC_AUTH`, `JIRA_PROJECT_KEY` (optional: `JIRA_ISSUE_TYPE`)
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Set `JIRA_BASIC_AUTH` to the base64 encoding of `your-email@example.com:your-jira-api-token` and run once manually to verify the Jira payload before activating the 24-hour schedule.

---

## Submission #47 (Post-Verification): SEC EDGAR & Federal Register Alerts to Jira Cloud Issue
- **File:** `n8n/regulatory-feed-jira-issue.json`
- **Category:** Compliance / Legal Ops / Engineering
- **Title:** SEC EDGAR & Federal Register Alerts to Jira Cloud Issue
- **Short Summary:** Poll Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and automatically create a Jira Cloud issue via REST API v3 (`/rest/api/3/issue`) only when new regulatory alerts are detected.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && $json.diff.newAlerts && $json.diff.newAlerts.length > 0)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Sends a Jira Cloud REST API v3 Atlassian Document Format (ADF) payload to `{{ $env.JIRA_BASE_URL }}/rest/api/3/issue` using `Authorization: Basic {{ $env.JIRA_BASIC_AUTH }}`, `$env.JIRA_PROJECT_KEY`, and optional `$env.JIRA_ISSUE_TYPE` (defaults to `Task`).
- **Required Env Vars:** `APIFY_TOKEN`, `JIRA_BASE_URL`, `JIRA_BASIC_AUTH`, `JIRA_PROJECT_KEY` (optional: `JIRA_ISSUE_TYPE`)
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register and CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_JIRA_SNAPSHOTS`. Set `JIRA_BASIC_AUTH` to the base64 encoding of `your-email@example.com:your-jira-api-token` and run once manually to seed the baseline before activating the 24-hour schedule.

---

## Submission #48 (Post-Verification): OpenAPI Breaking-Change Alert to PagerDuty Incident
- **File:** `n8n/openapi-breaking-change-pagerduty.json`
- **Category:** API Governance / Incident Management / Engineering
- **Title:** OpenAPI Breaking-Change Alert to PagerDuty Incident
- **Short Summary:** Monitor any public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and trigger a PagerDuty Events API v2 incident (`/v2/enqueue`) only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so non-breaking diffs and first-run baseline snapshots stay silent.
  3. Sends a PagerDuty Events API v2 trigger payload to `https://events.pagerduty.com/v2/enqueue` with `$env.PAGERDUTY_ROUTING_KEY`, optional `$env.PAGERDUTY_SEVERITY` (defaults to `error`), deduplication key, and up to 10 breaking-change details.
- **Required Env Vars:** `APIFY_TOKEN`, `PAGERDUTY_ROUTING_KEY` (optional: `PAGERDUTY_SEVERITY`)
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-pagerduty-snapshot`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.

---

## Submission #49 (Post-Verification): SaaS Pricing & Changelog Diff to PagerDuty Incident
- **File:** `n8n/saas-pricing-pagerduty.json`
- **Category:** Competitive Intelligence / Pricing Ops / Incident Management
- **Title:** SaaS Pricing & Changelog Diff to PagerDuty Incident
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and trigger a PagerDuty Events API v2 incident (`/v2/enqueue`) only when semantic pricing or changelog changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Sends a PagerDuty Events API v2 trigger payload to `https://events.pagerduty.com/v2/enqueue` with `$env.PAGERDUTY_ROUTING_KEY`, optional `$env.PAGERDUTY_SEVERITY` (defaults to `warning`), deduplication key, and up to 10 price changes and changelog entries.
- **Required Env Vars:** `APIFY_TOKEN`, `PAGERDUTY_ROUTING_KEY` (optional: `PAGERDUTY_SEVERITY`)
- **Reviewer Setup Notes:** Default target is `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-pagerduty-snapshots`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.

---

## Submission #50 (Post-Verification): Vendor Status Page & SLA Incident to PagerDuty
- **File:** `n8n/status-page-sla-pagerduty.json`
- **Category:** SRE / Incident Management / Vendor SLA Monitoring
- **Title:** Vendor Status Page & SLA Incident to PagerDuty
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and trigger a PagerDuty Events API v2 incident (`/v2/enqueue`) only when degraded components, active incidents, or status changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs stay silent.
  3. Sends a PagerDuty Events API v2 trigger payload to `https://events.pagerduty.com/v2/enqueue` with `$env.PAGERDUTY_ROUTING_KEY`, optional `$env.PAGERDUTY_SEVERITY` (defaults to `error` or `critical`), deduplication key, and up to 10 active incidents.
- **Required Env Vars:** `APIFY_TOKEN`, `PAGERDUTY_ROUTING_KEY` (optional: `PAGERDUTY_SEVERITY`)
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_PAGERDUTY_SNAPSHOTS`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.

---

## Submission #51 (Post-Verification): Shopify Catalog & Price-Drop Alert to PagerDuty Incident
- **File:** `n8n/shopify-catalog-pagerduty.json`
- **Category:** E-Commerce / Competitive Intelligence / Incident Management
- **Title:** Shopify Catalog & Price-Drop Alert to PagerDuty Incident
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers and trigger a PagerDuty Events API v2 incident (`/v2/enqueue`) only when price drops, out-of-stock products, or installed public apps/pixels are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && ($json.discountPercent > 0 || $json.available === false)))` so quiet storefronts and in-stock full-price products stay silent.
  3. Sends a PagerDuty Events API v2 trigger payload to `https://events.pagerduty.com/v2/enqueue` with `$env.PAGERDUTY_ROUTING_KEY`, optional `$env.PAGERDUTY_SEVERITY` (defaults to `warning`), deduplication key, and storefront or product details.
- **Required Env Vars:** `APIFY_TOKEN`, `PAGERDUTY_ROUTING_KEY` (optional: `PAGERDUTY_SEVERITY`)
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Run once manually to verify the PagerDuty payload before activating the 24-hour schedule.

---

## Submission #52 (Post-Verification): SEC EDGAR & Federal Register Alerts to PagerDuty Incident
- **File:** `n8n/regulatory-feed-pagerduty.json`
- **Category:** Compliance / Legal Ops / Incident Management
- **Title:** SEC EDGAR & Federal Register Alerts to PagerDuty Incident
- **Short Summary:** Poll Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and trigger a PagerDuty Events API v2 incident (`/v2/enqueue`) only when new regulatory alerts are detected.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && $json.diff.newAlerts && $json.diff.newAlerts.length > 0)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Sends a PagerDuty Events API v2 trigger payload to `https://events.pagerduty.com/v2/enqueue` with `$env.PAGERDUTY_ROUTING_KEY`, optional `$env.PAGERDUTY_SEVERITY` (defaults to `warning`), deduplication key, and up to 10 new regulatory alerts.
- **Required Env Vars:** `APIFY_TOKEN`, `PAGERDUTY_ROUTING_KEY` (optional: `PAGERDUTY_SEVERITY`)
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register and CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_PAGERDUTY_SNAPSHOTS`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.

---

## Submission #53 (Post-Verification): OpenAPI Breaking-Change Sync to Airtable
- **File:** `n8n/openapi-breaking-change-airtable.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** OpenAPI Breaking-Change Sync to Airtable
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and log a new record in Airtable only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so non-breaking diffs and first-run baseline snapshots stay silent.
  3. Creates an Airtable record via `https://api.airtable.com/v0/{{ $env.AIRTABLE_BASE_ID }}/...` using `Authorization: Bearer {{ $env.AIRTABLE_TOKEN }}` with spec title, version, breaking/non-breaking counts, and up to 10 breaking-change details.
- **Required Env Vars:** `APIFY_TOKEN`, `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (optional: `AIRTABLE_TABLE_NAME`)
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-airtable-snapshot`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.

---

## Submission #54 (Post-Verification): SaaS Pricing & Changelog Sync to Airtable
- **File:** `n8n/saas-pricing-airtable.json`
- **Category:** Product Marketing / Competitive Intelligence / RevOps
- **Title:** SaaS Pricing & Changelog Sync to Airtable
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and log a new record in Airtable only when pricing or changelog updates are detected.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Creates an Airtable record via `https://api.airtable.com/v0/{{ $env.AIRTABLE_BASE_ID }}/...` using `Authorization: Bearer {{ $env.AIRTABLE_TOKEN }}` with domain, pricing/changelog URLs, price-change count, new-changelog count, and a formatted summary.
- **Required Env Vars:** `APIFY_TOKEN`, `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (optional: `AIRTABLE_TABLE_NAME`)
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-airtable-snapshots`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.

---

## Submission #55 (Post-Verification): Vendor Status Page & SLA Sync to Airtable
- **File:** `n8n/status-page-sla-airtable.json`
- **Category:** DevOps / IT Operations / Incident Management
- **Title:** Vendor Status Page & SLA Sync to Airtable
- **Short Summary:** Poll public vendor status pages (Statuspage.io, Instatus, or RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and log a new record in Airtable only when an incident opens, changes, or degrades.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs and clean first-run baseline snapshots stay silent.
  3. Creates an Airtable record via `https://api.airtable.com/v0/{{ $env.AIRTABLE_BASE_ID }}/...` using `Authorization: Bearer {{ $env.AIRTABLE_TOKEN }}` with vendor name, status indicator, active incident count, and formatted incident summary.
- **Required Env Vars:** `APIFY_TOKEN`, `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (optional: `AIRTABLE_TABLE_NAME`)
- **Reviewer Setup Notes:** Default target is `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_AIRTABLE_SNAPSHOTS`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.

---

## Submission #56 (Post-Verification): Shopify Catalog & Tech-Stack Sync to Airtable
- **File:** `n8n/shopify-catalog-airtable.json`
- **Category:** E-commerce / Competitive Intelligence / Merchandising
- **Title:** Shopify Catalog & Tech-Stack Sync to Airtable
- **Short Summary:** Scan public Shopify storefronts every 24 hours for normalized product pricing, active discounts, theme metadata, and detected apps/pixels, and log matching store summaries or discounted products into Airtable.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.recordType === 'store-summary' && (($json.discountedCount || 0) > 0 || (Array.isArray($json.detectedApps) && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && ($json.discountPercent || 0) > 0))` so stores without discounts or detected apps stay silent.
  3. Creates an Airtable record via `https://api.airtable.com/v0/{{ $env.AIRTABLE_BASE_ID }}/...` using `Authorization: Bearer {{ $env.AIRTABLE_TOKEN }}` with record type, title, store/product URL, theme, discount percentage/count, min price, and detected apps.
- **Required Env Vars:** `APIFY_TOKEN`, `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (optional: `AIRTABLE_TABLE_NAME`)
- **Reviewer Setup Notes:** Default target is `https://allbirds.com` with `maxProductsPerStore: 25`. Uses public `/products.json`, `/collections.json`, `/meta.json`, and storefront HTML with zero personal PII.

---

## Submission #57 (Post-Verification): SEC EDGAR & Federal Register Alerts to Airtable
- **File:** `n8n/regulatory-feed-airtable.json`
- **Category:** Compliance / Legal Ops / FinTech
- **Title:** SEC EDGAR & Federal Register Alerts to Airtable
- **Short Summary:** Poll Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and log a new record in Airtable only when new regulatory alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && $json.diff.newAlerts && $json.diff.newAlerts.length > 0)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Creates an Airtable record via `https://api.airtable.com/v0/{{ $env.AIRTABLE_BASE_ID }}/...` using `Authorization: Bearer {{ $env.AIRTABLE_TOKEN }}` with source, target, new/unchanged alert counts, latest filing URL, and a formatted alert summary.
- **Required Env Vars:** `APIFY_TOKEN`, `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (optional: `AIRTABLE_TABLE_NAME`)
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register and CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_AIRTABLE_SNAPSHOTS`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #58 (Post-Verification): OpenAPI Breaking-Change Alert to Datadog Event
- **File:** `n8n/openapi-breaking-change-datadog.json`
- **Category:** API Governance / DevOps / Observability
- **Title:** OpenAPI Breaking-Change Alert to Datadog Event
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and post a Datadog Events API v1 event only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so non-breaking diffs and first-run baseline snapshots stay silent.
  3. Posts a Datadog v1 event via `https://api.datadoghq.com/api/v1/events` using `DD-API-KEY: {{ $env.DATADOG_API_KEY }}` with breaking-change count, endpoint list, and `actor:openapi-docs-diff-mcp` tags.
- **Required Env Vars:** `APIFY_TOKEN`, `DATADOG_API_KEY`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-datadog-snapshot`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #59 (Post-Verification): SaaS Pricing & Changelog Diff to Datadog Event
- **File:** `n8n/saas-pricing-datadog.json`
- **Category:** Competitive Intelligence / Product Ops / Observability
- **Title:** SaaS Pricing & Changelog Diff to Datadog Event
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a Datadog Events API v1 event only when pricing or changelog updates are detected.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a Datadog v1 event via `https://api.datadoghq.com/api/v1/events` using `DD-API-KEY: {{ $env.DATADOG_API_KEY }}` with price change counts, new changelog entries, and `actor:saas-pricing-changelog-monitor` tags.
- **Required Env Vars:** `APIFY_TOKEN`, `DATADOG_API_KEY`
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-datadog-snapshots`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #60 (Post-Verification): Vendor Status Page & SLA to Datadog Event
- **File:** `n8n/status-page-sla-datadog.json`
- **Category:** DevOps / IT Operations / Observability
- **Title:** Vendor Status Page & SLA to Datadog Event
- **Short Summary:** Poll public vendor status pages (Statuspage.io, Instatus, or RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and post a Datadog Events API v1 event only when an incident opens, changes, or degrades.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs and clean first-run baseline snapshots stay silent.
  3. Posts a Datadog v1 event via `https://api.datadoghq.com/api/v1/events` using `DD-API-KEY: {{ $env.DATADOG_API_KEY }}` with vendor name, overall indicator, active incident count, incident list, and `actor:status-page-sla-monitor` tags.
- **Required Env Vars:** `APIFY_TOKEN`, `DATADOG_API_KEY`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_DATADOG_SNAPSHOTS`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.


---

## Submission #61 (Post-Verification): Shopify Catalog & Tech-Stack Signal to Datadog Event
- **File:** `n8n/shopify-catalog-datadog.json`
- **Category:** E-Commerce / Competitive Intelligence / Observability
- **Title:** Shopify Catalog & Tech-Stack Signal to Datadog Event
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers and post a Datadog Events API v1 event only when discounted products, out-of-stock SKUs, or detected public apps/pixels are found.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters dataset items with `Boolean(($json.recordType === 'store-summary' && ($json.discountedCount > 0 || ($json.detectedApps && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && ($json.discountPercent > 0 || $json.inStock === false || $json.available === false)))` so quiet products and empty summaries stay silent.
  3. Posts a Datadog v1 event via `https://api.datadoghq.com/api/v1/events` using `DD-API-KEY: {{ $env.DATADOG_API_KEY }}` with store/product details, discount and stock status, detected apps, and `actor:shopify-catalog-techstack-mcp` tags.
- **Required Env Vars:** `APIFY_TOKEN`, `DATADOG_API_KEY`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Replace `storeUrls` with your own public Shopify storefronts and run once manually to verify the Datadog event payload.


---

## Submission #62 (Post-Verification): SEC EDGAR & Federal Register Alerts to Datadog Event
- **File:** `n8n/regulatory-feed-datadog.json`
- **Category:** Compliance / Legal Ops / Observability
- **Title:** SEC EDGAR & Federal Register Alerts to Datadog Event
- **Short Summary:** Poll Federal Register rules/notices and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and post a Datadog Events API v1 event only when new regulatory alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanges && Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a Datadog v1 event via `https://api.datadoghq.com/api/v1/events` using `DD-API-KEY: {{ $env.DATADOG_API_KEY }}` with source, target, new/unchanged/total alert counts, up to 5 alert links, and `actor:regulatory-feed-structurer` tags.
- **Required Env Vars:** `APIFY_TOKEN`, `DATADOG_API_KEY`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` on Federal Register and CIK `0000320193` (`10-K`, `10-Q`, `8-K`) on SEC EDGAR with `snapshotKey: REGULATORY_DATADOG_SNAPSHOTS`. Update `secUserAgent` with your app name and contact email and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #63 (Post-Verification): OpenAPI Breaking-Change Alert to Opsgenie Alert
- **File:** `n8n/openapi-breaking-change-opsgenie.json`
- **Category:** DevOps / API Governance / Incident Management
- **Title:** OpenAPI Breaking-Change Alert to Opsgenie Alert
- **Short Summary:** Diff a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and create an Opsgenie Alerts API v2 alert only when breaking changes appear.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so unchanged specs, non-breaking additions, and first-run baseline snapshots stay silent.
  3. Posts an Opsgenie alert via `https://api.opsgenie.com/v2/alerts` using `Authorization: GenieKey {{ $env.OPSGENIE_API_KEY }}` with deterministic `alias` deduplication, breaking-change summary, priority (`$env.OPSGENIE_PRIORITY || 'P2'`), and structured details.
- **Required Env Vars:** `APIFY_TOKEN`, `OPSGENIE_API_KEY`, `OPSGENIE_PRIORITY` (optional, defaults to `P2`)
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-opsgenie-snapshot`. Replace `specUrl` with your public OpenAPI JSON/YAML URL and run once manually to save the baseline snapshot before activating the 24-hour schedule.


---

## Submission #64 (Post-Verification): SaaS Pricing & Changelog Diff to Opsgenie Alert
- **File:** `n8n/saas-pricing-opsgenie.json`
- **Category:** Competitive Intelligence / RevOps / Incident Management
- **Title:** SaaS Pricing & Changelog Diff to Opsgenie Alert
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and create an Opsgenie Alerts API v2 alert only when semantic pricing or changelog changes appear.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasChanged)` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts an Opsgenie alert via `https://api.opsgenie.com/v2/alerts` using `Authorization: GenieKey {{ $env.OPSGENIE_API_KEY }}` with deterministic `alias` deduplication, price/changelog change summary, priority (`$env.OPSGENIE_PRIORITY || 'P3'`), and structured details.
- **Required Env Vars:** `APIFY_TOKEN`, `OPSGENIE_API_KEY`, `OPSGENIE_PRIORITY` (optional, defaults to `P3`)
- **Reviewer Setup Notes:** Default target monitors `https://linear.app/pricing` and `https://linear.app/changelog` with `snapshotStoreKey: saas-pricing-opsgenie-snapshots`. Replace `targets` with your own public B2B SaaS pricing/changelog URLs and run once manually to save the baseline snapshot before activating the 24-hour schedule.


---

## Submission #65 (Post-Verification): Vendor Status Page & SLA Incident to Opsgenie Alert
- **File:** `n8n/status-page-sla-opsgenie.json`
- **Category:** DevOps / SRE / Incident Management
- **Title:** Vendor Status Page & SLA Incident to Opsgenie Alert
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and create an Opsgenie Alerts API v2 alert only when degraded components, active incidents, or status changes appear.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy runs and first-run baseline snapshots stay silent.
  3. Posts an Opsgenie alert via `https://api.opsgenie.com/v2/alerts` using `Authorization: GenieKey {{ $env.OPSGENIE_API_KEY }}` with deterministic `alias` deduplication, active incident list, priority (`$env.OPSGENIE_PRIORITY || ($json.overallIndicator === 'critical' ? 'P1' : 'P2')`), and structured details.
- **Required Env Vars:** `APIFY_TOKEN`, `OPSGENIE_API_KEY`, `OPSGENIE_PRIORITY` (optional, defaults to `P1` for critical or `P2` otherwise)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: STATUS_OPSGENIE_SNAPSHOTS`. Replace `statusUrls` with your own vendor status page URLs and run once manually to save the baseline snapshot before activating the 15-minute schedule.


---

## Submission #66 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Opsgenie Alert
- **File:** `n8n/shopify-catalog-opsgenie.json`
- **Category:** E-Commerce / Competitive Intelligence / Incident Management
- **Title:** Shopify Catalog Price-Drop & App-Stack Opsgenie Alert
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect discounted products, theme metadata, and installed public apps/pixels, and create an Opsgenie Alerts API v2 alert when signals appear.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results for `store-summary` records with `discountedCount > 0` or `detectedApps.length > 0`, or `product` records with `discountPercent > 0`, so stores with no signals stay silent.
  3. Posts an Opsgenie alert via `https://api.opsgenie.com/v2/alerts` using `Authorization: GenieKey {{ $env.OPSGENIE_API_KEY }}` with deterministic `alias` deduplication, store or product price-drop summary, priority (`$env.OPSGENIE_PRIORITY || 'P3'`), and structured details.
- **Required Env Vars:** `APIFY_TOKEN`, `OPSGENIE_API_KEY`, `OPSGENIE_PRIORITY` (optional, defaults to `P3`)
- **Reviewer Setup Notes:** Default target monitors `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your own public Shopify storefront URLs before activating the 24-hour schedule.


---

## Submission #67 (Post-Verification): SEC EDGAR & Federal Register Alerts to Opsgenie
- **File:** `n8n/regulatory-feed-opsgenie.json`
- **Category:** Compliance / Legal Ops / Incident Management
- **Title:** SEC EDGAR & Federal Register Alerts to Opsgenie
- **Short Summary:** Poll Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and create an Opsgenie Alerts API v2 alert only when new regulatory alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `diff.hasChanges && diff.newAlerts.length > 0` (or `diff.hasNewAlerts` / `diff.newAlertsCount > 0`) so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts an Opsgenie alert via `https://api.opsgenie.com/v2/alerts` using `Authorization: GenieKey {{ $env.OPSGENIE_API_KEY }}` with deterministic `alias` deduplication, alert summary list, priority (`$env.OPSGENIE_PRIORITY || 'P3'`), and structured details.
- **Required Env Vars:** `APIFY_TOKEN`, `OPSGENIE_API_KEY`, `OPSGENIE_PRIORITY` (optional, defaults to `P3`)
- **Reviewer Setup Notes:** Replace `secUserAgent` in the HTTP Request JSON body with your organization name and contact email per SEC EDGAR fair-access policy, and run once manually to seed `REGULATORY_OPSGENIE_SNAPSHOTS` before activating the 24-hour schedule.


---

## Submission #68 (Post-Verification): OpenAPI Breaking-Change Alert to Grafana Annotation
- **File:** `n8n/openapi-breaking-change-grafana.json`
- **Category:** API Governance / DevOps / Observability
- **Title:** OpenAPI Breaking-Change Alert to Grafana Annotation
- **Short Summary:** Diff a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and post a Grafana Annotation (`/api/annotations`) only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && $json.diff.hasBreakingChanges)` so unchanged runs, non-breaking updates, and first-run baseline snapshots stay silent.
  3. Posts a Grafana Annotation via `{{ $env.GRAFANA_URL }}/api/annotations` using `Authorization: Bearer {{ $env.GRAFANA_API_TOKEN }}` with `actor:openapi-docs-diff-mcp` tags, breaking-change summary lines, and optional `GRAFANA_DASHBOARD_UID`.
- **Required Env Vars:** `APIFY_TOKEN`, `GRAFANA_URL`, `GRAFANA_API_TOKEN`, `GRAFANA_DASHBOARD_UID` (optional)
- **Reviewer Setup Notes:** Default target diffs `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-grafana-snapshot`. Replace `specUrl` and `snapshotKey` with your own public OpenAPI spec URL and run once manually to save the baseline snapshot before activating the 24-hour schedule.


---

## Submission #69 (Post-Verification): SaaS Pricing & Changelog Diff to Grafana Annotation
- **File:** `n8n/saas-pricing-grafana.json`
- **Category:** Competitive Intelligence / Product Ops / Observability
- **Title:** SaaS Pricing & Changelog Diff to Grafana Annotation
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a Grafana Annotation (`/api/annotations`) only when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a Grafana Annotation via `{{ $env.GRAFANA_URL }}/api/annotations` using `Authorization: Bearer {{ $env.GRAFANA_API_TOKEN }}` with `actor:saas-pricing-changelog-monitor` tags, price/changelog diff summary lines, and optional `GRAFANA_DASHBOARD_UID`.
- **Required Env Vars:** `APIFY_TOKEN`, `GRAFANA_URL`, `GRAFANA_API_TOKEN`, `GRAFANA_DASHBOARD_UID` (optional)
- **Reviewer Setup Notes:** Default target monitors `https://linear.app/pricing` and `https://linear.app/changelog` with `snapshotStoreKey: saas-pricing-grafana-snapshots`. Replace `targets` with your own public SaaS pricing/changelog URLs and run once manually to save the baseline snapshot before activating the 24-hour schedule.



---

## Submission #70 (Post-Verification): Vendor Status Page & SLA Diff to Grafana Annotation
- **File:** `n8n/status-page-sla-grafana.json`
- **Category:** SRE / Observability / Vendor SLA Monitoring
- **Title:** Vendor Status Page & SLA Diff to Grafana Annotation
- **Short Summary:** Poll public Statuspage.io, Instatus, or RSS/Atom status feeds every 15 minutes against a persistent Apify Key-Value Store snapshot and post a Grafana Annotation (`/api/annotations`) when a vendor degrades or its status changes.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && $json.diff.hasChanges) || ($json.overallIndicator && $json.overallIndicator !== 'none') || (Array.isArray($json.incidents) && $json.incidents.length > 0))` so healthy, unchanged runs and healthy first-run baseline snapshots stay silent.
  3. Posts a Grafana Annotation via `{{ $env.GRAFANA_URL }}/api/annotations` using `Authorization: Bearer {{ $env.GRAFANA_API_TOKEN }}` with `actor:status-page-sla-monitor` and `indicator:<level>` tags, active incident and component change summary lines, and optional `GRAFANA_DASHBOARD_UID`.
- **Required Env Vars:** `APIFY_TOKEN`, `GRAFANA_URL`, `GRAFANA_API_TOKEN`, `GRAFANA_DASHBOARD_UID` (optional)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-grafana-snapshots`. Replace `statusUrls` with your own vendor status page URLs and run once manually to save the baseline snapshot before activating the 15-minute schedule.



---

## Submission #71 (Post-Verification): Shopify Catalog Price-Drop & App-Stack to Grafana Annotation
- **File:** `n8n/shopify-catalog-grafana.json`
- **Category:** E-Commerce Intelligence / Growth Ops / Observability
- **Title:** Shopify Catalog Price-Drop & App-Stack to Grafana Annotation
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect discounted products, theme metadata, and installed public apps/pixels, then post a Grafana Annotation (`/api/annotations`) when signals appear.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `store-summary` records with `discountedCount > 0` or `detectedApps.length > 0`, or `product` records with `discountPercent > 0`.
  3. Posts a Grafana Annotation via `{{ $env.GRAFANA_URL }}/api/annotations` using `Authorization: Bearer {{ $env.GRAFANA_API_TOKEN }}` with `actor:shopify-catalog-techstack-mcp` and `record:<type>` tags, discount/app-stack summary lines, and optional `GRAFANA_DASHBOARD_UID`.
- **Required Env Vars:** `APIFY_TOKEN`, `GRAFANA_URL`, `GRAFANA_API_TOKEN`, `GRAFANA_DASHBOARD_UID` (optional)
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Replace `storeUrls` with your own public Shopify storefront URLs before activating the 24-hour schedule.



---

## Submission #72 (Post-Verification): Regulatory Feed & SEC EDGAR Diff to Grafana Annotation
- **File:** `n8n/regulatory-feed-grafana.json`
- **Category:** Compliance / Legal Ops / Observability
- **Title:** Regulatory Feed & SEC EDGAR Diff to Grafana Annotation
- **Short Summary:** Poll public Federal Register rules/notices and SEC EDGAR filings (`10-K`, `10-Q`, `8-K`) every 24 hours against a persistent Apify Key-Value Store snapshot and post a Grafana Annotation (`/api/annotations`) when new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `Boolean(($json.diff && $json.diff.hasChanges) || ($json.diff && Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0))` so unchanged runs stay silent.
  3. Posts a Grafana Annotation via `{{ $env.GRAFANA_URL }}/api/annotations` using `Authorization: Bearer {{ $env.GRAFANA_API_TOKEN }}` with `actor:regulatory-feed-structurer` and `feed:<source>` tags, new alert count and latest filing/rule summary line, and optional `GRAFANA_DASHBOARD_UID`.
- **Required Env Vars:** `APIFY_TOKEN`, `GRAFANA_URL`, `GRAFANA_API_TOKEN`, `GRAFANA_DASHBOARD_UID` (optional)
- **Reviewer Setup Notes:** Default target monitors Federal Register `securities-and-exchange-commission` and SEC EDGAR CIK `0000320193` (`10-K`, `10-Q`, `8-K`) with `snapshotKey: regulatory-grafana-snapshots`. Replace `agencies`, `ciks`, and `secUserAgent` with your own targets and contact email, then run once manually to save the baseline snapshot before activating the 24-hour schedule.



---

## Submission #73 (Post-Verification): OpenAPI Breaking-Change Alert to Google Chat
- **File:** `n8n/openapi-breaking-change-gchat.json`
- **Category:** Engineering / API Governance / DevOps
- **Title:** OpenAPI Breaking-Change Alert to Google Chat
- **Short Summary:** Diff public OpenAPI 2.0/3.0/3.1 specs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to Google Chat when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || $json.diff.breakingCount > 0))` so non-breaking and unchanged runs stay silent.
  3. Posts a formatted Google Chat message (`{ text }`) to `{{ $env.GOOGLE_CHAT_WEBHOOK_URL }}` containing the API title, version, breaking and non-breaking counts, and spec URL.
- **Required Env Vars:** `APIFY_TOKEN`, `GOOGLE_CHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-gchat-snapshot`. Replace `specUrl` (and optional `baselineSpecUrl`) with your own OpenAPI spec URL and run once manually to save the baseline snapshot before activating the 24-hour schedule.


---

## Submission #74 (Post-Verification): SaaS Pricing & Changelog Diff Alert to Google Chat
- **File:** `n8n/saas-pricing-gchat.json`
- **Category:** Competitive Intelligence / Product Ops / RevOps
- **Title:** SaaS Pricing & Changelog Diff Alert to Google Chat
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to Google Chat when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges || (Array.isArray($json.diff.priceChanges) && $json.diff.priceChanges.length > 0)))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a formatted Google Chat message (`{ text }`) to `{{ $env.GOOGLE_CHAT_WEBHOOK_URL }}` summarizing price changes and new changelog entries.
- **Required Env Vars:** `APIFY_TOKEN`, `GOOGLE_CHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://linear.app/pricing` and `https://linear.app/changelog` with `snapshotStoreKey: saas-pricing-gchat-snapshots`. Replace `targets` with your own competitor URLs and run once manually to save the baseline snapshot before activating the 24-hour schedule.


---

## Submission #75 (Post-Verification): Vendor Status Page & SLA Incident Alert to Google Chat
- **File:** `n8n/status-page-sla-gchat.json`
- **Category:** Engineering / SRE / Incident Response
- **Title:** Vendor Status Page & SLA Incident Alert to Google Chat
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and post a formatted alert to Google Chat when status changes or new incidents appear.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges || $json.diff.statusChanged || (Array.isArray($json.diff.newIncidents) && $json.diff.newIncidents.length > 0)))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a formatted Google Chat message (`{ text }`) to `{{ $env.GOOGLE_CHAT_WEBHOOK_URL }}` summarizing overall indicator, description, new/active incident counts, and new incident titles.
- **Required Env Vars:** `APIFY_TOKEN`, `GOOGLE_CHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-gchat-snapshots`. Replace `statusUrls` with your own vendor status page URLs and run once manually to save the baseline snapshot before activating the 15-minute schedule.


---

## Submission #76 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Alert to Google Chat
- **File:** `n8n/shopify-catalog-gchat.json`
- **Category:** E-Commerce / Competitive Intelligence / Merchandising
- **Title:** Shopify Catalog Price-Drop & App-Stack Alert to Google Chat
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect discounted products, price changes, theme updates, and installed public apps/pixels, posting formatted alerts to Google Chat.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `store-summary` records with `discountedCount > 0`, `detectedApps.length > 0`, or `priceChanges.length > 0`, or `product` records with `discountPercent > 0`.
  3. Posts a formatted Google Chat message (`{ text }`) to `{{ $env.GOOGLE_CHAT_WEBHOOK_URL }}` summarizing store discount metrics, theme, and detected apps or product price-drop details.
- **Required Env Vars:** `APIFY_TOKEN`, `GOOGLE_CHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your own public Shopify storefront URLs and run once manually before activating the 24-hour schedule.


---

## Submission #77 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to Google Chat
- **File:** `n8n/regulatory-feed-gchat.json`
- **Category:** Compliance / Legal Ops / FinOps
- **Title:** Regulatory Feed (Federal Register & SEC EDGAR) Alert to Google Chat
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to Google Chat when new items appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || $json.diff.hasChanged || (Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0) || $json.diff.alertCount > 0))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a formatted Google Chat message (`{ text }`) to `{{ $env.GOOGLE_CHAT_WEBHOOK_URL }}` summarizing new/unchanged alert counts and up to 3 new regulatory items.
- **Required Env Vars:** `APIFY_TOKEN`, `GOOGLE_CHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` and CIK `0000320193` (`10-K`, `10-Q`, `8-K`) with `snapshotKey: REGULATORY_GCHAT_SNAPSHOTS`. Update `secUserAgent`, `agencies`, and `ciks` for your compliance scope and run once manually to save the baseline snapshot before activating the 24-hour schedule.



---

## Submission #78 (Post-Verification): OpenAPI Breaking-Change Alert to Telegram
- **File:** `n8n/openapi-breaking-change-telegram.json`
- **Category:** Engineering / API Governance / DevOps
- **Title:** OpenAPI Breaking-Change Alert to Telegram
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to a Telegram chat when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || $json.diff.breakingCount > 0 || (Array.isArray($json.diff.breakingChanges) && $json.diff.breakingChanges.length > 0)))` so non-breaking runs and first-run baseline snapshots stay silent.
  3. Posts a formatted message (`{ chat_id, text, disable_web_page_preview }`) to `https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage` using `$env.TELEGRAM_CHAT_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-telegram-snapshot`. Replace `specUrl` with your public OpenAPI JSON/YAML URL and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #79 (Post-Verification): SaaS Pricing & Changelog Alert to Telegram
- **File:** `n8n/saas-pricing-telegram.json`
- **Category:** Product / Competitive Intelligence / RevOps
- **Title:** SaaS Pricing & Changelog Alert to Telegram
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to a Telegram chat when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || $json.diff.hasChanged || (Array.isArray($json.diff.priceChanges) && $json.diff.priceChanges.length > 0) || (Array.isArray($json.diff.addedTiers) && $json.diff.addedTiers.length > 0) || (Array.isArray($json.diff.removedTiers) && $json.diff.removedTiers.length > 0) || (Array.isArray($json.diff.newChangelogEntries) && $json.diff.newChangelogEntries.length > 0)))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a formatted message (`{ chat_id, text, disable_web_page_preview }`) to `https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage` using `$env.TELEGRAM_CHAT_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-telegram-snapshots`. Replace `targets` with your own public SaaS pricing/changelog URLs and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #80 (Post-Verification): Vendor Status Page & SLA Incident Alert to Telegram
- **File:** `n8n/status-page-sla-telegram.json`
- **Category:** DevOps / SRE / Vendor Risk
- **Title:** Vendor Status Page & SLA Incident Alert to Telegram
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and post a formatted alert to a Telegram chat when status changes or new incidents are detected.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges || $json.diff.statusChanged || (Array.isArray($json.diff.newIncidents) && $json.diff.newIncidents.length > 0)))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Posts a formatted message (`{ chat_id, text, disable_web_page_preview }`) to `https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage` using `$env.TELEGRAM_CHAT_ID`, summarizing page name, overall indicator, description, new/active incident counts, and up to 5 new incidents.
- **Required Env Vars:** `APIFY_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-telegram-snapshots`. Replace `statusUrls` with your own vendor status page URLs and run once manually to seed the baseline snapshot before activating the 15-minute schedule.


---

## Submission #81 (Post-Verification): Shopify Catalog Price-Drop & App-Stack Alert to Telegram
- **File:** `n8n/shopify-catalog-telegram.json`
- **Category:** E-commerce / Competitive Intelligence / Merchandising
- **Title:** Shopify Catalog Price-Drop & App-Stack Alert to Telegram
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers and post a formatted alert to a Telegram chat when price drops, new products, app-stack changes, or catalog items are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean((Array.isArray($json.priceDrops) && $json.priceDrops.length > 0) || (Array.isArray($json.newProducts) && $json.newProducts.length > 0) || (Array.isArray($json.appsAdded) && $json.appsAdded.length > 0) || (Array.isArray($json.appsRemoved) && $json.appsRemoved.length > 0) || ($json.productCount > 0) || ($json.recordType === 'store-summary' && ($json.discountedCount > 0 || (Array.isArray($json.detectedApps) && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))`.
  3. Posts a formatted message (`{ chat_id, text, disable_web_page_preview }`) to `https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage` using `$env.TELEGRAM_CHAT_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your target public Shopify storefront URLs and run once manually before activating the 24-hour schedule.


---

## Submission #82 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to Telegram
- **File:** `n8n/regulatory-feed-telegram.json`
- **Category:** Compliance / LegalTech / FinOps
- **Title:** Regulatory Feed & SEC EDGAR Alert to Telegram
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted alert to a Telegram chat when new regulatory alerts are detected.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanged || $json.diff.hasChanges || (Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0))) || (Array.isArray($json.newAlerts) && $json.newAlerts.length > 0) || (Array.isArray($json.alerts) && $json.alerts.length > 0) || ($json.totalAlerts > 0))` so unchanged runs stay silent.
  3. Posts a formatted message (`{ chat_id, text, disable_web_page_preview }`) to `https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage` using `$env.TELEGRAM_CHAT_ID`.
- **Required Env Vars:** `APIFY_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- **Reviewer Setup Notes:** Default target monitors SEC Federal Register documents and Apple (`CIK 0000320193`) 10-K/10-Q/8-K filings with `snapshotKey: REGULATORY_TELEGRAM_SNAPSHOTS`. Update `secUserAgent`, `agencies`, `ciks`, and `forms` for your organization and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #83 (Post-Verification): OpenAPI Breaking-Change Alert to Resend Email
- **File:** `n8n/openapi-breaking-change-resend.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts via Resend Email
- **Short Summary:** Monitor a public OpenAPI or Swagger specification every 24 hours against a persistent Apify Key-Value Store snapshot and send a Resend email alert only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || (Array.isArray($json.diff.breakingChanges) && $json.diff.breakingChanges.length > 0)))` so unchanged runs and non-breaking additions stay silent.
  3. Sends a formatted email (`{ from, to, subject, text }`) to `https://api.resend.com/emails` using `Authorization: Bearer {{ $env.RESEND_API_KEY }}`, `$env.RESEND_TO_EMAIL`, and optional `$env.RESEND_FROM_EMAIL`.
- **Required Env Vars:** `APIFY_TOKEN`, `RESEND_API_KEY`, `RESEND_TO_EMAIL` (optional: `RESEND_FROM_EMAIL`)
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-resend-snapshot`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #84 (Post-Verification): SaaS Pricing & Changelog Alert to Resend Email
- **File:** `n8n/saas-pricing-resend.json`
- **Category:** Product Marketing / RevOps / Competitive Intelligence
- **Title:** Daily SaaS Pricing & Changelog Alerts via Resend Email
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and send a Resend email alert only when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || $json.diff.hasChanged || (Array.isArray($json.diff.priceChanges) && $json.diff.priceChanges.length > 0) || (Array.isArray($json.diff.addedTiers) && $json.diff.addedTiers.length > 0) || (Array.isArray($json.diff.removedTiers) && $json.diff.removedTiers.length > 0) || (Array.isArray($json.diff.newChangelogEntries) && $json.diff.newChangelogEntries.length > 0)))` so unchanged runs and first-run baseline snapshots stay silent.
  3. Sends a formatted email (`{ from, to, subject, text }`) to `https://api.resend.com/emails` using `Authorization: Bearer {{ $env.RESEND_API_KEY }}`, `$env.RESEND_TO_EMAIL`, and optional `$env.RESEND_FROM_EMAIL`.
- **Required Env Vars:** `APIFY_TOKEN`, `RESEND_API_KEY`, `RESEND_TO_EMAIL` (optional: `RESEND_FROM_EMAIL`)
- **Reviewer Setup Notes:** Default target monitors `https://linear.app/pricing` and `https://linear.app/changelog` with `snapshotStoreKey: saas-pricing-resend-snapshots`. Replace `targets` with your own SaaS domains and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #85 (Post-Verification): Status Page & SLA Alert to Resend Email
- **File:** `n8n/status-page-sla-resend.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** Vendor Status Page & SLA Alerts via Resend Email
- **Short Summary:** Monitor public Statuspage.io, Instatus, or RSS/Atom vendor status pages every 15 minutes against a persistent Apify Key-Value Store baseline and send a Resend email alert when vendor health degrades or incidents change.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newIncidents) && $json.diff.newIncidents.length > 0) || (Array.isArray($json.diff.updatedIncidents) && $json.diff.updatedIncidents.length > 0) || (Array.isArray($json.diff.resolvedIncidents) && $json.diff.resolvedIncidents.length > 0) || (Array.isArray($json.diff.componentChanges) && $json.diff.componentChanges.length > 0))) || ($json.overallIndicator && $json.overallIndicator !== 'none'))` so healthy unchanged runs stay silent.
  3. Sends a formatted email (`{ from, to, subject, text }`) to `https://api.resend.com/emails` using `Authorization: Bearer {{ $env.RESEND_API_KEY }}`, `$env.RESEND_TO_EMAIL`, and optional `$env.RESEND_FROM_EMAIL`.
- **Required Env Vars:** `APIFY_TOKEN`, `RESEND_API_KEY`, `RESEND_TO_EMAIL` (optional: `RESEND_FROM_EMAIL`)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-resend-snapshots`. Replace `statusUrls` with your critical vendor status pages and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.


---

## Submission #86 (Post-Verification): Shopify Catalog & Tech-Stack Alert to Resend Email
- **File:** `n8n/shopify-catalog-resend.json`
- **Category:** E-Commerce / Merchandising / Competitive Intelligence
- **Title:** Daily Shopify Catalog, Price-Drop & App-Stack Alerts via Resend Email
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect price drops, new products, theme metadata, and installed public apps/pixels, and send a formatted Resend email alert.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean((Array.isArray($json.priceDrops) && $json.priceDrops.length > 0) || (Array.isArray($json.newProducts) && $json.newProducts.length > 0) || (Array.isArray($json.appsAdded) && $json.appsAdded.length > 0) || (Array.isArray($json.appsRemoved) && $json.appsRemoved.length > 0) || ($json.productCount > 0) || ($json.recordType === 'store-summary' && ($json.discountedCount > 0 || (Array.isArray($json.detectedApps) && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && $json.discountPercent > 0))` so empty or non-discounted product rows stay silent.
  3. Sends a formatted email (`{ from, to, subject, text }`) to `https://api.resend.com/emails` using `Authorization: Bearer {{ $env.RESEND_API_KEY }}`, `$env.RESEND_TO_EMAIL`, and optional `$env.RESEND_FROM_EMAIL`.
- **Required Env Vars:** `APIFY_TOKEN`, `RESEND_API_KEY`, `RESEND_TO_EMAIL` (optional: `RESEND_FROM_EMAIL`)
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your own public Shopify storefronts before activating the 24-hour schedule.


---

## Submission #87 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to Resend Email
- **File:** `n8n/regulatory-feed-resend.json`
- **Category:** Compliance / Legal Ops / Finance
- **Title:** Daily Federal Register & SEC EDGAR Alerts via Resend Email
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) every 24 hours against a persistent Apify Key-Value Store snapshot and send a Resend email alert when new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0))) || (Array.isArray($json.alerts) && $json.alerts.length > 0))` so unchanged empty runs stay silent.
  3. Sends a formatted email (`{ from, to, subject, text }`) to `https://api.resend.com/emails` using `Authorization: Bearer {{ $env.RESEND_API_KEY }}`, `$env.RESEND_TO_EMAIL`, and optional `$env.RESEND_FROM_EMAIL`.
- **Required Env Vars:** `APIFY_TOKEN`, `RESEND_API_KEY`, `RESEND_TO_EMAIL` (optional: `RESEND_FROM_EMAIL`)
- **Reviewer Setup Notes:** Default target monitors Federal Register `securities-and-exchange-commission` and SEC EDGAR CIK `0000320193` (`10-K`, `10-Q`, `8-K`) with `snapshotKey: regulatory-feed-resend-snapshots`. Update `secUserAgent` with your organization name and contact email per SEC fair-access policy before activating the 24-hour schedule.


---

## Submission #88 (Post-Verification): OpenAPI Breaking-Change Alert to ntfy.sh Push
- **File:** `n8n/openapi-breaking-change-ntfy.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts via ntfy.sh Push
- **Short Summary:** Monitor a public OpenAPI or Swagger specification every 24 hours against a persistent Apify Key-Value Store snapshot and send an ntfy.sh push notification only when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || (Array.isArray($json.diff.breakingChanges) && $json.diff.breakingChanges.length > 0)))` so unchanged runs and non-breaking additions stay silent.
  3. Sends a formatted push notification (`{ topic, title, priority, tags, message }`) to `($env.NTFY_BASE_URL || 'https://ntfy.sh')` using `$env.NTFY_TOPIC`.
- **Required Env Vars:** `APIFY_TOKEN`, `NTFY_TOPIC` (optional: `NTFY_BASE_URL`)
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-ntfy-snapshot`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #89 (Post-Verification): SaaS Pricing & Changelog Alert to ntfy.sh Push
- **File:** `n8n/saas-pricing-ntfy.json`
- **Category:** Competitive Intelligence / Product Ops / RevOps
- **Title:** Daily SaaS Pricing & Changelog Alerts via ntfy.sh Push
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and send an ntfy.sh push notification only when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || $json.diff.hasChanged || (Array.isArray($json.diff.pricingChanges) && $json.diff.pricingChanges.length > 0) || (Array.isArray($json.diff.priceChanges) && $json.diff.priceChanges.length > 0) || (Array.isArray($json.diff.addedTiers) && $json.diff.addedTiers.length > 0) || (Array.isArray($json.diff.removedTiers) && $json.diff.removedTiers.length > 0) || (Array.isArray($json.diff.changelogEntries) && $json.diff.changelogEntries.length > 0) || (Array.isArray($json.diff.newChangelogEntries) && $json.diff.newChangelogEntries.length > 0)))` so unchanged runs stay silent.
  3. Sends a formatted push notification (`{ topic, title, priority, tags, message }`) to `($env.NTFY_BASE_URL || 'https://ntfy.sh')` using `$env.NTFY_TOPIC`.
- **Required Env Vars:** `APIFY_TOKEN`, `NTFY_TOPIC` (optional: `NTFY_BASE_URL`)
- **Reviewer Setup Notes:** Default target monitors `linear.app` pricing and changelog with `snapshotStoreKey: saas-pricing-ntfy-snapshots`. Replace `targets` with your competitor SaaS pages and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #90 (Post-Verification): Status Page SLA & Incident Alert to ntfy.sh Push
- **File:** `n8n/status-page-sla-ntfy.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** 15-Minute Vendor Status Page & SLA Alerts via ntfy.sh Push
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and send an ntfy.sh push notification when incidents or component statuses change or degrade.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newIncidents) && $json.diff.newIncidents.length > 0) || (Array.isArray($json.diff.updatedIncidents) && $json.diff.updatedIncidents.length > 0) || (Array.isArray($json.diff.resolvedIncidents) && $json.diff.resolvedIncidents.length > 0) || (Array.isArray($json.diff.componentChanges) && $json.diff.componentChanges.length > 0))) || ($json.overallIndicator && $json.overallIndicator !== 'none'))` so healthy unchanged runs stay silent.
  3. Sends a formatted push notification (`{ topic, title, priority, tags, message }`) to `($env.NTFY_BASE_URL || 'https://ntfy.sh')` using `$env.NTFY_TOPIC`.
- **Required Env Vars:** `APIFY_TOKEN`, `NTFY_TOPIC` (optional: `NTFY_BASE_URL`)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-sla-ntfy-snapshots`. Add your vendor status URLs and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.


---

## Submission #91 (Post-Verification): Shopify Catalog & Tech-Stack Alert to ntfy.sh Push
- **File:** `n8n/shopify-catalog-ntfy.json`
- **Category:** E-commerce / Competitive Intelligence / Merchandising
- **Title:** Daily Shopify Catalog, Price-Drop & Tech-Stack Alerts via ntfy.sh Push
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect price drops, new products, and installed public apps/pixels, and send an ntfy.sh push notification when signals are found.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.priceDrops) && $json.diff.priceDrops.length > 0) || (Array.isArray($json.diff.newProducts) && $json.diff.newProducts.length > 0) || (Array.isArray($json.diff.appsAdded) && $json.diff.appsAdded.length > 0) || (Array.isArray($json.diff.appsRemoved) && $json.diff.appsRemoved.length > 0))) || (Array.isArray($json.priceDrops) && $json.priceDrops.length > 0) || (Array.isArray($json.newProducts) && $json.newProducts.length > 0) || (Array.isArray($json.appsAdded) && $json.appsAdded.length > 0) || (Array.isArray($json.appsRemoved) && $json.appsRemoved.length > 0) || ($json.recordType === 'store-summary' && ($json.discountedCount > 0 || (Array.isArray($json.detectedApps) && $json.detectedApps.length > 0))) || ($json.recordType === 'product' && Number($json.discountPercent || 0) > 0))` so empty or non-discounted runs stay silent.
  3. Sends a formatted push notification (`{ topic, title, priority, tags, message }`) to `($env.NTFY_BASE_URL || 'https://ntfy.sh')` using `$env.NTFY_TOPIC`.
- **Required Env Vars:** `APIFY_TOKEN`, `NTFY_TOPIC` (optional: `NTFY_BASE_URL`)
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your competitor Shopify storefronts and run once manually before activating the 24-hour schedule.


---

## Submission #92 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to ntfy.sh Push
- **File:** `n8n/regulatory-feed-ntfy.json`
- **Category:** Legal / Compliance / FinOps
- **Title:** Daily Federal Register & SEC EDGAR Filing Alerts via ntfy.sh Push
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) every 24 hours against a persistent Apify Key-Value Store snapshot and send an ntfy.sh push notification only when new or updated alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0) || (Array.isArray($json.diff.updatedAlerts) && $json.diff.updatedAlerts.length > 0)))` so unchanged runs stay silent.
  3. Sends a formatted push notification (`{ topic, title, priority, tags, message }`) to `($env.NTFY_BASE_URL || 'https://ntfy.sh')` using `$env.NTFY_TOPIC`.
- **Required Env Vars:** `APIFY_TOKEN`, `NTFY_TOPIC` (optional: `NTFY_BASE_URL`)
- **Reviewer Setup Notes:** Default target monitors SEC agency Federal Register items and Apple Inc. (`0000320193`) 10-K/10-Q/8-K filings with `snapshotKey: regulatory-feed-ntfy-snapshots`. Set a descriptive `secUserAgent` and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #93 (Post-Verification): OpenAPI Breaking-Change Alert to Mattermost
- **File:** `n8n/openapi-breaking-change-mattermost.json`
- **Category:** API Governance / DevOps / Engineering Collaboration
- **Title:** Daily OpenAPI Breaking-Change Alerts to Mattermost
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Mattermost incoming webhook alert when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || (Array.isArray($json.diff.breakingChanges) && $json.diff.breakingChanges.length > 0)))` so non-breaking and baseline runs stay silent.
  3. Posts a Markdown summary and attachment (`username: 'OpenAPI Diff Monitor'`, `color: '#DC2626'`, breaking/non-breaking counts, and top 5 breaking changes) to `$env.MATTERMOST_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `MATTERMOST_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-mattermost-snapshot`. Replace `specUrl` with your target OpenAPI spec and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #94 (Post-Verification): SaaS Pricing & Changelog Alert to Mattermost
- **File:** `n8n/saas-pricing-mattermost.json`
- **Category:** Competitive Intelligence / Product Marketing / RevOps
- **Title:** Daily SaaS Pricing & Changelog Alerts to Mattermost
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Mattermost incoming webhook alert when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && (...)) || ($json.pricingDiff && (...)) || ($json.changelogDiff && (...)))` so unchanged and baseline runs stay silent.
  3. Posts a Markdown summary and attachment (`username: 'SaaS Pricing Monitor'`, `color: '#2563EB'`, price changes, added/removed tiers, and top 5 changelog entries) to `$env.MATTERMOST_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `MATTERMOST_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-mattermost-snapshots`. Replace `targets` with your competitor SaaS URLs and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #95 (Post-Verification): Status Page SLA & Incident Alert to Mattermost
- **File:** `n8n/status-page-sla-mattermost.json`
- **Category:** SRE / DevOps / Incident Management
- **Title:** 15-Min Vendor Status Page SLA & Incident Alerts to Mattermost
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and post a formatted Mattermost incoming webhook alert when incidents or component statuses change or degrade.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean(($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newIncidents) && $json.diff.newIncidents.length > 0) || (Array.isArray($json.diff.updatedIncidents) && $json.diff.updatedIncidents.length > 0) || (Array.isArray($json.diff.resolvedIncidents) && $json.diff.resolvedIncidents.length > 0) || (Array.isArray($json.diff.componentChanges) && $json.diff.componentChanges.length > 0))) || ($json.overallIndicator && $json.overallIndicator !== 'none'))` so healthy unchanged runs stay silent.
  3. Posts a Markdown summary and severity-colored attachment (`username: 'Status Page SLA Monitor'`, `#DC2626`/`#D97706`/`#2563EB`, active/new/updated/resolved/component change counts, and top 5 new incidents and component changes) to `$env.MATTERMOST_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `MATTERMOST_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-sla-mattermost-snapshots`. Replace `statusUrls` with your vendor status pages and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.


---

## Submission #96 (Post-Verification): Shopify Catalog & Tech-Stack Alert to Mattermost
- **File:** `n8n/shopify-catalog-mattermost.json`
- **Category:** E-Commerce Intelligence / Competitive Monitoring / Growth Ops
- **Title:** Daily Shopify Catalog, Price Drop & Tech-Stack Alerts to Mattermost
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect product price drops, new launches, and installed public apps/pixels, and post a formatted Mattermost incoming webhook alert.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on product/price/tech-stack changes, `store-summary` records with discounts or detected apps, or `product` records with `discountPercent > 0` so unchanged runs stay silent.
  3. Posts a Markdown summary and attachment (`username: 'Shopify Catalog Monitor'`, `#059669`/`#2563EB`, price drops, new products, and added/removed apps) to `$env.MATTERMOST_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `MATTERMOST_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Replace `storeUrls` with your competitor or partner Shopify storefronts and run once manually to verify output before activating the 24-hour schedule.


---

## Submission #97 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to Mattermost
- **File:** `n8n/regulatory-feed-mattermost.json`
- **Category:** Compliance / Legal Ops / FinOps
- **Title:** Daily Federal Register & SEC EDGAR Alerts to Mattermost
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Mattermost incoming webhook alert when new or updated alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasChanges || (Array.isArray($json.diff.newAlerts) && $json.diff.newAlerts.length > 0) || (Array.isArray($json.diff.updatedAlerts) && $json.diff.updatedAlerts.length > 0)))` so unchanged and baseline runs stay silent.
  3. Posts a Markdown summary and severity-colored attachment (`username: 'Regulatory Feed Monitor'`, `#DC2626` for 8-K/RULE or >=3 alerts, `#2563EB` otherwise, source, target, new/updated counts, and top 5 alerts) to `$env.MATTERMOST_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `MATTERMOST_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors SEC agency Federal Register items and Apple Inc. (`0000320193`) 10-K/10-Q/8-K filings with `snapshotKey: regulatory-feed-mattermost-snapshots`. Set a descriptive `secUserAgent` and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #98 (Post-Verification): OpenAPI Breaking-Change Alert to Zulip
- **File:** `n8n/openapi-breaking-change-zulip.json`
- **Category:** API Governance / DevOps / Engineering Ops
- **Title:** Daily OpenAPI Breaking-Change Alerts to Zulip
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Zulip incoming webhook alert when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results with `Boolean($json.diff && ($json.diff.hasBreakingChanges || (Array.isArray($json.diff.breakingChanges) && $json.diff.breakingChanges.length > 0)))` so non-breaking and baseline runs stay silent.
  3. Posts a Markdown summary, topic, and attachment (`username: 'OpenAPI Diff Monitor'`, `color: '#DC2626'`, breaking/non-breaking counts, and top 5 breaking changes) to `$env.ZULIP_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ZULIP_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: openapi-petstore-zulip-snapshot`. Replace `specUrl` with your public OpenAPI JSON/YAML URL and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #99 (Post-Verification): SaaS Pricing & Changelog Alert to Zulip
- **File:** `n8n/saas-pricing-zulip.json`
- **Category:** Competitive Intelligence / Product Marketing / RevOps
- **Title:** Daily SaaS Pricing & Changelog Alerts to Zulip
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Zulip incoming webhook alert when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff`, `pricingDiff`, and `changelogDiff` so unchanged and baseline runs stay silent.
  3. Posts a Markdown summary, topic, and attachment (`username: 'SaaS Pricing Monitor'`, `color: '#2563EB'`, price changes, added/removed tiers, and new changelog entries) to `$env.ZULIP_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ZULIP_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: saas-pricing-zulip-snapshots`. Replace `targets` with your competitor SaaS URLs and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #100 (Post-Verification): Status Page SLA & Incident Alert to Zulip
- **File:** `n8n/status-page-sla-zulip.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** 15-Min Vendor Status Page & SLA Incident Alerts to Zulip
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and post a formatted Zulip incoming webhook alert when incidents or component statuses change or degrade.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges`, `newIncidents`, `updatedIncidents`, `resolvedIncidents`, `componentChanges`, or `overallIndicator !== 'none'` so healthy unchanged runs stay silent.
  3. Posts a Markdown summary, topic, and severity-colored attachment (`username: 'Status Page SLA Monitor'`, `#DC2626` for critical/major, `#D97706` for minor, `#2563EB` otherwise) to `$env.ZULIP_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ZULIP_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: status-page-sla-zulip-snapshots`. Replace `statusUrls` with your vendor status pages and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 15-minute schedule.


---

## Submission #101 (Post-Verification): Shopify Catalog & Tech-Stack Alert to Zulip
- **File:** `n8n/shopify-catalog-zulip.json`
- **Category:** E-Commerce Competitive Intelligence / Merchandising / Growth Ops
- **Title:** Daily Shopify Catalog & Tech-Stack Alerts to Zulip
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to track product counts, on-sale items, price drops, and installed public apps/pixels, and post a formatted Zulip incoming webhook alert.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `productCount > 0`, `onSaleCount > 0`, `detectedApps` non-empty, or `diff` / discount signals so empty runs stay silent.
  3. Posts a Markdown summary, topic, and attachment (`username: 'Shopify Catalog Monitor'`, `#059669` when on-sale items or price drops are present, `#2563EB` otherwise) to `$env.ZULIP_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ZULIP_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`). Replace `storeUrls` with your competitor Shopify storefronts and run once manually before activating the 24-hour schedule.


---

## Submission #102 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to Zulip
- **File:** `n8n/regulatory-feed-zulip.json`
- **Category:** Legal / Compliance / FinOps / Risk
- **Title:** Daily Federal Register & SEC EDGAR Alerts to Zulip
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Zulip incoming webhook alert when new regulatory alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges`, `diff.newAlerts`, or `alertsCount > 0` so unchanged and baseline runs stay silent.
  3. Posts a Markdown summary, topic, and attachment (`username: 'Regulatory Feed Monitor'`, `#D97706` when new alerts appear, `#2563EB` otherwise) to `$env.ZULIP_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ZULIP_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors SEC EDGAR filings (`0000320193`, forms `10-K`, `10-Q`, `8-K`) and Federal Register SEC rules with `snapshotKey: REGULATORY_ZULIP_SNAPSHOTS`. Update `agencies`, `ciks`, `forms`, and `secUserAgent` and run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #103 (Post-Verification): OpenAPI Breaking-Change Alert to Rocket.Chat
- **File:** `n8n/openapi-breaking-change-rocketchat.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Rocket.Chat
- **Short Summary:** Monitor a public OpenAPI or Swagger specification every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Rocket.Chat incoming webhook alert when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasBreakingChanges` or `diff.breakingChanges.length > 0` so unchanged and non-breaking runs stay silent.
  3. Posts a Markdown summary and red attachment (`alias: 'OpenAPI Diff Monitor'`, `#DC2626`, breaking count, non-breaking count, and top 5 breaking changes) to `$env.ROCKETCHAT_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ROCKETCHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-rocketchat-snapshot"`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #104 (Post-Verification): SaaS Pricing & Changelog Alert to Rocket.Chat
- **File:** `n8n/saas-pricing-rocketchat.json`
- **Category:** Competitive Intelligence / Product Marketing / Pricing Ops
- **Title:** Daily SaaS Pricing & Changelog Alerts to Rocket.Chat
- **Short Summary:** Monitor public SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Rocket.Chat incoming webhook alert when pricing tiers or changelog entries change.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff`, `pricingDiff`, or `changelogDiff` changes so unchanged runs stay silent.
  3. Posts a Markdown summary and blue attachment (`alias: 'SaaS Pricing Monitor'`, `#2563EB`, price changes, added/removed tiers, and new changelog entries) to `$env.ROCKETCHAT_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ROCKETCHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: "saas-pricing-rocketchat-snapshots"`. Replace `targets` with your competitor SaaS pricing and changelog URLs and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #105 (Post-Verification): Status Page SLA & Incident Alert to Rocket.Chat
- **File:** `n8n/status-page-sla-rocketchat.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** 15-Minute Vendor Status Page SLA & Incident Alerts to Rocket.Chat
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and post a formatted Rocket.Chat incoming webhook alert when incidents or component statuses change or degrade.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges`, `newIncidents`, `updatedIncidents`, `resolvedIncidents`, `componentChanges`, `incidents`, or `overallIndicator !== 'none'` so unchanged runs stay silent.
  3. Posts a Markdown summary and severity-colored attachment (`alias: 'Status Page SLA Monitor'`, `#DC2626` for critical/major, `#D97706` for minor, `#2563EB` for operational/resolved) to `$env.ROCKETCHAT_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ROCKETCHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "status-page-sla-rocketchat-snapshots"`. Replace `statusUrls` with your vendor status pages and run once manually to seed the baseline snapshot before activating the 15-minute schedule.


---

## Submission #106 (Post-Verification): Shopify Catalog & Tech-Stack Alert to Rocket.Chat
- **File:** `n8n/shopify-catalog-rocketchat.json`
- **Category:** E-Commerce / Competitive Intelligence / Merchandising
- **Title:** Daily Shopify Catalog, Discounts & Tech-Stack Alerts to Rocket.Chat
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to track product counts, on-sale discounts, price drops, and installed public apps/pixels, and post a formatted Rocket.Chat incoming webhook alert.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `productCount > 0`, `onSaleCount > 0`, non-empty `detectedApps`, or `diff` / discount signals so empty runs stay silent.
  3. Posts a Markdown summary and attachment (`alias: 'Shopify Catalog Monitor'`, `#059669` when on-sale items or price drops appear, `#2563EB` otherwise) to `$env.ROCKETCHAT_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ROCKETCHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target scans `https://allbirds.com` with `maxProductsPerStore: 50`, `includeTechStack: true`, and `includeCollections: true`. Replace `storeUrls` with your target public Shopify domains and run once manually before activating the 24-hour schedule.


---

## Submission #107 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to Rocket.Chat
- **File:** `n8n/regulatory-feed-rocketchat.json`
- **Category:** Compliance / Legal Ops / FinTech
- **Title:** Daily Regulatory Feed & SEC EDGAR Alerts to Rocket.Chat
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Rocket.Chat incoming webhook alert when new regulatory alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges`, `diff.newAlerts`, `newAlerts`, `totalAlerts`, or `alertsCount > 0` so unchanged runs stay silent.
  3. Posts a Markdown summary and attachment (`alias: 'Regulatory Feed Monitor'`, `#D97706` when new alerts appear, `#2563EB` otherwise) to `$env.ROCKETCHAT_WEBHOOK_URL`.
- **Required Env Vars:** `APIFY_TOKEN`, `ROCKETCHAT_WEBHOOK_URL`
- **Reviewer Setup Notes:** Default target monitors `sec-edgar` CIK `0000320193` (`10-K`, `10-Q`, `8-K`) and `securities-and-exchange-commission` with `snapshotKey: "REGULATORY_ROCKETCHAT_SNAPSHOTS"`. Update `agencies`, `ciks`, `forms`, and `secUserAgent` with your compliant bot identity and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #108 (Post-Verification): OpenAPI Breaking-Change Alert to GitLab Issue
- **File:** `n8n/openapi-breaking-change-gitlab-issue.json`
- **Category:** Engineering / API Governance / DevOps
- **Title:** Daily OpenAPI Breaking-Change Alerts to GitLab Issues
- **Short Summary:** Monitor a public OpenAPI 2.0/3.0/3.1 spec every 24 hours against a persistent Apify Key-Value Store snapshot and open a GitLab Issue when breaking changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasBreakingChanges` or `diff.breakingCount > 0` so non-breaking and unchanged runs stay silent.
  3. Posts a new GitLab Issue with spec title, version, breaking count, and non-breaking count (`labels: 'openapi,breaking-change'`) to `$env.GITLAB_PROJECT_ID` using `PRIVATE-TOKEN: {{ $env.GITLAB_TOKEN }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `GITLAB_PROJECT_ID`, `GITLAB_TOKEN` (optional `GITLAB_BASE_URL` for self-hosted GitLab)
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-gitlab-snapshot"`. Replace `specUrl` with your public OpenAPI JSON/YAML URL and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #109 (Post-Verification): SaaS Pricing & Changelog Diff to GitLab Issue
- **File:** `n8n/saas-pricing-gitlab-issue.json`
- **Category:** Competitive Intelligence / Product / RevOps
- **Title:** Daily SaaS Pricing & Changelog Alerts to GitLab Issues
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and open a GitLab Issue when pricing or changelog changes are detected.
- **How It Works:**
  1. Triggers `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanged`, `diff.changed`, `diff.hasChanges`, or non-empty `priceChanges` / `newChangelogEntries` so unchanged runs stay silent.
  3. Posts a new GitLab Issue with domain, price-change count, and new changelog-entry count (`labels: 'pricing-monitor,competitor-update'`) to `$env.GITLAB_PROJECT_ID` using `PRIVATE-TOKEN: {{ $env.GITLAB_TOKEN }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `GITLAB_PROJECT_ID`, `GITLAB_TOKEN` (optional `GITLAB_BASE_URL` for self-hosted GitLab)
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`/pricing` and `/changelog`) with `snapshotStoreKey: "saas-pricing-gitlab-snapshots"`. Update `targets` with your competitor domains and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #110 (Post-Verification): Status Page SLA Incident to GitLab Issue
- **File:** `n8n/status-page-sla-gitlab-issue.json`
- **Category:** Engineering / SRE / Incident Response
- **Title:** 15-Minute Vendor Status Page & SLA Alerts to GitLab Issues
- **Short Summary:** Monitor public vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and open a GitLab Issue when status degrades or new incidents appear.
- **How It Works:**
  1. Triggers `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) every 15 minutes via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges` / `diff.hasChanged` / `diff.changed` or `overallIndicator !== 'none'` so healthy unchanged runs stay silent.
  3. Posts a new GitLab Issue with page name, indicator, summary, and active incident count (`labels: 'status-page,sla-incident'`) to `$env.GITLAB_PROJECT_ID` using `PRIVATE-TOKEN: {{ $env.GITLAB_TOKEN }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `GITLAB_PROJECT_ID`, `GITLAB_TOKEN` (optional `GITLAB_BASE_URL` for self-hosted GitLab)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "status-page-sla-gitlab-snapshots"`. Update `statusUrls` with your vendor status feeds and run once manually to seed the baseline snapshot before activating the 15-minute schedule.


---

## Submission #111 (Post-Verification): Shopify Catalog Price-Drop & Tech-Stack to GitLab Issue
- **File:** `n8n/shopify-catalog-gitlab-issue.json`
- **Category:** E-Commerce / Competitive Intelligence / Product
- **Title:** Daily Shopify Catalog Price-Drop & Tech-Stack Alerts to GitLab Issues
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers and open a GitLab Issue when discounted products, price changes, or installed public apps/pixels are detected.
- **How It Works:**
  1. Triggers `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `store-summary` records with discounts/detected apps, `product` records with `discountPercent > 0`, or `diff`/`priceChanges` signals so quiet stores stay silent.
  3. Posts a new GitLab Issue with store summary or product discount details (`labels: 'shopify-monitor,catalog-signal'`) to `$env.GITLAB_PROJECT_ID` using `PRIVATE-TOKEN: {{ $env.GITLAB_TOKEN }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `GITLAB_PROJECT_ID`, `GITLAB_TOKEN` (optional `GITLAB_BASE_URL` for self-hosted GitLab)
- **Reviewer Setup Notes:** Default target monitors `https://allbirds.com` with `maxProductsPerStore: 50`. Replace `storeUrls` with your target public Shopify storefronts and run once manually to verify the issue payload before activating the 24-hour schedule.


---

## Submission #112 (Post-Verification): Regulatory Feed (Federal Register & SEC EDGAR) Alert to GitLab Issue
- **File:** `n8n/regulatory-feed-gitlab-issue.json`
- **Category:** Compliance / Legal / Finance / DevOps
- **Title:** Daily Federal Register & SEC EDGAR Alerts to GitLab Issues
- **Short Summary:** Monitor Federal Register rules/notices and SEC EDGAR filings (10-K, 10-Q, 8-K) every 24 hours against a persistent Apify Key-Value Store snapshot and open a GitLab Issue when new alerts appear.
- **How It Works:**
  1. Triggers `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) every 24 hours via Apify REST API using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  2. Filters results on `diff.hasChanges` with non-empty `diff.newAlerts` or positive `alertsCount` so unchanged runs and initial baseline runs stay silent.
  3. Posts a new GitLab Issue with source, target, new alert count, unchanged count, and top 5 item links (`labels: 'regulatory-monitor,compliance-alert'`) to `$env.GITLAB_PROJECT_ID` using `PRIVATE-TOKEN: {{ $env.GITLAB_TOKEN }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `GITLAB_PROJECT_ID`, `GITLAB_TOKEN` (optional `GITLAB_BASE_URL` for self-hosted GitLab)
- **Reviewer Setup Notes:** Default target monitors `securities-and-exchange-commission` and Apple CIK `0000320193` (`10-K`, `10-Q`, `8-K`) with `snapshotKey: "REGULATORY_GITLAB_SNAPSHOTS"`. Update `agencies`, `ciks`, `forms`, and `secUserAgent` and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #113 (Post-Verification): OpenAPI Breaking-Change Alert to Matrix Room
- **File:** `n8n/openapi-breaking-change-matrix.json`
- **Category:** DevOps / API Engineering / Developer Tools
- **Title:** Daily OpenAPI 2.0/3.0/3.1 Breaking-Change Alerts to Matrix Room
- **Short Summary:** Monitor a public OpenAPI or Swagger specification every 24 hours against a persistent Apify Key-Value Store snapshot and post a Matrix room message only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasBreakingChanges`, `diff.breakingCount > 0`, or `diff.breakingChanges.length > 0` so unchanged runs stay silent.
  4. Posts an `m.text` message to `$env.MATRIX_ROOM_ID` via Matrix Client-Server API v3 (`$env.MATRIX_HOMESERVER_URL`, `Authorization: Bearer {{ $env.MATRIX_ACCESS_TOKEN }}`).
- **Required Env Vars:** `APIFY_TOKEN`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN` (optional `MATRIX_HOMESERVER_URL`, defaults to `https://matrix.org`)
- **Reviewer Setup Notes:** Default target is `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-matrix-snapshot"`. Run once manually to seed the baseline snapshot in Apify Key-Value Store before activating the 24-hour schedule.


---

## Submission #114 (Post-Verification): SaaS Pricing & Changelog Alert to Matrix Room
- **File:** `n8n/saas-pricing-matrix.json`
- **Category:** Competitive Intelligence / Product / Marketing
- **Title:** Daily SaaS Pricing & Changelog Alerts to Matrix Room
- **Short Summary:** Monitor public B2B SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and post a Matrix room message only when pricing or changelog changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanged`, `diff.changed`, `diff.hasChanges`, or non-empty `priceChanges`/`newChangelogEntries` so unchanged runs stay silent.
  4. Posts an `m.text` message with domain, price change count, changelog entry count, and top diffs to `$env.MATRIX_ROOM_ID` via Matrix Client-Server API v3 (`$env.MATRIX_HOMESERVER_URL`, `Authorization: Bearer {{ $env.MATRIX_ACCESS_TOKEN }}`).
- **Required Env Vars:** `APIFY_TOKEN`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN` (optional `MATRIX_HOMESERVER_URL`, defaults to `https://matrix.org`)
- **Reviewer Setup Notes:** Default target monitors `linear.app` (`https://linear.app/pricing` and `https://linear.app/changelog`) with `snapshotStoreKey: "saas-pricing-matrix-snapshots"`. Replace `targets` with your competitors and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #115 (Post-Verification): Status Page SLA Incident Alert to Matrix Room
- **File:** `n8n/status-page-sla-matrix.json`
- **Category:** DevOps / SRE / Incident Response
- **Title:** 15-Minute Vendor Status Page & SLA Incident Alerts to Matrix Room
- **Short Summary:** Monitor public vendor status pages (Statuspage.io, Instatus, RSS/Atom) every 15 minutes against a persistent Apify Key-Value Store snapshot and post a Matrix room message when status degrades or new incidents appear.
- **How It Works:**
  1. Triggers every 15 minutes via Schedule Trigger.
  2. Calls `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanges`, `diff.newIncidents`, `diff.updatedIncidents`, `diff.componentChanges`, or `overallIndicator !== 'none'` so healthy, unchanged runs stay silent.
  4. Posts an `m.text` message with vendor name, indicator, active/new/updated/component change counts, and top incident/component diffs to `$env.MATRIX_ROOM_ID` via Matrix Client-Server API v3 (`$env.MATRIX_HOMESERVER_URL`, `Authorization: Bearer {{ $env.MATRIX_ACCESS_TOKEN }}`).
- **Required Env Vars:** `APIFY_TOKEN`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN` (optional `MATRIX_HOMESERVER_URL`, defaults to `https://matrix.org`)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "status-page-sla-matrix-snapshots"`. Update `statusUrls` with your critical vendor status feeds and run once manually to seed the baseline snapshot before activating the 15-minute schedule.


---

## Submission #116 (Post-Verification): Shopify Catalog & Tech-Stack Alert to Matrix Room
- **File:** `n8n/shopify-catalog-matrix.json`
- **Category:** E-Commerce / Competitive Intelligence / Merchandising
- **Title:** Daily Shopify Catalog, Price Drop & Tech-Stack Alerts to Matrix Room
- **Short Summary:** Scan public Shopify storefronts every 24 hours without headless browsers to detect product price drops, new launches, and installed public apps/pixels, and post formatted alerts to a Matrix room.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~shopify-catalog-techstack-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanges`, `priceDrops`, `newProducts`, `appsAdded`, `appsRemoved`, `store-summary` records with discounts or detected apps, or `product` records with `discountPercent > 0`.
  4. Posts an `m.text` message with store/product details, discount metrics, and detected apps to `$env.MATRIX_ROOM_ID` via Matrix Client-Server API v3 (`$env.MATRIX_HOMESERVER_URL`, `Authorization: Bearer {{ $env.MATRIX_ACCESS_TOKEN }}`).
- **Required Env Vars:** `APIFY_TOKEN`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN` (optional `MATRIX_HOMESERVER_URL`, defaults to `https://matrix.org`)
- **Reviewer Setup Notes:** Default target monitors `https://allbirds.com` (`maxProductsPerStore: 50`, `includeTechStack: true`, `includeCollections: true`, `requestDelayMs: 250`). Replace `storeUrls` with your target public Shopify stores and run once manually before activating the 24-hour schedule.


---

## Submission #117 (Post-Verification): Regulatory Feed & SEC EDGAR Alert to Matrix Room
- **File:** `n8n/regulatory-feed-matrix.json`
- **Category:** Compliance / Legal / Finance
- **Title:** Daily Federal Register & SEC EDGAR Regulatory Alerts to Matrix Room
- **Short Summary:** Monitor Federal Register rules and SEC EDGAR filings every 24 hours against a persistent Apify Key-Value Store snapshot and post a formatted Matrix room message when new regulatory alerts appear.
- **How It Works:**
  1. Triggers every 24 hours via Schedule Trigger.
  2. Calls `thienphucnt~regulatory-feed-structurer` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanges`, `diff.newAlerts`, `newAlerts`, `totalAlerts`, or `alertsCount > 0` so unchanged runs stay silent.
  4. Posts an `m.text` message with source, target, new/unchanged counts, and top alert links to `$env.MATRIX_ROOM_ID` via Matrix Client-Server API v3 (`$env.MATRIX_HOMESERVER_URL`, `Authorization: Bearer {{ $env.MATRIX_ACCESS_TOKEN }}`).
- **Required Env Vars:** `APIFY_TOKEN`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN` (optional `MATRIX_HOMESERVER_URL`, defaults to `https://matrix.org`)
- **Reviewer Setup Notes:** Default target monitors SEC (`securities-and-exchange-commission`) and Apple CIK `0000320193` (`10-K`, `10-Q`, `8-K`) with `snapshotKey: "REGULATORY_MATRIX_SNAPSHOTS"`. Update `agencies`, `ciks`, `forms`, and `secUserAgent` with your own org's user-agent string before activating the 24-hour schedule.


---

## Submission #118 (Post-Verification): OpenAPI Breaking-Change Sync to Supabase
- **File:** `n8n/openapi-breaking-change-supabase.json`
- **Category:** Developer Tools / API Governance / Database Sync
- **Title:** Daily OpenAPI Breaking-Change Sync to Supabase (PostgREST)
- **Short Summary:** Diff public OpenAPI 2.0/3.0/3.1 specs every 24 hours against a persistent Apify Key-Value Store snapshot and insert a structured row into Supabase via PostgREST only when breaking changes are detected.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~openapi-docs-diff-mcp` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasBreakingChanges`, `diff.breakingCount > 0`, non-empty `diff.breakingChanges`, or breaking `diff.summary` so unchanged runs stay silent.
  4. Inserts a row with `source_url`, `snapshot_key`, `spec_title`, `spec_version`, `breaking_count`, `non_breaking_count`, `breaking_changes`, `summary`, and `detected_at` into `$env.SUPABASE_URL/rest/v1/$env.SUPABASE_TABLE` using `apikey` and `Authorization: Bearer {{ $env.SUPABASE_SERVICE_ROLE_KEY }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optional `SUPABASE_TABLE`, defaults to `openapi_breaking_changes`)
- **Reviewer Setup Notes:** Default target monitors `https://petstore3.swagger.io/api/v3/openapi.json` with `snapshotKey: "openapi-petstore-supabase-snapshot"`. Create the target table in Supabase, replace `specUrl` with your OpenAPI spec URL, and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #119 (Post-Verification): SaaS Pricing & Changelog Sync to Supabase
- **File:** `n8n/saas-pricing-supabase.json`
- **Category:** Competitive Intelligence / Product Ops / Database Sync
- **Title:** Daily SaaS Pricing & Changelog Sync to Supabase (PostgREST)
- **Short Summary:** Monitor competitor SaaS pricing pages and changelogs every 24 hours against a persistent Apify Key-Value Store snapshot and insert a structured row into Supabase via PostgREST only when tier prices or changelog entries change.
- **How It Works:**
  1. Triggers daily via Schedule Trigger.
  2. Calls `thienphucnt~saas-pricing-changelog-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanged`, `diff.hasChanges`, `diff.changed`, `priceChanges`, `changedTiers`, `newChangelogEntries`, `changelogChanges`, or non-empty `diff.summary` so unchanged runs stay silent.
  4. Inserts a row with `domain`, `pricing_url`, `changelog_url`, `price_change_count`, `changelog_change_count`, `changed_tiers`, `changelog_changes`, `summary`, and `detected_at` into `$env.SUPABASE_URL/rest/v1/$env.SUPABASE_TABLE` using `apikey` and `Authorization: Bearer {{ $env.SUPABASE_SERVICE_ROLE_KEY }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optional `SUPABASE_TABLE`, defaults to `saas_pricing_changes`)
- **Reviewer Setup Notes:** Default target monitors `https://linear.app/pricing` and `https://linear.app/changelog` with `snapshotStoreKey: "saas-pricing-supabase-snapshots"`. Create the target table in Supabase, replace `targets` with your competitor SaaS URLs, and run once manually to seed the baseline snapshot before activating the 24-hour schedule.


---

## Submission #120 (Post-Verification): Vendor Status Page & SLA Sync to Supabase
- **File:** `n8n/status-page-sla-supabase.json`
- **Category:** DevOps / SRE / Database Sync
- **Title:** 15-Minute Vendor Status Page & SLA Sync to Supabase (PostgREST)
- **Short Summary:** Monitor public Statuspage.io, Instatus, and RSS/Atom vendor status pages every 15 minutes against a persistent Apify Key-Value Store snapshot and insert a structured row into Supabase via PostgREST only when incidents, component states, or overall SLA status change or degrade.
- **How It Works:**
  1. Triggers every 15 minutes via Schedule Trigger.
  2. Calls `thienphucnt~status-page-sla-monitor` (`memory=256`, 0.25 CU) using `Authorization: Bearer {{ $env.APIFY_TOKEN }}`.
  3. Filters on `diff.hasChanges`, `diff.overallIndicatorChanged`, incident/component change arrays, or non-`none`/`unknown` `overallIndicator` so healthy runs stay silent.
  4. Inserts a row with `page_name`, `source_url`, `format`, `overall_indicator`, `overall_description`, `active_incident_count`, `new_incident_count`, `updated_incident_count`, `resolved_incident_count`, `component_change_count`, `new_incidents`, `component_changes`, `summary`, and `detected_at` into `$env.SUPABASE_URL/rest/v1/$env.SUPABASE_TABLE` using `apikey` and `Authorization: Bearer {{ $env.SUPABASE_SERVICE_ROLE_KEY }}`.
- **Required Env Vars:** `APIFY_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optional `SUPABASE_TABLE`, defaults to `status_page_sla_events`)
- **Reviewer Setup Notes:** Default target monitors `https://www.githubstatus.com/api/v2/summary.json` with `snapshotStoreKey: "status-page-sla-supabase-snapshots"`. Create the target table in Supabase, replace `statusUrls` with your critical vendor status URLs, and run once manually to seed the baseline snapshot before activating the 15-minute schedule.
