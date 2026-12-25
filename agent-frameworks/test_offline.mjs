import assert from "node:assert/strict";
import {
  ACTOR_SLUGS,
  LangChainMcpAdapter,
  McpRateLimitError,
  RunawayCallGuard,
  getMcpUrl,
  parseSseOrJson,
  runReActToolLoop,
} from "./langchain_mcp_adapter.mjs";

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

// 1. Missing APIFY_TOKEN is rejected clearly
assert.throws(
  () => new LangChainMcpAdapter({ token: "" }),
  /APIFY_TOKEN is required/,
);

// 2. All 5 Actors build expected /mcp URL and send Authorization: Bearer
for (const slug of ACTOR_SLUGS) {
  let capturedUrl = "";
  let capturedInit = null;
  const adapter = new LangChainMcpAdapter({
    token: "test-token-123",
    fetchFn: async (url, init) => {
      capturedUrl = url;
      capturedInit = init;
      return makeMockResponse({
        jsonrpc: "2.0",
        id: 1,
        result: { tools: [{ name: "sample_tool", description: "Sample", inputSchema: {} }] },
      });
    },
  });

  const tools = await adapter.listTools(slug);
  assert.equal(tools.length, 1);
  assert.equal(capturedUrl, getMcpUrl(slug));
  assert.ok(!capturedUrl.includes("token="), "Token must not be placed in query string");
  assert.equal(capturedInit.method, "POST");
  assert.equal(capturedInit.headers.Authorization, "Bearer test-token-123");
}

// 3. Build LangChain tool specs and run a 2-step ReAct loop over SSE
{
  const adapter = new LangChainMcpAdapter({
    token: "test-token-123",
    fetchFn: async (_url, init) => {
      const body = JSON.parse(init.body);
      if (body.method === "tools/list") {
        return makeMockResponse({
          jsonrpc: "2.0",
          id: body.id,
          result: {
            tools: [
              {
                name: "check_status_page",
                description: "Check vendor status",
                inputSchema: { type: "object", properties: { url: { type: "string" } } },
              },
            ],
          },
        });
      }
      const sseBody = [
        "event: message",
        `data: {"jsonrpc":"2.0","id":${body.id},"result":{"content":[{"type":"text","text":"{\\"status\\":\\"operational\\"}"}]}}`,
        "",
      ].join("\n");
      return makeMockResponse(sseBody, { contentType: "text/event-stream" });
    },
  });

  const specs = await adapter.buildLangChainToolSpecs(["status-page-sla-monitor"]);
  assert.equal(specs.length, 1);
  assert.equal(specs[0].name, "status_page_sla_monitor__check_status_page");

  let turn = 0;
  const result = await runReActToolLoop({
    prompt: "Is GitHub operational?",
    toolSpecs: specs,
    llmStepFn: async (messages) => {
      turn += 1;
      if (turn === 1) {
        return {
          toolCall: {
            name: "status_page_sla_monitor__check_status_page",
            arguments: { url: "https://www.githubstatus.com/api/v2/summary.json" },
          },
        };
      }
      const lastToolMsg = messages[messages.length - 1];
      assert.ok(lastToolMsg.content.includes("operational"));
      return { content: "GitHub is operational." };
    },
  });

  assert.equal(result.finalAnswer, "GitHub is operational.");
  assert.equal(result.steps, 2);
}

// 4. Client-side RunawayCallGuard enforces 10/min and 50/session before network calls
{
  let now = 1_000_000;
  const guard = new RunawayCallGuard({
    maxPerMinute: 10,
    maxPerSession: 50,
    nowFn: () => now,
  });

  for (let i = 0; i < 10; i += 1) {
    guard.checkAndRecord();
  }
  assert.throws(
    () => guard.checkAndRecord(),
    (err) => err instanceof McpRateLimitError && err.retryAfterSeconds >= 1,
  );

  // Advance past 60s window until 50/session cap is hit
  for (let batch = 0; batch < 4; batch += 1) {
    now += 61_000;
    for (let i = 0; i < 10; i += 1) {
      guard.checkAndRecord();
    }
  }
  now += 61_000;
  assert.throws(
    () => guard.checkAndRecord(),
    (err) => err instanceof McpRateLimitError && err.sessionLimitReached === true,
  );
}

// 5. Server-side JSON-RPC -32029 surfaces cleanly as McpRateLimitError
{
  const adapter = new LangChainMcpAdapter({
    token: "test-token-123",
    fetchFn: async () =>
      makeMockResponse({
        jsonrpc: "2.0",
        id: 2,
        error: {
          code: -32029,
          message: "Rate limit exceeded",
          data: { retryAfterSeconds: 25, sessionLimitReached: false },
        },
      }),
  });

  await assert.rejects(
    () => adapter.callTool("openapi-docs-diff-mcp", "summarize_openapi_spec", {}),
    (err) => err instanceof McpRateLimitError && err.retryAfterSeconds === 25,
  );
}

// 6. parseSseOrJson direct check
assert.deepEqual(parseSseOrJson('{"ok":true}', "application/json"), { ok: true });

console.log("AGENT_FRAMEWORKS_OFFLINE_OK", ACTOR_SLUGS.length);
