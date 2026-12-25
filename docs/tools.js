/* Client-side SaaS pricing diff & Statuspage SLA uptime calculator */

const SAMPLE_PRICING_BASELINE = {
  vendor: "AcmeCloud",
  currency: "USD",
  tiers: [
    {
      name: "Starter",
      monthlyUsd: 19,
      annualUsd: 180,
      seatsIncluded: 3,
      features: ["5 projects", "Email support", "7-day log retention"],
    },
    {
      name: "Pro",
      monthlyUsd: 49,
      annualUsd: 480,
      seatsIncluded: 10,
      features: ["Unlimited projects", "Slack webhooks", "30-day log retention"],
    },
    {
      name: "Legacy Team",
      monthlyUsd: 99,
      annualUsd: 990,
      seatsIncluded: 25,
      features: ["SSO", "Audit logs"],
    },
  ],
};

const SAMPLE_PRICING_CURRENT = {
  vendor: "AcmeCloud",
  currency: "USD",
  tiers: [
    {
      name: "Starter",
      monthlyUsd: 19,
      annualUsd: 180,
      seatsIncluded: 3,
      features: ["5 projects", "Email support", "14-day log retention"],
    },
    {
      name: "Pro",
      monthlyUsd: 59,
      annualUsd: 588,
      seatsIncluded: 10,
      features: ["Unlimited projects", "Slack webhooks", "30-day log retention", "API rate boost"],
    },
    {
      name: "Enterprise",
      monthlyUsd: 199,
      annualUsd: 1990,
      seatsIncluded: 50,
      features: ["SAML SSO", "Audit logs", "99.95% SLA"],
    },
  ],
};

function extractTiers(doc) {
  if (!doc || typeof doc !== "object") return null;
  const list = Array.isArray(doc.tiers)
    ? doc.tiers
    : Array.isArray(doc.plans)
      ? doc.plans
      : Array.isArray(doc)
        ? doc
        : null;
  if (!list) return null;

  const map = new Map();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rawName = item.name || item.plan || item.tier || item.id;
    if (!rawName) continue;
    const key = String(rawName).trim();
    map.set(key, item);
  }
  return map;
}

function toNum(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[$,\s]/g, "");
    if (cleaned !== "" && Number.isFinite(Number(cleaned))) return Number(cleaned);
  }
  return null;
}

function diffPricingJson(baseDoc, currDoc) {
  const baseTiers = extractTiers(baseDoc);
  const currTiers = extractTiers(currDoc);
  if (!baseTiers || !currTiers) {
    return diffPricingText(
      JSON.stringify(baseDoc, null, 2),
      JSON.stringify(currDoc, null, 2)
    );
  }

  const alerts = [];
  const updates = [];

  for (const [name, baseTier] of baseTiers.entries()) {
    if (!currTiers.has(name)) {
      alerts.push({
        type: "TIER_REMOVED",
        detail: `Removed tier "${name}"`,
      });
      continue;
    }
    const currTier = currTiers.get(name);
    const priceFields = [
      ["monthlyUsd", "Monthly price"],
      ["monthly", "Monthly price"],
      ["price", "Price"],
      ["annualUsd", "Annual price"],
      ["annual", "Annual price"],
    ];

    for (const [field, label] of priceFields) {
      const bVal = toNum(baseTier[field]);
      const cVal = toNum(currTier[field]);
      if (bVal !== null && cVal !== null && bVal !== cVal) {
        const delta = cVal - bVal;
        const pct = bVal > 0 ? ((delta / bVal) * 100).toFixed(1) : "n/a";
        if (delta > 0) {
          alerts.push({
            type: "PRICE_INCREASE",
            detail: `${name} ${label}: $${bVal} -> $${cVal} (+$${delta}, +${pct}%)`,
          });
        } else {
          updates.push({
            type: "PRICE_DECREASE",
            detail: `${name} ${label}: $${bVal} -> $${cVal} ($${delta}, ${pct}%)`,
          });
        }
      }
    }

    const bSeats = toNum(baseTier.seatsIncluded);
    const cSeats = toNum(currTier.seatsIncluded);
    if (bSeats !== null && cSeats !== null && bSeats !== cSeats) {
      if (cSeats < bSeats) {
        alerts.push({
          type: "LIMIT_REDUCED",
          detail: `${name} seatsIncluded: ${bSeats} -> ${cSeats}`,
        });
      } else {
        updates.push({
          type: "LIMIT_INCREASED",
          detail: `${name} seatsIncluded: ${bSeats} -> ${cSeats}`,
        });
      }
    }

    const bFeats = new Set(Array.isArray(baseTier.features) ? baseTier.features.map(String) : []);
    const cFeats = new Set(Array.isArray(currTier.features) ? currTier.features.map(String) : []);
    for (const feat of bFeats) {
      if (!cFeats.has(feat)) {
        alerts.push({
          type: "FEATURE_REMOVED",
          detail: `${name}: removed "${feat}"`,
        });
      }
    }
    for (const feat of cFeats) {
      if (!bFeats.has(feat)) {
        updates.push({
          type: "FEATURE_ADDED",
          detail: `${name}: added "${feat}"`,
        });
      }
    }
  }

  for (const [name, currTier] of currTiers.entries()) {
    if (!baseTiers.has(name)) {
      const m = toNum(currTier.monthlyUsd ?? currTier.monthly ?? currTier.price);
      const priceNote = m !== null ? ` ($${m}/mo)` : "";
      updates.push({
        type: "TIER_ADDED",
        detail: `Added tier "${name}"${priceNote}`,
      });
    }
  }

  return {
    mode: "JSON",
    status: alerts.length > 0 || updates.length > 0 ? "CHANGED" : "NO_CHANGES",
    alerts,
    updates,
  };
}

function diffPricingText(baseText, currText) {
  const baseLines = baseText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const currLines = currText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const baseSet = new Set(baseLines);
  const currSet = new Set(currLines);

  const alerts = [];
  const updates = [];

  for (const line of baseLines) {
    if (!currSet.has(line)) {
      alerts.push({
        type: "LINE_REMOVED",
        detail: `- ${line}`,
      });
    }
  }
  for (const line of currLines) {
    if (!baseSet.has(line)) {
      updates.push({
        type: "LINE_ADDED",
        detail: `+ ${line}`,
      });
    }
  }

  return {
    mode: "TEXT",
    status: alerts.length > 0 || updates.length > 0 ? "CHANGED" : "NO_CHANGES",
    alerts,
    updates,
  };
}

function diffPricing(baselineRaw, currentRaw) {
  const baseStr = String(baselineRaw || "").trim();
  const currStr = String(currentRaw || "").trim();
  if (!baseStr || !currStr) {
    throw new Error("Both baseline and current pricing inputs are required.");
  }

  let baseJson = null;
  let currJson = null;
  try {
    baseJson = JSON.parse(baseStr);
    currJson = JSON.parse(currStr);
  } catch {
    baseJson = null;
    currJson = null;
  }

  if (baseJson && currJson && typeof baseJson === "object" && typeof currJson === "object") {
    return diffPricingJson(baseJson, currJson);
  }
  return diffPricingText(baseStr, currStr);
}

function formatPricingMarkdown(result) {
  const lines = [
    "# SaaS Pricing Diff Report",
    "",
    `- Format: \`${result.mode}\``,
    `- Status: \`${result.status}\``,
    `- Price Increases / Removals: ${result.alerts.length}`,
    `- Additions / Reductions: ${result.updates.length}`,
    "",
    "## Price Increases & Removals",
  ];
  if (result.alerts.length === 0) {
    lines.push("- None");
  } else {
    for (const item of result.alerts) {
      lines.push(`- **${item.type}**: ${item.detail}`);
    }
  }
  lines.push("", "## New Tiers, Features & Price Drops");
  if (result.updates.length === 0) {
    lines.push("- None");
  } else {
    for (const item of result.updates) {
      lines.push(`- **${item.type}**: ${item.detail}`);
    }
  }
  return lines.join("\n");
}

function formatDurationSeconds(totalSeconds) {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

function computeSlaBudget(slaPercent, windowDays, observedDowntimeMinutes) {
  const sla = Number(slaPercent);
  const days = Number(windowDays);
  const downtimeMin = Math.max(0, Number(observedDowntimeMinutes) || 0);

  if (!Number.isFinite(sla) || sla <= 0 || sla > 100) {
    throw new Error("SLA target must be between 0 and 100.");
  }
  if (!Number.isFinite(days) || days <= 0) {
    throw new Error("Reporting window must be positive.");
  }

  const errorFraction = (100 - sla) / 100;
  const secPerDay = 86400;
  const allowedDaySec = secPerDay * errorFraction;
  const allowedWeekSec = secPerDay * 7 * errorFraction;
  const allowedMonthSec = secPerDay * 30 * errorFraction;
  const allowedYearSec = secPerDay * 365 * errorFraction;
  const allowedWindowSec = secPerDay * days * errorFraction;

  const totalWindowSec = secPerDay * days;
  const observedDowntimeSec = downtimeMin * 60;
  const remainingSec = allowedWindowSec - observedDowntimeSec;
  const observedUptimePct = Math.max(
    0,
    ((totalWindowSec - observedDowntimeSec) / totalWindowSec) * 100
  );
  const remainingPct =
    allowedWindowSec > 0 ? (remainingSec / allowedWindowSec) * 100 : remainingSec >= 0 ? 100 : -100;

  return {
    slaPercent: sla,
    windowDays: days,
    observedDowntimeMinutes: downtimeMin,
    allowedWindowSec,
    allowedDaySec,
    allowedWeekSec,
    allowedMonthSec,
    allowedYearSec,
    remainingSec,
    remainingPct,
    observedUptimePct,
    breached: remainingSec < 0,
  };
}

function formatSlaMarkdown(sla) {
  const status = sla.breached ? "SLA_BREACHED" : "WITHIN_BUDGET";
  return [
    "# Statuspage SLA Uptime & Error Budget Report",
    "",
    `- Target SLA: ${sla.slaPercent}%`,
    `- Reporting Window: ${sla.windowDays} days`,
    `- Allowed Downtime in Window: ${formatDurationSeconds(sla.allowedWindowSec)}`,
    `- Observed Downtime: ${formatDurationSeconds(sla.observedDowntimeMinutes * 60)}`,
    `- Observed Availability: ${sla.observedUptimePct.toFixed(4)}%`,
    `- Status: \`${status}\``,
    `- Remaining Budget: ${sla.remainingSec >= 0 ? formatDurationSeconds(sla.remainingSec) : `-${formatDurationSeconds(Math.abs(sla.remainingSec))}`}`,
  ].join("\n");
}

function renderList(container, items, className, emptyMessage) {
  container.innerHTML = "";
  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "change-empty";
    li.textContent = emptyMessage;
    container.appendChild(li);
    return;
  }
  for (const item of items) {
    const li = document.createElement("li");
    li.className = `change-item ${className}`;

    const badge = document.createElement("code");
    badge.className = "change-type";
    badge.textContent = item.type;

    const detail = document.createElement("span");
    detail.className = "change-detail";
    detail.textContent = item.detail;

    li.appendChild(badge);
    li.appendChild(detail);
    container.appendChild(li);
  }
}

function initToolsPage() {
  const baseEl = document.getElementById("pricing-baseline");
  const currEl = document.getElementById("pricing-current");
  const errEl = document.getElementById("pricing-error");
  const statStatus = document.getElementById("pricing-stat-status");
  const statAlerts = document.getElementById("pricing-stat-alerts");
  const statUpdates = document.getElementById("pricing-stat-updates");
  const statMode = document.getElementById("pricing-stat-mode");
  const badgeAlerts = document.getElementById("badge-pricing-alerts");
  const badgeUpdates = document.getElementById("badge-pricing-updates");
  const listAlerts = document.getElementById("list-pricing-alerts");
  const listUpdates = document.getElementById("list-pricing-updates");

  let lastPricingResult = null;
  let lastSlaResult = null;

  function showPricingError(msg) {
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  function clearPricingError() {
    errEl.textContent = "";
    errEl.hidden = true;
  }

  function runPricingDiff() {
    clearPricingError();
    try {
      const result = diffPricing(baseEl.value, currEl.value);
      lastPricingResult = result;
      statStatus.textContent = result.status;
      statAlerts.textContent = String(result.alerts.length);
      statUpdates.textContent = String(result.updates.length);
      statMode.textContent = result.mode;
      badgeAlerts.textContent = String(result.alerts.length);
      badgeUpdates.textContent = String(result.updates.length);

      renderList(
        listAlerts,
        result.alerts,
        "change-breaking",
        "No price increases or removed tiers detected."
      );
      renderList(
        listUpdates,
        result.updates,
        "change-safe",
        "No new tiers, added features, or price drops detected."
      );
    } catch (err) {
      lastPricingResult = null;
      showPricingError(err instanceof Error ? err.message : String(err));
    }
  }

  function loadSamplePricing() {
    baseEl.value = JSON.stringify(SAMPLE_PRICING_BASELINE, null, 2);
    currEl.value = JSON.stringify(SAMPLE_PRICING_CURRENT, null, 2);
    runPricingDiff();
  }

  document.getElementById("btn-compare-pricing").addEventListener("click", runPricingDiff);
  document.getElementById("btn-sample-pricing").addEventListener("click", loadSamplePricing);
  document.getElementById("btn-swap-pricing").addEventListener("click", () => {
    const tmp = baseEl.value;
    baseEl.value = currEl.value;
    currEl.value = tmp;
    runPricingDiff();
  });
  document.getElementById("btn-clear-pricing").addEventListener("click", () => {
    baseEl.value = "";
    currEl.value = "";
    lastPricingResult = null;
    clearPricingError();
    statStatus.textContent = "READY";
    statAlerts.textContent = "0";
    statUpdates.textContent = "0";
    badgeAlerts.textContent = "0";
    badgeUpdates.textContent = "0";
    renderList(listAlerts, [], "change-breaking", "Run a comparison to inspect price increases or removed tiers.");
    renderList(listUpdates, [], "change-safe", "Run a comparison to inspect additions and price reductions.");
  });

  async function copyWithFeedback(button, text) {
    const original = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => {
      button.textContent = original;
    }, 1500);
  }

  document.getElementById("btn-copy-pricing-md").addEventListener("click", (e) => {
    if (!lastPricingResult) {
      showPricingError("Run a valid pricing comparison before copying the Markdown report.");
      return;
    }
    copyWithFeedback(e.currentTarget, formatPricingMarkdown(lastPricingResult));
  });

  document.getElementById("btn-copy-pricing-json").addEventListener("click", (e) => {
    if (!lastPricingResult) {
      showPricingError("Run a valid pricing comparison before copying the JSON report.");
      return;
    }
    copyWithFeedback(e.currentTarget, JSON.stringify(lastPricingResult, null, 2));
  });

  // SLA calculator wiring
  const presetEl = document.getElementById("sla-preset");
  const targetEl = document.getElementById("sla-target");
  const windowEl = document.getElementById("sla-window");
  const downtimeEl = document.getElementById("sla-downtime");
  const windowBudgetEl = document.getElementById("sla-window-budget");
  const breakdownEl = document.getElementById("sla-breakdown");
  const observedPctEl = document.getElementById("sla-observed-pct");
  const observedSubEl = document.getElementById("sla-observed-sub");
  const budgetStatusEl = document.getElementById("sla-budget-status");
  const budgetRemainingEl = document.getElementById("sla-budget-remaining");

  function updateSla() {
    try {
      const sla = computeSlaBudget(targetEl.value, windowEl.value, downtimeEl.value);
      lastSlaResult = sla;
      windowBudgetEl.textContent = formatDurationSeconds(sla.allowedWindowSec);
      breakdownEl.textContent = `Day: ${formatDurationSeconds(sla.allowedDaySec)} | Week: ${formatDurationSeconds(sla.allowedWeekSec)} | Year: ${formatDurationSeconds(sla.allowedYearSec)}`;
      observedPctEl.textContent = `${sla.observedUptimePct.toFixed(4)}%`;
      observedSubEl.textContent = `${formatDurationSeconds(sla.observedDowntimeMinutes * 60)} downtime out of ${sla.windowDays} days`;

      if (sla.breached) {
        budgetStatusEl.textContent = "SLA BREACHED";
        budgetRemainingEl.textContent = `Over budget by ${formatDurationSeconds(Math.abs(sla.remainingSec))}`;
      } else {
        budgetStatusEl.textContent = "WITHIN BUDGET";
        budgetRemainingEl.textContent = `Remaining: ${formatDurationSeconds(sla.remainingSec)} (${sla.remainingPct.toFixed(1)}% left)`;
      }
    } catch (err) {
      lastSlaResult = null;
      budgetStatusEl.textContent = "INVALID INPUT";
      budgetRemainingEl.textContent = err instanceof Error ? err.message : String(err);
    }
  }

  presetEl.addEventListener("change", () => {
    targetEl.value = presetEl.value;
    updateSla();
  });
  targetEl.addEventListener("input", updateSla);
  windowEl.addEventListener("change", updateSla);
  downtimeEl.addEventListener("input", updateSla);

  document.getElementById("btn-copy-sla-md").addEventListener("click", (e) => {
    if (!lastSlaResult) return;
    copyWithFeedback(e.currentTarget, formatSlaMarkdown(lastSlaResult));
  });

  loadSamplePricing();
  updateSla();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initToolsPage);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    diffPricing,
    formatPricingMarkdown,
    computeSlaBudget,
    formatDurationSeconds,
    formatSlaMarkdown,
  };
}
