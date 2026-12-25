import { pathToFileURL } from "node:url";

export const ACTORS = {
  "shopify-catalog-techstack-mcp": {
    actorSlug: "thienphucnt~shopify-catalog-techstack-mcp",
    mcpEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/health",
    expectedTools: [
      "get_shopify_catalog",
      "detect_shopify_stack",
      "compare_shopify_catalog_summary",
    ],
    smokePayload: {
      storeUrl: "https://allbirds.com",
      maxProducts: 10,
      includeTechStack: true,
    },
    estimatedSmokeUsd: 0.01,
  },
  "saas-pricing-changelog-monitor": {
    actorSlug: "thienphucnt~saas-pricing-changelog-monitor",
    mcpEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/health",
    expectedTools: [
      "extract_saas_pricing",
      "extract_saas_changelog",
      "diff_saas_snapshot",
    ],
    smokePayload: {
      vendorName: "Linear",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      maxChangelogItems: 10,
    },
    estimatedSmokeUsd: 0.017,
  },
  "openapi-docs-diff-mcp": {
    actorSlug: "thienphucnt~openapi-docs-diff-mcp",
    mcpEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/health",
    expectedTools: [
      "summarize_openapi_spec",
      "diff_openapi_specs",
      "discover_openapi_url",
    ],
    smokePayload: {
      specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    },
    estimatedSmokeUsd: 0.005,
  },
  "status-page-sla-monitor": {
    actorSlug: "thienphucnt~status-page-sla-monitor",
    mcpEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/health",
    expectedTools: [
      "check_status_page",
      "diff_status_snapshot",
      "summarize_vendor_sla",
    ],
    smokePayload: {
      vendorName: "GitHub",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      maxIncidents: 10,
    },
    estimatedSmokeUsd: 0.004,
  },
  "regulatory-feed-structurer": {
    actorSlug: "thienphucnt~regulatory-feed-structurer",
    mcpEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
    healthEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/health",
    expectedTools: [
      "fetch_federal_register",
      "fetch_sec_submissions",
      "diff_regulatory_alerts",
    ],
    smokePayload: {
      source: "federal_register",
      query: "artificial intelligence",
      maxItems: 5,
    },
    estimatedSmokeUsd: 0.005,
  },
};

export function parseArgs(argv) {
  const opts = {
    actor: "all",
    mode: "mcp",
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
    } else if (arg === "--mode" && i + 1 < argv.length) {
      opts.mode = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--mode=")) {
      opts.mode = arg.slice("--mode=".length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!["mcp", "batch", "both"].includes(opts.mode)) {
    throw new Error(`Invalid --mode "${opts.mode}". Expected mcp, batch, or both.`);
  }

  if (opts.actor !== "all" && !Object.hasOwn(ACTORS, opts.actor)) {
    const valid = Object.keys(ACTORS).join(", ");
    throw new Error(`Unknown --actor "${opts.actor}". Valid values: all, ${valid}`);
  }

  return opts;
}

export function parseMcpResponse(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Empty MCP response body.");
  }
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return JSON.parse(trimmed);
  }
  const dataLines = trimmed
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter((line) => line.length > 0 && line !== "[DONE]");
  if (dataLines.length === 0) {
    throw new Error("No JSON or SSE data payload found in MCP response.");
  }
  return JSON.parse(dataLines[dataLines.length - 1]);
}

export function buildSmokePlan(actorOpt, mode) {
  const slugs = actorOpt === "all" ? Object.keys(ACTORS) : [actorOpt];
  return slugs.map((slug) => {
    const spec = ACTORS[slug];
    return {
      slug,
      mode,
      healthEndpoint: spec.healthEndpoint,
      mcpEndpoint: spec.mcpEndpoint,
      batchEndpoint: `https://api.apify.com/v2/acts/${spec.actorSlug}/run-sync-get-dataset-items?memory=256`,
      expectedTools: spec.expectedTools,
      estimatedBatchSmokeUsd: spec.estimatedSmokeUsd,
      smokePayload: spec.smokePayload,
    };
  });
}

async function checkMcpEndpoint(planItem, token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json, text/event-stream",
  };

  const healthRes = await fetch(planItem.healthEndpoint, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(15000),
  });
  if (!healthRes.ok) {
    throw new Error(`Health check failed with HTTP ${healthRes.status}`);
  }

  const rpcRes = await fetch(planItem.mcpEndpoint, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    }),
    signal: AbortSignal.timeout(20000),
  });

  const bodyText = await rpcRes.text();
  if (!rpcRes.ok) {
    throw new Error(`MCP tools/list failed with HTTP ${rpcRes.status}`);
  }

  const parsed = parseMcpResponse(bodyText);
  if (parsed.error) {
    if (parsed.error.code === -32029) {
      throw new Error(`Rate limited (-32029): ${JSON.stringify(parsed.error.data || {})}`);
    }
    throw new Error(`MCP JSON-RPC error ${parsed.error.code}: ${parsed.error.message}`);
  }

  const tools = (parsed.result?.tools || []).map((t) => t.name);
  const missing = planItem.expectedTools.filter((name) => !tools.includes(name));
  if (missing.length > 0) {
    throw new Error(`Missing expected tools: ${missing.join(", ")}`);
  }

  return { healthStatus: healthRes.status, toolsFound: tools };
}

async function checkBatchEndpoint(planItem, token) {
  const res = await fetch(planItem.batchEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(planItem.smokePayload),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    throw new Error(`Batch run failed with HTTP ${res.status}`);
  }
  const items = await res.json();
  if (!Array.isArray(items)) {
    throw new Error("Expected JSON array from run-sync-get-dataset-items.");
  }
  return { itemCount: items.length };
}

function printHelp() {
  console.log(`Usage: node smoke-all.mjs [options]

Options:
  --offline             Validate all 5 smoke plans locally without network or APIFY_TOKEN
  --actor <slug|all>    Target a single Actor slug or "all" (default: all)
  --mode <mcp|batch|both>  Live check mode (default: mcp; requires APIFY_TOKEN)
  --json                Emit machine-readable JSON summary
  -h, --help            Show this help text`);
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    printHelp();
    return;
  }

  const plan = buildSmokePlan(opts.actor, opts.mode);

  if (opts.offline) {
    const summary = {
      offline: true,
      mode: opts.mode,
      actorCount: plan.length,
      totalEstimatedBatchSmokeUsd: Number(
        plan.reduce((acc, item) => acc + item.estimatedBatchSmokeUsd, 0).toFixed(4),
      ),
      actors: plan.map((item) => ({
        slug: item.slug,
        healthEndpoint: item.healthEndpoint,
        mcpEndpoint: item.mcpEndpoint,
        batchEndpoint: item.batchEndpoint,
        expectedTools: item.expectedTools,
        estimatedBatchSmokeUsd: item.estimatedBatchSmokeUsd,
      })),
    };

    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log(`DOCKER_RUNNER_OFFLINE_OK actors=${summary.actorCount} mode=${summary.mode}`);
      for (const item of summary.actors) {
        console.log(
          `- ${item.slug}: tools=${item.expectedTools.join(",")} batch_est=$${item.estimatedBatchSmokeUsd}`,
        );
      }
    }
    return;
  }

  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("APIFY_TOKEN environment variable is required for live checks (or pass --offline).");
  }

  const results = [];
  let failures = 0;

  for (const item of plan) {
    const entry = { slug: item.slug, ok: true };
    try {
      if (opts.mode === "mcp" || opts.mode === "both") {
        entry.mcp = await checkMcpEndpoint(item, token);
      }
      if (opts.mode === "batch" || opts.mode === "both") {
        entry.batch = await checkBatchEndpoint(item, token);
      }
    } catch (err) {
      entry.ok = false;
      entry.error = err instanceof Error ? err.message : String(err);
      failures += 1;
    }
    results.push(entry);
  }

  if (opts.json) {
    console.log(JSON.stringify({ offline: false, mode: opts.mode, failures, results }, null, 2));
  } else {
    for (const r of results) {
      if (r.ok) {
        console.log(`[PASS] ${r.slug}`);
      } else {
        console.error(`[FAIL] ${r.slug}: ${r.error}`);
      }
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
