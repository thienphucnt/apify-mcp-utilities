# GitLab CI & Bitbucket Pipelines Templates

Zero-dependency CI/CD templates for two browserless Apify Actors:

1. **OpenAPI Breaking-Change Gate (`thienphucnt~openapi-docs-diff-mcp`):** Diffs `openapi.json`, `openapi.yaml`, or `openapi.yml` on merge/pull requests against the target branch and fails the job if `diff.hasBreakingChanges` is `true`.
2. **SaaS Pricing & Changelog Monitor (`thienphucnt~saas-pricing-changelog-monitor`):** Runs on a schedule or manual trigger, diffs pricing tiers and changelogs against stored snapshots, and optionally posts updates to `SLACK_WEBHOOK_URL`.

Both templates run on `node:20-alpine` with zero `npm install` steps, pass `Authorization: Bearer <APIFY_TOKEN>` headers (never query-string tokens), and default to `memory=256` (0.25 CU).

## Memory & Pay-Per-Event Cost

Measured local benchmarks show `openapi-docs-diff-mcp` peaks at `124.56 MB` RSS and `saas-pricing-changelog-monitor` peaks at `122.24 MB` RSS, so both fit inside `256 MB` containers:

- **OpenAPI diff run:** `$0.005` (`spec-parsed`) + `$0.01` (`spec-diffed`) = `$0.015` PPE per PR check plus minimal 256 MB compute.
- **SaaS pricing check:** `$0.01` (`pricing-page-scraped`) + `$0.005` (`changelog-parsed`) + `$0.002` (`diff-computed`) = `$0.017` PPE per target.

## GitLab CI/CD Setup (`.gitlab-ci.yml`)

1. Copy `.gitlab-ci.yml` to the root of your GitLab repository (or merge its jobs into your existing `.gitlab-ci.yml`).
2. Open **Settings -> CI/CD -> Variables** and add:
   - `APIFY_TOKEN` (required, **Mask variable** enabled).
   - `SLACK_WEBHOOK_URL` (optional, **Mask variable** enabled, used by `saas-pricing-weekly-check`).
   - `SAAS_TARGETS_JSON` (optional JSON array of `{ "domain", "pricingUrl", "changelogUrl" }` objects; defaults to `linear.app`).
3. To run the SaaS monitor weekly, add a schedule under **Build -> Pipeline schedules** (for example, `0 9 * * 1`).

## Bitbucket Pipelines Setup (`bitbucket-pipelines.yml`)

1. Copy `bitbucket-pipelines.yml` to the root of your Bitbucket repository and enable Pipelines under **Repository settings -> Pipelines -> Settings**.
2. Open **Repository settings -> Pipelines -> Repository variables** and add:
   - `APIFY_TOKEN` (required, **Secured** enabled).
   - `SLACK_WEBHOOK_URL` (optional, **Secured** enabled).
   - `SAAS_TARGETS_JSON` (optional JSON array of targets).
3. Pull requests automatically run `OpenAPI Breaking-Change Gate`. To run `saas-pricing-changelog-check` on a schedule, configure a custom pipeline schedule under **Pipelines -> Schedules**.

## Local Offline Validation

Verify both CI templates and the embedded diff/alert logic offline with Node 20+:

```bash
node validate_ci.mjs
```
