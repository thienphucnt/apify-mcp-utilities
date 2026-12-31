#!/usr/bin/env sh
set -eu

# Zero-dependency POSIX sh CLI wrapper for Apify MCP Utilities (batch + Standby MCP)
# Uses Authorization: Bearer $APIFY_TOKEN headers (never query-string tokens).

APIFY_BASE_URL="${APIFY_BASE_URL:-https://api.apify.com}"
APIFY_MEMORY_MB="${APIFY_MEMORY_MB:-256}"

usage() {
  cat <<'EOF'
Usage:
  apify-mcp.sh actors
  apify-mcp.sh health <actor>
  apify-mcp.sh tools-list <actor>
  apify-mcp.sh tools-call <actor> <tool_name> [json_args_or_@file]
  apify-mcp.sh batch <actor> [json_input_or_@file]

Actors (full slug or short alias):
  shopify     -> shopify-catalog-techstack-mcp
  saas        -> saas-pricing-changelog-monitor
  openapi     -> openapi-docs-diff-mcp
  status      -> status-page-sla-monitor
  regulatory  -> regulatory-feed-structurer

Environment:
  APIFY_TOKEN     Required for tools-list, tools-call, and batch
  APIFY_MEMORY_MB Default: 256 (0.25 CU)
  APIFY_BASE_URL  Default: https://api.apify.com
  APIFY_MCP_URL   Optional override for /mcp and /health base URL
EOF
}

resolve_slug() {
  case "$1" in
    shopify|shopify-catalog-techstack-mcp) echo "shopify-catalog-techstack-mcp" ;;
    saas|saas-pricing-changelog-monitor) echo "saas-pricing-changelog-monitor" ;;
    openapi|openapi-docs-diff-mcp) echo "openapi-docs-diff-mcp" ;;
    status|status-page-sla-monitor) echo "status-page-sla-monitor" ;;
    regulatory|regulatory-feed-structurer) echo "regulatory-feed-structurer" ;;
    *)
      echo "Unknown actor: $1" >&2
      exit 2
      ;;
  esac
}

default_batch_input() {
  case "$1" in
    shopify-catalog-techstack-mcp)
      echo '{"storeUrl":"https://allbirds.com","maxProducts":5,"detectTechStack":true}'
      ;;
    saas-pricing-changelog-monitor)
      echo '{"urls":["https://linear.app/pricing"],"mode":"pricing"}'
      ;;
    openapi-docs-diff-mcp)
      echo '{"mode":"summarize","specUrl":"https://petstore3.swagger.io/api/v3/openapi.json"}'
      ;;
    status-page-sla-monitor)
      echo '{"statusUrls":["https://www.githubstatus.com/api/v2/summary.json"]}'
      ;;
    regulatory-feed-structurer)
      echo '{"sources":["federal_register"],"maxItems":5}'
      ;;
  esac
}

read_json_arg() {
  val="${1:-}"
  if [ -z "$val" ]; then
    echo "{}"
    return
  fi
  case "$val" in
    @*)
      fpath="${val#@}"
      if [ ! -f "$fpath" ]; then
        echo "File not found: $fpath" >&2
        exit 2
      fi
      cat "$fpath"
      ;;
    *)
      echo "$val"
      ;;
  esac
}

require_token() {
  if [ -z "${APIFY_TOKEN:-}" ]; then
    echo "Error: APIFY_TOKEN environment variable is required." >&2
    exit 1
  fi
}

mcp_base_url() {
  slug="$1"
  if [ -n "${APIFY_MCP_URL:-}" ]; then
    echo "${APIFY_MCP_URL%/}"
  else
    echo "https://thienphucnt--${slug}.apify.actor"
  fi
}

format_output() {
  if command -v jq >/dev/null 2>&1; then
    jq . 2>/dev/null || cat
  else
    cat
  fi
}

cmd="${1:-help}"
case "$cmd" in
  -h|--help|help)
    usage
    exit 0
    ;;
  actors)
    printf '%s\n' \
      "shopify-catalog-techstack-mcp" \
      "saas-pricing-changelog-monitor" \
      "openapi-docs-diff-mcp" \
      "status-page-sla-monitor" \
      "regulatory-feed-structurer"
    exit 0
    ;;
  health)
    [ $# -ge 2 ] || { usage >&2; exit 2; }
    slug="$(resolve_slug "$2")"
    base="$(mcp_base_url "$slug")"
    if [ -n "${APIFY_TOKEN:-}" ]; then
      curl -fsS -H "Authorization: Bearer ${APIFY_TOKEN}" "${base}/health" | format_output
    else
      curl -fsS "${base}/health" | format_output
    fi
    ;;
  tools-list)
    [ $# -ge 2 ] || { usage >&2; exit 2; }
    require_token
    slug="$(resolve_slug "$2")"
    base="$(mcp_base_url "$slug")"
    payload='{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
    curl -fsS -X POST "${base}/mcp" \
      -H "Authorization: Bearer ${APIFY_TOKEN}" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d "$payload" | format_output
    ;;
  tools-call)
    [ $# -ge 3 ] || { usage >&2; exit 2; }
    require_token
    slug="$(resolve_slug "$2")"
    tool="$3"
    args_json="$(read_json_arg "${4:-{}}")"
    base="$(mcp_base_url "$slug")"
    payload="{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"${tool}\",\"arguments\":${args_json}}}"
    curl -fsS -X POST "${base}/mcp" \
      -H "Authorization: Bearer ${APIFY_TOKEN}" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d "$payload" | format_output
    ;;
  batch)
    [ $# -ge 2 ] || { usage >&2; exit 2; }
    require_token
    slug="$(resolve_slug "$2")"
    if [ $# -ge 3 ] && [ -n "${3:-}" ]; then
      input_json="$(read_json_arg "$3")"
    else
      input_json="$(default_batch_input "$slug")"
    fi
    url="${APIFY_BASE_URL%/}/v2/acts/thienphucnt~${slug}/run-sync-get-dataset-items?memory=${APIFY_MEMORY_MB}"
    curl -fsS -X POST "$url" \
      -H "Authorization: Bearer ${APIFY_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "$input_json" | format_output
    ;;
  *)
    echo "Unknown command: $cmd" >&2
    usage >&2
    exit 2
    ;;
esac
