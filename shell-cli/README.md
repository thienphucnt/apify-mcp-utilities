# Shell & PowerShell CLI Wrappers (`shell-cli/`)

Zero-dependency CLI wrappers for POSIX `sh` (`apify-mcp.sh`) and Windows PowerShell 5.1+ / 7+ (`apify-mcp.ps1`) supporting all five Apify MCP Utilities in both batch REST mode (`memory=256`, `0.25 CU`) and Standby Streamable HTTP MCP mode (`/health`, `tools/list`, `tools/call`).

## Prerequisites

- **POSIX (`apify-mcp.sh`):** `sh` and `curl` (`jq` optional for pretty-printing JSON)
- **Windows (`apify-mcp.ps1`):** Built-in Windows PowerShell 5.1 or PowerShell 7+
- **Auth:** Export `APIFY_TOKEN` in your shell. Tokens are always sent in `Authorization: Bearer` headers and never in URL query strings.

## Supported Actors (Full Slug or Short Alias)

| Alias | Actor Slug |
|---|---|
| `shopify` | `shopify-catalog-techstack-mcp` |
| `saas` | `saas-pricing-changelog-monitor` |
| `openapi` | `openapi-docs-diff-mcp` |
| `status` | `status-page-sla-monitor` |
| `regulatory` | `regulatory-feed-structurer` |

## Examples

### POSIX `sh`

```sh
export APIFY_TOKEN="your_apify_token_here"

# Health check
./apify-mcp.sh health status

# List MCP tools
./apify-mcp.sh tools-list openapi

# Call an MCP tool
./apify-mcp.sh tools-call status check_status_page '{"url":"https://www.githubstatus.com/api/v2/summary.json"}'

# Run synchronous batch extraction at 256 MB (0.25 CU)
./apify-mcp.sh batch shopify
```

### PowerShell

```powershell
$env:APIFY_TOKEN = "your_apify_token_here"

# Health check
.\apify-mcp.ps1 health status

# List MCP tools
.\apify-mcp.ps1 tools-list openapi

# Call an MCP tool
.\apify-mcp.ps1 tools-call status check_status_page '{"url":"https://www.githubstatus.com/api/v2/summary.json"}'

# Run synchronous batch extraction at 256 MB (0.25 CU)
.\apify-mcp.ps1 batch shopify
```

## Offline Verification

Run the included mock HTTP server test suite (zero network calls, zero Apify charges):

```bash
node test_offline.mjs
```
