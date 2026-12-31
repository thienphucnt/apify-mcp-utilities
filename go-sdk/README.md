# Go 1.21+ Client for Apify MCP Utilities

Zero-dependency Go 1.21+ standard-library client (`net/http`, `encoding/json`) for all five Apify MCP Utilities Actors:

- Synchronous batch REST runs pinned to `memory=256` (`0.25 CU`) with `Authorization: Bearer` headers
- Standby Streamable HTTP MCP client (`initialize`, `tools/list`, `tools/call`) supporting both `application/json` and `text/event-stream` (SSE) responses
- Local input validation before network calls and typed `*APIError` surfacing JSON-RPC `-32029` `RetryAfterSeconds` / `SessionLimitReached` limits (`10/min`, `50/session`)

## Setup

```bash
export APIFY_TOKEN="your_apify_token_here"
```

Add the module to your Go project:

```bash
go get github.com/thienphucnt/apify-mcp-utilities/go-sdk
```

## Quickstart: Batch Run (256 MB)

```go
package main

import (
	"context"
	"fmt"
	"log"

	apifymcp "github.com/thienphucnt/apify-mcp-utilities/go-sdk"
)

func main() {
	client, err := apifymcp.NewClient() // reads APIFY_TOKEN from environment
	if err != nil {
		log.Fatal(err)
	}

	items, err := client.RunStatusPageSLA(context.Background(), map[string]any{
		"statusUrls": []string{"https://www.githubstatus.com"},
	})
	if err != nil {
		log.Fatal(err)
	}
	fmt.Printf("Received %d status items\n", len(items))
}
```

## Quickstart: Standby Streamable HTTP MCP

```go
tools, err := client.ListTools(ctx, apifymcp.SlugOpenAPIDiff)
if err != nil {
	log.Fatal(err)
}
fmt.Printf("Available tools: %d\n", len(tools))

res, err := client.CallTool(ctx, apifymcp.SlugOpenAPIDiff, "summarize_openapi_spec", map[string]any{
	"specUrl": "https://petstore3.swagger.io/api/v3/openapi.json",
})
if err != nil {
	var apiErr *apifymcp.APIError
	if errors.As(err, &apiErr) && apiErr.RPCCode == -32029 {
		log.Printf("Rate limited; retry after %ds", apiErr.RetryAfterSeconds)
	}
	log.Fatal(err)
}
```

## Supported Actor Slugs

| Constant | Slug | Store URL |
|---|---|---|
| `SlugShopifyCatalog` | `shopify-catalog-techstack-mcp` | https://apify.com/thienphucnt/shopify-catalog-techstack-mcp |
| `SlugSaaSPricing` | `saas-pricing-changelog-monitor` | https://apify.com/thienphucnt/saas-pricing-changelog-monitor |
| `SlugOpenAPIDiff` | `openapi-docs-diff-mcp` | https://apify.com/thienphucnt/openapi-docs-diff-mcp |
| `SlugStatusPageSLA` | `status-page-sla-monitor` | https://apify.com/thienphucnt/status-page-sla-monitor |
| `SlugRegulatoryFeed` | `regulatory-feed-structurer` | https://apify.com/thienphucnt/regulatory-feed-structurer |

## Offline Unit Tests

```bash
cd distribution/showcase-repo/go-sdk
go test -v ./...
```
