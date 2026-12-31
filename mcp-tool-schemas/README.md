# OpenAI, Anthropic, and Gemini Tool Schemas (`mcp-tool-schemas/`)

Pre-built function-calling tool schemas for all 15 tools across the 5 live Apify Standby MCP Actors, exported from `distribution/mcp-manifests/*.json` with zero npm dependencies.

Each JSON file includes:
- `tools`: Ready to pass directly to the OpenAI Chat Completions / Responses API, Anthropic Messages API, or Google Gemini `generateContent` API.
- `toolEndpoints`: Maps every tool name to its `actorSlug`, Standby `/mcp` endpoint, `ppeEventName` (`mcp-tool-call`), and per-call USD price (`$0.002` or `$0.003`).

## Quick Usage

### 1. Anthropic Messages API (`anthropic-tools.json`)

```js
import fs from "node:fs";

const { tools, toolEndpoints } = JSON.parse(
  fs.readFileSync("./anthropic-tools.json", "utf8"),
);

// Pass `tools` to client.messages.create({ model: "...", tools, messages: [...] })
// When Claude returns a tool_use block, route `block.name` + `block.input` to:
//   toolEndpoints[block.name].mcpEndpoint
// with header: Authorization: Bearer ${process.env.APIFY_TOKEN}
```

### 2. OpenAI Chat Completions API (`openai-tools.json`)

```js
import fs from "node:fs";

const { tools, toolEndpoints } = JSON.parse(
  fs.readFileSync("./openai-tools.json", "utf8"),
);

// Pass `tools` to openai.chat.completions.create({ model: "...", tools, messages: [...] })
// Route tool_calls[0].function.name to toolEndpoints[name].mcpEndpoint
```

### 3. Google Gemini `generateContent` API (`gemini-tools.json`)

`export_schemas.mjs` automatically converts JSON Schema union types (such as `["object", "null"]`) into Gemini's OpenAPI 3.0 subset (`type: "OBJECT"`, `nullable: true`) and strips unsupported `default` keys.

```js
import fs from "node:fs";

const { tools, toolEndpoints } = JSON.parse(
  fs.readFileSync("./gemini-tools.json", "utf8"),
);

// Pass `tools` to ai.models.generateContent({ model: "...", config: { tools }, contents: [...] })
```

## Regenerate and Verify

```bash
# Regenerate all 3 JSON files from manifests
node export_schemas.mjs

# Verify committed JSON files match generator output and provider constraints
node export_schemas.mjs --verify
```

## Rate Limits and Auth

- **Auth header:** `Authorization: Bearer <APIFY_TOKEN>` (never put tokens in URLs or committed files).
- **Standby MCP guardrails:** `10` calls/minute and `50` calls/session per container; exceeding either returns JSON-RPC `-32029` with `retryAfterSeconds` or `sessionLimitReached: true` at `$0` charge.
