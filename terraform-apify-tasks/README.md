# Terraform / OpenTofu Module: Scheduled Apify Tasks & Alert Webhooks

Provision scheduled Apify Actor Tasks pinned to `256 MB` (`0.25 CU`) and optional `ACTOR.RUN.SUCCEEDED` / `ACTOR.RUN.FAILED` alert webhooks using Terraform (`>= 1.5.0`) or OpenTofu (`>= 1.6.0`) with zero third-party provider plugins.

All five target Actors are browserless TypeScript utilities (71.74-128.20 MB Peak RSS in local benchmarks) with Pay-Per-Event billing and `$0/month` idle infrastructure.

## Supported Actors

| `actor_slug` | Use Case | Suggested `cron_expression` |
|---|---|---|
| `status-page-sla-monitor` | Vendor status page & SLA incident diffs | `*/15 * * * *` |
| `saas-pricing-changelog-monitor` | B2B SaaS pricing tier & changelog diffs | `0 9 * * *` |
| `regulatory-feed-structurer` | SEC EDGAR & Federal Register filings | `0 12 * * 1-5` |
| `shopify-catalog-techstack-mcp` | Shopify catalog & storefront tech-stack | `0 8 * * 1` |
| `openapi-docs-diff-mcp` | OpenAPI breaking-change checks | `0 7 * * 1-5` |

## Usage

```hcl
module "vendor_sla_monitor" {
  source = "./terraform-apify-tasks"

  apify_token     = var.apify_token # Pass via TF_VAR_apify_token
  apify_username  = "your_apify_username"
  actor_slug      = "status-page-sla-monitor"
  task_name       = "github-status-sla-check"
  memory_mbytes   = 256
  cron_expression = "*/15 * * * *"
  webhook_url     = var.alert_webhook_url
  webhook_secret  = var.webhook_secret

  task_input = {
    urls = ["https://www.githubstatus.com/"]
  }
}
```

Run with environment variables so tokens never enter `.tfvars` or shell command strings:

```bash
export TF_VAR_apify_token="your_apify_token"
export TF_VAR_alert_webhook_url="https://your-n8n-or-slack-webhook.example/hook"
export TF_VAR_webhook_secret="your_shared_secret"

tofu init   # or: terraform init
tofu plan   # or: terraform plan
tofu apply  # or: terraform apply
```

## Security Notes

- `apify_token`, `webhook_url`, and `webhook_secret` are marked `sensitive = true`.
- Provisioner commands pass `APIFY_TOKEN` via environment variables and `Authorization: Bearer $APIFY_TOKEN` headers, never via query parameters or interpolated CLI strings.

## Offline Validation

Verify HCL structure, variable sensitivity, `256 MB` default, and zero-secret hygiene without Terraform installed:

```bash
node terraform-apify-tasks/validate_tf.mjs
```
