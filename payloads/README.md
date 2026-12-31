# Copy-Paste Actor Input Payload Presets

Schema-validated JSON input payloads for all five Apify Actors. Paste any file into the Apify Console **Input -> JSON** tab or pass it via `curl` to `run-sync-get-dataset-items`.

All presets target public endpoints with small item caps so a first smoke run finishes in 2-6 seconds at 256 MB memory for roughly $0.004-$0.017 in Pay-Per-Event (PPE) fees.

| Actor | Payload File | Target Example | Expected PPE Cost | Expected Runtime |
|---|---|---|---|---|
| **shopify-catalog-techstack-mcp** | `shopify-catalog-techstack-mcp.json` | `https://allbirds.com` (10 products) | ~$0.01 ($0.005 store + 10 x $0.0005) | ~3-5s |
| **saas-pricing-changelog-monitor** | `saas-pricing-changelog-monitor.json` | `linear.app` pricing + changelog | ~$0.015-$0.017 | ~3-6s |
| **openapi-docs-diff-mcp** | `openapi-docs-diff-mcp.json` | Swagger Petstore v3 OpenAPI JSON | $0.005 (`spec-parsed`) | ~2-4s |
| **status-page-sla-monitor** | `status-page-sla-monitor.json` | `githubstatus.com/api/v2/summary.json` | $0.004-$0.012 | ~2-4s |
| **regulatory-feed-structurer** | `regulatory-feed-structurer.json` | Federal Register + Apple CIK `0000320193` | ~$0.01-$0.02 | ~3-6s |

## Run Any Preset via curl

Replace `<ACTOR_SLUG>` and set `APIFY_TOKEN` in your shell:

```bash
curl -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d @payloads/openapi-docs-diff-mcp.json
```

For `regulatory-feed-structurer`, update `secUserAgent` to your own organization name and contact email per the SEC EDGAR fair-access policy before running in production.
