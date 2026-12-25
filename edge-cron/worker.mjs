const APIFY_V2_ACTS_URL = "https://api.apify.com/v2/acts";

export const ACTORS = {
  pricing: "thienphucnt~saas-pricing-changelog-monitor",
  status: "thienphucnt~status-page-sla-monitor",
};

const DEFAULT_SAAS_TARGETS = [
  {
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
  },
];

const DEFAULT_STATUS_URLS = [
  "https://www.githubstatus.com/api/v2/summary.json",
];

export function parseJsonEnv(raw, fallback) {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function buildRunUrl(actorSlug, memoryMb = 256, timeoutSec = 60) {
  const mem = Number.isFinite(Number(memoryMb)) && Number(memoryMb) > 0 ? Number(memoryMb) : 256;
  const timeout = Number.isFinite(Number(timeoutSec)) && Number(timeoutSec) > 0 ? Number(timeoutSec) : 60;
  return `${APIFY_V2_ACTS_URL}/${actorSlug}/run-sync-get-dataset-items?memory=${mem}&timeout=${timeout}`;
}

export function hasRelevantChanges(mode, items) {
  if (!Array.isArray(items) || items.length === 0) {
    return false;
  }
  if (mode === "pricing") {
    return items.some((item) => Boolean(item?.diff?.hasChanged || item?.hasChanged));
  }
  return items.some((item) => {
    const degraded = item?.status && String(item.status).toLowerCase() !== "operational";
    const hasDiff = Boolean(item?.diff?.hasChanged || item?.hasChanged);
    const hasIncidents = Array.isArray(item?.incidents) && item.incidents.length > 0;
    return Boolean(degraded || hasDiff || hasIncidents);
  });
}

export function formatAlertPayload(mode, items, webhookType = "slack") {
  const lines = [];
  if (mode === "pricing") {
    lines.push("[Apify MCP Edge Cron] SaaS pricing/changelog changes detected:");
    for (const item of items) {
      if (!item?.diff?.hasChanged && !item?.hasChanged) {
        continue;
      }
      const domain = item.domain || item.url || "unknown-target";
      const summary = item.diff?.summary || "Pricing or changelog updated";
      lines.push(`- ${domain}: ${summary}`);
    }
  } else {
    lines.push("[Apify MCP Edge Cron] Vendor status / SLA alert:");
    for (const item of items) {
      const source = item.sourceUrl || item.name || "unknown-status-page";
      const status = item.status || "unknown";
      const incidentCount = Array.isArray(item.incidents) ? item.incidents.length : 0;
      lines.push(`- ${source}: status=${status}, activeIncidents=${incidentCount}`);
    }
  }

  const message = lines.join("\n");
  if (String(webhookType).toLowerCase() === "discord") {
    return { content: message };
  }
  return { text: message };
}

export async function runMonitorCheck({
  mode,
  env,
  fetchImpl = globalThis.fetch,
}) {
  const token = env?.APIFY_TOKEN;
  if (!token) {
    throw new Error("Missing APIFY_TOKEN environment secret");
  }

  const isPricing = mode === "pricing";
  const actorSlug = isPricing ? ACTORS.pricing : ACTORS.status;
  const memoryMb = env?.MEMORY_MB ? Number(env.MEMORY_MB) : 256;
  const url = buildRunUrl(actorSlug, memoryMb, 60);

  const actorInput = isPricing
    ? {
        targets: parseJsonEnv(env?.SAAS_TARGETS_JSON, DEFAULT_SAAS_TARGETS),
        computeDiff: true,
      }
    : {
        statusUrls: parseJsonEnv(env?.STATUS_URLS_JSON, DEFAULT_STATUS_URLS),
        computeDiff: true,
      };

  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(actorInput),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new Error(`Apify run failed (${res.status}): ${bodyText.slice(0, 240)}`);
  }

  const items = await res.json();
  const changed = hasRelevantChanges(mode, items);
  let notified = false;

  if (changed && env?.ALERT_WEBHOOK_URL) {
    const payload = formatAlertPayload(mode, items, env?.WEBHOOK_TYPE || "slack");
    const hookRes = await fetchImpl(env.ALERT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!hookRes.ok) {
      throw new Error(`Webhook delivery failed (${hookRes.status})`);
    }
    notified = true;
  }

  return {
    mode,
    actorSlug,
    itemCount: Array.isArray(items) ? items.length : 0,
    changed,
    notified,
  };
}

export function resolveModeForCron(cronExpr) {
  if (cronExpr === "0 9 * * *") {
    return "pricing";
  }
  return "status";
}

export default {
  async scheduled(event, env, ctx) {
    const mode = resolveModeForCron(event?.cron);
    const task = runMonitorCheck({ mode, env });
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(task);
    }
    return task;
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return new Response(
        JSON.stringify({
          ok: true,
          service: "apify-mcp-edge-cron",
          memoryMb: Number(env?.MEMORY_MB || 256),
          actors: ACTORS,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    if (request.method === "POST" && url.pathname === "/trigger") {
      if (!env?.TRIGGER_SECRET || request.headers.get("Authorization") !== `Bearer ${env.TRIGGER_SECRET}`) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      const mode = url.searchParams.get("actor") === "pricing" ? "pricing" : "status";
      const result = await runMonitorCheck({ mode, env });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  },
};
