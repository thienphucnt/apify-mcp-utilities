# GitHub Actions CI for OpenAPI Diff & SaaS Monitoring

Zero-dependency GitHub Actions workflows backed by [openapi-docs-diff-mcp](https://apify.com/thienphucnt/openapi-docs-diff-mcp), [saas-pricing-changelog-monitor](https://apify.com/thienphucnt/saas-pricing-changelog-monitor), [status-page-sla-monitor](https://apify.com/thienphucnt/status-page-sla-monitor), [regulatory-feed-structurer](https://apify.com/thienphucnt/regulatory-feed-structurer), and [shopify-catalog-techstack-mcp](https://apify.com/thienphucnt/shopify-catalog-techstack-mcp).

## Option A: GitHub Actions Marketplace Action

If you prefer a single reusable step instead of copying inline Node.js scripts, use the standalone Marketplace action:

- **Repository:** `https://github.com/thienphucnt/openapi-diff-action`
- **Usage:**

```yaml
- name: Check OpenAPI breaking changes
  uses: thienphucnt/openapi-diff-action@v1
  with:
    apify_token: ${{ secrets.APIFY_TOKEN }}
    spec_path: openapi.yaml
    fail_on_breaking: "true"
```

## Option B: Reusable Composite Action (In-Repo)

Use `openapi-diff-composite/action.yml` directly from a local checkout or fork without publishing a separate Marketplace repo:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0

- name: Check OpenAPI breaking changes
  uses: ./github-actions/openapi-diff-composite
  with:
    apify_token: ${{ secrets.APIFY_TOKEN }}
    spec_path: openapi.yaml
    fail_on_breaking: "true"
    memory: "256"
```

The composite action pins `memory=256` (0.25 CU), uses `Authorization: Bearer` header auth, and exports `has_breaking_changes`, `breaking_count`, `non_breaking_count`, and `endpoint_count` outputs.

## Option C: Copy-Paste Workflows in This Folder

| Workflow | Trigger | Purpose |
|---|---|---|
| `openapi-breaking-change-check.yml` | PR (`openapi*.json/yaml`) + manual | Single-spec PR gate that fails when `diff.hasBreakingChanges` is true. |
| `openapi-breaking-change-slack.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `SLACK_WEBHOOK_URL` alert. |
| `openapi-breaking-change-teams.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `TEAMS_WEBHOOK_URL` alert. |
| `openapi-breaking-change-discord.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `DISCORD_WEBHOOK_URL` embed alert. |
| `openapi-breaking-change-pagerduty.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, triggers an optional PagerDuty Events v2 (`PAGERDUTY_ROUTING_KEY`) incident, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-datadog.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Datadog Events API v1 (`DATADOG_API_KEY`) event, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-opsgenie.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, creates an optional Opsgenie Alerts API v2 (`OPSGENIE_API_KEY`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-grafana.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Grafana Annotations API (`GRAFANA_URL` + `GRAFANA_API_TOKEN`) annotation, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-gchat.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Google Chat Incoming Webhook (`GOOGLE_CHAT_WEBHOOK_URL`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-telegram.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Telegram Bot `sendMessage` (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-resend.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, sends an optional Resend email (`RESEND_API_KEY` + `RESEND_TO_EMAIL`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-ntfy.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, sends an optional ntfy.sh push (`NTFY_TOPIC` + optional `NTFY_BASE_URL`/`NTFY_TOKEN`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-mattermost.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Mattermost incoming webhook (`MATTERMOST_WEBHOOK_URL`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-zulip.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Zulip incoming webhook (`ZULIP_WEBHOOK_URL`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-rocketchat.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Rocket.Chat incoming webhook (`ROCKETCHAT_WEBHOOK_URL`) alert, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-gitlab-issue.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, opens an optional GitLab Issue (`GITLAB_PROJECT_ID` + `GITLAB_TOKEN`), and enforces `fail_on_breaking`. |
| `openapi-breaking-change-matrix.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Matrix Client-Server API v3 room message (`MATRIX_HOMESERVER_URL`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN`), and enforces `fail_on_breaking`. |
| `openapi-breaking-change-airtable.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, creates an optional Airtable REST API v0 (`AIRTABLE_TOKEN` + `AIRTABLE_BASE_ID`) record, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-supabase.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, inserts an optional Supabase PostgREST (`SUPABASE_URL`, `SUPABASE_TABLE`, `SUPABASE_SERVICE_ROLE_KEY`) row, and enforces `fail_on_breaking`. |
| `openapi-breaking-change-issue.yml` | Push (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes breaking-change diffs to `$GITHUB_STEP_SUMMARY`, and opens or updates a labeled GitHub issue when breaking changes are detected. |
| `openapi-pr-comment-diff.yml` | PR (`openapi*.json/yaml`) + manual | Upserts a Markdown breaking-change summary comment on the PR and writes `$GITHUB_STEP_SUMMARY`. |
| `openapi-changelog-pr-summary.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes an endpoint and breaking-change table to `$GITHUB_STEP_SUMMARY`, and upserts a PR summary comment. |
| `openapi-breaking-change-sarif.yml` | PR (`openapi*.json/yaml`) + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, generates a SARIF 2.1.0 report, uploads it via `github/codeql-action/upload-sarif`, and writes `$GITHUB_STEP_SUMMARY`. |
| `openapi-matrix-diff-check.yml` | PR (`**/openapi*.json/yaml`) + manual | Discovers all `openapi*.{json,yaml,yml}` specs in a multi-service monorepo and diffs each in a parallel `strategy.matrix` pinned to `memory=256`. |
| `openapi-release-notes.yml` | Release published + manual | Compares the current OpenAPI spec against the previous git tag (or `HEAD~1`) via `openapi-docs-diff-mcp` at `memory=256` and writes a Markdown API changelog to `$GITHUB_STEP_SUMMARY` and `openapi-release-notes.md`. |
| `openapi-multi-env-diff.yml` | Weekly Monday cron + manual | Compares a public staging OpenAPI spec URL against a production baseline URL via `openapi-docs-diff-mcp` at `memory=256`, writes a `$GITHUB_STEP_SUMMARY` table, and enforces `fail_on_breaking`. |
| `openapi-json-archive-commit.yml` | Weekly Monday cron + manual | Runs `openapi-docs-diff-mcp` at `memory=256`, writes an endpoint and diff summary table to `$GITHUB_STEP_SUMMARY`, and commits an archived JSON snapshot when spec changes occur or `commit_mode=always`. |
| `saas-pricing-weekly-digest.yml` | Weekly Monday cron + manual | Summarizes vendor pricing and status-page changes into `$GITHUB_STEP_SUMMARY` and optional Slack webhook. |
| `saas-pricing-pr-summary.yml` | PR (`pricing-targets.json`) + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes a pricing and changelog diff table to `$GITHUB_STEP_SUMMARY`, and upserts a PR summary comment. |
| `saas-pricing-slack-alert.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `SLACK_WEBHOOK_URL` alert. |
| `saas-pricing-teams-alert.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `TEAMS_WEBHOOK_URL` MessageCard alert. |
| `saas-pricing-discord-alert.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `DISCORD_WEBHOOK_URL` alert. |
| `saas-pricing-pagerduty.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, triggers an optional PagerDuty Events v2 (`PAGERDUTY_ROUTING_KEY`) incident, and enforces `fail_on_changes`. |
| `saas-pricing-datadog.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Datadog Events API v1 (`DATADOG_API_KEY`) event, and enforces `fail_on_changes`. |
| `saas-pricing-opsgenie.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, creates an optional Opsgenie Alerts API v2 (`OPSGENIE_API_KEY`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-grafana.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Grafana Annotations API (`GRAFANA_URL` + `GRAFANA_API_TOKEN`) annotation, and enforces `fail_on_changes`. |
| `saas-pricing-gchat.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Google Chat Incoming Webhook (`GOOGLE_CHAT_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-telegram.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Telegram Bot `sendMessage` (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-resend.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, sends an optional Resend email (`RESEND_API_KEY` + `RESEND_TO_EMAIL`) via `api.resend.com/emails`, and enforces `fail_on_changes`. |
| `saas-pricing-ntfy.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, sends an optional ntfy.sh push (`NTFY_TOPIC` + optional `NTFY_BASE_URL`/`NTFY_TOKEN`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-mattermost.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Mattermost incoming webhook (`MATTERMOST_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-zulip.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Zulip incoming webhook (`ZULIP_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-rocketchat.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Rocket.Chat incoming webhook (`ROCKETCHAT_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `saas-pricing-gitlab-issue.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, opens an optional GitLab Issue (`GITLAB_PROJECT_ID` + `GITLAB_TOKEN`), and enforces `fail_on_changes`. |
| `saas-pricing-matrix.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Matrix Client-Server API v3 room message (`MATRIX_HOMESERVER_URL`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN`), and enforces `fail_on_changes`. |
| `saas-pricing-airtable.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, creates optional Airtable REST API v0 (`AIRTABLE_TOKEN` + `AIRTABLE_BASE_ID`) records, and enforces `fail_on_changes`. |
| `saas-pricing-supabase.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes pricing and changelog diffs to `$GITHUB_STEP_SUMMARY`, inserts optional Supabase PostgREST (`SUPABASE_URL`, `SUPABASE_TABLE`, `SUPABASE_SERVICE_ROLE_KEY`) rows, and enforces `fail_on_changes`. |
| `saas-pricing-issue-digest.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256` and opens or updates a labeled GitHub issue digest when pricing or changelog diffs occur. |
| `saas-pricing-release-notes.yml` | Weekly Monday cron, Release published + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes competitive pricing and changelog Markdown release notes to `$GITHUB_STEP_SUMMARY` and `saas-pricing-release-notes.md`, and optionally uploads an artifact or commits changes. |
| `saas-pricing-json-archive-commit.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256`, writes a pricing tier table to `$GITHUB_STEP_SUMMARY`, and commits an archived JSON snapshot when `diff.hasChanged` is true. |
| `status-page-sla-weekly-digest.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256` and posts vendor status, MTTR, and incident diffs to `$GITHUB_STEP_SUMMARY` and optional Slack webhook. |
| `status-page-sla-pr-summary.yml` | PR (`status-urls.json`) + manual | Runs `status-page-sla-monitor` at `memory=256`, writes a vendor status, MTTR, and incident diff table to `$GITHUB_STEP_SUMMARY`, and upserts a PR summary comment. |
| `status-page-sla-issue-digest.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes status and incident tables to `$GITHUB_STEP_SUMMARY`, and opens or updates a labeled GitHub issue digest. |
| `status-page-sla-teams-alert.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes incident and MTTR diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `TEAMS_WEBHOOK_URL` MessageCard alert. |
| `status-page-sla-slack-alert.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes degraded-component and incident diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `SLACK_WEBHOOK_URL` Block Kit alert. |
| `status-page-sla-discord-alert.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes degraded-component and incident diffs to `$GITHUB_STEP_SUMMARY`, and posts an optional `DISCORD_WEBHOOK_URL` embed alert. |
| `status-page-sla-json-archive-commit.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes component and incident tables to `$GITHUB_STEP_SUMMARY`, and commits an archived JSON snapshot when `diff.hasChanges` is true or `commit_mode=always`. |
| `status-page-sla-release-gate.yml` | Weekly Monday cron, Release published + manual | Runs `status-page-sla-monitor` at `memory=256`, writes a vendor SLA and degraded component table to `$GITHUB_STEP_SUMMARY`, and blocks releases when `fail_on_degraded=true`. |
| `status-page-sla-pagerduty.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and degraded components to `$GITHUB_STEP_SUMMARY`, triggers an optional PagerDuty Events v2 (`PAGERDUTY_ROUTING_KEY`) incident, and enforces `fail_on_degraded`. |
| `status-page-sla-datadog.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and degraded components to `$GITHUB_STEP_SUMMARY`, posts an optional Datadog Events API v1 (`DATADOG_API_KEY`) event, and enforces `fail_on_degraded`. |
| `status-page-sla-opsgenie.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, creates an optional Opsgenie Alerts API v2 (`OPSGENIE_API_KEY`) alert, and enforces `fail_on_incidents`. |
| `status-page-sla-grafana.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Grafana Annotations API (`GRAFANA_URL` + `GRAFANA_API_TOKEN`) annotation, and enforces `fail_on_incidents`. |
| `status-page-sla-gchat.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Google Chat Incoming Webhook (`GOOGLE_CHAT_WEBHOOK_URL`) alert, and enforces `fail_on_degraded`. |
| `status-page-sla-telegram.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Telegram Bot `sendMessage` (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) alert, and enforces `fail_on_degraded`. |
| `status-page-sla-resend.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, sends an optional Resend email (`RESEND_API_KEY` + `RESEND_TO_EMAIL`) via `api.resend.com/emails`, and enforces `fail_on_changes`. |
| `status-page-sla-ntfy.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, sends an optional ntfy.sh push (`NTFY_TOPIC` + optional `NTFY_BASE_URL`/`NTFY_TOKEN`) alert, and enforces `fail_on_incidents`. |
| `status-page-sla-airtable.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and degraded components to `$GITHUB_STEP_SUMMARY`, creates optional Airtable REST API v0 (`AIRTABLE_TOKEN` + `AIRTABLE_BASE_ID`) records, and enforces `fail_on_degraded`. |
| `status-page-sla-mattermost.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Mattermost incoming webhook (`MATTERMOST_WEBHOOK_URL`) alert, and enforces `fail_on_incident`. |
| `status-page-sla-zulip.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Zulip incoming webhook (`ZULIP_WEBHOOK_URL`) alert, and enforces `fail_on_incidents`. |
| `status-page-sla-rocketchat.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Rocket.Chat incoming webhook (`ROCKETCHAT_WEBHOOK_URL`) alert, and enforces `fail_on_degraded`. |
| `status-page-sla-gitlab-issue.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, opens an optional GitLab Issue (`GITLAB_PROJECT_ID` + `GITLAB_TOKEN`), and enforces `fail_on_degraded`. |
| `status-page-sla-matrix.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and incident diffs to `$GITHUB_STEP_SUMMARY`, posts an optional Matrix Client-Server API v3 room message (`MATRIX_HOMESERVER_URL`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN`), and enforces `fail_on_incidents`. |
| `status-page-sla-supabase.yml` | Weekly Monday cron + manual | Runs `status-page-sla-monitor` at `memory=256`, writes vendor status and degraded components to `$GITHUB_STEP_SUMMARY`, inserts optional Supabase PostgREST (`SUPABASE_URL`, `SUPABASE_TABLE`, `SUPABASE_SERVICE_ROLE_KEY`) rows, and enforces `fail_on_degraded`. |
| `regulatory-feed-weekly-digest.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, posting new alert diffs to `$GITHUB_STEP_SUMMARY` and optional Slack webhook. |
| `regulatory-feed-pr-summary.yml` | PR (`regulatory-targets.json` / `ciks.json`) + manual | Runs `regulatory-feed-structurer` at `memory=256`, writes a Federal Register and SEC EDGAR alert table to `$GITHUB_STEP_SUMMARY`, and upserts a PR summary comment. |
| `regulatory-feed-issue-digest.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, and opens or updates a labeled GitHub issue digest. |
| `regulatory-feed-discord-alert.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, posting alert tables to `$GITHUB_STEP_SUMMARY` and an optional `DISCORD_WEBHOOK_URL` embed alert. |
| `regulatory-feed-slack-alert.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, posting alert tables to `$GITHUB_STEP_SUMMARY` and an optional `SLACK_WEBHOOK_URL` Block Kit alert. |
| `regulatory-feed-teams-alert.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, posting alert tables to `$GITHUB_STEP_SUMMARY` and an optional `TEAMS_WEBHOOK_URL` MessageCard alert. |
| `regulatory-feed-pagerduty.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, triggers an optional PagerDuty Events v2 (`PAGERDUTY_ROUTING_KEY`) incident, and enforces `fail_on_alerts`. |
| `regulatory-feed-datadog.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Datadog Events API v1 (`DATADOG_API_KEY`) event, and enforces `fail_on_alerts`. |
| `regulatory-feed-opsgenie.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, creates an optional Opsgenie Alerts API v2 (`OPSGENIE_API_KEY`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-grafana.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, creates an optional Grafana `/api/annotations` (`GRAFANA_URL` + `GRAFANA_API_TOKEN`) annotation, and enforces `fail_on_changes`. |
| `regulatory-feed-gchat.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Google Chat Incoming Webhook (`GOOGLE_CHAT_WEBHOOK_URL`) alert, and enforces `fail_on_new_alerts`. |
| `regulatory-feed-telegram.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Telegram Bot `sendMessage` (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-resend.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, sends an optional Resend email (`RESEND_API_KEY` + `RESEND_TO_EMAIL`) via `api.resend.com/emails`, and enforces `fail_on_changes`. |
| `regulatory-feed-ntfy.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, sends an optional ntfy.sh push (`NTFY_TOPIC` + optional `NTFY_BASE_URL`/`NTFY_TOKEN`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-mattermost.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Mattermost incoming webhook (`MATTERMOST_WEBHOOK_URL`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-zulip.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Zulip incoming webhook (`ZULIP_WEBHOOK_URL`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-rocketchat.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Rocket.Chat incoming webhook (`ROCKETCHAT_WEBHOOK_URL`) alert, and enforces `fail_on_alerts`. |
| `regulatory-feed-airtable.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, creates optional Airtable REST API v0 (`AIRTABLE_TOKEN` + `AIRTABLE_BASE_ID`) records, and enforces `fail_on_alerts`. |
| `regulatory-feed-gitlab-issue.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, opens an optional GitLab Issue (`GITLAB_PROJECT_ID` + `GITLAB_TOKEN`), and enforces `fail_on_alerts`. |
| `regulatory-feed-matrix.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, posts an optional Matrix Client-Server API v3 room message (`MATRIX_HOMESERVER_URL`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN`), and enforces `fail_on_alerts`. |
| `regulatory-feed-json-archive-commit.yml` | Weekly Monday cron + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes alert tables to `$GITHUB_STEP_SUMMARY`, and commits an archived JSON snapshot when `diff.hasChanges` is true or `commit_mode=always`. |
| `regulatory-feed-compliance-gate.yml` | Weekly Monday cron, Release published + manual | Runs `regulatory-feed-structurer` at `memory=256` for Federal Register and SEC EDGAR filings, writes a compliance alert table to `$GITHUB_STEP_SUMMARY`, and blocks releases when `fail_on_new_alerts=true`. |
| `shopify-catalog-weekly-digest.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256` for public Shopify storefronts, posting catalog, theme, app-stack, and discount summaries to `$GITHUB_STEP_SUMMARY` and optional Slack webhook. |
| `shopify-catalog-release-notes.yml` | Weekly Monday cron, Release published + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes store catalog, discount, and tech-stack Markdown release notes to `$GITHUB_STEP_SUMMARY` and `shopify-catalog-release-notes.md`, and optionally uploads an artifact or commits changes. |
| `shopify-catalog-pr-summary.yml` | PR (`shopify-stores.json`) + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes a catalog, discount, and tech-stack table to `$GITHUB_STEP_SUMMARY`, and upserts a PR summary comment. |
| `shopify-catalog-issue-digest.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, and opens or updates a labeled GitHub issue digest. |
| `shopify-catalog-slack-alert.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes product and tech-stack tables to `$GITHUB_STEP_SUMMARY`, and posts an optional `SLACK_WEBHOOK_URL` Block Kit alert. |
| `shopify-catalog-discord-alert.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes product and tech-stack tables to `$GITHUB_STEP_SUMMARY`, and posts an optional `DISCORD_WEBHOOK_URL` embed alert. |
| `shopify-catalog-teams-alert.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes product and tech-stack tables to `$GITHUB_STEP_SUMMARY`, and posts an optional `TEAMS_WEBHOOK_URL` MessageCard alert. |
| `shopify-catalog-pagerduty.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, triggers an optional PagerDuty Events v2 (`PAGERDUTY_ROUTING_KEY`) incident, and enforces `fail_on_changes`. |
| `shopify-catalog-datadog.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Datadog Events API v1 (`DATADOG_API_KEY`) event, and enforces `fail_on_changes`. |
| `shopify-catalog-opsgenie.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, creates an optional Opsgenie Alerts API v2 (`OPSGENIE_API_KEY`) alert, and enforces `fail_on_changes`. |
| `shopify-catalog-grafana.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, creates an optional Grafana `/api/annotations` (`GRAFANA_URL` + `GRAFANA_API_TOKEN`) annotation, and enforces `fail_on_changes`. |
| `shopify-catalog-gchat.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Google Chat Incoming Webhook (`GOOGLE_CHAT_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `shopify-catalog-telegram.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Telegram Bot `sendMessage` (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) alert, and enforces `fail_on_changes`. |
| `shopify-catalog-resend.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, sends an optional Resend email (`RESEND_API_KEY` + `RESEND_TO_EMAIL`) via `api.resend.com/emails`, and enforces `fail_on_changes`. |
| `shopify-catalog-ntfy.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, sends an optional ntfy.sh push (`NTFY_TOPIC` + optional `NTFY_BASE_URL`/`NTFY_TOKEN`) alert, and enforces `fail_on_changes`. |
| `shopify-catalog-mattermost.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Mattermost incoming webhook (`MATTERMOST_WEBHOOK_URL`) alert, and enforces `fail_on_changes`. |
| `shopify-catalog-zulip.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Zulip incoming webhook (`ZULIP_WEBHOOK_URL`) alert, and enforces `fail_on_discounts`. |
| `shopify-catalog-rocketchat.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Rocket.Chat incoming webhook (`ROCKETCHAT_WEBHOOK_URL`) alert, and enforces `fail_on_discounts`. |
| `shopify-catalog-airtable.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, creates optional Airtable REST API v0 (`AIRTABLE_TOKEN` + `AIRTABLE_BASE_ID`) records, and enforces `fail_on_alerts`. |
| `shopify-catalog-gitlab-issue.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, opens an optional GitLab Issue (`GITLAB_PROJECT_ID` + `GITLAB_TOKEN`), and enforces `fail_on_changes`. |
| `shopify-catalog-matrix.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes catalog and tech-stack tables to `$GITHUB_STEP_SUMMARY`, posts an optional Matrix Client-Server API v3 room message (`MATRIX_HOMESERVER_URL`, `MATRIX_ROOM_ID`, `MATRIX_ACCESS_TOKEN`), and enforces `fail_on_discounts`. |
| `shopify-catalog-json-archive-commit.yml` | Weekly Monday cron + manual | Runs `shopify-catalog-techstack-mcp` at `memory=256`, writes product and tech-stack tables to `$GITHUB_STEP_SUMMARY`, and commits an archived JSON snapshot when catalog data changes. |

## Setup (2 Minutes)

1. Copy the workflow file you want into `.github/workflows/` in your repository.
2. Add your Apify API token as a repository secret named `APIFY_TOKEN` (**Settings -> Secrets and variables -> Actions**).
3. All workflows in this folder use `Authorization: Bearer` headers (never query-string tokens) and pin `memory=256` (0.25 CU) for minimal compute overhead.

## Migrating from Self-Hosted oasdiff or swagger-cli

If you currently install `oasdiff` or `swagger-cli` inside CI runners and maintain custom `git show origin/main:...` shell scripts, you can replace those steps with `openapi-diff-composite`:

| Concern | Self-Hosted `oasdiff` / `swagger-cli` | `openapi-diff-composite` (Apify `memory=256`) |
|---|---|---|
| Runner setup | Install Go/Node binary or pull Docker image per job | Zero local binary or Docker image required |
| Baseline comparison | Manual `git fetch` + temp-file shell scripting | Built-in base vs. head spec diff via `openapi-docs-diff-mcp` |
| PR summary & outputs | Custom `jq` parsing and comment API scripts | Structured outputs (`has_breaking_changes`, `breaking_count`, `non_breaking_count`, `endpoint_count`) |
| Fixed cost | Self-hosted runner minutes or paid CI tier | `$0/mo` fixed (`$0.005` parse + `$0.01` diff at `256 MB`) |

Replace your existing diff step with:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0

- name: Check OpenAPI breaking changes
  id: openapi_diff
  uses: ./github-actions/openapi-diff-composite
  with:
    apify_token: ${{ secrets.APIFY_TOKEN }}
    spec_path: openapi.yaml
    fail_on_breaking: "true"
    memory: "256"
```

## README Status Badge Snippets

Add a PR or workflow status badge to your API repository's `README.md` (replace `<OWNER>/<REPO>` with your GitHub slug):

```markdown
[![OpenAPI Breaking Change Check](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-breaking-change-check.yml/badge.svg)](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-breaking-change-check.yml)
```

For PR comment diffs (`openapi-pr-comment-diff.yml`):

```markdown
[![OpenAPI PR Diff Check](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-pr-comment-diff.yml/badge.svg)](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-pr-comment-diff.yml)
```

Or link directly to the Marketplace action:

```markdown
[![OpenAPI Diff via Apify](https://img.shields.io/badge/OpenAPI%20Diff-Apify%20MCP-00C853?logo=githubactions&logoColor=white)](https://github.com/thienphucnt/openapi-diff-action)
```

## Publishing `openapi-diff-composite` to GitHub Actions Marketplace

1. Create a public repository (for example, `thienphucnt/openapi-diff-action`) containing `action.yml` and `README.md` from `openapi-diff-composite/`.
2. Tag a semantic version release (`git tag -a v1.0.0 -m "v1.0.0" && git tag -fa v1 -m "v1" && git push origin v1.0.0 v1`).
3. In GitHub **Releases -> Draft a new release**, check **Publish this Action to the GitHub Marketplace**, choose **Continuous integration** and **API management**, and publish.

## Cost & Data Hygiene

- **Pay-Per-Event pricing (`openapi-docs-diff-mcp`):** `$0.005` per `spec-parsed` + `$0.01` per `spec-diffed` (when a baseline spec is provided). A 2-6 second run at `256 MB` memory keeps platform compute negligible, with `$0/mo` fixed cost.
- **Public & CI spec scope:** Intended for OpenAPI 2.0/3.0/3.1 specifications and public business status/pricing pages. Do not pass personal PII in spec examples or inputs.
