import { pathToFileURL } from "node:url";

export const ACTOR_SLUGS = [
  "shopify-catalog-techstack-mcp",
  "saas-pricing-changelog-monitor",
  "openapi-docs-diff-mcp",
  "status-page-sla-monitor",
  "regulatory-feed-structurer",
];

export function getMcpUrl(actorSlug) {
  if (!actorSlug || typeof actorSlug !== "string") {
    throw new Error("actorSlug is required.");
  }
  const bare = actorSlug.includes("~") ? actorSlug.split("~").pop() : actorSlug;
  return `https://thienphucnt--${bare}.apify.actor/mcp`;
}

export class McpRateLimitError extends Error {
  constructor(message, { retryAfterSeconds = null, sessionLimitReached = false } = {}) {
    super(message);
    this.name = "McpRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
    this.sessionLimitReached = sessionLimitReached;
  }
}

export class RunawayCallGuard {
  constructor({ maxPerMinute = 10, maxPerSession = 50, nowFn = () => Date.now() } = {}) {
    this.maxPerMinute = maxPerMinute;
    this.maxPerSession = maxPerSession;
    this.nowFn = nowFn;
    this.timestamps = [];
    this.sessionCalls = 0;
  }

  checkAndRecord() {
    const now = this.nowFn();
    if (this.maxPerSession > 0 && this.sessionCalls >= this.maxPerSession) {
      throw new McpRateLimitError(
        `Session tool-call cap reached (${this.maxPerSession}/session).`,
        { sessionLimitReached: true },
      );
    }

    if (this.maxPerMinute > 0) {
      const cutoff = now - 60_000;
      while (this.timestamps.length > 0 && this.timestamps[0] <= cutoff) {
        this.timestamps.shift();
      }
      if (this.timestamps.length >= this.maxPerMinute) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((60_000 - (now - this.timestamps[0])) / 1000),
        );
        throw new McpRateLimitError(
          `Per-minute tool-call cap reached (${this.maxPerMinute}/min). Retry in ${retryAfterSeconds}s.`,
          { retryAfterSeconds },
        );
      }
      this.timestamps.push(now);
    }

    this.sessionCalls += 1;
  }
}

export function parseSseOrJson(rawText, contentType = "") {
  const text = (rawText ?? "").trim();
  if (!text) {
    throw new Error("Empty response body from MCP endpoint.");
  }

  const isSse =
    contentType.toLowerCase().includes("text/event-stream") ||
    text.startsWith("event:") ||
    text.startsWith("data:");

  if (!isSse) {
    return JSON.parse(text);
  }

  const frames = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const payload = trimmed.slice("data:".length).trim();
    if (!payload || payload === "[DONE]") continue;
    frames.push(JSON.parse(payload));
  }

  if (frames.length === 0) {
    throw new Error("No JSON data frames found in SSE response.");
  }
  return frames[frames.length - 1];
}

export class LangChainMcpAdapter {
  constructor({
    token = process.env.APIFY_TOKEN,
    fetchFn = fetch,
    guard = new RunawayCallGuard(),
    timeoutMs = 30_000,
  } = {}) {
    if (!token || typeof token !== "string" || !token.trim()) {
      throw new Error("APIFY_TOKEN is required (pass token or set APIFY_TOKEN env var).");
    }
    this.token = token.trim();
    this.fetchFn = fetchFn;
    this.guard = guard;
    this.timeoutMs = timeoutMs;
  }

  async _rpc(actorSlug, method, params, id) {
    const res = await this.fetchFn(getMcpUrl(actorSlug), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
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
      throw new Error(`MCP HTTP ${res.status} from ${actorSlug}: ${rawText}`);
    }

    const contentType = res.headers?.get?.("content-type") ?? "";
    const parsed = parseSseOrJson(rawText, contentType);
    if (parsed.error) {
      if (parsed.error.code === -32029) {
        const data = parsed.error.data ?? {};
        throw new McpRateLimitError(
          `Server rate limit (-32029): ${parsed.error.message}`,
          {
            retryAfterSeconds: data.retryAfterSeconds ?? null,
            sessionLimitReached: Boolean(data.sessionLimitReached),
          },
        );
      }
      throw new Error(`MCP JSON-RPC error (${parsed.error.code}): ${parsed.error.message}`);
    }
    return parsed.result ?? {};
  }

  async listTools(actorSlug, { id = 1 } = {}) {
    const result = await this._rpc(actorSlug, "tools/list", {}, id);
    return result.tools ?? [];
  }

  async callTool(actorSlug, toolName, args = {}, { id = 2 } = {}) {
    if (!toolName || typeof toolName !== "string") {
      throw new Error("toolName is required.");
    }
    this.guard.checkAndRecord();
    return this._rpc(
      actorSlug,
      "tools/call",
      { name: toolName, arguments: args ?? {} },
      id,
    );
  }

  async buildLangChainToolSpecs(actorSlugs = ACTOR_SLUGS) {
    const specs = [];
    let reqId = 1;
    for (const slug of actorSlugs) {
      const tools = await this.listTools(slug, { id: reqId++ });
      for (const tool of tools) {
        const qualifiedName = `${slug.replaceAll("-", "_")}__${tool.name}`;
        specs.push({
          name: qualifiedName,
          actorSlug: slug,
          toolName: tool.name,
          description: tool.description ?? "",
          schema: tool.inputSchema ?? { type: "object", properties: {} },
          invoke: async (args = {}) => {
            const res = await this.callTool(slug, tool.name, args, { id: reqId++ });
            const textBlock = res?.content?.find?.((c) => c.type === "text")?.text;
            return textBlock ?? JSON.stringify(res);
          },
        });
      }
    }
    return specs;
  }
}

export async function runReActToolLoop({
  prompt,
  toolSpecs,
  llmStepFn,
  maxSteps = 5,
}) {
  const byName = new Map(toolSpecs.map((t) => [t.name, t]));
  const messages = [{ role: "user", content: prompt }];

  for (let step = 0; step < maxSteps; step += 1) {
    const reply = await llmStepFn(messages, toolSpecs);
    if (!reply?.toolCall) {
      return {
        finalAnswer: reply?.content ?? "",
        steps: step + 1,
        messages,
      };
    }

    const spec = byName.get(reply.toolCall.name);
    if (!spec) {
      throw new Error(`Model requested unknown tool: ${reply.toolCall.name}`);
    }
    const output = await spec.invoke(reply.toolCall.arguments ?? {});
    messages.push({
      role: "assistant",
      toolCall: reply.toolCall,
    });
    messages.push({
      role: "tool",
      name: spec.name,
      content: output,
    });
  }

  throw new Error(`Agent loop exceeded maxSteps (${maxSteps}) without final answer.`);
}

function parseCliArgs(argv) {
  const opts = {
    mode: "list",
    actor: "status-page-sla-monitor",
    tool: "",
    args: "{}",
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--list") opts.mode = "list";
    else if (arg === "--call") opts.mode = "call";
    else if (arg === "--actor" && i + 1 < argv.length) opts.actor = argv[++i];
    else if (arg === "--tool" && i + 1 < argv.length) opts.tool = argv[++i];
    else if (arg === "--args" && i + 1 < argv.length) opts.args = argv[++i];
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: APIFY_TOKEN=... node langchain_mcp_adapter.mjs [--list | --call --actor <slug> --tool <name> --args '<json>']",
    );
    return;
  }

  const adapter = new LangChainMcpAdapter();
  if (opts.mode === "call") {
    const res = await adapter.callTool(opts.actor, opts.tool, JSON.parse(opts.args));
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  const specs = await adapter.buildLangChainToolSpecs([opts.actor]);
  console.log(
    JSON.stringify(
      specs.map(({ name, actorSlug, toolName, description, schema }) => ({
        name,
        actorSlug,
        toolName,
        description,
        schema,
      })),
      null,
      2,
    ),
  );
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
