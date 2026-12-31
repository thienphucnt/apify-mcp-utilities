# Google Sheets & CSV Export Pack

Zero-secret templates for pulling public Shopify catalog/tech-stack data and B2B SaaS pricing/changelog diffs directly into Google Sheets or local CSV files.

- **Shopify Catalog & Tech-Stack MCP:** `https://apify.com/thienphucnt/shopify-catalog-techstack-mcp` (`$0.005`/store)
- **SaaS Pricing & Changelog Monitor:** `https://apify.com/thienphucnt/saas-pricing-changelog-monitor` (`$0.005`/target)

## Option 1: Google Sheets (Apps Script)

1. Open a Google Sheet and click **Extensions -> Apps Script**.
2. Copy the contents of `apps-script-sync.gs` into `Code.gs` and save.
3. Open **Project Settings -> Script Properties** and add:
   - **Property:** `APIFY_TOKEN`
   - **Value:** your Apify API token
4. Reload the spreadsheet and use **Apify Sync -> Sync Shopify Catalog & Tech Stack** or **Sync SaaS Pricing & Changelogs**.
5. Optional: add a daily time-driven trigger in Apps Script to keep tabs updated automatically.

`apps-script-sync.gs` sends `Authorization: Bearer <token>` in the request header and never stores your token in code or query strings.

## Option 2: Node.js 20+ CSV Export (`export-csv.mjs`)

Requires Node.js 20+ with zero npm dependencies:

```bash
# Export public Shopify store summary + products to CSV
APIFY_TOKEN=your_token_here node export-csv.mjs --actor shopify --url https://allbirds.com --out shopify.csv

# Export SaaS pricing tiers + latest changelog title to CSV
APIFY_TOKEN=your_token_here node export-csv.mjs --actor saas --url https://linear.app/pricing --out saas.csv

# Run offline fixture check (no API token required)
node export-csv.mjs --actor shopify --offline
```

## Data Scope & Cost

- Queries public storefront JSON/HTML and public SaaS pricing/changelog pages only (no private PII, no headless browsers).
- Runs in 256 MB containers with `$0/mo` fixed hosting fees; you pay only per store or target scanned.
