# Free-Tier Edge Cron Runners (Cloudflare Workers & Deno Deploy)

Zero-dependency scheduled cron runners for Cloudflare Workers (`wrangler.toml`, `worker.mjs`) and Deno Deploy (`deno_cron.ts`). Both run on free tiers (`$0/mo` scheduler hosting) and trigger the browserless Apify Actors at `memory=256` (`0.25 CU`) using `Authorization: Bearer APIFY_TOKEN`.

Because both Actors parse HTML/JSON without Chromium (`122.24 MB` Peak RSS for `saas-pricing-changelog-monitor` and `126.71 MB` Peak RSS for `status-page-sla-monitor` in local benchmarks), they fit comfortably in `256 MB` containers (`4x` lower compute usage than `1024 MB` defaults) and only post to your Slack or Discord webhook when a change or incident occurs.

## Schedules & Actors

| Cron Schedule | Actor | Purpose |
|---|---|---|
| `*/15 * * * *` | `thienphucnt~status-page-sla-monitor` | Polls Statuspage.io / Instatus / RSS feeds and alerts on degraded status or new incidents. |
| `0 9 * * *` | `thienphucnt~saas-pricing-changelog-monitor` | Polls public B2B SaaS pricing and changelog pages and alerts when `diff.hasChanged` is true. |

## Environment Variables & Secrets

Set these as encrypted secrets (never commit tokens to git):

- `APIFY_TOKEN` (required): Your Apify API token, sent via `Authorization: Bearer`.
- `ALERT_WEBHOOK_URL` (optional): Slack incoming webhook URL or Discord webhook URL.
- `WEBHOOK_TYPE` (optional, default `slack`): `slack` (`{ text }`) or `discord` (`{ content }`).
- `MEMORY_MB` (optional, default `256`): Apify run memory in MB.
- `SAAS_TARGETS_JSON` (optional): JSON array of `{ domain, pricingUrl, changelogUrl }` targets.
- `STATUS_URLS_JSON` (optional): JSON array of public status page JSON/RSS URLs.
- `TRIGGER_SECRET` (optional, Cloudflare `worker.mjs` only): Bearer secret protecting `POST /trigger?actor=pricing|status`.

## Option A: Cloudflare Workers (`wrangler.toml` + `worker.mjs`)

```bash
cd edge-cron
npx wrangler secret put APIFY_TOKEN
npx wrangler secret put ALERT_WEBHOOK_URL
npx wrangler deploy
```

To test a manual trigger after setting `TRIGGER_SECRET`:

```bash
curl -X POST "https://apify-mcp-edge-cron.<your-subdomain>.workers.dev/trigger?actor=status" \
  -H "Authorization: Bearer $TRIGGER_SECRET"
```

## Option B: Deno Deploy (`deno_cron.ts`)

1. Create a new Deno Deploy project pointing to `edge-cron/deno_cron.ts` (or deploy with `deployctl deploy --project=<name> deno_cron.ts`).
2. Add `APIFY_TOKEN` and `ALERT_WEBHOOK_URL` under Project Settings -> Environment Variables.
3. `Deno.cron` automatically registers `status-page-sla-check` (`*/15 * * * *`) and `saas-pricing-daily-check` (`0 9 * * *`).

## Offline Verification (Node 20+)

Run the zero-network mock test suite for `worker.mjs`:

```bash
node --check edge-cron/worker.mjs
node edge-cron/test_offline.mjs
```
