import { pathToFileURL } from "node:url";

export const ACTOR_SLUGS = [
  "shopify-catalog-techstack-mcp",
  "saas-pricing-changelog-monitor",
  "openapi-docs-diff-mcp",
  "status-page-sla-monitor",
  "regulatory-feed-structurer",
];

export const ACTOR_DEFAULTS = {
  "shopify-catalog-techstack-mcp": {
    storeUrls: ["https://allbirds.com"],
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
  },
  "saas-pricing-changelog-monitor": {
    targets: [
      {
        domain: "linear.app",
        pricingUrl: "https://linear.app/pricing",
        changelogUrl: "https://linear.app/changelog",
      },
    ],
    computeDiff: true,
    maxEntriesPerChangelog: 20,
  },
  "openapi-docs-diff-mcp": {
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    includeSchemas: false,
    maxEndpoints: 200,
  },
  "status-page-sla-monitor": {
    statusUrls: ["https://www.githubstatus.com/api/v2/summary.json"],
    includeResolved: false,
    computeDiff: true,
  },
  "regulatory-feed-structurer": {
    source: "auto",
    agencies: ["securities-and-exchange-commission"],
    ciks: ["0000320193"],
    forms: ["10-K", "10-Q", "8-K"],
    secUserAgent: "AgiFactoryStarter/0.1 (contact@example.com)",
    maxItems: 10,
  },
};

export class ApifyMcpError extends Error {
  constructor(message, { statusCode = null, rpcCode = null, details = null } = {}) {
    super(message);
    this.name = "ApifyMcpError";
    this.statusCode = statusCode;
    this.rpcCode = rpcCode;
    this.details = details;
  }
}

export function normalizeActorSlug(actorSlug) {
  if (!actorSlug || typeof actorSlug !== "string") {
    throw new Error("actorSlug is required.");
  }
  return actorSlug.includes("~") ? actorSlug : `thienphucnt~${actorSlug}`;
}

export function bareActorSlug(actorSlug) {
  if (!actorSlug || typeof actorSlug !== "string") {
    throw new Error("actorSlug is required.");
  }
  return actorSlug.includes("~") ? actorSlug.split("~").pop() : actorSlug;
}

export function getBatchUrl(actorSlug, baseUrl = "https://api.apify.com/v2") {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/acts/${normalizeActorSlug(actorSlug)}/run-sync-get-dataset-items`;
}

export function getMcpUrl(actorSlug) {
  return `https://thienphucnt--${bareActorSlug(actorSlug)}.apify.actor/mcp`;
}

export function getHealthUrl(actorSlug) {
  return `https://thienphucnt--${bareActorSlug(actorSlug)}.apify.actor/health`;
}

export function buildAuthHeaders(token, extra = {}) {
  if (!token || typeof token !== "string" || !token.trim()) {
    throw new Error("APIFY_TOKEN is required.");
  }
  return {
    Authorization: `Bearer ${token.trim()}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export function parseSseOrJson(rawText, contentType = "") {
  const text = (rawText ?? "").trim();
  if (!text) {
    throw new ApifyMcpError("Empty response body.");
  }

  const isSse =
    contentType.toLowerCase().includes("text/event-stream") ||
    text.startsWith("event:") ||
    text.startsWith("data:");

  if (!isSse) {
    return JSON.parse(text);
  }

  const payloads = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const dataStr = trimmed.slice("data:".length).trim();
    if (!dataStr || dataStr === "[DONE]") continue;
    payloads.push(JSON.parse(dataStr));
  }

  if (payloads.length === 0) {
    throw new ApifyMcpError("No JSON data frames found in SSE response.");
  }
  return payloads[payloads.length - 1];
}

export class ApifyMcpClient {
  constructor({
    token = process.env.APIFY_TOKEN,
    fetchFn = fetch,
    baseUrl = "https://api.apify.com/v2",
    timeoutMs = 30000,
  } = {}) {
    if (!token || typeof token !== "string" || !token.trim()) {
      throw new Error("APIFY_TOKEN is required (pass token or set APIFY_TOKEN env var).");
    }
    this.token = token.trim();
    this.fetchFn = fetchFn;
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  async runActor(actorSlug, input) {
    const bare = bareActorSlug(actorSlug);
    const payload = input ?? ACTOR_DEFAULTS[bare];
    if (!payload) {
      throw new Error(`No default input defined for actorSlug: ${actorSlug}`);
    }

    const res = await this.fetchFn(getBatchUrl(actorSlug, this.baseUrl), {
      method: "POST",
      headers: buildAuthHeaders(this.token),
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new ApifyMcpError(`Apify batch run failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }
    return JSON.parse(rawText);
  }

  async checkHealth(actorSlug) {
    const res = await this.fetchFn(getHealthUrl(actorSlug), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new ApifyMcpError(`Health check failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }
    return JSON.parse(rawText);
  }

  async _rpc(actorSlug, method, params, id) {
    const res = await this.fetchFn(getMcpUrl(actorSlug), {
      method: "POST",
      headers: buildAuthHeaders(this.token, {
        Accept: "application/json, text/event-stream",
      }),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id,
        method,
        params,
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new ApifyMcpError(`MCP request failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }

    const contentType = res.headers?.get?.("content-type") ?? "";
    const parsed = parseSseOrJson(rawText, contentType);
    if (parsed.error) {
      throw new ApifyMcpError(
        `MCP JSON-RPC error (${parsed.error.code}): ${parsed.error.message}`,
        {
          statusCode: res.status,
          rpcCode: parsed.error.code ?? null,
          details: parsed.error.data ?? parsed.error,
        },
      );
    }
    return parsed.result;
  }

  async listTools(actorSlug, { id = 1 } = {}) {
    const result = await this._rpc(actorSlug, "tools/list", {}, id);
    return result?.tools ?? [];
  }

  async callTool(actorSlug, toolName, args = {}, { id = 2 } = {}) {
    if (!toolName || typeof toolName !== "string") {
      throw new Error("toolName is required.");
    }
    return this._rpc(
      actorSlug,
      "tools/call",
      {
        name: toolName,
        arguments: args,
      },
      id,
    );
  }
}

function parseCliArgs(argv) {
  const opts = {
    mode: "batch",
    actor: "status-page-sla-monitor",
    tool: "",
    args: "{}",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--mode" && i + 1 < argv.length) {
      opts.mode = argv[++i];
    } else if (arg === "--actor" && i + 1 < argv.length) {
      opts.actor = argv[++i];
    } else if (arg === "--tool" && i + 1 < argv.length) {
      opts.tool = argv[++i];
    } else if (arg === "--args" && i + 1 < argv.length) {
      opts.args = argv[++i];
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: APIFY_TOKEN=... node apify-mcp-client.mjs [--mode batch|mcp|health] [--actor <slug>] [--tool <name>] [--args '<json>']",
    );
    return;
  }

  const client = new ApifyMcpClient();
  if (opts.mode === "health") {
    const health = await client.checkHealth(opts.actor);
    console.log(JSON.stringify(health, null, 2));
    return;
  }
  if (opts.mode === "mcp") {
    if (opts.tool) {
      const res = await client.callTool(opts.actor, opts.tool, JSON.parse(opts.args));
      console.log(JSON.stringify(res, null, 2));
    } else {
      const tools = await client.listTools(opts.actor);
      console.log(JSON.stringify(tools, null, 2));
    }
    return;
  }
  if (opts.mode === "batch") {
    const items = await client.runActor(opts.actor);
    console.log(JSON.stringify(items, null, 2));
    return;
  }
  throw new Error(`Unsupported --mode: ${opts.mode}`);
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
