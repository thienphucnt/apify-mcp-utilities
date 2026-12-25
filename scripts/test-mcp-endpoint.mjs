import { pathToFileURL } from "node:url";

export const MCP_ENDPOINTS = {
  "shopify-catalog-techstack-mcp": {
    name: "Shopify Catalog & Tech-Stack MCP",
    mcpEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/health",
    mcpToolCallUsd: 0.002,
    tools: [
      "get_shopify_catalog",
      "detect_shopify_stack",
      "compare_shopify_catalog_summary",
    ],
    events: [
      { eventName: "store-scanned", priceUsd: 0.005 },
      { eventName: "product-extracted", priceUsd: 0.0005 },
      { eventName: "mcp-tool-call", priceUsd: 0.002 },
    ],
  },
  "saas-pricing-changelog-monitor": {
    name: "B2B SaaS Pricing & Changelog Monitor",
    mcpEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/health",
    mcpToolCallUsd: 0.003,
    tools: [
      "extract_saas_pricing",
      "extract_saas_changelog",
      "diff_saas_snapshot",
    ],
    events: [
      { eventName: "pricing-page-checked", priceUsd: 0.01 },
      { eventName: "changelog-feed-checked", priceUsd: 0.005 },
      { eventName: "snapshot-diff-computed", priceUsd: 0.002 },
      { eventName: "mcp-tool-call", priceUsd: 0.003 },
    ],
  },
  "openapi-docs-diff-mcp": {
    name: "OpenAPI Docs & Breaking-Change Diff MCP",
    mcpEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/health",
    mcpToolCallUsd: 0.002,
    tools: [
      "summarize_openapi_spec",
      "diff_openapi_specs",
      "discover_openapi_url",
    ],
    events: [
      { eventName: "spec-parsed", priceUsd: 0.005 },
      { eventName: "spec-diffed", priceUsd: 0.01 },
      { eventName: "mcp-tool-call", priceUsd: 0.002 },
    ],
  },
  "status-page-sla-monitor": {
    name: "Vendor Status Page & SLA Monitor",
    mcpEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/health",
    mcpToolCallUsd: 0.002,
    tools: [
      "check_status_page",
      "diff_status_snapshot",
      "summarize_vendor_sla",
    ],
    events: [
      { eventName: "status-page-checked", priceUsd: 0.004 },
      { eventName: "status-diff-computed", priceUsd: 0.008 },
      { eventName: "mcp-tool-call", priceUsd: 0.002 },
    ],
  },
  "regulatory-feed-structurer": {
    name: "Regulatory Feed Structurer (SEC & Federal Register)",
    mcpEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/health",
    mcpToolCallUsd: 0.002,
    tools: [
      "fetch_federal_register",
      "fetch_sec_submissions",
      "diff_regulatory_alerts",
    ],
    events: [
      { eventName: "feed-fetched", priceUsd: 0.005 },
      { eventName: "alerts-diffed", priceUsd: 0.01 },
      { eventName: "mcp-tool-call", priceUsd: 0.002 },
    ],
  },
};

export function parseArgs(argv) {
  const opts = {
    actor: "all",
    calls: 100,
    offline: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--offline") {
      opts.offline = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--actor" && i + 1 < argv.length) {
      opts.actor = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--actor=")) {
      opts.actor = arg.slice("--actor=".length);
    } else if (arg === "--calls" && i + 1 < argv.length) {
      opts.calls = Number(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith("--calls=")) {
      opts.calls = Number(arg.slice("--calls=".length));
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!Number.isFinite(opts.calls) || opts.calls < 1 || !Number.isInteger(opts.calls)) {
    throw new Error("--calls must be a positive integer.");
  }

  if (opts.actor !== "all" && !Object.hasOwn(MCP_ENDPOINTS, opts.actor)) {
    const valid = Object.keys(MCP_ENDPOINTS).join(", ");
    throw new Error(`Unknown actor "${opts.actor}". Valid values: all, ${valid}`);
  }

  return opts;
}

export function estimatePpeCost(slug, calls) {
  const spec = MCP_ENDPOINTS[slug];
  if (!spec) {
    throw new Error(`Unknown actor slug: ${slug}`);
  }
  const totalUsd = Number((spec.mcpToolCallUsd * calls).toFixed(4));
  return {
    slug,
    calls,
    unitUsd: spec.mcpToolCallUsd,
    estimatedUsd: totalUsd,
    rateLimitNote: "Default container guard: 10 calls/min, 50 calls/session (tools/list and /health are unthrottled)",
  };
}

export function parseMcpResponseText(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Empty MCP response body.");
  }
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }
  const dataLines = trimmed
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);
  if (dataLines.length === 0) {
    throw new Error("Unrecognized MCP response format (expected JSON or SSE data: line).");
  }
  return JSON.parse(dataLines[dataLines.length - 1]);
}

export async function checkEndpoint(slug, { token, calls, offline, fetchFn = fetch }) {
  const spec = MCP_ENDPOINTS[slug];
  const estimate = estimatePpeCost(slug, calls);

  if (offline) {
    return {
      slug,
      mode: "offline",
      healthOk: true,
      healthStatus: 200,
      toolsListOk: true,
      toolCount: spec.tools.length,
      tools: spec.tools,
      latencyMs: 0,
      estimate,
    };
  }

  if (!token) {
    throw new Error("APIFY_TOKEN is required for live checks. Set APIFY_TOKEN or pass --offline.");
  }

  const startedAt = Date.now();
  const healthRes = await fetchFn(spec.healthEndpoint, { method: "GET" });
  const healthOk = healthRes.ok;

  const mcpRes = await fetchFn(spec.mcpEndpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    }),
  });

  const latencyMs = Date.now() - startedAt;
  const rawBody = await mcpRes.text();
  let tools = [];
  let toolsListOk = false;
  let errorMessage = null;

  if (mcpRes.ok) {
    const rpc = parseMcpResponseText(rawBody);
    const list = rpc?.result?.tools;
    if (Array.isArray(list)) {
      tools = list.map((t) => t.name).filter(Boolean);
      toolsListOk = tools.length > 0;
    } else if (rpc?.error) {
      errorMessage = rpc.error.message ?? JSON.stringify(rpc.error);
    }
  } else {
    errorMessage = `HTTP ${mcpRes.status}: ${rawBody.slice(0, 200)}`;
  }

  return {
    slug,
    mode: "live",
    healthOk,
    healthStatus: healthRes.status,
    toolsListOk,
    toolCount: tools.length,
    tools,
    latencyMs,
    errorMessage,
    estimate,
  };
}

function printHelp() {
  console.log(`Usage: node scripts/test-mcp-endpoint.mjs [options]

Options:
  --actor <slug|all>   Target Actor slug or "all" (default: all)
  --calls <n>          Monthly MCP tool call count for PPE cost estimate (default: 100)
  --offline            Validate endpoints and compute PPE cost estimate without network calls
  --json               Print machine-readable JSON output
  -h, --help           Show this help message

Examples:
  node scripts/test-mcp-endpoint.mjs --offline
  node scripts/test-mcp-endpoint.mjs --offline --actor saas-pricing-changelog-monitor --calls 500
  APIFY_TOKEN=your_token_here node scripts/test-mcp-endpoint.mjs --actor status-page-sla-monitor`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const slugs = opts.actor === "all" ? Object.keys(MCP_ENDPOINTS) : [opts.actor];
  const token = process.env.APIFY_TOKEN ?? "";
  const results = [];

  for (const slug of slugs) {
    const res = await checkEndpoint(slug, {
      token,
      calls: opts.calls,
      offline: opts.offline,
    });
    results.push(res);
  }

  if (opts.json) {
    console.log(JSON.stringify({ mode: opts.offline ? "offline" : "live", results }, null, 2));
  } else {
    console.log(`MCP Smoke & PPE Cost Estimator (${opts.offline ? "offline" : "live"} mode, ${opts.calls} calls):`);
    for (const r of results) {
      const status = r.healthOk && r.toolsListOk ? "PASS" : "FAIL";
      console.log(
        `- ${r.slug}: ${status} | health=${r.healthStatus} | tools=${r.toolCount} (${r.tools.join(", ")}) | est=$${r.estimate.estimatedUsd.toFixed(4)} ($${r.estimate.unitUsd}/call) | ${r.latencyMs}ms`,
      );
      if (r.errorMessage) {
        console.log(`  error: ${r.errorMessage}`);
      }
    }
  }

  const failed = results.some((r) => !r.healthOk || !r.toolsListOk);
  if (failed) {
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
