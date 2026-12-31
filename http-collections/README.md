# Postman & VS Code REST Client Collections

Ready-to-import HTTP collections for testing all five Apify MCP Utilities in batch mode (`memory=256`) and Standby Streamable HTTP MCP mode (`/mcp` and `/health`).

## Files

- `apify-mcp-utilities.postman_collection.json`: Postman v2.1.0 collection (also compatible with Insomnia).
- `apify-mcp-utilities.http`: VS Code REST Client (`humao.rest-client`) request file.

## Setup

All requests authenticate with `Authorization: Bearer {{APIFY_TOKEN}}` so tokens stay out of query strings and server logs.

### Postman / Insomnia

1. Import `apify-mcp-utilities.postman_collection.json`.
2. Open the collection **Variables** tab and set `APIFY_TOKEN` to your Apify API token.
3. Run any request in:
   - **1. Batch Actor Runs (`memory=256`)**: Synchronous `run-sync-get-dataset-items` calls pinned to `memory=256` (0.25 CU; all 5 Actors measure 71.74-126.94 MB Peak RSS).
   - **2. Standby MCP Health Checks (`/health`)**: Verifies container readiness.
   - **3. Standby MCP JSON-RPC (`/mcp`)**: Sends `initialize`, `tools/list`, and sample `tools/call` payloads with `Accept: application/json, text/event-stream`.

### VS Code REST Client

1. Install the `humao.rest-client` extension.
2. Open `apify-mcp-utilities.http` and configure `APIFY_TOKEN` in your VS Code `rest-client.environmentVariables` settings (or replace `{{APIFY_TOKEN}}` locally without committing it).
3. Click **Send Request** above any `###` block.
