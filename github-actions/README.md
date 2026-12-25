# GitHub Actions CI for OpenAPI Diff & SaaS Monitoring

Zero-dependency GitHub Actions workflows backed by [openapi-docs-diff-mcp](https://apify.com/thienphucnt/openapi-docs-diff-mcp), [saas-pricing-changelog-monitor](https://apify.com/thienphucnt/saas-pricing-changelog-monitor), and [status-page-sla-monitor](https://apify.com/thienphucnt/status-page-sla-monitor).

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
| `openapi-pr-comment-diff.yml` | PR (`openapi*.json/yaml`) + manual | Upserts a Markdown breaking-change summary comment on the PR and writes `$GITHUB_STEP_SUMMARY`. |
| `openapi-matrix-diff-check.yml` | PR (`**/openapi*.json/yaml`) + manual | Discovers all `openapi*.{json,yaml,yml}` specs in a multi-service monorepo and diffs each in a parallel `strategy.matrix` pinned to `memory=256`. |
| `saas-pricing-weekly-digest.yml` | Weekly Monday cron + manual | Summarizes vendor pricing and status-page changes into `$GITHUB_STEP_SUMMARY` and optional Slack webhook. |
| `saas-pricing-issue-digest.yml` | Weekly Monday cron + manual | Runs `saas-pricing-changelog-monitor` at `memory=256` and opens or updates a labeled GitHub issue digest when pricing or changelog diffs occur. |

## Setup (2 Minutes)

1. Copy the workflow file you want into `.github/workflows/` in your repository.
2. Add your Apify API token as a repository secret named `APIFY_TOKEN` (**Settings -> Secrets and variables -> Actions**).
3. All workflows in this folder use `Authorization: Bearer` headers (never query-string tokens) and pin `memory=256` (0.25 CU) for minimal compute overhead.

## README Status Badge Snippets

Add a workflow status badge to your API repository's `README.md` (replace `<OWNER>/<REPO>` with your GitHub slug and `<WORKFLOW_FILE>` with the file you copied):

```markdown
[![OpenAPI Breaking Change Check](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-breaking-change-check.yml/badge.svg)](https://github.com/<OWNER>/<REPO>/actions/workflows/openapi-breaking-change-check.yml)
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
