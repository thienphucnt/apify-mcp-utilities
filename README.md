# Apify MCP Utilities & Integration Templates

Five browserless TypeScript Apify Actors with built-in Standby Streamable HTTP MCP servers (`/mcp`) and Pay-Per-Event billing. Designed for AI agents (Claude Desktop, Cursor, Windsurf), n8n automations, GitHub Actions CI, and Node.js pipelines.

All five utilities query public business data or public developer/government endpoints only, with zero headless browsers (under 130 MB RSS in local benchmarks) and zero fixed monthly subscription fees.

## Live Actors & MCP Endpoints

| Utility | Apify Store | Glama Connector | Standby MCP Endpoint | Demo Task |
|---|---|---|---|---|
| **Shopify Catalog & Tech-Stack MCP** | [Store Page](https://apify.com/thienphucnt/shopify-catalog-techstack-mcp) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--shopify-catalog-techstack-mcp/shopify-catalog-pricing-and-tech-stack-extractor) | `https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp` | [Allbirds Demo](https://apify.com/thienphucnt/shopify-catalog-techstack-mcp/examples/demo-allbirds-shopify-catalog) |
| **B2B SaaS Pricing & Changelog Monitor** | [Store Page](https://apify.com/thienphucnt/saas-pricing-changelog-monitor) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--saas-pricing-changelog-monitor/b2b-saa-s-pricing-tiers-and-changelog-diff-monitor) | `https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp` | [Linear Demo](https://apify.com/thienphucnt/saas-pricing-changelog-monitor/examples/demo-linear-pricing-changelog) |
| **OpenAPI Docs & Breaking-Change Diff MCP** | [Store Page](https://apify.com/thienphucnt/openapi-docs-diff-mcp) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--openapi-docs-diff-mcp/open-apiswagger-summarizer-and-breaking-change-diff) | `https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp` | [Petstore Demo](https://apify.com/thienphucnt/openapi-docs-diff-mcp/examples/demo-petstore-openapi-summary) |
| **Vendor Status Page & SLA Monitor** | [Store Page](https://apify.com/thienphucnt/status-page-sla-monitor) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--status-page-sla-monitor/status-page-and-sla-incident-monitor) | `https://thienphucnt--status-page-sla-monitor.apify.actor/mcp` | [GitHub Status Demo](https://apify.com/thienphucnt/status-page-sla-monitor/examples/demo-github-status-sla-monitor) |
| **Regulatory Feed Structurer (SEC & Federal Register)** | [Store Page](https://apify.com/thienphucnt/regulatory-feed-structurer) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--regulatory-feed-structurer/regulatory-feed-structurer-federal-register-and-sec-edgar) | `https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp` | [SEC/FR Demo](https://apify.com/thienphucnt/regulatory-feed-structurer/examples/demo-federal-register-sec-edgar) |

## Quickstart: Claude Desktop / Cursor MCP

Copy `mcp-configs/claude-desktop-example.json` into your MCP client config and replace `<APIFY_TOKEN>` with your Apify API token. Each server exposes `/mcp` over Streamable HTTP and `/health` for status checks.

## Quickstart: n8n Workflows (`n8n/`)

Import any workflow JSON via **Workflows -> Import from File** and set `APIFY_TOKEN` and `SLACK_WEBHOOK_URL` in your n8n environment:

1. `n8n/saas-pricing-slack-alert.json`: Polls `thienphucnt~saas-pricing-changelog-monitor` every 24 hours and posts to Slack when `diff.hasChanged` is true.
2. `n8n/status-page-sla-incident-alert.json`: Polls `thienphucnt~status-page-sla-monitor` every 15 minutes and alerts on degraded status or new incidents.
3. `n8n/sec-edgar-compliance-digest.json`: Polls `thienphucnt~regulatory-feed-structurer` every 24 hours and posts new SEC EDGAR / Federal Register alerts.
4. `n8n/sec-edgar-async-webhook-digest.json`: Starts `thienphucnt~regulatory-feed-structurer` asynchronously via `POST /v2/acts/.../runs` with an `ACTOR.RUN.SUCCEEDED` webhook (avoiding open HTTP connections on larger multi-CIK batches). Also set `N8N_WEBHOOK_URL` (your n8n Webhook Trigger URL) and `APIFY_WEBHOOK_SECRET` (validated via the `x-apify-webhook-secret` header before fetching dataset items).

## Quickstart: GitHub Actions CI (`github-actions/`)

Add `github-actions/openapi-breaking-change-check.yml` to `.github/workflows/` and set the `APIFY_TOKEN` repository secret. Pull requests touching `openapi*.json` or `openapi*.yaml` are diffed against the base branch using `thienphucnt~openapi-docs-diff-mcp` and fail if `diff.hasBreakingChanges` is true.

## Quickstart: Node.js 20+ (`node/`)

Run any of the 5 Actors synchronously with zero npm dependencies:

```bash
APIFY_TOKEN=your_token_here node node/quickstart.mjs status-page-sla-monitor
```

## License

MIT. See [LICENSE](./LICENSE).
