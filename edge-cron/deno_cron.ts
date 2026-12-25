// Zero-dependency Deno Deploy free-tier cron runner for Apify MCP Utilities.
// Set APIFY_TOKEN and ALERT_WEBHOOK_URL in Deno Deploy project environment variables.

const APIFY_V2_ACTS_URL = "https://api.apify.com/v2/acts";

const ACTORS = {
  pricing: "thienphucnt~saas-pricing-changelog-monitor",
  status: "thienphucnt~status-page-sla-monitor",
};

interface RunResult {
  mode: "pricing" | "status";
  actorSlug: string;
  itemCount: number;
  changed: boolean;
  notified: boolean;
}

function parseJsonEnv<T>(name: string, fallback: T): T {
  const raw = Deno.env.get(name);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function hasRelevantChanges(mode: "pricing" | "status", items: Array<Record<string, unknown>>): boolean {
  if (!Array.isArray(items) || items.length === 0) return false;
  if (mode === "pricing") {
    return items.some((item) => {
      const diff = item.diff as Record<string, unknown> | undefined;
      return Boolean(diff?.hasChanged || item.hasChanged);
    });
  }
  return items.some((item) => {
    const diff = item.diff as Record<string, unknown> | undefined;
    const status = typeof item.status === "string" ? item.status.toLowerCase() : "operational";
    const incidents = Array.isArray(item.incidents) ? item.incidents : [];
    return Boolean(diff?.hasChanged || item.hasChanged || status !== "operational" || incidents.length > 0);
  });
}

function formatAlertPayload(
  mode: "pricing" | "status",
  items: Array<Record<string, unknown>>,
  webhookType: string,
): Record<string, string> {
  const lines: string[] = [];
  if (mode === "pricing") {
    lines.push("[Apify MCP Deno Cron] SaaS pricing/changelog changes detected:");
    for (const item of items) {
      const diff = item.diff as Record<string, unknown> | undefined;
      if (!diff?.hasChanged && !item.hasChanged) continue;
      const domain = String(item.domain || item.url || "unknown-target");
      const summary = String(diff?.summary || "Pricing or changelog updated");
      lines.push(`- ${domain}: ${summary}`);
    }
  } else {
    lines.push("[Apify MCP Deno Cron] Vendor status / SLA alert:");
    for (const item of items) {
      const source = String(item.sourceUrl || item.name || "unknown-status-page");
      const status = String(item.status || "unknown");
      const incidents = Array.isArray(item.incidents) ? item.incidents.length : 0;
      lines.push(`- ${source}: status=${status}, activeIncidents=${incidents}`);
    }
  }

  const text = lines.join("\n");
  return webhookType.toLowerCase() === "discord" ? { content: text } : { text };
}

async function runMonitorCheck(mode: "pricing" | "status"): Promise<RunResult> {
  const token = Deno.env.get("APIFY_TOKEN");
  if (!token) {
    throw new Error("Missing APIFY_TOKEN environment variable");
  }

  const actorSlug = mode === "pricing" ? ACTORS.pricing : ACTORS.status;
  const memoryMb = Number(Deno.env.get("MEMORY_MB") || "256") || 256;
  const url = `${APIFY_V2_ACTS_URL}/${actorSlug}/run-sync-get-dataset-items?memory=${memoryMb}&timeout=60`;

  const input = mode === "pricing"
    ? {
        targets: parseJsonEnv("SAAS_TARGETS_JSON", [
          {
            domain: "linear.app",
            pricingUrl: "https://linear.app/pricing",
            changelogUrl: "https://linear.app/changelog",
          },
        ]),
        computeDiff: true,
      }
    : {
        statusUrls: parseJsonEnv("STATUS_URLS_JSON", [
          "https://www.githubstatus.com/api/v2/summary.json",
        ]),
        computeDiff: true,
      };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Apify run failed (${res.status}): ${errBody.slice(0, 240)}`);
  }

  const items = (await res.json()) as Array<Record<string, unknown>>;
  const changed = hasRelevantChanges(mode, items);
  let notified = false;

  const webhookUrl = Deno.env.get("ALERT_WEBHOOK_URL");
  if (changed && webhookUrl) {
    const webhookType = Deno.env.get("WEBHOOK_TYPE") || "slack";
    const hookRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formatAlertPayload(mode, items, webhookType)),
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

Deno.cron("status-page-sla-check", "*/15 * * * *", async () => {
  await runMonitorCheck("status");
});

Deno.cron("saas-pricing-daily-check", "0 9 * * *", async () => {
  await runMonitorCheck("pricing");
});

Deno.serve(() => {
  return new Response(
    JSON.stringify({
      ok: true,
      service: "apify-mcp-deno-cron",
      memoryMb: Number(Deno.env.get("MEMORY_MB") || "256"),
      actors: ACTORS,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
});
