# Make.com and Zapier Setup Guide (HTTP Modules)

You can run any of the five Apify Actors from Make.com or Zapier without writing custom code. Because all five Actors are browserless TypeScript utilities (under 130 MB RSS, 2-6s smoke runs), the synchronous `run-sync-get-dataset-items` endpoint returns structured JSON directly in a single HTTP step.

Always pass your Apify API token in the `Authorization: Bearer` header rather than a URL query parameter so tokens do not appear in HTTP access logs.

## Available Actor Endpoints

Use `POST` with `Content-Type: application/json` and `Authorization: Bearer <APIFY_TOKEN>`:

| Actor | Endpoint URL | PPE Price |
|---|---|---|
| **SaaS Pricing & Changelog Monitor** | `https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items` | `$0.005` / target |
| **Vendor Status Page & SLA Monitor** | `https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items` | `$0.002` / page |
| **OpenAPI Docs & Diff MCP** | `https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items` | `$0.005` / spec |
| **Shopify Catalog & Tech-Stack MCP** | `https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items` | `$0.01` / store |
| **Regulatory Feed Structurer** | `https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items` | `$0.005` / query |

---

## Option A: Make.com (HTTP -> Make a request)

1. **Trigger:** Add **Flow Control / Schedule** (for example, every 15 minutes for status pages or every 24 hours for SaaS pricing).
2. **HTTP Module:** Add **HTTP -> Make a request**.
   - **URL:** `https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items`
   - **Method:** `POST`
   - **Headers:**
     - `Authorization`: `Bearer <APIFY_TOKEN>`
     - `Content-Type`: `application/json`
   - **Body type:** `Raw` (`JSON (application/json)`)
   - **Request content:**
     ```json
     {
       "statusUrls": [
         "https://www.githubstatus.com/api/v2/summary.json"
       ],
       "snapshotStoreKey": "STATUS_SNAPSHOTS",
       "includeResolved": false,
       "maxIncidents": 20,
       "computeDiff": true
     }
     ```
   - **Parse response:** `Yes`
3. **Filter:** Between the HTTP module and your notification module (Slack, Discord, or Microsoft Teams), add a Make filter:
   - `diff.hasChanges` **Equal to** `true` OR `overallIndicator` **Not equal to** `none`.
4. **Action:** Send the alert using `pageName`, `overallIndicator`, and `overallDescription` from the parsed JSON array item.

---

## Option B: Zapier (Schedule + Webhooks by Zapier)

1. **Trigger:** Select **Schedule by Zapier** (Every Day or Every Hour).
2. **Action:** Select **Webhooks by Zapier -> Custom Request**.
   - **Method:** `POST`
   - **URL:** `https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items`
   - **Data Pass-Through?:** `false`
   - **Data:**
     ```json
     {
       "targets": [
         {
           "domain": "linear.app",
           "pricingUrl": "https://linear.app/pricing",
           "changelogUrl": "https://linear.app/changelog"
         }
       ],
       "snapshotStoreKey": "saas-pricing-changelog-snapshots",
       "computeDiff": true,
       "maxEntriesPerChangelog": 20
     }
     ```
   - **Headers:**
     - `Authorization`: `Bearer <APIFY_TOKEN>`
     - `Content-Type`: `application/json`
3. **Filter:** Add **Filter by Zapier** and continue only if `Diff Has Changed` is `(Boolean) Is true`.
4. **Action:** Connect **Discord**, **Microsoft Teams**, or **Slack** and map `Domain`, `Diff Price Changes`, and `Diff New Changelog Entries`.

## Troubleshooting

- **401 Unauthorized:** Confirm `APIFY_TOKEN` is valid and prefixed with `Bearer ` in the `Authorization` header.
- **Empty diff on first run:** The first run saves the baseline snapshot in Apify Key-Value Store (`snapshotStoreKey`). Subsequent runs return `diff.hasChanged: true` (pricing/changelog) or `diff.hasChanges: true` (status pages) when content changes.
- **Large batches:** If you monitor more than 10 URLs in one run, trigger `POST /v2/acts/<slug>/runs` asynchronously with a webhook instead of `run-sync-get-dataset-items` so Make/Zapier HTTP timeouts are never hit.
