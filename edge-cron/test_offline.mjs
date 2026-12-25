import assert from "node:assert/strict";
import worker, {
  ACTORS,
  buildRunUrl,
  formatAlertPayload,
  hasRelevantChanges,
  resolveModeForCron,
  runMonitorCheck,
} from "./worker.mjs";

let passed = 0;

// 1. URL builder pins memory=256 and never embeds token in query string
{
  const url = buildRunUrl(ACTORS.pricing);
  assert.ok(url.includes("memory=256"), "Expected memory=256");
  assert.ok(!url.includes("token="), "Token must not be in query string");
  passed += 1;
}

// 2. Missing APIFY_TOKEN fails fast without calling fetch
{
  let called = false;
  await assert.rejects(
    () =>
      runMonitorCheck({
        mode: "status",
        env: {},
        fetchImpl: async () => {
          called = true;
          return new Response("[]", { status: 200 });
        },
      }),
    /Missing APIFY_TOKEN/,
  );
  assert.equal(called, false);
  passed += 1;
}

// 3. Pricing monitor sends Bearer auth + targets and posts Slack alert when diff.hasChanged is true
{
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    if (url.includes("api.apify.com")) {
      return new Response(
        JSON.stringify([
          {
            domain: "linear.app",
            diff: { hasChanged: true, summary: "Pro plan updated to $10/seat" },
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response("ok", { status: 200 });
  };

  const res = await runMonitorCheck({
    mode: "pricing",
    env: {
      APIFY_TOKEN: "test_token_value",
      ALERT_WEBHOOK_URL: "https://hooks.example.com/services/T000/B000/XXXX",
      WEBHOOK_TYPE: "slack",
    },
    fetchImpl: mockFetch,
  });

  assert.equal(res.changed, true);
  assert.equal(res.notified, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.headers.Authorization, "Bearer test_token_value");
  const apifyBody = JSON.parse(calls[0].init.body);
  assert.ok(Array.isArray(apifyBody.targets));
  assert.equal(apifyBody.computeDiff, true);
  const hookBody = JSON.parse(calls[1].init.body);
  assert.ok(hookBody.text.includes("linear.app"));
  passed += 1;
}

// 4. Status monitor skips webhook when status is operational and no diff
{
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(
      JSON.stringify([
        {
          sourceUrl: "https://www.githubstatus.com/api/v2/summary.json",
          status: "operational",
          incidents: [],
          diff: { hasChanged: false },
        },
      ]),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const res = await runMonitorCheck({
    mode: "status",
    env: {
      APIFY_TOKEN: "test_token_value",
      ALERT_WEBHOOK_URL: "https://discord.com/api/webhooks/000/xxx",
      WEBHOOK_TYPE: "discord",
    },
    fetchImpl: mockFetch,
  });

  assert.equal(res.changed, false);
  assert.equal(res.notified, false);
  assert.equal(calls.length, 1);
  passed += 1;
}

// 5. Discord formatter uses { content } and cron router maps schedules
{
  const payload = formatAlertPayload(
    "status",
    [{ sourceUrl: "https://www.githubstatus.com/api/v2/summary.json", status: "major_outage", incidents: [{}] }],
    "discord",
  );
  assert.ok(typeof payload.content === "string" && payload.content.includes("major_outage"));
  assert.equal(resolveModeForCron("0 9 * * *"), "pricing");
  assert.equal(resolveModeForCron("*/15 * * * *"), "status");
  assert.equal(hasRelevantChanges("pricing", []), false);
  passed += 1;
}

// 6. Worker fetch /health returns 200 without leaking secrets
{
  const res = await worker.fetch(new Request("https://worker.example.com/health"), {
    APIFY_TOKEN: "should_not_appear",
    MEMORY_MB: "256",
  });
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(!text.includes("should_not_appear"));
  const body = JSON.parse(text);
  assert.equal(body.ok, true);
  assert.equal(body.memoryMb, 256);
  passed += 1;
}

console.log(`EDGE_CRON_OFFLINE_OK ${passed}`);
