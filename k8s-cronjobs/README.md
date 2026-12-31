# Kubernetes CronJob Manifests (`256 MB` Scheduled Runs)

Hardened `batch/v1` Kubernetes `CronJob` manifests that trigger three browserless Apify Actors on a schedule using `curlimages/curl:8.11.1`, `Secret` `envFrom` injection, and `Authorization: Bearer` header authentication.

All three Actors run without headless browsers (`122.24-126.94 MB` Peak RSS in local benchmarks) and are pinned to `memory=256` (`0.25 CU`) on Apify with `$0/month` idle infrastructure.

## Included Manifests

| File | Actor | Schedule | PPE Events |
|---|---|---|---|
| `cronjob-status-sla.yaml` | `status-page-sla-monitor` | `*/15 * * * *` | `$0.004` `status-page-checked` + `$0.008` `status-diff-computed` |
| `cronjob-saas-pricing.yaml` | `saas-pricing-changelog-monitor` | `0 9 * * *` | `$0.01` `pricing-page-checked` + `$0.015` `diff-detected` |
| `cronjob-regulatory-feed.yaml` | `regulatory-feed-structurer` | `0 12 * * 1-5` | `$0.005` `feed-fetched` + `$0.01` `alerts-diffed` |

## Security Defaults

Each `CronJob` pod template enforces:
- `runAsNonRoot: true` (`UID/GID 10001`), `seccompProfile: RuntimeDefault`, `automountServiceAccountToken: false`
- `readOnlyRootFilesystem: true` with an `8Mi` `emptyDir` mounted at `/tmp`
- `allowPrivilegeEscalation: false` and `capabilities.drop: ["ALL"]`
- `concurrencyPolicy: Forbid` so overlapping runs do not pile up
- `APIFY_TOKEN` injected via `envFrom.secretRef` (`apify-mcp-utilities-secret`) and sent only in `Authorization: Bearer ${APIFY_TOKEN}` headers

## Quickstart

1. Create the Kubernetes Secret from `secret-example.yaml` (or via `kubectl create secret generic` so the token never touches disk):

```bash
kubectl create secret generic apify-mcp-utilities-secret \
  --from-literal=APIFY_TOKEN="your_apify_token"
```

2. Apply one or more `CronJob` manifests:

```bash
kubectl apply -f k8s-cronjobs/cronjob-status-sla.yaml
kubectl apply -f k8s-cronjobs/cronjob-saas-pricing.yaml
kubectl apply -f k8s-cronjobs/cronjob-regulatory-feed.yaml
```

3. Trigger a manual test job immediately and inspect its JSON output:

```bash
kubectl create job --from=cronjob/apify-status-page-sla-monitor manual-sla-test
kubectl logs -l job-name=manual-sla-test
```

## Offline Validation

Validate all YAML structure, security context fields, `memory=256` pins, JSON payloads, and zero-secret hygiene without a cluster:

```bash
node k8s-cronjobs/validate_k8s.mjs
```
