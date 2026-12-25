import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Allow running zero-dependency offline tests directly on Node 22/24+ even before `npm install`
// by providing a lightweight Zod-compatible validator shim when `zod` is not installed.
const zodShimSource = `
class MiniSchema {
  constructor(fn) {
    this._fn = fn;
  }
  optional() {
    const prev = this._fn;
    return new MiniSchema((v, path) => (v === undefined ? undefined : prev(v, path)));
  }
  min() { return this; }
  max() { return this; }
  int() { return this; }
  url() {
    const prev = this._fn;
    return new MiniSchema((v, path) => {
      const s = prev(v, path);
      new URL(s);
      return s;
    });
  }
  parse(v) {
    return this._fn(v, "input");
  }
}

export const z = {
  string: () => new MiniSchema((v, path) => {
    if (typeof v !== "string") throw new Error(path + " must be a string");
    return v;
  }),
  number: () => new MiniSchema((v, path) => {
    if (typeof v !== "number" || Number.isNaN(v)) throw new Error(path + " must be a number");
    return v;
  }),
  boolean: () => new MiniSchema((v, path) => {
    if (typeof v !== "boolean") throw new Error(path + " must be a boolean");
    return v;
  }),
  enum: (values) => new MiniSchema((v, path) => {
    if (!values.includes(v)) throw new Error(path + " must be one of " + values.join(", "));
    return v;
  }),
  array: (itemSchema) => {
    const schema = new MiniSchema((v, path) => {
      if (!Array.isArray(v)) throw new Error(path + " must be an array");
      if (schema._min !== undefined && v.length < schema._min) {
        throw new Error(path + " must have at least " + schema._min + " items");
      }
      return v.map((item, idx) => itemSchema._fn(item, path + "[" + idx + "]"));
    });
    schema.min = (n) => { schema._min = n; return schema; };
    schema.max = () => schema;
    return schema;
  },
  object: (shape) => new MiniSchema((v, path) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) {
      throw new Error(path + " must be an object");
    }
    const out = {};
    for (const [k, s] of Object.entries(shape)) {
      const parsed = s._fn(v[k], path + "." + k);
      if (parsed !== undefined) out[k] = parsed;
    }
    return out;
  }),
};
`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "zod") {
      try {
        return nextResolve(specifier, context);
      } catch {
        return {
          shortCircuit: true,
          url: "data:text/javascript;base64," + Buffer.from(zodShimSource).toString("base64"),
        };
      }
    }
    return nextResolve(specifier, context);
  },
});

const { ACTOR_SLUGS, ApifyMcpSdk, ApifySdkError } = await import("./src/index.ts");

async function runTests() {
  // 1. Missing token fails fast
  const prevToken = process.env.APIFY_TOKEN;
  delete process.env.APIFY_TOKEN;
  assert.throws(() => new ApifyMcpSdk(), /APIFY_TOKEN is required/);
  if (prevToken !== undefined) process.env.APIFY_TOKEN = prevToken;

  // 2. Zod validation rejects invalid inputs before fetch is called
  let fetchCalled = false;
  const guardedSdk = new ApifyMcpSdk({
    token: "test_token_placeholder",
    fetchFn: async () => {
      fetchCalled = true;
      throw new Error("Should not have called fetch");
    },
  });

  await assert.rejects(() =>
    guardedSdk.runShopifyCatalog({ storeUrls: [] }),
  );
  assert.equal(fetchCalled, false, "Invalid input must fail before network fetch");

  // 3. All 5 Actors batch runs use Authorization: Bearer and memory=256
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) {
      return new Response(JSON.stringify({ ok: true, status: "ready" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url.endsWith("/mcp")) {
      const body = JSON.parse(init.body);
      if (body.method === "tools/list") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: { tools: [{ name: "mock_tool", description: "Mock" }] },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (body.params?.name === "rate_limited") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            error: {
              code: -32029,
              message: "Rate limit exceeded",
              data: { retryAfterSeconds: 42 },
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"ok":true}}\n\n',
        { status: 200, headers: { "content-type": "text/event-stream" } },
      );
    }
    return new Response(JSON.stringify([{ ok: true }]), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const sdk = new ApifyMcpSdk({
    token: "test_token_placeholder",
    fetchFn: mockFetch,
  });

  await sdk.runShopifyCatalog({ storeUrls: ["https://allbirds.com"], maxProductsPerStore: 10 });
  await sdk.runSaasPricing({
    targets: [{ domain: "linear.app", pricingUrl: "https://linear.app/pricing" }],
  });
  await sdk.runOpenApiDiff({ specUrl: "https://petstore3.swagger.io/api/v3/openapi.json" });
  await sdk.runStatusPageSla({ statusUrls: ["https://www.githubstatus.com/api/v2/summary.json"] });
  await sdk.runRegulatoryFeed({ source: "auto", ciks: ["0000320193"], maxItems: 5 });

  assert.equal(calls.length, 5);
  for (let i = 0; i < ACTOR_SLUGS.length; i += 1) {
    assert.ok(calls[i].url.includes(`thienphucnt~${ACTOR_SLUGS[i]}/run-sync-get-dataset-items?memory=256`));
    assert.equal(calls[i].init.headers.Authorization, "Bearer test_token_placeholder");
  }

  // 4. Health, MCP tools/list, SSE tools/call, and -32029 handling
  const health = await sdk.checkHealth("openapi-docs-diff-mcp");
  assert.equal(health.ok, true);

  const tools = await sdk.listTools("openapi-docs-diff-mcp");
  assert.equal(tools[0].name, "mock_tool");

  const sseRes = await sdk.callTool("openapi-docs-diff-mcp", "summarize_openapi_spec", {
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
  });
  assert.equal(sseRes.ok, true);

  await assert.rejects(
    () => sdk.callTool("openapi-docs-diff-mcp", "rate_limited", {}),
    (err) => {
      assert.ok(err instanceof ApifySdkError);
      assert.equal(err.rpcCode, -32029);
      assert.equal(err.retryAfterSeconds, 42);
      return true;
    },
  );

  console.log("TS_SDK_OFFLINE_OK", ACTOR_SLUGS.length);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
