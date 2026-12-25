import http from "node:http";
import { pathToFileURL } from "node:url";

export const STANDBY_HEALTH_URLS = {
  "status-page-sla-monitor":
    "https://thienphucnt--status-page-sla-monitor.apify.actor/health",
  "saas-pricing-changelog-monitor":
    "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/health",
  "regulatory-feed-structurer":
    "https://thienphucnt--regulatory-feed-structurer.apify.actor/health",
};

export const BATCH_RUN_URLS = {
  "status-page-sla-monitor":
    "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256&timeout=60",
  "saas-pricing-changelog-monitor":
    "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256&timeout=60",
  "regulatory-feed-structurer":
    "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256&timeout=60",
};

function escapeLabelValue(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n");
}

function formatLabels(labels) {
  const entries = Object.entries(labels || {});
  if (entries.length === 0) return "";
  const parts = entries.map(
    ([k, v]) => `${k}="${escapeLabelValue(v)}"`,
  );
  return `{${parts.join(",")}}`;
}

function indicatorToUpScore(indicator) {
  switch (String(indicator || "").toLowerCase()) {
    case "none":
      return 1;
    case "minor":
    case "maintenance":
      return 0.5;
    case "major":
    case "critical":
      return 0;
    default:
      return 0;
  }
}

export function buildDefaultConfig(env = process.env) {
  const statusUrls = (env.STATUS_URLS || "https://www.githubstatus.com")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const saasDomains = (env.SAAS_DOMAINS || "linear.app")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const secCiks = (env.SEC_CIKS || "0000320193")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const pollIntervalSeconds = Number(env.POLL_INTERVAL_SECONDS || 900);
  const port = Number(env.PORT || 9464);

  return {
    token: env.APIFY_TOKEN || "",
    port: Number.isFinite(port) && port > 0 ? port : 9464,
    pollIntervalMs:
      (Number.isFinite(pollIntervalSeconds) && pollIntervalSeconds >= 30
        ? pollIntervalSeconds
        : 900) * 1000,
    enableBatchPoll: env.ENABLE_BATCH_POLL !== "false",
    statusUrls,
    saasDomains,
    secCiks,
  };
}

async function fetchJsonWithBearer(url, token, options = {}, fetchFn = fetch) {
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const startedAt = Date.now();
  const res = await fetchFn(url, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(options.timeoutMs || 65000),
  });
  const latencyMs = Date.now() - startedAt;

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  const data = await res.json();
  return { data, latencyMs };
}

export async function collectSnapshot(config, fetchFn = fetch) {
  const errors = {
    "status-page-sla-monitor": 0,
    "saas-pricing-changelog-monitor": 0,
    "regulatory-feed-structurer": 0,
  };

  const standby = {};
  for (const [slug, healthUrl] of Object.entries(STANDBY_HEALTH_URLS)) {
    try {
      const { data, latencyMs } = await fetchJsonWithBearer(
        healthUrl,
        config.token,
        { method: "GET", timeoutMs: 10000 },
        fetchFn,
      );
      standby[slug] = {
        up: data && data.ok !== false ? 1 : 0,
        latencyMs,
      };
    } catch {
      standby[slug] = { up: 0, latencyMs: 0 };
      errors[slug] += 1;
    }
  }

  let statusItems = [];
  let saasItems = [];
  let regulatoryItems = [];

  if (config.enableBatchPoll && config.token) {
    try {
      const { data } = await fetchJsonWithBearer(
        BATCH_RUN_URLS["status-page-sla-monitor"],
        config.token,
        {
          method: "POST",
          body: { statusUrls: config.statusUrls, maxIncidents: 10 },
        },
        fetchFn,
      );
      if (Array.isArray(data)) statusItems = data;
    } catch {
      errors["status-page-sla-monitor"] += 1;
    }

    try {
      const { data } = await fetchJsonWithBearer(
        BATCH_RUN_URLS["saas-pricing-changelog-monitor"],
        config.token,
        {
          method: "POST",
          body: {
            targets: config.saasDomains.map((domain) => ({ domain })),
            computeDiff: true,
          },
        },
        fetchFn,
      );
      if (Array.isArray(data)) saasItems = data;
    } catch {
      errors["saas-pricing-changelog-monitor"] += 1;
    }

    try {
      const { data } = await fetchJsonWithBearer(
        BATCH_RUN_URLS["regulatory-feed-structurer"],
        config.token,
        {
          method: "POST",
          body: {
            source: "auto",
            ciks: config.secCiks,
            maxItems: 10,
          },
        },
        fetchFn,
      );
      if (Array.isArray(data)) regulatoryItems = data;
    } catch {
      errors["regulatory-feed-structurer"] += 1;
    }
  }

  return {
    collectedAtEpochSec: Math.floor(Date.now() / 1000),
    standby,
    statusItems,
    saasItems,
    regulatoryItems,
    errors,
  };
}

export function formatPrometheusMetrics(snapshot) {
  const lines = [];

  const pushMetricHeader = (name, type, help) => {
    lines.push(`# HELP ${name} ${help}`);
    lines.push(`# TYPE ${name} ${type}`);
  };

  pushMetricHeader(
    "apify_mcp_standby_up",
    "gauge",
    "1 if the Standby MCP /health endpoint responded OK, 0 otherwise.",
  );
  for (const [actor, info] of Object.entries(snapshot.standby || {})) {
    lines.push(`apify_mcp_standby_up${formatLabels({ actor })} ${info.up ? 1 : 0}`);
  }

  pushMetricHeader(
    "apify_mcp_standby_latency_ms",
    "gauge",
    "Latency in milliseconds for the Standby MCP /health check.",
  );
  for (const [actor, info] of Object.entries(snapshot.standby || {})) {
    lines.push(
      `apify_mcp_standby_latency_ms${formatLabels({ actor })} ${Number(info.latencyMs || 0)}`,
    );
  }

  pushMetricHeader(
    "apify_vendor_status_up",
    "gauge",
    "Vendor status score (1=operational, 0.5=minor/maintenance, 0=major/critical).",
  );
  pushMetricHeader(
    "apify_vendor_active_incidents",
    "gauge",
    "Active incidents reported by status-page-sla-monitor.",
  );
  pushMetricHeader(
    "apify_vendor_mttr_minutes",
    "gauge",
    "Mean time to resolution in minutes for resolved incidents.",
  );
  pushMetricHeader(
    "apify_vendor_components_total",
    "gauge",
    "Count of vendor status components grouped by normalized status.",
  );
  pushMetricHeader(
    "apify_vendor_status_changed",
    "gauge",
    "1 if status-page-sla-monitor detected a diff since the previous snapshot.",
  );

  for (const item of snapshot.statusItems || []) {
    const vendor = item.pageName || item.sourceUrl || "unknown";
    const url = item.sourceUrl || "";
    lines.push(
      `apify_vendor_status_up${formatLabels({ vendor, url })} ${indicatorToUpScore(item.overallIndicator)}`,
    );
    const activeIncidents = item.slaMetrics?.activeIncidents ?? 0;
    lines.push(
      `apify_vendor_active_incidents${formatLabels({ vendor })} ${Number(activeIncidents)}`,
    );
    if (
      item.slaMetrics?.mttrMinutes !== null &&
      item.slaMetrics?.mttrMinutes !== undefined
    ) {
      lines.push(
        `apify_vendor_mttr_minutes${formatLabels({ vendor })} ${Number(item.slaMetrics.mttrMinutes)}`,
      );
    }
    const statusCounts = {};
    for (const comp of item.components || []) {
      const st = comp.status || "unknown";
      statusCounts[st] = (statusCounts[st] || 0) + 1;
    }
    for (const [status, count] of Object.entries(statusCounts)) {
      lines.push(
        `apify_vendor_components_total${formatLabels({ vendor, status })} ${count}`,
      );
    }
    lines.push(
      `apify_vendor_status_changed${formatLabels({ vendor })} ${item.diff?.hasChanges ? 1 : 0}`,
    );
  }

  pushMetricHeader(
    "apify_saas_pricing_changed",
    "gauge",
    "1 if saas-pricing-changelog-monitor detected pricing or changelog changes.",
  );
  pushMetricHeader(
    "apify_saas_pricing_tiers_total",
    "gauge",
    "Number of extracted public pricing tiers for the SaaS domain.",
  );
  pushMetricHeader(
    "apify_saas_price_changes_total",
    "gauge",
    "Number of detected price field changes in the latest diff.",
  );
  pushMetricHeader(
    "apify_saas_changelog_entries_total",
    "gauge",
    "Number of extracted changelog entries for the SaaS domain.",
  );

  for (const item of snapshot.saasItems || []) {
    const domain = item.domain || "unknown";
    lines.push(
      `apify_saas_pricing_changed${formatLabels({ domain })} ${item.diff?.hasChanged ? 1 : 0}`,
    );
    lines.push(
      `apify_saas_pricing_tiers_total${formatLabels({ domain })} ${(item.pricingTiers || []).length}`,
    );
    lines.push(
      `apify_saas_price_changes_total${formatLabels({ domain })} ${(item.diff?.priceChanges || []).length}`,
    );
    lines.push(
      `apify_saas_changelog_entries_total${formatLabels({ domain })} ${(item.changelogEntries || []).length}`,
    );
  }

  pushMetricHeader(
    "apify_regulatory_alerts_total",
    "gauge",
    "Total regulatory alerts returned per source and target.",
  );
  pushMetricHeader(
    "apify_regulatory_new_alerts_total",
    "gauge",
    "New regulatory alerts detected since the previous snapshot.",
  );

  for (const item of snapshot.regulatoryItems || []) {
    const source = item.source || "unknown";
    const target = item.target || "default";
    lines.push(
      `apify_regulatory_alerts_total${formatLabels({ source, target })} ${Number(item.alertCount ?? (item.alerts || []).length)}`,
    );
    lines.push(
      `apify_regulatory_new_alerts_total${formatLabels({ source, target })} ${(item.diff?.newAlerts || []).length}`,
    );
  }

  pushMetricHeader(
    "apify_exporter_scrape_errors_total",
    "gauge",
    "Number of errors during the latest exporter refresh cycle per Actor.",
  );
  for (const [actor, count] of Object.entries(snapshot.errors || {})) {
    lines.push(`apify_exporter_scrape_errors_total${formatLabels({ actor })} ${Number(count)}`);
  }

  pushMetricHeader(
    "apify_exporter_last_scrape_timestamp_seconds",
    "gauge",
    "Unix timestamp in seconds when the exporter last refreshed its snapshot.",
  );
  lines.push(
    `apify_exporter_last_scrape_timestamp_seconds ${Number(snapshot.collectedAtEpochSec || 0)}`,
  );

  return `${lines.join("\n")}\n`;
}

export function createExporterServer(options = {}) {
  const config = options.config || buildDefaultConfig();
  const fetchFn = options.fetchFn || fetch;

  let cachedSnapshot = null;
  let lastFetchMs = 0;
  let inFlight = null;

  async function getSnapshot() {
    const now = Date.now();
    if (cachedSnapshot && now - lastFetchMs < config.pollIntervalMs) {
      return cachedSnapshot;
    }
    if (!inFlight) {
      inFlight = collectSnapshot(config, fetchFn)
        .then((snap) => {
          cachedSnapshot = snap;
          lastFetchMs = Date.now();
          return snap;
        })
        .finally(() => {
          inFlight = null;
        });
    }
    return inFlight;
  }

  const server = http.createServer(async (req, res) => {
    const reqPath = (req.url || "/").split("?")[0];

    if (reqPath === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          cachedAt: cachedSnapshot ? cachedSnapshot.collectedAtEpochSec : null,
          pollIntervalSeconds: Math.round(config.pollIntervalMs / 1000),
          batchPollEnabled: Boolean(config.enableBatchPoll && config.token),
        }),
      );
      return;
    }

    if (reqPath === "/metrics") {
      try {
        const snapshot = await getSnapshot();
        const body = formatPrometheusMetrics(snapshot);
        res.writeHead(200, {
          "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
        });
        res.end(body);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`# ERROR: ${err instanceof Error ? err.message : String(err)}\n`);
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found. Try /metrics or /healthz\n");
  });

  return { server, getSnapshot, config };
}

async function main() {
  const config = buildDefaultConfig();
  if (process.argv.includes("--once")) {
    const snap = await collectSnapshot(config);
    process.stdout.write(formatPrometheusMetrics(snap));
    return;
  }

  const { server } = createExporterServer({ config });
  server.listen(config.port, "0.0.0.0", () => {
    console.log(
      `apify-mcp-prometheus-exporter listening on http://0.0.0.0:${config.port}/metrics (poll=${Math.round(config.pollIntervalMs / 1000)}s)`,
    );
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
