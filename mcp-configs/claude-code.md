# Claude Code MCP Setup

All five utilities run as remote Streamable HTTP MCP servers on Apify Standby. Replace `<APIFY_TOKEN>` with your Apify API token.

## Option 1: Add via CLI (`claude mcp add`)

```bash
claude mcp add --transport http shopify-catalog-techstack-mcp https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"

claude mcp add --transport http saas-pricing-changelog-monitor https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"

claude mcp add --transport http openapi-docs-diff-mcp https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"

claude mcp add --transport http status-page-sla-monitor https://thienphucnt--status-page-sla-monitor.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"

claude mcp add --transport http regulatory-feed-structurer https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"
```

Verify with:

```bash
claude mcp list
```

## Option 2: Project `.mcp.json`

Save this as `.mcp.json` in your repository root:

```json
{
  "mcpServers": {
    "shopify-catalog-techstack-mcp": {
      "type": "http",
      "url": "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    },
    "saas-pricing-changelog-monitor": {
      "type": "http",
      "url": "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    },
    "openapi-docs-diff-mcp": {
      "type": "http",
      "url": "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    },
    "status-page-sla-monitor": {
      "type": "http",
      "url": "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    },
    "regulatory-feed-structurer": {
      "type": "http",
      "url": "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    }
  }
}
```
