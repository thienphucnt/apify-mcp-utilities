# Prometheus & Grafana Exporter for Apify MCP Utilities

Zero-dependency Node 20+ Prometheus `/metrics` exporter and importable Grafana dashboard JSON for tracking vendor SLA health, SaaS pricing/changelog diffs, and regulatory feed alerts.

## What It Monitors

1. **Standby MCP `/health` endpoints** for `status-page-sla-monitor`, `saas-pricing-changelog-monitor`, and `regulatory-feed-structurer` (`apify_mcp_standby_up`, `apify_mcp_standby_latency_ms`).
2. **Vendor Status & SLA (`status-page-sla-monitor`)** at `memory=256` (`0.25 CU`): `apify_vendor_status_up`, `apify_vendor_active_incidents`, `apify_vendor_mttr_minutes`, `apify_vendor_components_total`, `apify_vendor_status_changed`.
3. **SaaS Pricing & Changelog (`saas-pricing-changelog-monitor`)** at `memory=256` (`0.25 CU`): `apify_saas_pricing_changed`, `apify_saas_pricing_tiers_total`, `apify_saas_price_changes_total`, `apify_saas_changelog_entries_total`.
4. **Regulatory Feed (`regulatory-feed-structurer`)** at `memory=256` (`0.25 CU`): `apify_regulatory_alerts_total`, `apify_regulatory_new_alerts_total`.

## Cost Control (Cached Polling)

Prometheus typically scrapes `/metrics` every 15-60 seconds. To avoid triggering Apify runs on every scrape, `exporter.mjs` caches the latest Actor snapshot for `POLL_INTERVAL_SECONDS` (default `900` seconds = 15 minutes) and reuses it across scrapes. All requests use `Authorization: Bearer $APIFY_TOKEN` headers (never query-string tokens).

## Quickstart

```bash
export APIFY_TOKEN="your_apify_token_here"
export STATUS_URLS="https://www.githubstatus.com,https://status.openai.com"
export SAAS_DOMAINS="linear.app,vercel.com"
export SEC_CIKS="0000320193"

# Run HTTP exporter on :9464/metrics (or pass --once for stdout textfile mode)
node exporter.mjs
```

Run the offline test suite (zero network, mocked `fetch`):

```bash
node test_offline.mjs
```

## Prometheus Scrape Config (`prometheus.yml`)

```yaml
scrape_configs:
  - job_name: apify_mcp_utilities
    scrape_interval: 60s
    static_configs:
      - targets: ["localhost:9464"]
```

## Grafana Import

1. Open **Dashboards -> New -> Import** in Grafana.
2. Upload `grafana-dashboard.json` and select your Prometheus data source.
