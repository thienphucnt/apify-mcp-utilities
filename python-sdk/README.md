# Python 3.10+ SDK (`python-sdk/`)

Zero-dependency installable Python 3.10+ package (`apify-mcp-utilities`) for all five browserless Apify Actors and their Standby Streamable HTTP MCP endpoints.

## Features

- Zero runtime dependencies (uses Python standard library `urllib` and `json`)
- Local input validation before making HTTP calls
- Defaults to `memory=256` (0.25 CU) for batch runs, matching the `< 130 MB` Peak RSS footprint
- Bearer token authentication via `APIFY_TOKEN` (`Authorization: Bearer <token>`)
- Supports both batch REST runs (`run-sync-get-dataset-items`) and MCP `tools/list` + `tools/call` (JSON and SSE)
- Surfaces JSON-RPC `-32029` rate-limit responses with `retry_after_seconds`

## Install

```bash
pip install -e .
export APIFY_TOKEN="your_apify_token_here"
```

## Usage

```python
from apify_mcp_utilities import ApifyMcpSdk

sdk = ApifyMcpSdk()

# 1. Validated batch run (memory=256)
diffs = sdk.run_openapi_diff({
    "specUrl": "https://petstore3.swagger.io/api/v3/openapi.json",
    "includeSchemas": False,
    "maxEndpoints": 100,
})
print(diffs[0].get("endpointCount"))

# 2. Standby Streamable HTTP MCP call
tools = sdk.list_tools("status-page-sla-monitor")
print([t["name"] for t in tools])
```

## Offline Test (Zero Network, No Secrets Required)

```bash
python test_offline.py
```
