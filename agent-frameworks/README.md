# AI Agent Framework MCP Starters

Zero-dependency Python 3.10+ and Node 20+ adapters for wiring all five Apify Standby Streamable HTTP MCP endpoints into OpenAI function-calling or LangChain/LangGraph-style agent loops.

## Endpoints Covered

- `https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp` (`$0.002` / MCP tool call)
- `https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp` (`$0.003` / MCP tool call)
- `https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp` (`$0.002` / MCP tool call)
- `https://thienphucnt--status-page-sla-monitor.apify.actor/mcp` (`$0.002` / MCP tool call)
- `https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp` (`$0.002` / MCP tool call)

## Built-in Runaway Guardrails

Every Standby MCP server enforces a sliding-window limit of `10` calls/minute and `50` calls/session (returning JSON-RPC `-32029` with `retryAfterSeconds` or `sessionLimitReached: true`). Both `openai_tools_mcp.py` and `langchain_mcp_adapter.mjs` include a matching client-side `RunawayCallGuard` so an agent loop stops locally before burning extra tool calls or compute.

## Environment Variables

- `APIFY_TOKEN`: Required. Passed only in `Authorization: Bearer <APIFY_TOKEN>` HTTP headers (never in URL query strings).

## Files

- `openai_tools_mcp.py`: Discovers `tools/list` across one or more Actors, converts schemas to OpenAI function-calling format, and dispatches `tools/call` over JSON or SSE.
- `langchain_mcp_adapter.mjs`: Builds LangChain-style `{ name, description, schema, invoke }` tool specs and includes `runReActToolLoop` with step limits.
- `test_offline.mjs`: Zero-network offline verification suite.

## Usage

Run the offline test suite:

```bash
node agent-frameworks/test_offline.mjs
```

Discover OpenAI-formatted tools from a live endpoint:

```bash
APIFY_TOKEN=your_token_here python3 agent-frameworks/openai_tools_mcp.py --actors status-page-sla-monitor
```

List or invoke a tool via the Node LangChain adapter:

```bash
APIFY_TOKEN=your_token_here node agent-frameworks/langchain_mcp_adapter.mjs --list --actor openapi-docs-diff-mcp
APIFY_TOKEN=your_token_here node agent-frameworks/langchain_mcp_adapter.mjs --call --actor status-page-sla-monitor --tool check_status_page --args '{"url":"https://www.githubstatus.com/api/v2/summary.json"}'
```
