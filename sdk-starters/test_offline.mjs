import assert from "node:assert/strict";
import {
  ACTOR_SLUGS,
  ApifyMcpClient,
  ApifyMcpError,
  getBatchUrl,
  getHealthUrl,
  getMcpUrl,
  parseSseOrJson,
} from "./apify-mcp-client.mjs";

function makeMockResponse(body, { status = 200, contentType = "application/json" } = {}) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return name.toLowerCase() === "content-type" ? contentType : null;
      },
    },
    async text() {
      return text;
    },
  };
}

// 1. Missing token is rejected clearly
assert.throws(
  () => new ApifyMcpClient({ token: "" }),
  /APIFY_TOKEN is required/,
);

// 2. All 5 Actors build expected batch URLs and send Authorization: Bearer
for (const slug of ACTOR_SLUGS) {
  let capturedUrl = "";
  let capturedInit = null;
  const client = new ApifyMcpClient({
    token: "test-token-123",
    fetchFn: async (url, init) => {
      capturedUrl = url;
      capturedInit = init;
      return makeMockResponse([{ ok: true, actor: slug }]);
    },
  });

  const items = await client.runActor(slug);
  assert.equal(items.length, 1);
  assert.equal(items[0].actor, slug);
  assert.equal(capturedUrl, getBatchUrl(slug));
  assert.ok(!capturedUrl.includes("token="), "Token must not be placed in query string");
  assert.equal(capturedInit.method, "POST");
  assert.equal(capturedInit.headers.Authorization, "Bearer test-token-123");
}

// 3. MCP tools/list over JSON
{
  let capturedUrl = "";
  const client = new ApifyMcpClient({
    token: "test-token-123",
    fetchFn: async (url) => {
      capturedUrl = url;
      return makeMockResponse({
        jsonrpc: "2.0",
        id: 1,
        result: {
          tools: [{ name: "check_status_page", description: "Check vendor status" }],
        },
      });
    },
  });

  const tools = await client.listTools("status-page-sla-monitor");
  assert.equal(capturedUrl, getMcpUrl("status-page-sla-monitor"));
  assert.equal(tools.length, 1);
  assert.equal(tools[0].name, "check_status_page");
}

// 4. MCP tools/call over text/event-stream SSE
{
  const sseBody = [
    "event: message",
    'data: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"{\\"status\\":\\"operational\\"}"}]}}',
    "",
  ].join("\n");

  const client = new ApifyMcpClient({
    token: "test-token-123",
    fetchFn: async () =>
      makeMockResponse(sseBody, { contentType: "text/event-stream" }),
  });

  const result = await client.callTool("status-page-sla-monitor", "check_status_page", {
    url: "https://www.githubstatus.com/api/v2/summary.json",
  });
  assert.equal(result.content[0].type, "text");
}

// 5. JSON-RPC -32029 rate-limit error surfaces cleanly
{
  const client = new ApifyMcpClient({
    token: "test-token-123",
    fetchFn: async () =>
      makeMockResponse({
        jsonrpc: "2.0",
        id: 2,
        error: {
          code: -32029,
          message: "Rate limit exceeded",
          data: { retryAfterSeconds: 42 },
        },
      }),
  });

  await assert.rejects(
    () => client.callTool("openapi-docs-diff-mcp", "summarize_openapi_spec", {}),
    (err) => {
      assert.ok(err instanceof ApifyMcpError);
      assert.equal(err.rpcCode, -32029);
      assert.equal(err.details.retryAfterSeconds, 42);
      return true;
    },
  );
}

// 6. Health endpoint check
{
  let capturedUrl = "";
  const client = new ApifyMcpClient({
    token: "test-token-123",
    fetchFn: async (url) => {
      capturedUrl = url;
      return makeMockResponse({ status: "ok", mode: "standby" });
    },
  });

  const health = await client.checkHealth("regulatory-feed-structurer");
  assert.equal(capturedUrl, getHealthUrl("regulatory-feed-structurer"));
  assert.equal(health.status, "ok");
}

// 7. parseSseOrJson direct check
assert.deepEqual(parseSseOrJson('{"ok":true}', "application/json"), { ok: true });

console.log("SDK_STARTERS_OFFLINE_OK", ACTOR_SLUGS.length);
