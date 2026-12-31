# Apify MCP Utilities & Integration Templates

Five browserless TypeScript Apify Actors with built-in Standby Streamable HTTP MCP servers (`/mcp`) and Pay-Per-Event billing. Designed for AI agents (Claude Desktop, Cursor, Windsurf), n8n automations, GitHub Actions CI, and Node.js pipelines.

All five utilities query public business data or public developer/government endpoints only, with zero headless browsers (under 130 MB RSS in local benchmarks) and zero fixed monthly subscription fees.

## Free Browser Tools & 1-Click IDE Installers

- **1-Click Cursor & VS Code MCP Installers + Cost Calculator:** https://thienphucnt.github.io/apify-mcp-utilities/
- **OpenAPI 3.0 / 3.1 Breaking-Change Diff Playground (zero signup):** https://thienphucnt.github.io/apify-mcp-utilities/diff.html
- **SaaS Pricing Diff & SLA Uptime Calculator (zero signup):** https://thienphucnt.github.io/apify-mcp-utilities/tools.html
- **Standalone GitHub Action (`thienphucnt/openapi-diff-action`):** https://github.com/thienphucnt/openapi-diff-action

## Live Actors & MCP Endpoints

| Utility | Apify Store | Glama Connector | Standby MCP Endpoint | Demo Task |
|---|---|---|---|---|
| **Shopify Catalog & Tech-Stack MCP** | [Store Page](https://apify.com/thienphucnt/shopify-catalog-techstack-mcp) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--shopify-catalog-techstack-mcp/shopify-catalog-pricing-and-tech-stack-extractor) | `https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp` | [Allbirds Demo](https://apify.com/thienphucnt/shopify-catalog-techstack-mcp/examples/demo-allbirds-shopify-catalog) |
| **B2B SaaS Pricing & Changelog Monitor** | [Store Page](https://apify.com/thienphucnt/saas-pricing-changelog-monitor) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--saas-pricing-changelog-monitor/b2b-saa-s-pricing-tiers-and-changelog-diff-monitor) | `https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp` | [Linear Demo](https://apify.com/thienphucnt/saas-pricing-changelog-monitor/examples/demo-linear-pricing-changelog) |
| **OpenAPI Docs & Breaking-Change Diff MCP** | [Store Page](https://apify.com/thienphucnt/openapi-docs-diff-mcp) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--openapi-docs-diff-mcp/open-apiswagger-summarizer-and-breaking-change-diff) | `https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp` | [Petstore Demo](https://apify.com/thienphucnt/openapi-docs-diff-mcp/examples/demo-petstore-openapi-summary) |
| **Vendor Status Page & SLA Monitor** | [Store Page](https://apify.com/thienphucnt/status-page-sla-monitor) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--status-page-sla-monitor/status-page-and-sla-incident-monitor) | `https://thienphucnt--status-page-sla-monitor.apify.actor/mcp` | [GitHub Status Demo](https://apify.com/thienphucnt/status-page-sla-monitor/examples/demo-github-status-sla-monitor) |
| **Regulatory Feed Structurer (SEC & Federal Register)** | [Store Page](https://apify.com/thienphucnt/regulatory-feed-structurer) | [Glama](https://glama.ai/mcp/connectors/actor.apify.thienphucnt--regulatory-feed-structurer/regulatory-feed-structurer-federal-register-and-sec-edgar) | `https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp` | [SEC/FR Demo](https://apify.com/thienphucnt/regulatory-feed-structurer/examples/demo-federal-register-sec-edgar) |

## Quickstart: Copy-Paste Input Payloads (`payloads/`)

Schema-validated JSON input presets for all five Actors are in `payloads/` (`payloads/README.md`) for pasting into the Apify Console JSON input tab or passing to `curl -d @payloads/<slug>.json`. Each preset is tuned for a 2-6 second smoke run at 256 MB memory (~$0.004-$0.017 PPE).

## Quickstart: Postman & VS Code REST Client (`http-collections/`)

Import `http-collections/apify-mcp-utilities.postman_collection.json` into Postman/Insomnia or open `http-collections/apify-mcp-utilities.http` in VS Code (`humao.rest-client`) to test all five batch endpoints (`memory=256`), `/health`, and Streamable HTTP `/mcp` JSON-RPC calls using `Authorization: Bearer {{APIFY_TOKEN}}`.

## Quickstart: IDE & AI Coding Agent MCP Configs (`mcp-configs/`)

All five servers expose `/mcp` over Streamable HTTP and `/health` for status checks. Pick the config file for your client and replace `<APIFY_TOKEN>` with your Apify API token:

- **Claude Desktop:** `mcp-configs/claude-desktop-example.json`
- **Cursor (`.cursor/mcp.json`):** `mcp-configs/cursor.json`
- **Windsurf (`mcp_config.json`):** `mcp-configs/windsurf.json`
- **VS Code (`.vscode/mcp.json`):** `mcp-configs/vscode.json`
- **Claude Code (`claude mcp add` / `.mcp.json`):** `mcp-configs/claude-code.md`
- **Cline (`cline_mcp_settings.json`):** `mcp-configs/cline.json`

**Tip (scoped tokens):** Instead of using your main account token, create a scoped token in Apify Console (**Settings -> API & Integrations -> Create a new token -> Limit token permissions -> Resource-specific permissions**) restricted to only the specific Actors you want to run, and pair it with an Apify monthly spend limit.

## Quickstart: n8n Workflows (`n8n/`)

Import any workflow JSON via **Workflows -> Import from File** and set `APIFY_TOKEN` and `SLACK_WEBHOOK_URL` in your n8n environment:

1. `n8n/saas-pricing-slack-alert.json`: Polls `thienphucnt~saas-pricing-changelog-monitor` every 24 hours and posts to Slack when `diff.hasChanged` is true.
2. `n8n/saas-pricing-discord-alert.json`: Same 24-hour pricing and changelog diff monitor using `Authorization: Bearer` header auth and posting to `DISCORD_WEBHOOK_URL`.
3. `n8n/status-page-sla-incident-alert.json`: Polls `thienphucnt~status-page-sla-monitor` every 15 minutes and alerts Slack on degraded status or new incidents.
4. `n8n/status-page-teams-alert.json`: Same 15-minute vendor status and SLA monitor using `Authorization: Bearer` header auth and posting to `TEAMS_WEBHOOK_URL`.
5. `n8n/sec-edgar-compliance-digest.json`: Polls `thienphucnt~regulatory-feed-structurer` every 24 hours and posts new SEC EDGAR / Federal Register alerts.
6. `n8n/sec-edgar-async-webhook-digest.json`: Starts `thienphucnt~regulatory-feed-structurer` asynchronously via `POST /v2/acts/.../runs` with an `ACTOR.RUN.SUCCEEDED` webhook (avoiding open HTTP connections on larger multi-CIK batches). Also set `N8N_WEBHOOK_URL` (your n8n Webhook Trigger URL) and `APIFY_WEBHOOK_SECRET` (validated via the `x-apify-webhook-secret` header before fetching dataset items).
7. `n8n/shopify-catalog-price-drop-alert.json`: Polls `thienphucnt~shopify-catalog-techstack-mcp` every 24 hours using `Authorization: Bearer` header auth and posts Slack alerts on discounted products or detected storefront apps/themes.
8. `n8n/openapi-breaking-change-alert.json`: Polls `thienphucnt~openapi-docs-diff-mcp` every 24 hours (`memory=256`, `Authorization: Bearer`) and posts Slack alerts only when `diff.hasBreakingChanges` is true.
9. `n8n/shopify-catalog-discord-alert.json`: Same 24-hour Shopify catalog and app-stack monitor (`memory=256`, `Authorization: Bearer`) posting to `DISCORD_WEBHOOK_URL`.

## Quickstart: Make.com & Zapier (`no-code/`)

For no-code HTTP module setups without n8n, see `no-code/make-zapier-guide.md` for copy-paste `Authorization: Bearer` header configs and diff filter rules.

## Quickstart: GitHub Actions CI (`github-actions/`)

Add any workflow below to `.github/workflows/` and set the `APIFY_TOKEN` repository secret (see `github-actions/README.md` for Marketplace action and matrix setup):

1. `github-actions/openapi-breaking-change-check.yml`: Diffs PR changes to `openapi*.json` or `openapi*.yaml` against the base branch using `thienphucnt~openapi-docs-diff-mcp` and fails the check if `diff.hasBreakingChanges` is true.
2. `github-actions/openapi-pr-comment-diff.yml`: Posts and updates a Markdown breaking-change summary comment directly on the pull request (plus `$GITHUB_STEP_SUMMARY`) using `Authorization: Bearer` header auth.
3. `github-actions/openapi-matrix-diff-check.yml`: Discovers all `openapi*.{json,yaml,yml}` specs in a multi-service monorepo and diffs each in a parallel `strategy.matrix` pinned to `memory=256` (0.25 CU).
4. `github-actions/saas-pricing-weekly-digest.yml`: Runs a weekly Monday cron job combining `thienphucnt~saas-pricing-changelog-monitor` and `thienphucnt~status-page-sla-monitor` into `$GITHUB_STEP_SUMMARY` (and optionally `SLACK_WEBHOOK_URL`).

## Quickstart: GitLab CI & Bitbucket Pipelines (`ci-pipelines/`)

Zero-dependency `node:20-alpine` CI templates (`ci-pipelines/.gitlab-ci.yml`, `ci-pipelines/bitbucket-pipelines.yml`) using `Authorization: Bearer` header auth and `memory=256` (0.25 CU) for OpenAPI breaking-change MR/PR gates and scheduled SaaS pricing/changelog checks:

```bash
node ci-pipelines/validate_ci.mjs
```

## Quickstart: Node.js 20+ (`node/` & `scripts/`)

Run any of the 5 Actors synchronously with zero npm dependencies:

```bash
APIFY_TOKEN=your_token_here node node/quickstart.mjs status-page-sla-monitor
```

Smoke-test `/health` and `tools/list` on any Standby MCP endpoint and estimate monthly Pay-Per-Event costs (or pass `--offline` for zero-network cost estimation):

```bash
node scripts/test-mcp-endpoint.mjs --offline --calls 500
APIFY_TOKEN=your_token_here node scripts/test-mcp-endpoint.mjs --actor shopify-catalog-techstack-mcp
```

## Quickstart: Docker 30-Second Smoke Runner (`docker-runner/`)

Containerized `node:20-alpine` runner (`docker-runner/Dockerfile`, `docker-runner/docker-compose.yml`, `docker-runner/smoke-all.mjs`) with zero npm dependencies, read-only root filesystem, and `Authorization: Bearer` header auth:

```bash
cd docker-runner
docker compose run --rm apify-mcp-smoke --offline
APIFY_TOKEN=your_token_here docker compose run --rm apify-mcp-smoke --mode mcp
```

## Quickstart: Python 3.10+ & Node 20+ SDK Starters (`sdk-starters/`)

Zero-dependency clients (`sdk-starters/apify_mcp_client.py` and `sdk-starters/apify-mcp-client.mjs`) supporting synchronous batch REST runs, `/health`, MCP `tools/list`, and MCP `tools/call` (JSON and SSE) across all five Actors using `Authorization: Bearer` headers:

```bash
node sdk-starters/test_offline.mjs
APIFY_TOKEN=your_token_here node sdk-starters/apify-mcp-client.mjs --mode mcp --actor openapi-docs-diff-mcp
APIFY_TOKEN=your_token_here python3 sdk-starters/apify_mcp_client.py --mode batch --actor status-page-sla-monitor
```

## Quickstart: Typed TypeScript + Zod SDK (`ts-sdk/`)

Strict TypeScript client and Zod input schemas (`ts-sdk/src/index.ts`) for all five Actors and `/mcp` endpoints, defaulting to `memory=256` (0.25 CU) for batch runs:

```bash
node ts-sdk/test_offline.mjs
```

## Quickstart: Python 3.10+ Installable Package (`python-sdk/`)

Zero-dependency installable Python 3.10+ package (`python-sdk/pyproject.toml`, `python-sdk/apify_mcp_utilities/__init__.py`) for all five Actors and `/mcp` endpoints, defaulting to `memory=256` (`0.25 CU`) for batch runs with SSE + `-32029` handling:

```bash
python python-sdk/test_offline.py
```

## Quickstart: Go 1.21+ Client (`go-sdk/`)

Zero-dependency Go 1.21+ standard-library package (`go-sdk/go.mod`, `go-sdk/apifymcp.go`) for all five Actors and Standby `/mcp` endpoints, defaulting to `memory=256` (`0.25 CU`) for batch runs with `Authorization: Bearer` headers, SSE parsing, and `-32029` rate-limit handling:

```bash
cd go-sdk
go test -v ./...
```

## Quickstart: Free-Tier Edge Cron (`edge-cron/`)

Zero-dependency Cloudflare Worker (`edge-cron/wrangler.toml`, `edge-cron/worker.mjs`) and Deno Deploy (`edge-cron/deno_cron.ts`) scheduled runners that trigger `saas-pricing-changelog-monitor` and `status-page-sla-monitor` at `memory=256` (`0.25 CU`) via `Authorization: Bearer` headers and forward changes to Slack or Discord:

```bash
node edge-cron/test_offline.mjs
```

## Quickstart: Terraform & OpenTofu (`terraform-apify-tasks/`)

Zero-plugin Terraform (`>= 1.5.0`) / OpenTofu (`>= 1.6.0`) module (`terraform-apify-tasks/main.tf`, `variables.tf`, `outputs.tf`) to provision scheduled Apify Tasks pinned to `256 MB` (`0.25 CU`) and `ACTOR.RUN.SUCCEEDED` / `ACTOR.RUN.FAILED` alert webhooks using `TF_VAR_apify_token` (`sensitive = true`):

```bash
node terraform-apify-tasks/validate_tf.mjs
```

## Quickstart: Kubernetes CronJobs (`k8s-cronjobs/`)

Hardened `batch/v1` Kubernetes `CronJob` manifests (`k8s-cronjobs/cronjob-status-sla.yaml`, `k8s-cronjobs/cronjob-saas-pricing.yaml`, `k8s-cronjobs/cronjob-regulatory-feed.yaml`) with `runAsNonRoot: true`, `readOnlyRootFilesystem: true`, `capabilities.drop: ["ALL"]`, `Secret` `envFrom` injection, and `memory=256` (`0.25 CU`) pins:

```bash
node k8s-cronjobs/validate_k8s.mjs
```

## Quickstart: POSIX Shell & PowerShell CLI (`shell-cli/`)

Zero-dependency CLI wrappers (`shell-cli/apify-mcp.sh` for POSIX `sh` + `curl` and `shell-cli/apify-mcp.ps1` for Windows PowerShell 5.1+/7+) supporting `health`, `tools-list`, `tools-call`, and `batch` (`memory=256`, `0.25 CU`) across all five Actors using `Authorization: Bearer` headers:

```bash
node shell-cli/test_offline.mjs
```

## Quickstart: Prometheus & Grafana (`prometheus-grafana/`)

Zero-dependency Node 20+ Prometheus `/metrics` exporter (`prometheus-grafana/exporter.mjs`) and importable Grafana dashboard (`prometheus-grafana/grafana-dashboard.json`) tracking vendor SLA health, SaaS pricing/changelog diffs, and regulatory feed alerts with cached polling (`POLL_INTERVAL_SECONDS=900`) and `Authorization: Bearer` headers:

```bash
node prometheus-grafana/test_offline.mjs
```

## Quickstart: Google Sheets & CSV (`sheets-csv/`)

Sync Shopify catalog/tech-stack data or B2B SaaS pricing/changelog diffs directly into Google Sheets (`sheets-csv/apps-script-sync.gs`) or export RFC 4180 CSVs from Node 20+ (`sheets-csv/export-csv.mjs`):

```bash
APIFY_TOKEN=your_token_here node sheets-csv/export-csv.mjs --actor shopify --url https://allbirds.com --out shopify.csv
```

## Quickstart: AI Agent Frameworks (`examples/`, `agent-frameworks/`, `mcp-tool-schemas/`)

Connect any agent framework directly to the remote `/mcp` endpoints over Streamable HTTP using `APIFY_TOKEN`:

- **Pre-built OpenAI, Anthropic & Gemini tool schemas (`mcp-tool-schemas/`):**
  - `mcp-tool-schemas/openai-tools.json`, `mcp-tool-schemas/anthropic-tools.json`, `mcp-tool-schemas/gemini-tools.json`: Ready-to-use function-calling schemas for all 15 tools across the 5 Actors, generated by `node mcp-tool-schemas/export_schemas.mjs` (verify with `node mcp-tool-schemas/export_schemas.mjs --verify`).
- **Zero-dependency OpenAI & LangChain MCP adapters (`agent-frameworks/`):**
  - `agent-frameworks/openai_tools_mcp.py`: Zero-dependency Python 3.10+ bridge from `/mcp` `tools/list` to OpenAI function-calling schemas with `10/min` and `50/session` runaway guardrails.
  - `agent-frameworks/langchain_mcp_adapter.mjs`: Zero-dependency Node 20+ LangChain-style tool adapter and `runReActToolLoop` with `Authorization: Bearer` headers and `-32029` rate-limit handling.
- **Framework SDK examples (`examples/`):**
  - **Vercel AI SDK (`@ai-sdk/mcp`):** `examples/vercel-ai-sdk.mjs`
  - **LangChain (`langchain-mcp-adapters`):** `examples/langchain-mcp.py`
  - **CrewAI (`crewai-tools` `MCPServerAdapter`):** `examples/crewai-mcp.py`

## GitHub Pages Playground (`docs/`)

Static zero-backend landing page (`docs/index.html`, `docs/styles.css`, `docs/app.js`) with an interactive Pay-Per-Event vs. SaaS monthly cost calculator, copy-paste MCP config generator for 6 clients, and links to all 5 Apify Store listings, Demo Tasks, and Glama connectors. Enable GitHub Pages from the `/docs` folder on `main` to publish at `$0/month`.

## License

MIT. See [LICENSE](./LICENSE).
