# TypeScript + Zod SDK (`ts-sdk/`)

Typed TypeScript client and Zod input schemas for all five browserless Apify Actors and their Standby Streamable HTTP MCP endpoints.

## Features

- Strict TypeScript input/output types for all 5 Actors
- Runtime input validation with Zod before making HTTP calls
- Defaults to `memory=256` (0.25 CU) for batch runs, matching the `< 130 MB` Peak RSS footprint
- Bearer token authentication via `APIFY_TOKEN` (`Authorization: Bearer <token>`)
- Supports both batch REST runs (`run-sync-get-dataset-items`) and MCP `tools/list` + `tools/call` (JSON and SSE)
- Surfaces JSON-RPC `-32029` rate-limit responses with `retryAfterSeconds`

## Setup

```bash
npm install
export APIFY_TOKEN="your_apify_token_here"
```

## Usage

```ts
import { ApifyMcpSdk } from "./src/index.js";

const sdk = new ApifyMcpSdk();

// 1. Typed batch run (validated by Zod before sending)
const diffs = await sdk.runOpenApiDiff({
  specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
  includeSchemas: false,
  maxEndpoints: 100,
});
console.log(diffs[0]?.endpointCount);

// 2. Standby Streamable HTTP MCP call
const tools = await sdk.listTools("status-page-sla-monitor");
console.log(tools.map((t) => t.name));
```

## Offline Test (Zero Network, No Secrets Required)

```bash
node test_offline.mjs
```
