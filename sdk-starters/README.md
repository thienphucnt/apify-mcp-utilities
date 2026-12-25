# Python 3.10+ & Node 20+ SDK Starters

Zero-dependency clients for all five Apify Actors and their Standby Streamable HTTP MCP servers (`/mcp` and `/health`). Both clients read `APIFY_TOKEN` from your environment and send `Authorization: Bearer <APIFY_TOKEN>` headers.

## Supported Actors

- `shopify-catalog-techstack-mcp`
- `saas-pricing-changelog-monitor`
- `openapi-docs-diff-mcp`
- `status-page-sla-monitor`
- `regulatory-feed-structurer`

## Node.js 20+ (`apify-mcp-client.mjs`)

Requires Node 20+ (uses built-in `fetch` and `AbortSignal.timeout`).

### Batch REST Run

```javascript
import { ApifyMcpClient } from "./apify-mcp-client.mjs";

const client = new ApifyMcpClient(); // reads process.env.APIFY_TOKEN
const items = await client.runActor("status-page-sla-monitor");
console.log(items);
```

### Standby MCP (`tools/list` and `tools/call`)

```javascript
import { ApifyMcpClient } from "./apify-mcp-client.mjs";

const client = new ApifyMcpClient();
const tools = await client.listTools("openapi-docs-diff-mcp");
const res = await client.callTool("openapi-docs-diff-mcp", "summarize_openapi_spec", {
  specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
});
console.log(tools.map((t) => t.name), res);
```

### CLI Usage

```bash
APIFY_TOKEN=your_token_here node apify-mcp-client.mjs --mode health --actor status-page-sla-monitor
APIFY_TOKEN=your_token_here node apify-mcp-client.mjs --mode mcp --actor openapi-docs-diff-mcp
APIFY_TOKEN=your_token_here node apify-mcp-client.mjs --mode batch --actor shopify-catalog-techstack-mcp
```

## Python 3.10+ (`apify_mcp_client.py`)

Requires Python 3.10+ standard library only (`urllib.request`, `json`, `os`).

### Batch REST Run & Standby MCP

```python
from apify_mcp_client import ApifyMcpClient

client = ApifyMcpClient()  # reads os.environ["APIFY_TOKEN"]
items = client.run_actor("status-page-sla-monitor")
tools = client.list_tools("regulatory-feed-structurer")
res = client.call_tool(
    "regulatory-feed-structurer",
    "fetch_sec_submissions",
    {"cik": "0000320193", "forms": ["10-K", "10-Q"]},
)
print(len(items), [t["name"] for t in tools], res)
```

### CLI Usage

```bash
APIFY_TOKEN=your_token_here python3 apify_mcp_client.py --mode health --actor status-page-sla-monitor
APIFY_TOKEN=your_token_here python3 apify_mcp_client.py --mode mcp --actor regulatory-feed-structurer
APIFY_TOKEN=your_token_here python3 apify_mcp_client.py --mode batch --actor saas-pricing-changelog-monitor
```

## Rate Limits & Error Handling

Every Standby MCP server enforces a sliding-window execution guard (`10` `tools/call` requests per minute and `50` per container session by default; `/health` and `tools/list` are unthrottled). Exceeding the cap returns JSON-RPC `-32029` with `retryAfterSeconds`, which both clients raise as `ApifyMcpError` (`rpcCode` / `rpc_code == -32029`).

## Offline Verification

```bash
node test_offline.mjs
```
