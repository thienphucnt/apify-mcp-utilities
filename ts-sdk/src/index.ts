import { z } from "zod";

export const ACTOR_SLUGS = [
  "shopify-catalog-techstack-mcp",
  "saas-pricing-changelog-monitor",
  "openapi-docs-diff-mcp",
  "status-page-sla-monitor",
  "regulatory-feed-structurer",
] as const;

export type ActorSlug = (typeof ACTOR_SLUGS)[number];

export interface ActorEndpointInfo {
  slug: ActorSlug;
  apiActorId: string;
  storeUrl: string;
  mcpUrl: string;
  healthUrl: string;
}

export const ACTOR_ENDPOINTS: Record<ActorSlug, ActorEndpointInfo> = {
  "shopify-catalog-techstack-mcp": {
    slug: "shopify-catalog-techstack-mcp",
    apiActorId: "thienphucnt~shopify-catalog-techstack-mcp",
    storeUrl: "https://apify.com/thienphucnt/shopify-catalog-techstack-mcp",
    mcpUrl: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
    healthUrl: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/health",
  },
  "saas-pricing-changelog-monitor": {
    slug: "saas-pricing-changelog-monitor",
    apiActorId: "thienphucnt~saas-pricing-changelog-monitor",
    storeUrl: "https://apify.com/thienphucnt/saas-pricing-changelog-monitor",
    mcpUrl: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
    healthUrl: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/health",
  },
  "openapi-docs-diff-mcp": {
    slug: "openapi-docs-diff-mcp",
    apiActorId: "thienphucnt~openapi-docs-diff-mcp",
    storeUrl: "https://apify.com/thienphucnt/openapi-docs-diff-mcp",
    mcpUrl: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
    healthUrl: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/health",
  },
  "status-page-sla-monitor": {
    slug: "status-page-sla-monitor",
    apiActorId: "thienphucnt~status-page-sla-monitor",
    storeUrl: "https://apify.com/thienphucnt/status-page-sla-monitor",
    mcpUrl: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
    healthUrl: "https://thienphucnt--status-page-sla-monitor.apify.actor/health",
  },
  "regulatory-feed-structurer": {
    slug: "regulatory-feed-structurer",
    apiActorId: "thienphucnt~regulatory-feed-structurer",
    storeUrl: "https://apify.com/thienphucnt/regulatory-feed-structurer",
    mcpUrl: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
    healthUrl: "https://thienphucnt--regulatory-feed-structurer.apify.actor/health",
  },
};

export const ShopifyCatalogInputSchema = z.object({
  storeUrls: z.array(z.string().url()).min(1).max(20),
  maxProductsPerStore: z.number().int().min(1).max(500).optional(),
  includeTechStack: z.boolean().optional(),
  includeCollections: z.boolean().optional(),
  requestDelayMs: z.number().int().min(0).max(5000).optional(),
});

export const SaasPricingTargetSchema = z.object({
  domain: z.string().min(1),
  pricingUrl: z.string().url().optional(),
  changelogUrl: z.string().url().optional(),
});

export const SaasPricingInputSchema = z.object({
  targets: z.array(SaasPricingTargetSchema).min(1).max(20),
  snapshotStoreKey: z.string().min(1).optional(),
  computeDiff: z.boolean().optional(),
  maxEntriesPerChangelog: z.number().int().min(1).max(100).optional(),
  requestDelayMs: z.number().int().min(0).max(5000).optional(),
  requestTimeoutMs: z.number().int().min(1000).max(60000).optional(),
});

export const OpenApiDiffInputSchema = z.object({
  specUrl: z.string().url().optional(),
  specContent: z.string().min(1).optional(),
  baselineSpecUrl: z.string().url().optional(),
  baselineSpecContent: z.string().min(1).optional(),
  snapshotKey: z.string().min(1).optional(),
  includeSchemas: z.boolean().optional(),
  maxEndpoints: z.number().int().min(1).max(1000).optional(),
  timeoutMs: z.number().int().min(1000).max(60000).optional(),
});

export const StatusPageSlaInputSchema = z.object({
  statusUrls: z.array(z.string().url()).min(1).max(25),
  snapshotStoreKey: z.string().min(1).optional(),
  includeResolved: z.boolean().optional(),
  maxIncidents: z.number().int().min(1).max(100).optional(),
  computeDiff: z.boolean().optional(),
  requestTimeoutMs: z.number().int().min(1000).max(60000).optional(),
  requestDelayMs: z.number().int().min(0).max(5000).optional(),
});

export const RegulatoryFeedInputSchema = z.object({
  source: z.enum(["auto", "federal_register", "sec_edgar"]).optional(),
  query: z.string().optional(),
  agencies: z.array(z.string()).optional(),
  documentTypes: z.array(z.string()).optional(),
  ciks: z.array(z.string()).optional(),
  forms: z.array(z.string()).optional(),
  secUserAgent: z.string().min(3).optional(),
  maxItems: z.number().int().min(1).max(100).optional(),
  snapshotKey: z.string().min(1).optional(),
  requestTimeoutMs: z.number().int().min(1000).max(60000).optional(),
  secRequestDelayMs: z.number().int().min(100).max(5000).optional(),
  federalRegisterBaseUrl: z.string().url().optional(),
  secBaseUrl: z.string().url().optional(),
});

export type ShopifyCatalogInput = z.infer<typeof ShopifyCatalogInputSchema>;
export type SaasPricingInput = z.infer<typeof SaasPricingInputSchema>;
export type OpenApiDiffInput = z.infer<typeof OpenApiDiffInputSchema>;
export type StatusPageSlaInput = z.infer<typeof StatusPageSlaInputSchema>;
export type RegulatoryFeedInput = z.infer<typeof RegulatoryFeedInputSchema>;

export interface ActorInputMap {
  "shopify-catalog-techstack-mcp": ShopifyCatalogInput;
  "saas-pricing-changelog-monitor": SaasPricingInput;
  "openapi-docs-diff-mcp": OpenApiDiffInput;
  "status-page-sla-monitor": StatusPageSlaInput;
  "regulatory-feed-structurer": RegulatoryFeedInput;
}

export const ACTOR_INPUT_SCHEMAS: {
  [K in ActorSlug]: z.ZodType<ActorInputMap[K]>;
} = {
  "shopify-catalog-techstack-mcp": ShopifyCatalogInputSchema,
  "saas-pricing-changelog-monitor": SaasPricingInputSchema,
  "openapi-docs-diff-mcp": OpenApiDiffInputSchema,
  "status-page-sla-monitor": StatusPageSlaInputSchema,
  "regulatory-feed-structurer": RegulatoryFeedInputSchema,
};

export interface ShopifyCatalogOutput {
  storeUrl: string;
  productCount: number;
  products?: Array<Record<string, unknown>>;
  techStack?: Record<string, unknown>;
  collections?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface SaasPricingOutput {
  domain: string;
  tiers?: Array<Record<string, unknown>>;
  changelog?: Array<Record<string, unknown>>;
  diff?: {
    hasChanged?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface OpenApiDiffOutput {
  title?: string;
  version?: string;
  endpointCount?: number;
  diff?: {
    hasBreakingChanges?: boolean;
    breakingChanges?: Array<Record<string, unknown>>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface StatusPageSlaOutput {
  sourceUrl: string;
  overallStatus?: string;
  components?: Array<Record<string, unknown>>;
  incidents?: Array<Record<string, unknown>>;
  diff?: {
    hasChanged?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface RegulatoryFeedOutput {
  source: string;
  alerts?: Array<Record<string, unknown>>;
  diff?: {
    hasChanged?: boolean;
    newAlerts?: Array<Record<string, unknown>>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ActorOutputMap {
  "shopify-catalog-techstack-mcp": ShopifyCatalogOutput;
  "saas-pricing-changelog-monitor": SaasPricingOutput;
  "openapi-docs-diff-mcp": OpenApiDiffOutput;
  "status-page-sla-monitor": StatusPageSlaOutput;
  "regulatory-feed-structurer": RegulatoryFeedOutput;
}

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface ApifySdkErrorOptions {
  statusCode?: number | null;
  rpcCode?: number | null;
  retryAfterSeconds?: number | null;
  details?: unknown;
}

export class ApifySdkError extends Error {
  readonly statusCode: number | null;
  readonly rpcCode: number | null;
  readonly retryAfterSeconds: number | null;
  readonly details: unknown;

  constructor(message: string, options: ApifySdkErrorOptions = {}) {
    super(message);
    this.name = "ApifySdkError";
    this.statusCode = options.statusCode ?? null;
    this.rpcCode = options.rpcCode ?? null;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
    this.details = options.details ?? null;
  }
}

export interface ApifyMcpSdkOptions {
  token?: string;
  fetchFn?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
  memoryMb?: number;
}

function parseSseOrJson(rawText: string, contentType: string): Record<string, unknown> {
  const text = rawText.trim();
  if (!text) {
    throw new ApifySdkError("Empty response body from MCP server.");
  }
  const isSse =
    contentType.toLowerCase().includes("text/event-stream") ||
    text.startsWith("event:") ||
    text.startsWith("data:");

  if (!isSse) {
    return JSON.parse(text) as Record<string, unknown>;
  }

  const payloads: Array<Record<string, unknown>> = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const dataStr = trimmed.slice("data:".length).trim();
    if (!dataStr || dataStr === "[DONE]") continue;
    payloads.push(JSON.parse(dataStr) as Record<string, unknown>);
  }

  if (payloads.length === 0) {
    throw new ApifySdkError("No JSON data frames found in SSE response.");
  }
  return payloads[payloads.length - 1];
}

export class ApifyMcpSdk {
  private readonly token: string;
  private readonly fetchFn: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly memoryMb: number;

  constructor(options: ApifyMcpSdkOptions = {}) {
    const resolvedToken = (options.token ?? process.env.APIFY_TOKEN ?? "").trim();
    if (!resolvedToken) {
      throw new Error("APIFY_TOKEN is required (pass options.token or set APIFY_TOKEN).");
    }
    this.token = resolvedToken;
    this.fetchFn = options.fetchFn ?? fetch;
    this.baseUrl = (options.baseUrl ?? "https://api.apify.com/v2").replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.memoryMb = options.memoryMb ?? 256;
  }

  private authHeaders(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  async runActor<K extends ActorSlug>(
    slug: K,
    input: ActorInputMap[K],
    options: { memoryMb?: number } = {},
  ): Promise<Array<ActorOutputMap[K]>> {
    const schema = ACTOR_INPUT_SCHEMAS[slug];
    const validated = schema.parse(input);
    const memory = options.memoryMb ?? this.memoryMb;
    const endpoint = ACTOR_ENDPOINTS[slug];
    const url = `${this.baseUrl}/acts/${endpoint.apiActorId}/run-sync-get-dataset-items?memory=${memory}`;

    const res = await this.fetchFn(url, {
      method: "POST",
      headers: this.authHeaders(),
      body: JSON.stringify(validated),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new ApifySdkError(`Apify batch run failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }
    return JSON.parse(rawText) as Array<ActorOutputMap[K]>;
  }

  runShopifyCatalog(input: ShopifyCatalogInput): Promise<ShopifyCatalogOutput[]> {
    return this.runActor("shopify-catalog-techstack-mcp", input);
  }

  runSaasPricing(input: SaasPricingInput): Promise<SaasPricingOutput[]> {
    return this.runActor("saas-pricing-changelog-monitor", input);
  }

  runOpenApiDiff(input: OpenApiDiffInput): Promise<OpenApiDiffOutput[]> {
    return this.runActor("openapi-docs-diff-mcp", input);
  }

  runStatusPageSla(input: StatusPageSlaInput): Promise<StatusPageSlaOutput[]> {
    return this.runActor("status-page-sla-monitor", input);
  }

  runRegulatoryFeed(input: RegulatoryFeedInput): Promise<RegulatoryFeedOutput[]> {
    return this.runActor("regulatory-feed-structurer", input);
  }

  async checkHealth(slug: ActorSlug): Promise<Record<string, unknown>> {
    const url = ACTOR_ENDPOINTS[slug].healthUrl;
    const res = await this.fetchFn(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const rawText = await res.text();
    if (!res.ok) {
      throw new ApifySdkError(`Health check failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }
    return JSON.parse(rawText) as Record<string, unknown>;
  }

  private async rpc(
    slug: ActorSlug,
    method: string,
    params: Record<string, unknown>,
    id: number,
  ): Promise<Record<string, unknown>> {
    const url = ACTOR_ENDPOINTS[slug].mcpUrl;
    const res = await this.fetchFn(url, {
      method: "POST",
      headers: this.authHeaders({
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
      throw new ApifySdkError(`MCP request failed (${res.status}): ${rawText}`, {
        statusCode: res.status,
        details: rawText,
      });
    }

    const parsed = parseSseOrJson(rawText, res.headers.get("content-type") ?? "");
    const rpcErr = parsed.error as
      | { code?: number; message?: string; data?: { retryAfterSeconds?: number } }
      | undefined;

    if (rpcErr) {
      throw new ApifySdkError(
        `MCP JSON-RPC error (${rpcErr.code ?? "unknown"}): ${rpcErr.message ?? "Unknown error"}`,
        {
          statusCode: res.status,
          rpcCode: rpcErr.code ?? null,
          retryAfterSeconds: rpcErr.data?.retryAfterSeconds ?? null,
          details: rpcErr.data ?? rpcErr,
        },
      );
    }

    return (parsed.result ?? {}) as Record<string, unknown>;
  }

  async listTools(slug: ActorSlug): Promise<McpToolDefinition[]> {
    const result = await this.rpc(slug, "tools/list", {}, 1);
    return (result.tools as McpToolDefinition[] | undefined) ?? [];
  }

  async callTool<T = Record<string, unknown>>(
    slug: ActorSlug,
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<T> {
    if (!toolName.trim()) {
      throw new Error("toolName is required.");
    }
    const result = await this.rpc(slug, "tools/call", { name: toolName, arguments: args }, 2);
    return result as T;
  }
}
