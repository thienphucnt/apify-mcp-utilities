# Docker 30-Second Smoke-Test Runner (`docker-runner/`)

Containerized, zero-dependency smoke runner for all five Apify Actors and Standby Streamable HTTP MCP endpoints. Runs on `node:20-alpine` as a non-root user with a read-only root filesystem and zero npm dependencies.

## 1. Offline Plan Verification (No Token Required)

Verify all five endpoint definitions, expected MCP tool names, and 256 MB Pay-Per-Event smoke cost estimates locally:

```bash
docker compose run --rm apify-mcp-smoke --offline
```

Or without Docker (Node 20+):

```bash
node smoke-all.mjs --offline
```

## 2. Live MCP Endpoint Smoke Check (`/health` + `tools/list`)

Pass `APIFY_TOKEN` at runtime (sent only in the `Authorization: Bearer` header, never logged or baked into the image):

```bash
APIFY_TOKEN=your_token_here docker compose run --rm apify-mcp-smoke --mode mcp
```

To test a single Actor and emit JSON output:

```bash
APIFY_TOKEN=your_token_here docker compose run --rm apify-mcp-smoke --actor openapi-docs-diff-mcp --mode mcp --json
```

## 3. Live Batch + MCP Smoke Check

Run both the MCP endpoint check and a 256 MB synchronous batch run (`run-sync-get-dataset-items?memory=256`, estimated `$0.004-$0.017` PPE per Actor):

```bash
APIFY_TOKEN=your_token_here docker compose run --rm apify-mcp-smoke --actor status-page-sla-monitor --mode both
```

## 4. Direct `docker build` & `docker run`

```bash
docker build -t apify-mcp-smoke .
docker run --rm --read-only --cap-drop=ALL apify-mcp-smoke --offline
docker run --rm --read-only --cap-drop=ALL -e APIFY_TOKEN="$APIFY_TOKEN" apify-mcp-smoke --mode mcp
```
