# n8n Marketplace Submission & Security Checklist

Pre-submission checklist and template inventory for the 7 importable n8n workflows in `n8n/`, backed by the 5 browserless Apify Actors (`thienphucnt~*`).

## 1. Template Inventory (All 7 Workflows)

| # | Workflow File | Apify Actor Slug | Trigger & Mode | Destination | Required Env Vars |
|---|---|---|---|---|---|
| 1 | `saas-pricing-slack-alert.json` | `thienphucnt~saas-pricing-changelog-monitor` | Daily schedule (sync) | Slack webhook | `APIFY_TOKEN`, `SLACK_WEBHOOK_URL` |
| 2 | `saas-pricing-discord-alert.json` | `thienphucnt~saas-pricing-changelog-monitor` | Daily schedule (sync) | Discord webhook | `APIFY_TOKEN`, `DISCORD_WEBHOOK_URL` |
| 3 | `status-page-sla-incident-alert.json` | `thienphucnt~status-page-sla-monitor` | 15-min schedule (sync) | Slack webhook | `APIFY_TOKEN`, `SLACK_WEBHOOK_URL` |
| 4 | `status-page-teams-alert.json` | `thienphucnt~status-page-sla-monitor` | 15-min schedule (sync) | MS Teams webhook | `APIFY_TOKEN`, `TEAMS_WEBHOOK_URL` |
| 5 | `sec-edgar-compliance-digest.json` | `thienphucnt~regulatory-feed-structurer` | Daily schedule (sync) | Slack webhook | `APIFY_TOKEN`, `SLACK_WEBHOOK_URL` |
| 6 | `sec-edgar-async-webhook-digest.json` | `thienphucnt~regulatory-feed-structurer` | Daily schedule + async webhook | Slack webhook | `APIFY_TOKEN`, `N8N_WEBHOOK_URL`, `APIFY_WEBHOOK_SECRET`, `SLACK_WEBHOOK_URL` |
| 7 | `shopify-catalog-price-drop-alert.json` | `thienphucnt~shopify-catalog-techstack-mcp` | Daily schedule (sync) | Slack webhook | `APIFY_TOKEN`, `SLACK_WEBHOOK_URL` |

## 2. Security, Memory & Auth Standards

Every workflow in this directory is validated against these rules before export or submission:

- **Pinned 256 MB compute (`memory=256`):** Every Apify Actor run endpoint pins `memory=256` (0.25 CU) in the query string, avoiding the 1024 MB (1.00 CU) platform default and keeping compute cost 4x lower.
- **Bearer header authentication:** All Apify API calls set `sendHeaders: true` with `Authorization: Bearer {{ $env.APIFY_TOKEN }}`. Query-string `?token=` parameters are never used.
- **Async webhook secret & payload verification:** `sec-edgar-async-webhook-digest.json` passes `APIFY_WEBHOOK_SECRET` when starting the run and enforces an `IF` guard on the incoming webhook checking:
  1. `x-apify-webhook-secret` header matches `$env.APIFY_WEBHOOK_SECRET`.
  2. `body.eventType` equals `ACTOR.RUN.SUCCEEDED`.
  3. `body.resource.defaultDatasetId` matches a safe alphanumeric dataset ID format before fetching dataset items.
- **No hardcoded credentials:** Every template uses `$env.*` references and ships with `active: false` and `executionOrder: "v1"`.
- **Public business data only:** Targets public SaaS pricing pages, vendor status pages, Federal Register / SEC EDGAR feeds, and public Shopify storefronts. Zero personal PII is collected.

## 3. Pre-Submission Verification

Run the offline structural and expression simulator before uploading any JSON to the n8n Creator Portal:

```bash
node n8n/test_n8n_workflows.mjs
```

Expected output: `N8N_WORKFLOWS_TEST_OK count=7 sims=passed`.

## 4. Creator Portal Submission Order

Submit via [n8n Creator Portal](https://creators.n8n.io/) (1 active review at a time until 3 templates are approved to unlock Verified Creator status):

1. **Week 1:** `saas-pricing-slack-alert.json` (Sales / Competitive Intelligence / DevOps)
2. **Week 2:** `status-page-sla-incident-alert.json` (DevOps / IT Operations / Engineering)
3. **Week 3:** `sec-edgar-async-webhook-digest.json` (Compliance / Legal Ops / Finance)
4. **Post-Verification:** `shopify-catalog-price-drop-alert.json`, `saas-pricing-discord-alert.json`, `status-page-teams-alert.json`, `sec-edgar-compliance-digest.json`

See [N8N_CREATOR_SUBMISSION.md](./N8N_CREATOR_SUBMISSION.md) for copy-paste titles, summaries, and reviewer setup notes.
