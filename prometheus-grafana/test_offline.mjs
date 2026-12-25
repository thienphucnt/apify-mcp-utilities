import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectSnapshot,
  createExporterServer,
  formatPrometheusMetrics,
} from "./exporter.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createMockFetch() {
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith("/health")) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url.includes("status-page-sla-monitor")) {
      return new Response(
        JSON.stringify([
          {
            pageName: "GitHub Status",
            sourceUrl: "https://www.githubstatus.com",
            overallIndicator: "minor",
            components: [
              { name: "Git Operations", status: "operational" },
              { name: "Actions", status: "degraded_performance" },
            ],
            slaMetrics: {
              totalIncidents: 3,
              activeIncidents: 1,
              resolvedIncidents: 2,
              mttrMinutes: 24.5,
            },
            diff: { hasChanges: true },
          },
        ]),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    if (url.includes("saas-pricing-changelog-monitor")) {
      return new Response(
        JSON.stringify([
          {
            domain: "linear.app",
            pricingTiers: [{ planName: "Free" }, { planName: "Basic" }, { planName: "Plus" }],
            changelogEntries: [{ id: "1", title: "Release" }],
            diff: { hasChanged: true, priceChanges: [{ planName: "Plus" }] },
          },
        ]),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    if (url.includes("regulatory-feed-structurer")) {
      return new Response(
        JSON.stringify([
          {
            source: "sec-edgar",
            target: "0000320193",
            alertCount: 5,
            diff: { hasChanges: true, newAlerts: [{ id: "0001" }, { id: "0002" }] },
          },
        ]),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return new Response("Not Found", { status: 404 });
  };
  return { fetchFn, calls };
}

async function run() {
  const { fetchFn, calls } = createMockFetch();
  const config = {
    token: "test_token_placeholder",
    port: 0,
    pollIntervalMs: 900000,
    enableBatchPoll: true,
    statusUrls: ["https://www.githubstatus.com"],
    saasDomains: ["linear.app"],
    secCiks: ["0000320193"],
  };

  const snap = await collectSnapshot(config, fetchFn);
  assert.equal(calls.length, 6);
  for (const c of calls) {
    assert.equal(c.init.headers.Authorization, "Bearer test_token_placeholder");
    assert.ok(!c.url.includes("token="), "Token must never be in query string");
    if (c.url.includes("run-sync-get-dataset-items")) {
      assert.ok(c.url.includes("memory=256"), "Batch runs must pin memory=256");
    }
  }

  const promText = formatPrometheusMetrics(snap);
  assert.ok(promText.includes('apify_mcp_standby_up{actor="status-page-sla-monitor"} 1'));
  assert.ok(promText.includes('apify_vendor_status_up{vendor="GitHub Status",url="https://www.githubstatus.com"} 0.5'));
  assert.ok(promText.includes('apify_vendor_active_incidents{vendor="GitHub Status"} 1'));
  assert.ok(promText.includes('apify_vendor_mttr_minutes{vendor="GitHub Status"} 24.5'));
  assert.ok(promText.includes('apify_saas_pricing_changed{domain="linear.app"} 1'));
  assert.ok(promText.includes('apify_saas_pricing_tiers_total{domain="linear.app"} 3'));
  assert.ok(promText.includes('apify_regulatory_new_alerts_total{source="sec-edgar",target="0000320193"} 2'));
  assert.ok(promText.includes('apify_exporter_scrape_errors_total{actor="status-page-sla-monitor"} 0'));

  // Verify HTTP server + cache TTL reuse (second /metrics request must not re-fetch)
  const { fetchFn: serverFetch, calls: serverCalls } = createMockFetch();
  const { server } = createExporterServer({ config, fetchFn: serverFetch });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const addr = server.address();
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const r1 = await fetch(`${baseUrl}/metrics`);
    assert.equal(r1.status, 200);
    const body1 = await r1.text();
    assert.ok(body1.includes("apify_vendor_status_up"));
    assert.equal(serverCalls.length, 6);

    const r2 = await fetch(`${baseUrl}/metrics`);
    assert.equal(r2.status, 200);
    assert.equal(serverCalls.length, 6, "Cached snapshot must be reused within pollIntervalMs");

    const hz = await fetch(`${baseUrl}/healthz`);
    assert.equal(hz.status, 200);
    const hzJson = await hz.json();
    assert.equal(hzJson.ok, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  // Verify Grafana dashboard JSON references real exported metric names
  const dash = JSON.parse(
    fs.readFileSync(path.join(__dirname, "grafana-dashboard.json"), "utf8"),
  );
  assert.ok(Array.isArray(dash.panels) && dash.panels.length >= 6);
  const exprs = dash.panels.flatMap((p) => p.targets.map((t) => t.expr));
  for (const expr of exprs) {
    assert.ok(
      promText.includes(expr),
      `Grafana panel expr "${expr}" must match exported Prometheus metrics`,
    );
  }

  console.log("PROMETHEUS_GRAFANA_OFFLINE_OK", dash.panels.length);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
