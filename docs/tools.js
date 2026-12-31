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

  // MCP JSON-RPC 2.0 payload & error-code tester wiring
  const mcpPresetEl = document.getElementById("mcp-preset");
  const mcpReqEl = document.getElementById("mcp-request-json");
  const mcpErrEl = document.getElementById("mcp-error");
  const mcpOutEl = document.getElementById("mcp-response-output");
  const mcpMetaEl = document.getElementById("mcp-response-meta");
  const mcpStatStatus = document.getElementById("mcp-stat-status");
  const mcpStatCode = document.getElementById("mcp-stat-code");
  const mcpStatCharge = document.getElementById("mcp-stat-charge");
  const mcpStatMethod = document.getElementById("mcp-stat-method");

  let lastMcpValidation = null;

  function renderMcpResult(res) {
    lastMcpValidation = res;
    if (res.ok) {
      mcpErrEl.textContent = "";
      mcpErrEl.hidden = true;
    } else {
      mcpErrEl.textContent = res.summary;
      mcpErrEl.hidden = false;
    }
    mcpMetaEl.textContent = `${res.actorSlug} | ${res.method}`;
    mcpOutEl.textContent = JSON.stringify(res.response, null, 2);
    mcpStatStatus.textContent = res.statusLabel;
    mcpStatCode.textContent = res.codeLabel;
    mcpStatCharge.textContent = res.chargeImpact;
    mcpStatMethod.textContent = res.method;
  }

  function runMcpValidation(presetOverride) {
    const presetKey = presetOverride || mcpPresetEl.value;
    try {
      const res = validateMcpJsonRpc(mcpReqEl.value, presetKey);
      renderMcpResult(res);
    } catch (err) {
      mcpErrEl.textContent = err instanceof Error ? err.message : String(err);
      mcpErrEl.hidden = false;
      mcpStatStatus.textContent = "INVALID_JSON";
      mcpStatCode.textContent = "-32700";
      mcpStatCharge.textContent = "$0.000";
      mcpOutEl.textContent = JSON.stringify(
        {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : "Parse error",
          },
        },
        null,
        2
      );
    }
  }

  function loadMcpPreset() {
    const presetKey = mcpPresetEl.value;
    const preset = MCP_PRESETS[presetKey] || MCP_PRESETS.valid_tools_call;
    mcpReqEl.value = JSON.stringify(preset.payload, null, 2);
    runMcpValidation(presetKey);
  }

  mcpPresetEl.addEventListener("change", loadMcpPreset);
  document.getElementById("btn-validate-mcp").addEventListener("click", () => {
    runMcpValidation("validate_only");
  });
  document.getElementById("btn-simulate-mcp-error").addEventListener("click", loadMcpPreset);
  document.getElementById("btn-copy-mcp-curl").addEventListener("click", (e) => {
    const actorSlug = lastMcpValidation ? lastMcpValidation.actorSlug : "shopify-catalog-techstack-mcp";
    const curl = buildMcpCurl(actorSlug, mcpReqEl.value);
    copyWithFeedback(e.currentTarget, curl);
  });
  document.getElementById("btn-copy-mcp-response").addEventListener("click", (e) => {
    copyWithFeedback(e.currentTarget, mcpOutEl.textContent || "{}");
  });

  loadMcpPreset();

  // Multi-IDE MCP Config & Client Snippet Builder wiring
  const clientSelectEl = document.getElementById("mcp-client-select");
  const configErrEl = document.getElementById("mcp-config-error");
  const configFilepathEl = document.getElementById("mcp-config-filepath");
  const configCountEl = document.getElementById("mcp-config-count");
  const configOutputEl = document.getElementById("mcp-config-output");
  const cliLabelEl = document.getElementById("mcp-cli-label");
  const cliOutputEl = document.getElementById("mcp-cli-output");
  const checkboxEls = Array.from(document.querySelectorAll('input[name="mcp-actor-slug"]'));

  function getSelectedSlugs() {
    return checkboxEls.filter((cb) => cb.checked).map((cb) => cb.value);
  }

  function updateMcpClientConfig() {
    const selected = getSelectedSlugs();
    if (selected.length === 0) {
      configErrEl.textContent = "Select at least one MCP server to generate a client config.";
      configErrEl.hidden = false;
      configCountEl.textContent = "0 servers";
      configOutputEl.textContent = "{}";
      cliOutputEl.textContent = "";
      return;
    }
    configErrEl.textContent = "";
    configErrEl.hidden = true;
    const built = buildMcpClientConfig(clientSelectEl.value, selected);
    configFilepathEl.textContent = built.filePath;
    configCountEl.textContent = `${built.serversCount} ${built.serversCount === 1 ? "server" : "servers"}`;
    configOutputEl.textContent = built.jsonText;
    cliLabelEl.textContent = built.cliLabel;
    cliOutputEl.textContent = built.cliText;
  }

  clientSelectEl.addEventListener("change", updateMcpClientConfig);
  for (const cb of checkboxEls) {
    cb.addEventListener("change", updateMcpClientConfig);
  }
  document.getElementById("btn-mcp-select-all").addEventListener("click", () => {
    for (const cb of checkboxEls) cb.checked = true;
    updateMcpClientConfig();
  });
  document.getElementById("btn-copy-client-config").addEventListener("click", (e) => {
    if (getSelectedSlugs().length === 0) return;
    copyWithFeedback(e.currentTarget, configOutputEl.textContent || "{}");
  });
  document.getElementById("btn-copy-client-cli").addEventListener("click", (e) => {
    if (getSelectedSlugs().length === 0) return;
    copyWithFeedback(e.currentTarget, cliOutputEl.textContent || "");
  });

  updateMcpClientConfig();

  // 1-Click Standby MCP JSON-RPC Curl & Fetch Builder wiring
  const curlActorEl = document.getElementById("curl-actor-select");
  const curlToolEl = document.getElementById("curl-tool-select");
  const curlArgsEl = document.getElementById("curl-args-json");
  const curlErrEl = document.getElementById("curl-builder-error");
  const curlStatActor = document.getElementById("curl-stat-actor");
  const curlStatPrice = document.getElementById("curl-stat-price");
  const curlOutEl = document.getElementById("curl-snippet-output");
  const fetchOutEl = document.getElementById("fetch-snippet-output");

  function populateCurlToolsForActor(actorFilter) {
    const prevTool = curlToolEl.value;
    const tools = Object.keys(MCP_TOOL_CATALOG).filter((name) => {
      if (actorFilter === "all") return true;
      return MCP_TOOL_CATALOG[name].actor === actorFilter;
    });
    curlToolEl.innerHTML = "";
    for (const name of tools) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      curlToolEl.appendChild(opt);
    }
    if (tools.includes(prevTool)) {
      curlToolEl.value = prevTool;
    } else if (tools.length > 0) {
      curlToolEl.value = tools[0];
    }
  }

  function loadSampleArgsForTool(toolName) {
    const sample = MCP_TOOL_SAMPLES[toolName] || {};
    curlArgsEl.value = JSON.stringify(sample, null, 2);
  }

  function updateCurlBuilder() {
    const toolName = curlToolEl.value;
    try {
      const built = buildMcpCurlAndFetch(toolName, curlArgsEl.value);
      curlErrEl.textContent = "";
      curlErrEl.hidden = true;
      curlStatActor.textContent = built.actorSlug;
      curlStatPrice.textContent = built.price;
      curlOutEl.textContent = built.curlSnippet;
      fetchOutEl.textContent = built.fetchSnippet;
    } catch (err) {
      curlErrEl.textContent = err instanceof Error ? err.message : String(err);
      curlErrEl.hidden = false;
    }
  }

  curlActorEl.addEventListener("change", () => {
    populateCurlToolsForActor(curlActorEl.value);
    loadSampleArgsForTool(curlToolEl.value);
    updateCurlBuilder();
  });
  curlToolEl.addEventListener("change", () => {
    loadSampleArgsForTool(curlToolEl.value);
    updateCurlBuilder();
  });
  curlArgsEl.addEventListener("input", updateCurlBuilder);
  document.getElementById("btn-curl-reset-args").addEventListener("click", () => {
    loadSampleArgsForTool(curlToolEl.value);
    updateCurlBuilder();
  });
  document.getElementById("btn-copy-curl-snippet").addEventListener("click", (e) => {
    copyWithFeedback(e.currentTarget, curlOutEl.textContent || "");
  });
  document.getElementById("btn-copy-fetch-snippet").addEventListener("click", (e) => {
    copyWithFeedback(e.currentTarget, fetchOutEl.textContent || "");
  });

  populateCurlToolsForActor(curlActorEl.value);
  loadSampleArgsForTool(curlToolEl.value);
  updateCurlBuilder();

  // Standby MCP Preset & 256 MB Launch Bar wiring
  const mcpPresetBarEl = document.getElementById("mcp-preset-bar");
  const mcpPresetMetaEl = document.getElementById("mcp-preset-meta");
  const mcpPresetRunLink = document.getElementById("mcp-preset-run-link");
  const mcpPresetBuilderLink = document.getElementById("mcp-preset-builder-link");
  const mcpPresetCopyCurlBtn = document.getElementById("mcp-preset-copy-curl");
  const mcpPresetBtns = Array.from(document.querySelectorAll("[data-mcp-preset]"));

  let activeMcpPresetId = "openapi-diff";

  function applyMcpPreset(id) {
    const resolved = Object.prototype.hasOwnProperty.call(STANDBY_MCP_PRESETS, id)
      ? id
      : "openapi-diff";
    activeMcpPresetId = resolved;
    const preset = STANDBY_MCP_PRESETS[resolved];

    mcpPresetBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-mcp-preset") === resolved);
    });

    if (mcpPresetMetaEl) {
      mcpPresetMetaEl.innerHTML =
        `<span><strong>${preset.label}:</strong> ${preset.summary}</span>` +
        `<span>PPE: <strong>${preset.ppeCost}</strong> | Container: <strong>256 MB (0.25 CU)</strong> | Peak RSS: ${preset.peakRss}</span>`;
    }
    if (mcpPresetRunLink) {
      mcpPresetRunLink.href = `https://apify.com/thienphucnt/${preset.actor}?memory=256`;
    }
    if (mcpPresetBuilderLink) {
      mcpPresetBuilderLink.href = `./quickstart.html?actor=${preset.actor}`;
    }

    curlActorEl.value = preset.actor;
    populateCurlToolsForActor(preset.actor);
    curlToolEl.value = preset.tool;
    loadSampleArgsForTool(preset.tool);
    updateCurlBuilder();
  }

  if (mcpPresetBarEl && mcpPresetBtns.length > 0) {
    mcpPresetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-mcp-preset") || "openapi-diff";
        applyMcpPreset(id);
      });
    });
    if (mcpPresetCopyCurlBtn) {
      mcpPresetCopyCurlBtn.addEventListener("click", () => {
        const preset = STANDBY_MCP_PRESETS[activeMcpPresetId] || STANDBY_MCP_PRESETS["openapi-diff"];
        const built = buildMcpCurlAndFetch(preset.tool, MCP_TOOL_SAMPLES[preset.tool] || {});
        copyWithFeedback(mcpPresetCopyCurlBtn, built.curlSnippet);
      });
    }
    applyMcpPreset(activeMcpPresetId);
  }

  renderErrorTroubleshooting();
  initMcpRateBudget();
  initRegulatoryIssueArchiveCi();
  initStatusNotionIssueCi();
  initStatusLinearPrCi();
  initStatusJiraReleaseCi();
  initStatusPagerdutyCi();
  initStatusAirtableCi();
  initStatusDatadogCi();
  initStatusOpsgenieCi();
  initStatusGrafanaCi();
  initStatusGchatCi();
  initStatusTelegramCi();
  initStatusResendCi();
  initShopifyNtfyCi();
  initStatusPageMattermostCi();
  initShopifyZulipCi();
  initShopifyRocketchatCi();
  initShopifyGitlabIssueCi();
  initShopifyMatrixAlertCi();
}

const STANDBY_MCP_PRESETS = {
  "openapi-diff": {
    id: "openapi-diff",
    label: "OpenAPI Diff (openapi-docs-diff-mcp)",
    actor: "openapi-docs-diff-mcp",
    tool: "diff_openapi_specs",
    ppeCost: "$0.002/call",
    peakRss: "71.87 MB",
    summary: "Compare two OpenAPI 3.x/Swagger specs for breaking changes over Standby MCP (memory=256).",
  },
  "saas-pricing": {
    id: "saas-pricing",
    label: "SaaS Pricing Diff (saas-pricing-changelog-monitor)",
    actor: "saas-pricing-changelog-monitor",
    tool: "check_saas_pricing",
    ppeCost: "$0.003/call",
    peakRss: "122.24 MB",
    summary: "Extract structured pricing tiers and billing units from a SaaS pricing page over Standby MCP (memory=256).",
  },
  "shopify-catalog": {
    id: "shopify-catalog",
    label: "Shopify Catalog (shopify-catalog-techstack-mcp)",
    actor: "shopify-catalog-techstack-mcp",
    tool: "get_shopify_catalog",
    ppeCost: "$0.002/call",
    peakRss: "122.80 MB",
    summary: "Fetch normalized Shopify product catalog JSON and storefront signals over Standby MCP (memory=256).",
  },
};

const MCP_TOOL_CATALOG = {
  get_shopify_catalog: { actor: "shopify-catalog-techstack-mcp", price: "$0.002", required: ["storeUrl"] },
  detect_shopify_stack: { actor: "shopify-catalog-techstack-mcp", price: "$0.002", required: ["storeUrl"] },
  compare_shopify_catalog_summary: { actor: "shopify-catalog-techstack-mcp", price: "$0.002", required: ["storeUrl"] },
  check_saas_pricing: { actor: "saas-pricing-changelog-monitor", price: "$0.003", required: ["pricingUrl"] },
  check_saas_changelog: { actor: "saas-pricing-changelog-monitor", price: "$0.003", required: ["changelogUrl"] },
  diff_pricing_snapshots: { actor: "saas-pricing-changelog-monitor", price: "$0.003", required: ["pricingUrl"] },
  diff_openapi_specs: { actor: "openapi-docs-diff-mcp", price: "$0.002", required: ["baselineSpecUrl", "currentSpecUrl"] },
  summarize_openapi_spec: { actor: "openapi-docs-diff-mcp", price: "$0.002", required: ["specUrl"] },
  check_openapi_breaking_changes: { actor: "openapi-docs-diff-mcp", price: "$0.002", required: ["baselineSpecUrl", "currentSpecUrl"] },
  check_status_page: { actor: "status-page-sla-monitor", price: "$0.002", required: ["statusPageUrl"] },
  get_status_incidents: { actor: "status-page-sla-monitor", price: "$0.002", required: ["statusPageUrl"] },
  diff_status_snapshot: { actor: "status-page-sla-monitor", price: "$0.002", required: ["statusPageUrl"] },
  fetch_federal_register: { actor: "regulatory-feed-structurer", price: "$0.002", required: [] },
  fetch_sec_edgar_filings: { actor: "regulatory-feed-structurer", price: "$0.002", required: ["cik"] },
  diff_regulatory_feeds: { actor: "regulatory-feed-structurer", price: "$0.002", required: ["source"] },
};

const MCP_PRESETS = {
  valid_tools_call: {
    payload: {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "get_shopify_catalog",
        arguments: {
          storeUrl: "https://www.allbirds.com",
          maxProducts: 5,
        },
      },
    },
  },
  err_32029_rate: {
    payload: {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "check_saas_pricing",
        arguments: {
          pricingUrl: "https://linear.app/pricing",
        },
      },
    },
  },
  err_32029_session: {
    payload: {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "diff_openapi_specs",
        arguments: {
          baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
          currentSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
        },
      },
    },
  },
  err_32002_tool: {
    payload: {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "nonexistent_tool",
        arguments: {},
      },
    },
  },
  err_32602_params: {
    payload: {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "get_shopify_catalog",
        arguments: {
          storeUrl: "http://127.0.0.1:8080/admin",
        },
      },
    },
  },
};

function isPrivateOrLocalUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "::1" ||
      host === "[::1]" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    );
  } catch {
    return true;
  }
}

function validateMcpJsonRpc(rawJson, presetMode = "validate_only") {
  let req;
  try {
    req = JSON.parse(String(rawJson || ""));
  } catch (err) {
    throw new Error(`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!req || typeof req !== "object" || req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return {
      ok: false,
      actorSlug: "shopify-catalog-techstack-mcp",
      method: req && req.method ? String(req.method) : "unknown",
      statusLabel: "INVALID_ENVELOPE",
      codeLabel: "-32600",
      chargeImpact: "$0.000",
      summary: "JSON-RPC 2.0 envelope requires jsonrpc: '2.0' and a string method.",
      response: {
        jsonrpc: "2.0",
        id: req && req.id !== undefined ? req.id : null,
        error: {
          code: -32600,
          message: "Invalid Request: expected jsonrpc '2.0' and string method",
        },
      },
    };
  }

  const id = req.id !== undefined ? req.id : 1;
  const method = req.method;

  if (method === "initialize" || method === "ping" || method === "tools/list") {
    return {
      ok: true,
      actorSlug: "shopify-catalog-techstack-mcp",
      method,
      statusLabel: "VALID",
      codeLabel: "OK (0)",
      chargeImpact: "$0.000 (Free)",
      summary: "Lifecycle method is never rate-limited and never billed.",
      response: {
        jsonrpc: "2.0",
        id,
        result: {
          note: `${method} is exempt from 10/min and 50/session rate limits and incurs $0.000 PPE charge.`,
        },
      },
    };
  }

  if (method !== "tools/call") {
    return {
      ok: false,
      actorSlug: "shopify-catalog-techstack-mcp",
      method,
      statusLabel: "ERROR_32601",
      codeLabel: "-32601",
      chargeImpact: "$0.000",
      summary: `Unsupported MCP method "${method}". Use initialize, tools/list, or tools/call.`,
      response: {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32601,
          message: `Method not found: ${method}`,
        },
      },
    };
  }

  const params = req.params && typeof req.params === "object" ? req.params : null;
  const toolName = params && typeof params.name === "string" ? params.name : "";
  const args = params && params.arguments && typeof params.arguments === "object" ? params.arguments : null;
  const toolSpec = MCP_TOOL_CATALOG[toolName];

  if (!toolSpec) {
    return {
      ok: false,
      actorSlug: "shopify-catalog-techstack-mcp",
      method,
      statusLabel: "ERROR_32002",
      codeLabel: "-32002",
      chargeImpact: "$0.000",
      summary: `Unknown MCP tool "${toolName || "(missing)"}". Rejected with -32002 before Actor.charge().`,
      response: {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32002,
          message: `Tool not found: ${toolName || "(missing)"}`,
          data: {
            availableToolsCount: Object.keys(MCP_TOOL_CATALOG).length,
            billed: false,
          },
        },
      },
    };
  }

  const actorSlug = toolSpec.actor;

  if (presetMode === "err_32029_rate") {
    return {
      ok: false,
      actorSlug,
      method,
      statusLabel: "ERROR_32029",
      codeLabel: "-32029",
      chargeImpact: "$0.000",
      summary: "Simulated 10/min rate limit (-32029). Blocked before validation and Actor.charge().",
      response: {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32029,
          message: "Rate limit exceeded (10 calls/min). Retry after 42s.",
          data: {
            retryAfterSeconds: 42,
            limitPerMinute: 10,
            billed: false,
          },
        },
      },
    };
  }

  if (presetMode === "err_32029_session") {
    return {
      ok: false,
      actorSlug,
      method,
      statusLabel: "ERROR_32029",
      codeLabel: "-32029",
      chargeImpact: "$0.000",
      summary: "Simulated 50/session cap (-32029). Blocked before validation and Actor.charge().",
      response: {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32029,
          message: "Session call cap reached (50 calls/session). Start a new Standby session.",
          data: {
            sessionLimitReached: true,
            maxCallsPerSession: 50,
            billed: false,
          },
        },
      },
    };
  }

  if (!args) {
    return {
      ok: false,
      actorSlug,
      method,
      statusLabel: "ERROR_32602",
      codeLabel: "-32602",
      chargeImpact: "$0.000",
      summary: "Invalid params (-32602): params.arguments must be an object. Blocked before Actor.charge().",
      response: {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32602,
          message: "Invalid params: params.arguments object is required",
          data: { billed: false },
        },
      },
    };
  }

  for (const reqField of toolSpec.required) {
    if (!args[reqField] || String(args[reqField]).trim() === "") {
      return {
        ok: false,
        actorSlug,
        method,
        statusLabel: "ERROR_32602",
        codeLabel: "-32602",
        chargeImpact: "$0.000",
        summary: `Invalid params (-32602): missing required field "${reqField}" for ${toolName}.`,
        response: {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32602,
            message: `Invalid params: missing required field '${reqField}'`,
            data: { tool: toolName, billed: false },
          },
        },
      };
    }
  }

  for (const [k, v] of Object.entries(args)) {
    if (k.toLowerCase().includes("url") && isPrivateOrLocalUrl(v)) {
      return {
        ok: false,
        actorSlug,
        method,
        statusLabel: "ERROR_32602",
        codeLabel: "-32602",
        chargeImpact: "$0.000",
        summary: `Invalid params (-32602): SSRF guard blocked private or local URL in "${k}".`,
        response: {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32602,
            message: `Invalid params: URL in '${k}' must be a public HTTP(S) host`,
            data: { ssrfBlocked: true, billed: false },
          },
        },
      };
    }
  }

  return {
    ok: true,
    actorSlug,
    method,
    statusLabel: "VALID",
    codeLabel: "OK (0)",
    chargeImpact: toolSpec.price,
    summary: `Valid tools/call for ${toolName} on ${actorSlug}.`,
    response: {
      jsonrpc: "2.0",
      id,
      result: {
        actor: actorSlug,
        endpoint: `https://thienphucnt--${actorSlug}.apify.actor/mcp`,
        tool: toolName,
        estimatedPpeCharge: toolSpec.price,
        rateGuards: {
          perMinute: 10,
          perSession: 50,
        },
      },
    },
  };
}

function buildMcpCurl(actorSlug, rawJson) {
  let compact = "{}";
  try {
    compact = JSON.stringify(JSON.parse(String(rawJson || "{}")));
  } catch {
    compact = String(rawJson || "{}").replace(/\s+/g, " ").trim();
  }
  return [
    `curl -sS -X POST "https://thienphucnt--${actorSlug}.apify.actor/mcp" \\`,
    `  -H "Authorization: Bearer $APIFY_TOKEN" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Accept: application/json, text/event-stream" \\`,
    `  -d '${compact}'`,
  ].join("\n");
}

const MCP_ACTOR_SLUGS = [
  "shopify-catalog-techstack-mcp",
  "saas-pricing-changelog-monitor",
  "openapi-docs-diff-mcp",
  "status-page-sla-monitor",
  "regulatory-feed-structurer",
];

const MCP_CLIENT_META = {
  claude: {
    filePath: ".mcp.json",
    cliLabel: "Claude Code CLI (claude mcp add)",
  },
  cursor: {
    filePath: ".cursor/mcp.json",
    cliLabel: "Standby Health Check (curl)",
  },
  windsurf: {
    filePath: "~/.codeium/windsurf/mcp_config.json",
    cliLabel: "Standby Health Check (curl)",
  },
  vscode: {
    filePath: ".vscode/mcp.json",
    cliLabel: "Standby Health Check (curl)",
  },
  cline: {
    filePath: "cline_mcp_settings.json",
    cliLabel: "Standby Health Check (curl)",
  },
};

function buildMcpClientConfig(client, selectedSlugs) {
  const normalizedClient = Object.prototype.hasOwnProperty.call(MCP_CLIENT_META, client)
    ? client
    : "claude";
  const slugs = Array.isArray(selectedSlugs)
    ? selectedSlugs.filter((s) => MCP_ACTOR_SLUGS.includes(s))
    : MCP_ACTOR_SLUGS.slice();

  if (slugs.length === 0) {
    throw new Error("Select at least one valid MCP server slug.");
  }

  const meta = MCP_CLIENT_META[normalizedClient];
  const entries = {};
  for (const slug of slugs) {
    const endpoint = `https://thienphucnt--${slug}.apify.actor/mcp`;
    const headers = { Authorization: "Bearer <APIFY_TOKEN>" };
    if (normalizedClient === "vscode" || normalizedClient === "claude") {
      entries[slug] = { type: "http", url: endpoint, headers };
    } else if (normalizedClient === "windsurf") {
      entries[slug] = { serverUrl: endpoint, headers };
    } else if (normalizedClient === "cline") {
      entries[slug] = { url: endpoint, type: "streamableHttp", headers, disabled: false };
    } else {
      entries[slug] = { url: endpoint, headers };
    }
  }

  const configObject =
    normalizedClient === "vscode" ? { servers: entries } : { mcpServers: entries };

  const cliLines =
    normalizedClient === "claude"
      ? slugs.map(
          (slug) =>
            `claude mcp add --transport http ${slug} https://thienphucnt--${slug}.apify.actor/mcp --header "Authorization: Bearer <APIFY_TOKEN>"`
        )
      : slugs.map(
          (slug) =>
            `curl -sS -H "Authorization: Bearer $APIFY_TOKEN" https://thienphucnt--${slug}.apify.actor/health`
        );

  return {
    client: normalizedClient,
    filePath: meta.filePath,
    cliLabel: meta.cliLabel,
    serversCount: slugs.length,
    configObject,
    jsonText: JSON.stringify(configObject, null, 2),
    cliText: cliLines.join("\n"),
  };
}

const MCP_TOOL_SAMPLES = {
  get_shopify_catalog: { storeUrl: "https://www.allbirds.com", maxProducts: 5 },
  detect_shopify_stack: { storeUrl: "https://www.allbirds.com" },
  compare_shopify_catalog_summary: { storeUrl: "https://www.allbirds.com", maxProducts: 10 },
  check_saas_pricing: { pricingUrl: "https://linear.app/pricing" },
  check_saas_changelog: { changelogUrl: "https://linear.app/changelog" },
  diff_pricing_snapshots: { pricingUrl: "https://linear.app/pricing" },
  diff_openapi_specs: {
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    currentSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
  },
  summarize_openapi_spec: { specUrl: "https://petstore3.swagger.io/api/v3/openapi.json" },
  check_openapi_breaking_changes: {
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    currentSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
  },
  check_status_page: { statusPageUrl: "https://www.githubstatus.com" },
  get_status_incidents: { statusPageUrl: "https://www.githubstatus.com", maxIncidents: 5 },
  diff_status_snapshot: { statusPageUrl: "https://www.githubstatus.com" },
  fetch_federal_register: { query: "artificial intelligence", perPage: 5 },
  fetch_sec_edgar_filings: { cik: "0000320193", form: "10-K", maxFilings: 3 },
  diff_regulatory_feeds: { source: "federal_register", query: "cybersecurity" },
};

function buildMcpCurlAndFetch(toolName, rawArgs) {
  const spec = MCP_TOOL_CATALOG[toolName];
  if (!spec) {
    throw new Error(`Unknown MCP tool: ${String(toolName || "")}`);
  }

  let parsedArgs = {};
  if (typeof rawArgs === "string") {
    const trimmed = rawArgs.trim();
    if (trimmed) {
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        throw new Error(`Invalid arguments JSON: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Tool arguments must be a JSON object.");
      }
      parsedArgs = parsed;
    }
  } else if (rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)) {
    parsedArgs = rawArgs;
  }

  const endpoint = `https://thienphucnt--${spec.actor}.apify.actor/mcp`;
  const payload = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: toolName,
      arguments: parsedArgs,
    },
  };
  const compactPayload = JSON.stringify(payload);
  const shellSafePayload = compactPayload.replace(/'/g, "'\\''");

  const curlSnippet = [
    `curl -sS -X POST "${endpoint}" \\`,
    `  -H "Authorization: Bearer <APIFY_TOKEN>" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Accept: application/json, text/event-stream" \\`,
    `  -d '${shellSafePayload}'`,
  ].join("\n");

  const fetchSnippet = [
    `const token = process.env.APIFY_TOKEN || "<APIFY_TOKEN>";`,
    `const res = await fetch("${endpoint}", {`,
    `  method: "POST",`,
    `  headers: {`,
    `    "Authorization": \`Bearer \${token}\`,`,
    `    "Content-Type": "application/json",`,
    `    "Accept": "application/json, text/event-stream",`,
    `  },`,
    `  body: JSON.stringify(${JSON.stringify(payload, null, 2)}),`,
    `});`,
    `const body = await res.json();`,
    `if (body.error?.code === -32029) {`,
    `  // Blocked before Actor.charge() ($0.000 billed): 10/min or 50/session guard`,
    `  console.warn("Rate/session guard:", body.error.data);`,
    `} else {`,
    `  console.log(body.result);`,
    `}`,
  ].join("\n");

  return {
    toolName,
    actorSlug: spec.actor,
    price: spec.price,
    endpoint,
    payload,
    curlSnippet,
    fetchSnippet,
  };
}

const ERROR_TROUBLESHOOTING_MATRIX = [
  {
    code: "-32029",
    category: "jsonrpc",
    title: "Rate or Session Cap Reached (10/min, 50/session)",
    charge: "$0.000 billed (blocked before Actor.charge())",
    cause: "Container sliding-window limiter hit 10 tools/call attempts per minute or 50 calls per session.",
    fix: "Wait retryAfterSeconds before retrying, or open a new session when sessionLimitReached is true. Verify container health first.",
    diagMode: "health",
  },
  {
    code: "-32002",
    category: "jsonrpc",
    title: "PPE Limit or Unknown MCP Tool (-32002)",
    charge: "$0.000 billed on unknown tool",
    cause: "Apify Pay-Per-Event (PPE) spending cap reached on the caller account, or tool name does not match tools/list.",
    fix: "Call tools/list to confirm exact tool names and check your Apify PPE limit. Use memory=256 (0.25 CU) for minimal compute overhead.",
    diagMode: "tools_list",
  },
  {
    code: "-32602",
    category: "jsonrpc",
    title: "Invalid Params / Zod Schema Mismatch (-32602)",
    charge: "$0.000 billed (blocked before Actor.charge())",
    cause: "Missing required argument or invalid parameter type in params.arguments.",
    fix: "Validate your JSON-RPC payload in the MCP Validator above and verify required fields before calling Standby /mcp.",
    diagMode: "rest_256",
  },
  {
    code: "SSRF_BLOCKED",
    category: "ssrf",
    title: "SSRF Guard Blocked Private or Local URL",
    charge: "$0.000 billed (blocked before fetch)",
    cause: "Input URL resolved to localhost, 127.0.0.0/8, 10/8, 172.16/12, 192.168/16, 169.254/16, ::1, or redirected to a private host.",
    fix: "Pass only public HTTP(S) business URLs. Test with the default public demo URL at memory=256 first.",
    diagMode: "rest_256",
  },
  {
    code: "HTTP 401 / 403",
    category: "auth",
    title: "Missing or Invalid Authorization Bearer Token",
    charge: "$0.000 billed (rejected at gateway)",
    cause: "Missing, expired, or malformed Authorization: Bearer <APIFY_TOKEN> header on /mcp or api.apify.com.",
    fix: "Export APIFY_TOKEN in your environment and pass -H \"Authorization: Bearer <APIFY_TOKEN>\" (never in query strings).",
    diagMode: "health",
  },
];

function buildErrorDiagnosticCurl(actorSlug, diagMode) {
  const safeSlug = MCP_ACTOR_SLUGS.includes(actorSlug)
    ? actorSlug
    : "shopify-catalog-techstack-mcp";
  const healthCmd = `curl -sS -H "Authorization: Bearer <APIFY_TOKEN>" "https://thienphucnt--${safeSlug}.apify.actor/health"`;
  if (diagMode === "tools_list") {
    return [
      healthCmd,
      "",
      `curl -sS -X POST "https://thienphucnt--${safeSlug}.apify.actor/mcp" \\`,
      `  -H "Authorization: Bearer <APIFY_TOKEN>" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`,
    ].join("\n");
  }
  if (diagMode === "rest_256") {
    return [
      healthCmd,
      "",
      `curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~${safeSlug}/run-sync-get-dataset-items?memory=256" \\`,
      `  -H "Authorization: Bearer <APIFY_TOKEN>" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '{}'`,
    ].join("\n");
  }
  return [
    healthCmd,
    "",
    `# Run batch sync at 256 MB (0.25 CU)`,
    `curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~${safeSlug}/run-sync-get-dataset-items?memory=256" \\`,
    `  -H "Authorization: Bearer <APIFY_TOKEN>" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{}'`,
  ].join("\n");
}

function renderErrorTroubleshooting() {
  if (typeof document === "undefined") return;
  const actorEl = document.getElementById("err-actor-select");
  const filterEl = document.getElementById("err-filter-select");
  const listEl = document.getElementById("error-matrix-list");
  const diagCurlEl = document.getElementById("err-diag-curl");
  const diagMetaEl = document.getElementById("err-diag-meta");
  const diagRunLink = document.getElementById("err-diag-run-link");
  const copyDiagBtn = document.getElementById("btn-copy-err-diag");
  if (!actorEl || !filterEl || !listEl || !diagCurlEl) return;

  let activeDiagMode = "health";

  function updateDiagnosticSnippet() {
    const slug = actorEl.value;
    if (diagMetaEl) {
      diagMetaEl.textContent = `Diagnostic curl for ${slug} (/health + memory=256)`;
    }
    if (diagRunLink) {
      diagRunLink.href = `https://apify.com/thienphucnt/${slug}?memory=256`;
    }
    diagCurlEl.textContent = buildErrorDiagnosticCurl(slug, activeDiagMode);
  }

  function renderRows() {
    const category = filterEl.value;
    const rows = ERROR_TROUBLESHOOTING_MATRIX.filter(
      (item) => category === "all" || item.category === category
    );
    listEl.innerHTML = "";
    for (const item of rows) {
      const li = document.createElement("li");
      li.className = "change-item change-breaking";
      li.style.display = "flex";
      li.style.flexDirection = "column";
      li.style.gap = "0.4rem";

      const top = document.createElement("div");
      top.style.display = "flex";
      top.style.flexWrap = "wrap";
      top.style.justifyContent = "space-between";
      top.style.alignItems = "center";
      top.style.gap = "0.5rem";

      const titleWrap = document.createElement("div");
      titleWrap.style.display = "flex";
      titleWrap.style.alignItems = "center";
      titleWrap.style.gap = "0.5rem";

      const codeBadge = document.createElement("code");
      codeBadge.className = "change-type";
      codeBadge.textContent = item.code;

      const titleStrong = document.createElement("strong");
      titleStrong.textContent = item.title;

      titleWrap.appendChild(codeBadge);
      titleWrap.appendChild(titleStrong);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "btn-copy";
      actionBtn.textContent = "Load Diagnostic curl";
      actionBtn.addEventListener("click", () => {
        activeDiagMode = item.diagMode;
        updateDiagnosticSnippet();
      });

      top.appendChild(titleWrap);
      top.appendChild(actionBtn);

      const detail = document.createElement("span");
      detail.className = "change-detail";
      detail.textContent = `${item.charge} | Cause: ${item.cause} Fix: ${item.fix}`;

      li.appendChild(top);
      li.appendChild(detail);
      listEl.appendChild(li);
    }
    updateDiagnosticSnippet();
  }

  actorEl.addEventListener("change", updateDiagnosticSnippet);
  filterEl.addEventListener("change", renderRows);
  if (copyDiagBtn) {
    copyDiagBtn.addEventListener("click", async () => {
      const original = copyDiagBtn.textContent;
      try {
        await navigator.clipboard.writeText(diagCurlEl.textContent || "");
        copyDiagBtn.textContent = "Copied";
      } catch {
        copyDiagBtn.textContent = "Copy failed";
      }
      setTimeout(() => {
        copyDiagBtn.textContent = original;
      }, 1500);
    });
  }

  renderRows();
}

const DEFAULT_MCP_MAX_CALLS_PER_MINUTE = 10;
const DEFAULT_MCP_MAX_CALLS_PER_SESSION = 50;

function parsePpeUsd(priceLabel) {
  const num = Number(String(priceLabel || "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(num) && num > 0 ? num : 0.002;
}

function calculateMcpRateBudget(options) {
  const opts = options || {};
  const toolName =
    opts.toolName && Object.prototype.hasOwnProperty.call(MCP_TOOL_CATALOG, opts.toolName)
      ? opts.toolName
      : "get_shopify_catalog";
  const toolMeta = MCP_TOOL_CATALOG[toolName];
  const actorSlug = toolMeta.actor;
  const ppePerCall = parsePpeUsd(toolMeta.price);

  const callsPerMinute = Math.max(1, Number(opts.callsPerMinute) || 1);
  const callsPerSession = Math.max(1, Number(opts.callsPerSession) || 1);
  const sessionsPerDay = Math.max(1, Number(opts.sessionsPerDay) || 1);
  const avgSecondsPerCall = Math.max(0.5, Number(opts.avgSecondsPerCall) || 2);

  const maxCallsPerMinute =
    opts.maxCallsPerMinute === undefined || opts.maxCallsPerMinute === ""
      ? DEFAULT_MCP_MAX_CALLS_PER_MINUTE
      : Math.max(0, Number(opts.maxCallsPerMinute) || 0);
  const maxCallsPerSession =
    opts.maxCallsPerSession === undefined || opts.maxCallsPerSession === ""
      ? DEFAULT_MCP_MAX_CALLS_PER_SESSION
      : Math.max(0, Number(opts.maxCallsPerSession) || 0);

  const minuteThrottled = maxCallsPerMinute > 0 && callsPerMinute > maxCallsPerMinute;
  const sessionCapped = maxCallsPerSession > 0 && callsPerSession > maxCallsPerSession;
  const billedCallsPerSession =
    maxCallsPerSession > 0 ? Math.min(callsPerSession, maxCallsPerSession) : callsPerSession;
  const blockedCallsPerSession = Math.max(0, callsPerSession - billedCallsPerSession);

  const sessionPpeUsd = billedCallsPerSession * ppePerCall;
  const monthlyBilledCalls = billedCallsPerSession * sessionsPerDay * 30;
  const monthlyPpeUsd = monthlyBilledCalls * ppePerCall;
  const monthlyCuHours =
    ((monthlyBilledCalls * avgSecondsPerCall) / 3600) * 0.25;
  const monthlyComputeUsd = monthlyCuHours * 0.3;
  const monthlyTotalUsd = monthlyPpeUsd + monthlyComputeUsd;

  const status =
    minuteThrottled || sessionCapped ? "GUARD -32029" : "OK";

  const summaryLines = [
    `Actor: ${actorSlug} | Tool: ${toolName} (${toolMeta.price}/call)`,
    `E1-015 Guard: MCP_MAX_CALLS_PER_MINUTE=${maxCallsPerMinute}, MCP_MAX_CALLS_PER_SESSION=${maxCallsPerSession}`,
    `Per Session: ${billedCallsPerSession} billed calls ($${sessionPpeUsd.toFixed(3)} PPE), ${blockedCallsPerSession} session-capped (-32029, $0.000 billed)`,
    minuteThrottled
      ? `Burst Warning: ${callsPerMinute}/min exceeds MCP_MAX_CALLS_PER_MINUTE=${maxCallsPerMinute}; excess calls return JSON-RPC -32029 with retryAfterSeconds at $0.000 charge.`
      : `Burst Rate: ${callsPerMinute}/min fits inside MCP_MAX_CALLS_PER_MINUTE=${maxCallsPerMinute || "disabled"}.`,
    `30-Day Estimate (${sessionsPerDay} sessions/day): ${monthlyBilledCalls} billed calls | PPE $${monthlyPpeUsd.toFixed(2)} + 256 MB (0.25 CU, ${monthlyCuHours.toFixed(3)} CU-hr) $${monthlyComputeUsd.toFixed(2)} = $${monthlyTotalUsd.toFixed(2)}/mo`,
    "",
    `# /health probe (never rate-limited)`,
    `curl -sS -H "Authorization: Bearer <APIFY_TOKEN>" "https://thienphucnt--${actorSlug}.apify.actor/health"`,
  ];

  return {
    actorSlug,
    toolName,
    ppePerCall,
    callsPerMinute,
    callsPerSession,
    sessionsPerDay,
    avgSecondsPerCall,
    maxCallsPerMinute,
    maxCallsPerSession,
    minuteThrottled,
    sessionCapped,
    billedCallsPerSession,
    blockedCallsPerSession,
    sessionPpeUsd,
    monthlyBilledCalls,
    monthlyPpeUsd,
    monthlyCuHours,
    monthlyComputeUsd,
    monthlyTotalUsd,
    status,
    summaryText: summaryLines.join("\n"),
  };
}

function initMcpRateBudget() {
  if (typeof document === "undefined") return;
  const actorEl = document.getElementById("budget-actor-select");
  const toolEl = document.getElementById("budget-tool-select");
  const callsPerMinEl = document.getElementById("budget-calls-per-min");
  const callsPerSessEl = document.getElementById("budget-calls-per-session");
  const sessPerDayEl = document.getElementById("budget-sessions-per-day");
  const avgSecEl = document.getElementById("budget-avg-seconds");
  const maxMinEl = document.getElementById("budget-max-per-min");
  const maxSessEl = document.getElementById("budget-max-per-session");
  const resetBtn = document.getElementById("btn-budget-reset");
  const runLink = document.getElementById("budget-run-link");
  const copyBtn = document.getElementById("btn-copy-budget-summary");
  const statGuard = document.getElementById("budget-stat-guard");
  const statPpe = document.getElementById("budget-stat-ppe");
  const statCompute = document.getElementById("budget-stat-compute");
  const statTotal = document.getElementById("budget-stat-total");
  const outputEl = document.getElementById("budget-summary-output");

  if (!actorEl || !toolEl || !outputEl) return;

  function populateToolsForActor(slug) {
    const matching = Object.entries(MCP_TOOL_CATALOG).filter(
      ([, meta]) => meta.actor === slug
    );
    toolEl.innerHTML = "";
    for (const [name, meta] of matching) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = `${name} (${meta.price})`;
      toolEl.appendChild(opt);
    }
  }

  function updateBudget() {
    const res = calculateMcpRateBudget({
      actorSlug: actorEl.value,
      toolName: toolEl.value,
      callsPerMinute: callsPerMinEl.value,
      callsPerSession: callsPerSessEl.value,
      sessionsPerDay: sessPerDayEl.value,
      avgSecondsPerCall: avgSecEl.value,
      maxCallsPerMinute: maxMinEl.value,
      maxCallsPerSession: maxSessEl.value,
    });
    if (statGuard) statGuard.textContent = res.status;
    if (statPpe) statPpe.textContent = `$${res.monthlyPpeUsd.toFixed(2)}`;
    if (statCompute) statCompute.textContent = `$${res.monthlyComputeUsd.toFixed(2)}`;
    if (statTotal) statTotal.textContent = `$${res.monthlyTotalUsd.toFixed(2)}`;
    if (runLink) {
      runLink.href = `https://apify.com/thienphucnt/${res.actorSlug}?memory=256`;
    }
    outputEl.textContent = res.summaryText;
  }

  actorEl.addEventListener("change", () => {
    populateToolsForActor(actorEl.value);
    updateBudget();
  });

  [toolEl, callsPerMinEl, callsPerSessEl, sessPerDayEl, avgSecEl, maxMinEl, maxSessEl].forEach(
    (el) => {
      if (el) el.addEventListener("input", updateBudget);
      if (el) el.addEventListener("change", updateBudget);
    }
  );

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      callsPerMinEl.value = "6";
      callsPerSessEl.value = "25";
      sessPerDayEl.value = "4";
      avgSecEl.value = "2";
      maxMinEl.value = String(DEFAULT_MCP_MAX_CALLS_PER_MINUTE);
      maxSessEl.value = String(DEFAULT_MCP_MAX_CALLS_PER_SESSION);
      updateBudget();
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const original = copyBtn.textContent;
      try {
        await navigator.clipboard.writeText(outputEl.textContent || "");
        copyBtn.textContent = "Copied";
      } catch {
        copyBtn.textContent = "Copy failed";
      }
      setTimeout(() => {
        copyBtn.textContent = original;
      }, 1500);
    });
  }

  populateToolsForActor(actorEl.value);
  updateBudget();
}

const REGULATORY_ISSUE_ARCHIVE_CI_PRESETS = {
  "reg-sec": {
    mode: "regulatory-feed",
    target: "securities-and-exchange-commission",
    ciks: "0000320193",
    limit: 20,
    commitMode: "changes-only",
    snapshotPath: "snapshots/status-page-sla-snapshot.json",
    note: "Monitors Federal Register SEC rules and SEC EDGAR 10-K/10-Q/8-K filings daily in n8n and opens a GitHub Issue on new alerts ($0.005/feed + $0.002/diff at 256 MB).",
  },
  "reg-fed": {
    mode: "regulatory-feed",
    target: "federal-trade-commission",
    ciks: "",
    limit: 25,
    commitMode: "changes-only",
    snapshotPath: "snapshots/status-page-sla-snapshot.json",
    note: "Monitors Federal Register agency rules and notices without SEC CIK filtering and opens a GitHub Issue when diff.hasChanges is true.",
  },
  "sla-archive": {
    mode: "status-sla-archive",
    target: "https://www.githubstatus.com/api/v2/summary.json",
    ciks: "true",
    limit: 20,
    commitMode: "changes-only",
    snapshotPath: "snapshots/status-page-sla-snapshot.json",
    note: "Archives normalized vendor status, component health, and MTTR SLA JSON into your repo weekly or on demand ($0.005/page + $0.002/diff at 256 MB).",
  },
};

function buildRegulatoryIssueArchiveCiSnippets(opts) {
  const mode =
    opts && opts.mode === "status-sla-archive" ? "status-sla-archive" : "regulatory-feed";
  const defaultTarget =
    mode === "status-sla-archive"
      ? "https://www.githubstatus.com/api/v2/summary.json"
      : "securities-and-exchange-commission";
  const target = (opts && opts.target ? String(opts.target).trim() : "") || defaultTarget;
  const ciksRaw = opts && opts.ciks !== undefined ? String(opts.ciks).trim() : "";
  const limit = Math.max(1, Math.min(200, Number(opts && opts.limit) || 20));
  const commitMode =
    opts && opts.commitMode === "always" ? "always" : "changes-only";
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const snapshotPath =
    (opts && opts.snapshotPath ? String(opts.snapshotPath).trim() : "") ||
    "snapshots/status-page-sla-snapshot.json";

  if (mode === "status-sla-archive") {
    const includeResolved = ciksRaw.toLowerCase() !== "false";
    const payload = {
      statusUrls: [target],
      includeResolved: includeResolved,
      snapshotStoreKey: "github-actions-sla-archive",
      computeDiff: true,
    };
    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const statusUrlsFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    const ciCommand =
      "gh workflow run status-page-sla-json-archive-commit.yml \\\n" +
      '  --repo "' +
      repo +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      String(includeResolved) +
      '" \\\n' +
      '  -f snapshot_path="' +
      snapshotPath +
      '" \\\n' +
      '  -f commit_mode="' +
      commitMode +
      '"';

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "gh workflow run status-page-sla-json-archive-commit.yml",
      ciCommand: ciCommand,
    };
  }

  const agencies = target
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ciks = ciksRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const payload = {
    source: "auto",
    agencies: agencies.length > 0 ? agencies : ["securities-and-exchange-commission"],
    ciks: ciks,
    forms: ["10-K", "10-Q", "8-K"],
    secUserAgent: "RegulatoryGitHubBot/1.0 (compliance@example.com)",
    maxItems: limit,
    snapshotKey: "REGULATORY_ALERT_SNAPSHOTS",
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  const ciCommand =
    "# Import n8n/regulatory-feed-github-issue.json with env vars:\n" +
    "# APIFY_TOKEN, GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO\n" +
    "gh issue list --repo " +
    JSON.stringify(repo) +
    ' --label "regulatory-feed" --limit 10';

  return {
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: regulatory-feed-github-issue.json + gh issue list",
    ciCommand: ciCommand,
  };
}

function initRegulatoryIssueArchiveCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("riaci-mode");
  const targetEl = document.getElementById("riaci-target");
  const ciksEl = document.getElementById("riaci-ciks");
  const limitEl = document.getElementById("riaci-limit");
  const commitModeEl = document.getElementById("riaci-commit-mode");
  const repoEl = document.getElementById("riaci-repo");
  const snapshotPathEl = document.getElementById("riaci-snapshot-path");
  const summaryEl = document.getElementById("riaci-summary");
  const payloadEl = document.getElementById("riaci-payload-code");
  const curlEl = document.getElementById("riaci-curl-code");
  const ciLabelEl = document.getElementById("riaci-ci-label");
  const ciEl = document.getElementById("riaci-ci-code");
  const copyPayloadBtn = document.getElementById("riaci-copy-payload");
  const copyCurlBtn = document.getElementById("riaci-copy-curl");
  const copyCiBtn = document.getElementById("riaci-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-riaci-preset]"));

  if (!modeEl || !targetEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = REGULATORY_ISSUE_ARCHIVE_CI_PRESETS["reg-sec"].note;

  function render() {
    const result = buildRegulatoryIssueArchiveCiSnippets({
      mode: modeEl.value,
      target: targetEl.value,
      ciks: ciksEl ? ciksEl.value : "0000320193",
      limit: limitEl ? limitEl.value : 20,
      commitMode: commitModeEl ? commitModeEl.value : "changes-only",
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
      snapshotPath: snapshotPathEl
        ? snapshotPathEl.value
        : "snapshots/status-page-sla-snapshot.json",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) summaryEl.textContent = activeNote;
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-riaci-preset") || "reg-sec";
      const preset = REGULATORY_ISSUE_ARCHIVE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      targetEl.value = preset.target;
      if (ciksEl) ciksEl.value = preset.ciks;
      if (limitEl) limitEl.value = String(preset.limit);
      if (commitModeEl) commitModeEl.value = preset.commitMode;
      if (snapshotPathEl) snapshotPathEl.value = preset.snapshotPath;
      activeNote = preset.note;
      render();
    });
  }

  modeEl.addEventListener("change", () => {
    if (
      modeEl.value === "status-sla-archive" &&
      !targetEl.value.startsWith("http")
    ) {
      targetEl.value = "https://www.githubstatus.com/api/v2/summary.json";
      if (ciksEl) ciksEl.value = "true";
      activeNote = REGULATORY_ISSUE_ARCHIVE_CI_PRESETS["sla-archive"].note;
    } else if (
      modeEl.value === "regulatory-feed" &&
      targetEl.value.startsWith("http")
    ) {
      targetEl.value = "securities-and-exchange-commission";
      if (ciksEl) ciksEl.value = "0000320193";
      activeNote = REGULATORY_ISSUE_ARCHIVE_CI_PRESETS["reg-sec"].note;
    }
    render();
  });

  [targetEl, ciksEl, limitEl, commitModeEl, repoEl, snapshotPathEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_NOTION_ISSUE_CI_PRESETS = {
  "notion-github": {
    mode: "status-notion",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "STATUS_SNAPSHOTS",
    includeResolved: false,
    issueMode: "always",
    issueLabel: "sla-watch",
    note: "Polls GitHub Status at 256 MB (0.25 CU) and creates a Notion database page when diff.hasChanges, degraded indicator, or active incidents appear.",
  },
  "notion-cloudflare": {
    mode: "status-notion",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    snapshotStoreKey: "CLOUDFLARE_STATUS_SNAPSHOTS",
    includeResolved: false,
    issueMode: "changes-only",
    issueLabel: "sla-watch",
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) and syncs incident changes into Notion using Notion REST API v2022-06-28.",
  },
  "issue-digest": {
    mode: "status-issue",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "github-actions-issue-sla",
    includeResolved: true,
    issueMode: "always",
    issueLabel: "sla-watch",
    note: "Runs weekly in GitHub Actions at 256 MB, writes a vendor status & MTTR table to $GITHUB_STEP_SUMMARY, and upserts a tracking GitHub issue.",
  },
};

function buildStatusNotionIssueCiSnippets(opts) {
  const mode = opts && opts.mode === "status-issue" ? "status-issue" : "status-notion";
  const statusUrl =
    (opts && opts.statusUrl ? String(opts.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const snapshotStoreKey =
    (opts && opts.snapshotStoreKey ? String(opts.snapshotStoreKey).trim() : "") ||
    (mode === "status-issue" ? "github-actions-issue-sla" : "STATUS_SNAPSHOTS");
  const includeResolved =
    opts && opts.includeResolved !== undefined ? Boolean(opts.includeResolved) : false;
  const issueMode =
    opts && opts.issueMode === "changes-only" ? "changes-only" : "always";
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const issueLabel =
    (opts && opts.issueLabel ? String(opts.issueLabel).trim() : "") || "sla-watch";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: 20,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-issue") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-issue-digest.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f issue_mode="' +
      issueMode +
      '" \\\n' +
      '  -f issue_label="' +
      issueLabel.replace(/"/g, '\\"') +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-issue-digest.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-notion-database.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export NOTION_TOKEN="<your-notion-integration-token>"\n' +
    'export NOTION_DATABASE_ID="<your-notion-database-id>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-notion-database.json (Notion API 2022-06-28)",
    ciCommand: n8nCommand,
  };
}

function initStatusNotionIssueCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-nici-mode");
  const urlEl = document.getElementById("sla-nici-url");
  const storeKeyEl = document.getElementById("sla-nici-store-key");
  const issueModeEl = document.getElementById("sla-nici-issue-mode");
  const repoEl = document.getElementById("sla-nici-repo");
  const issueLabelEl = document.getElementById("sla-nici-issue-label");
  const includeResolvedEl = document.getElementById("sla-nici-include-resolved");
  const summaryEl = document.getElementById("sla-nici-summary");
  const payloadEl = document.getElementById("sla-nici-payload-code");
  const curlEl = document.getElementById("sla-nici-curl-code");
  const ciLabelEl = document.getElementById("sla-nici-ci-label");
  const ciEl = document.getElementById("sla-nici-ci-code");
  const copyPayloadBtn = document.getElementById("sla-nici-copy-payload");
  const copyCurlBtn = document.getElementById("sla-nici-copy-curl");
  const copyCiBtn = document.getElementById("sla-nici-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-nici-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_NOTION_ISSUE_CI_PRESETS["notion-github"].note;

  function render() {
    const result = buildStatusNotionIssueCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      snapshotStoreKey: storeKeyEl ? storeKeyEl.value : "STATUS_SNAPSHOTS",
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      issueMode: issueModeEl ? issueModeEl.value : "always",
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
      issueLabel: issueLabelEl ? issueLabelEl.value : "sla-watch",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-nici-preset") || "notion-github";
      const preset = STATUS_NOTION_ISSUE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (storeKeyEl) storeKeyEl.value = preset.snapshotStoreKey;
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (issueModeEl) issueModeEl.value = preset.issueMode;
      if (issueLabelEl) issueLabelEl.value = preset.issueLabel;
      activeNote = preset.note;
      render();
    });
  }

  [modeEl, urlEl, storeKeyEl, issueModeEl, repoEl, issueLabelEl, includeResolvedEl].forEach(
    (el) => {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    }
  );

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_LINEAR_PR_CI_PRESETS = {
  "linear-github": {
    mode: "status-linear",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "STATUS_LINEAR_SNAPSHOTS",
    includeResolved: false,
    commentMode: "always",
    failOnChanges: false,
    note: "Polls GitHub Status every 15 min at 256 MB (0.25 CU) and creates a Linear issue via GraphQL when incidents or degradations appear.",
  },
  "linear-cloudflare": {
    mode: "status-linear",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    snapshotStoreKey: "STATUS_LINEAR_SNAPSHOTS",
    includeResolved: false,
    commentMode: "changes-only",
    failOnChanges: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) and creates a Linear issue via GraphQL when status changes or active incidents are detected.",
  },
  "pr-summary-ci": {
    mode: "status-pr-summary",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "status-page-sla-pr-snapshots",
    includeResolved: true,
    commentMode: "always",
    failOnChanges: false,
    note: "Runs in GitHub Actions at 256 MB, writes a vendor status & incident summary table to $GITHUB_STEP_SUMMARY, and upserts a PR comment.",
  },
};

function buildStatusLinearPrCiSnippets(opts) {
  const mode = opts && opts.mode === "status-pr-summary" ? "status-pr-summary" : "status-linear";
  const statusUrl =
    (opts && opts.statusUrl ? String(opts.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const snapshotStoreKey =
    (opts && opts.snapshotStoreKey ? String(opts.snapshotStoreKey).trim() : "") ||
    (mode === "status-pr-summary"
      ? "status-page-sla-pr-snapshots"
      : "STATUS_LINEAR_SNAPSHOTS");
  const includeResolved =
    opts && opts.includeResolved !== undefined ? Boolean(opts.includeResolved) : false;
  const commentMode =
    opts && opts.commentMode === "changes-only" ? "changes-only" : "always";
  const failOnChanges = Boolean(opts && opts.failOnChanges);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: 20,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-pr-summary") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-pr-summary.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f comment_mode="' +
      commentMode +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-pr-summary.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-linear-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export LINEAR_API_KEY="<your-linear-api-key>"\n' +
    'export LINEAR_TEAM_ID="<your-linear-team-id>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-linear-issue.json (Linear GraphQL API)",
    ciCommand: n8nCommand,
  };
}

function initStatusLinearPrCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-lpc-mode");
  const urlEl = document.getElementById("sla-lpc-url");
  const storeKeyEl = document.getElementById("sla-lpc-store-key");
  const commentModeEl = document.getElementById("sla-lpc-comment-mode");
  const repoEl = document.getElementById("sla-lpc-repo");
  const includeResolvedEl = document.getElementById("sla-lpc-include-resolved");
  const failChangesEl = document.getElementById("sla-lpc-fail-changes");
  const summaryEl = document.getElementById("sla-lpc-summary");
  const payloadEl = document.getElementById("sla-lpc-payload-code");
  const curlEl = document.getElementById("sla-lpc-curl-code");
  const ciLabelEl = document.getElementById("sla-lpc-ci-label");
  const ciEl = document.getElementById("sla-lpc-ci-code");
  const copyPayloadBtn = document.getElementById("sla-lpc-copy-payload");
  const copyCurlBtn = document.getElementById("sla-lpc-copy-curl");
  const copyCiBtn = document.getElementById("sla-lpc-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-lpc-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_LINEAR_PR_CI_PRESETS["linear-github"].note;

  function render() {
    const result = buildStatusLinearPrCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      snapshotStoreKey: storeKeyEl ? storeKeyEl.value : "STATUS_LINEAR_SNAPSHOTS",
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      commentMode: commentModeEl ? commentModeEl.value : "always",
      failOnChanges: failChangesEl ? failChangesEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-lpc-preset") || "linear-github";
      const preset = STATUS_LINEAR_PR_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (storeKeyEl) storeKeyEl.value = preset.snapshotStoreKey;
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (commentModeEl) commentModeEl.value = preset.commentMode;
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  [modeEl, urlEl, storeKeyEl, commentModeEl, repoEl, includeResolvedEl, failChangesEl].forEach(
    (el) => {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    }
  );

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_JIRA_RELEASE_CI_PRESETS = {
  "jira-github": {
    mode: "status-jira",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "STATUS_SLA_JIRA_SNAPSHOTS",
    includeResolved: false,
    failOnDegraded: true,
    note: "Polls GitHub Status every 15 min at 256 MB (0.25 CU) and creates a Jira Cloud issue via REST API v3 when degraded components or incidents appear.",
  },
  "jira-cloudflare": {
    mode: "status-jira",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    snapshotStoreKey: "STATUS_SLA_JIRA_SNAPSHOTS",
    includeResolved: false,
    failOnDegraded: true,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) and creates a Jira Cloud issue via REST API v3 when status changes or active incidents are detected.",
  },
  "release-gate-ci": {
    mode: "status-release-gate",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    snapshotStoreKey: "status-page-sla-release-gate",
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs in GitHub Actions at 256 MB, writes a vendor SLA & degraded component table to $GITHUB_STEP_SUMMARY, and gates releases when fail_on_degraded=true.",
  },
};

function buildStatusJiraReleaseCiSnippets(opts) {
  const mode =
    opts && opts.mode === "status-release-gate" ? "status-release-gate" : "status-jira";
  const statusUrl =
    (opts && opts.statusUrl ? String(opts.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const snapshotStoreKey =
    (opts && opts.snapshotStoreKey ? String(opts.snapshotStoreKey).trim() : "") ||
    (mode === "status-release-gate"
      ? "status-page-sla-release-gate"
      : "STATUS_SLA_JIRA_SNAPSHOTS");
  const includeResolved =
    opts && opts.includeResolved !== undefined ? Boolean(opts.includeResolved) : false;
  const failOnDegraded =
    opts && opts.failOnDegraded !== undefined ? Boolean(opts.failOnDegraded) : true;
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: 20,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-release-gate") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-release-gate.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-release-gate.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-jira-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export JIRA_BASE_URL="https://your-org.atlassian.net"\n' +
    'export JIRA_BASIC_AUTH="<base64-email-colon-api-token>"\n' +
    'export JIRA_PROJECT_KEY="OPS"\n' +
    "# 3. Configure Fetch Status Page & SLA Diff (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-jira-issue.json (Jira Cloud REST API v3)",
    ciCommand: n8nCommand,
  };
}

function initStatusJiraReleaseCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-jrc-mode");
  const urlEl = document.getElementById("sla-jrc-url");
  const storeKeyEl = document.getElementById("sla-jrc-store-key");
  const repoEl = document.getElementById("sla-jrc-repo");
  const includeResolvedEl = document.getElementById("sla-jrc-include-resolved");
  const failDegradedEl = document.getElementById("sla-jrc-fail-degraded");
  const summaryEl = document.getElementById("sla-jrc-summary");
  const payloadEl = document.getElementById("sla-jrc-payload-code");
  const curlEl = document.getElementById("sla-jrc-curl-code");
  const ciLabelEl = document.getElementById("sla-jrc-ci-label");
  const ciEl = document.getElementById("sla-jrc-ci-code");
  const copyPayloadBtn = document.getElementById("sla-jrc-copy-payload");
  const copyCurlBtn = document.getElementById("sla-jrc-copy-curl");
  const copyCiBtn = document.getElementById("sla-jrc-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-jrc-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_JIRA_RELEASE_CI_PRESETS["jira-github"].note;

  function render() {
    const result = buildStatusJiraReleaseCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      snapshotStoreKey: storeKeyEl ? storeKeyEl.value : "STATUS_SLA_JIRA_SNAPSHOTS",
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : true,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-jrc-preset") || "jira-github";
      const preset = STATUS_JIRA_RELEASE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (storeKeyEl) storeKeyEl.value = preset.snapshotStoreKey;
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [modeEl, urlEl, storeKeyEl, repoEl, includeResolvedEl, failDegradedEl].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_PAGERDUTY_CI_PRESETS = {
  "pd-github": {
    mode: "status-pagerduty",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    severity: "critical",
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and triggers a PagerDuty Events API v2 incident when degraded components, active incidents, or status changes appear.",
  },
  "pd-cloudflare": {
    mode: "status-pagerduty",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    severity: "error",
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) and routes degraded SLA incidents to PagerDuty /v2/enqueue with severity=error.",
  },
  "pd-ci-gate": {
    mode: "status-pagerduty-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    severity: "critical",
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs in GitHub Actions at 256 MB, writes an SLA table to $GITHUB_STEP_SUMMARY, triggers optional PagerDuty /v2/enqueue alerts, and fails the job when fail_on_degraded=true.",
  },
};

function buildStatusPagerdutyCiSnippets(opts) {
  const mode =
    opts && opts.mode === "status-pagerduty-ci" ? "status-pagerduty-ci" : "status-pagerduty";
  const statusUrl =
    (opts && opts.statusUrl ? String(opts.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode =
    opts && opts.alertMode === "always" ? "always" : "degraded-only";
  const validSeverities = new Set(["critical", "error", "warning", "info"]);
  const severity =
    opts && validSeverities.has(String(opts.severity || "").trim())
      ? String(opts.severity).trim()
      : "critical";
  const includeResolved =
    opts && opts.includeResolved !== undefined ? Boolean(opts.includeResolved) : true;
  const failOnDegraded =
    opts && opts.failOnDegraded !== undefined ? Boolean(opts.failOnDegraded) : false;
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    includeResolved: includeResolved,
    maxIncidents: 20,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-pagerduty-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-pagerduty.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f severity="' +
      severity +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f max_incidents="20" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-pagerduty.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-pagerduty.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export PAGERDUTY_ROUTING_KEY="<your-pagerduty-events-v2-routing-key>"\n' +
    "# 3. Configure Fetch Status Page SLA (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | includeResolved: " +
    String(includeResolved) +
    " | severity: " +
    severity +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-pagerduty.json (PagerDuty Events API v2)",
    ciCommand: n8nCommand,
  };
}

function initStatusPagerdutyCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-pd-mode");
  const urlEl = document.getElementById("sla-pd-url");
  const alertModeEl = document.getElementById("sla-pd-alert-mode");
  const severityEl = document.getElementById("sla-pd-severity");
  const repoEl = document.getElementById("sla-pd-repo");
  const includeResolvedEl = document.getElementById("sla-pd-include-resolved");
  const failDegradedEl = document.getElementById("sla-pd-fail-degraded");
  const summaryEl = document.getElementById("sla-pd-summary");
  const payloadEl = document.getElementById("sla-pd-payload-code");
  const curlEl = document.getElementById("sla-pd-curl-code");
  const ciLabelEl = document.getElementById("sla-pd-ci-label");
  const ciEl = document.getElementById("sla-pd-ci-code");
  const copyPayloadBtn = document.getElementById("sla-pd-copy-payload");
  const copyCurlBtn = document.getElementById("sla-pd-copy-curl");
  const copyCiBtn = document.getElementById("sla-pd-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-pd-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_PAGERDUTY_CI_PRESETS["pd-github"].note;

  function render() {
    const result = buildStatusPagerdutyCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "degraded-only",
      severity: severityEl ? severityEl.value : "critical",
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : true,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-pd-preset") || "pd-github";
      const preset = STATUS_PAGERDUTY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (severityEl) severityEl.value = preset.severity;
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [modeEl, urlEl, alertModeEl, severityEl, repoEl, includeResolvedEl, failDegradedEl].forEach(
    (el) => {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    }
  );

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_AIRTABLE_CI_PRESETS = {
  "at-github": {
    mode: "status-airtable",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    tableName: "Status Page SLA",
    syncMode: "degraded-only",
    snapshotStoreKey: "STATUS_AIRTABLE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: false,
    failOnDegraded: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and creates an Airtable REST API v0 record only when diff.hasChanges, overallIndicator, or active incidents indicate degradation.",
  },
  "at-cloudflare": {
    mode: "status-airtable",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    tableName: "Status Page SLA",
    syncMode: "always",
    snapshotStoreKey: "CLOUDFLARE_AIRTABLE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and logs every snapshot summary to Airtable.",
  },
  "at-ci-gate": {
    mode: "status-airtable-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    tableName: "Status Page SLA",
    syncMode: "degraded-only",
    snapshotStoreKey: "STATUS_AIRTABLE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs status-page-sla-airtable.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, syncs optional Airtable records, and fails the job when fail_on_degraded=true.",
  },
};

function buildStatusAirtableCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-airtable-ci" ? "status-airtable-ci" : "status-airtable";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const tableName =
    (o.tableName ? String(o.tableName).trim() : "") || "Status Page SLA";
  const syncMode = o.syncMode === "always" ? "always" : "degraded-only";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "STATUS_AIRTABLE_SNAPSHOTS";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : false;
  const failOnDegraded =
    o.failOnDegraded !== undefined ? Boolean(o.failOnDegraded) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-airtable-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-airtable.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f airtable_table_name="' +
      tableName.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f sync_mode="' +
      syncMode +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f max_incidents="' +
      maxIncidents +
      '" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-airtable.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-airtable.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export AIRTABLE_TOKEN="<your-airtable-pat>"\n' +
    'export AIRTABLE_BASE_ID="<your-airtable-base-id>"\n' +
    'export AIRTABLE_TABLE_NAME="' +
    tableName +
    '"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-airtable.json (Airtable REST API v0)",
    ciCommand: n8nCommand,
  };
}

function initStatusAirtableCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-at-mode");
  const urlEl = document.getElementById("sla-at-url");
  const tableNameEl = document.getElementById("sla-at-table-name");
  const syncModeEl = document.getElementById("sla-at-sync-mode");
  const snapshotKeyEl = document.getElementById("sla-at-snapshot-key");
  const repoEl = document.getElementById("sla-at-repo");
  const maxIncidentsEl = document.getElementById("sla-at-max-incidents");
  const includeResolvedEl = document.getElementById("sla-at-include-resolved");
  const failDegradedEl = document.getElementById("sla-at-fail-degraded");
  const summaryEl = document.getElementById("sla-at-summary");
  const payloadEl = document.getElementById("sla-at-payload-code");
  const curlEl = document.getElementById("sla-at-curl-code");
  const ciLabelEl = document.getElementById("sla-at-ci-label");
  const ciEl = document.getElementById("sla-at-ci-code");
  const copyPayloadBtn = document.getElementById("sla-at-copy-payload");
  const copyCurlBtn = document.getElementById("sla-at-copy-curl");
  const copyCiBtn = document.getElementById("sla-at-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-at-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_AIRTABLE_CI_PRESETS["at-github"].note;

  function render() {
    const result = buildStatusAirtableCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      tableName: tableNameEl ? tableNameEl.value : "Status Page SLA",
      syncMode: syncModeEl ? syncModeEl.value : "degraded-only",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "STATUS_AIRTABLE_SNAPSHOTS",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-at-preset") || "at-github";
      const preset = STATUS_AIRTABLE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (tableNameEl) tableNameEl.value = preset.tableName;
      if (syncModeEl) syncModeEl.value = preset.syncMode;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    tableNameEl,
    syncModeEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failDegradedEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_DATADOG_CI_PRESETS = {
  "dd-github": {
    mode: "status-datadog",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    priority: "normal",
    snapshotStoreKey: "STATUS_DATADOG_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and posts a Datadog Events API v1 event only when diff.hasChanges, overallIndicator, or active incidents indicate degradation.",
  },
  "dd-cloudflare": {
    mode: "status-datadog",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    priority: "low",
    snapshotStoreKey: "CLOUDFLARE_DATADOG_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and posts a low-priority Datadog summary event on every run.",
  },
  "dd-ci-gate": {
    mode: "status-datadog-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    priority: "normal",
    snapshotStoreKey: "STATUS_DATADOG_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs status-page-sla-datadog.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Datadog event, and fails the job when fail_on_degraded=true.",
  },
};

function buildStatusDatadogCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-datadog-ci" ? "status-datadog-ci" : "status-datadog";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode = o.alertMode === "always" ? "always" : "degraded-only";
  const priority = o.priority === "low" ? "low" : "normal";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "STATUS_DATADOG_SNAPSHOTS";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : true;
  const failOnDegraded =
    o.failOnDegraded !== undefined ? Boolean(o.failOnDegraded) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-datadog-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-datadog.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f max_incidents="' +
      maxIncidents +
      '" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-datadog.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-datadog.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export DATADOG_API_KEY="<your-datadog-api-key>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-datadog.json (Datadog Events API v1)",
    ciCommand: n8nCommand,
  };
}

function initStatusDatadogCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-dd-mode");
  const urlEl = document.getElementById("sla-dd-url");
  const alertModeEl = document.getElementById("sla-dd-alert-mode");
  const priorityEl = document.getElementById("sla-dd-priority");
  const snapshotKeyEl = document.getElementById("sla-dd-snapshot-key");
  const repoEl = document.getElementById("sla-dd-repo");
  const maxIncidentsEl = document.getElementById("sla-dd-max-incidents");
  const includeResolvedEl = document.getElementById("sla-dd-include-resolved");
  const failDegradedEl = document.getElementById("sla-dd-fail-degraded");
  const summaryEl = document.getElementById("sla-dd-summary");
  const payloadEl = document.getElementById("sla-dd-payload-code");
  const curlEl = document.getElementById("sla-dd-curl-code");
  const ciLabelEl = document.getElementById("sla-dd-ci-label");
  const ciEl = document.getElementById("sla-dd-ci-code");
  const copyPayloadBtn = document.getElementById("sla-dd-copy-payload");
  const copyCurlBtn = document.getElementById("sla-dd-copy-curl");
  const copyCiBtn = document.getElementById("sla-dd-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-dd-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_DATADOG_CI_PRESETS["dd-github"].note;

  function render() {
    const result = buildStatusDatadogCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "degraded-only",
      priority: priorityEl ? priorityEl.value : "normal",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "STATUS_DATADOG_SNAPSHOTS",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : true,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-dd-preset") || "dd-github";
      const preset = STATUS_DATADOG_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (priorityEl) priorityEl.value = preset.priority;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    priorityEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failDegradedEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_OPSGENIE_CI_PRESETS = {
  "og-github": {
    mode: "status-opsgenie",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    priority: "P2",
    snapshotStoreKey: "STATUS_OPSGENIE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and creates an Opsgenie Alerts API v2 alert only when diff.hasChanges, overallIndicator, or active incidents indicate degradation.",
  },
  "og-cloudflare": {
    mode: "status-opsgenie",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    priority: "P4",
    snapshotStoreKey: "CLOUDFLARE_OPSGENIE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and creates a low-priority Opsgenie summary alert on every run.",
  },
  "og-ci-gate": {
    mode: "status-opsgenie-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    priority: "P2",
    snapshotStoreKey: "STATUS_OPSGENIE_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: true,
    note: "Runs status-page-sla-opsgenie.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, creates an optional Opsgenie alert, and fails the job when fail_on_incidents=true.",
  },
};

function buildStatusOpsgenieCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-opsgenie-ci" ? "status-opsgenie-ci" : "status-opsgenie";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode = o.alertMode === "always" ? "always" : "degraded-only";
  const rawPriority = o.priority ? String(o.priority).trim() : "P2";
  const priority = ["P1", "P2", "P3", "P4", "P5"].includes(rawPriority) ? rawPriority : "P2";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "STATUS_OPSGENIE_SNAPSHOTS";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : true;
  const failOnIncidents =
    o.failOnIncidents !== undefined ? Boolean(o.failOnIncidents) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-opsgenie-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-opsgenie.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f max_incidents="' +
      maxIncidents +
      '" \\\n' +
      '  -f fail_on_incidents="' +
      (failOnIncidents ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-opsgenie.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-opsgenie.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export OPSGENIE_API_KEY="<your-opsgenie-api-key>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-opsgenie.json (Opsgenie Alerts API v2)",
    ciCommand: n8nCommand,
  };
}

function initStatusOpsgenieCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-og-mode");
  const urlEl = document.getElementById("sla-og-url");
  const alertModeEl = document.getElementById("sla-og-alert-mode");
  const priorityEl = document.getElementById("sla-og-priority");
  const snapshotKeyEl = document.getElementById("sla-og-snapshot-key");
  const repoEl = document.getElementById("sla-og-repo");
  const maxIncidentsEl = document.getElementById("sla-og-max-incidents");
  const includeResolvedEl = document.getElementById("sla-og-include-resolved");
  const failIncidentsEl = document.getElementById("sla-og-fail-incidents");
  const summaryEl = document.getElementById("sla-og-summary");
  const payloadEl = document.getElementById("sla-og-payload-code");
  const curlEl = document.getElementById("sla-og-curl-code");
  const ciLabelEl = document.getElementById("sla-og-ci-label");
  const ciEl = document.getElementById("sla-og-ci-code");
  const copyPayloadBtn = document.getElementById("sla-og-copy-payload");
  const copyCurlBtn = document.getElementById("sla-og-copy-curl");
  const copyCiBtn = document.getElementById("sla-og-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-og-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_OPSGENIE_CI_PRESETS["og-github"].note;

  function render() {
    const result = buildStatusOpsgenieCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "degraded-only",
      priority: priorityEl ? priorityEl.value : "P2",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "STATUS_OPSGENIE_SNAPSHOTS",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : true,
      failOnIncidents: failIncidentsEl ? failIncidentsEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-og-preset") || "og-github";
      const preset = STATUS_OPSGENIE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (priorityEl) priorityEl.value = preset.priority;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failIncidentsEl) failIncidentsEl.checked = Boolean(preset.failOnIncidents);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    priorityEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failIncidentsEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_GRAFANA_CI_PRESETS = {
  "gf-github": {
    mode: "status-grafana",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    annotationMode: "degraded-only",
    dashboardUid: "",
    snapshotStoreKey: "STATUS_GRAFANA_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and posts a Grafana /api/annotations event only when diff.hasChanges, overallIndicator, or active incidents indicate degradation.",
  },
  "gf-cloudflare": {
    mode: "status-grafana",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    annotationMode: "always",
    dashboardUid: "vendor-sla-uid",
    snapshotStoreKey: "CLOUDFLARE_GRAFANA_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and posts a Grafana summary annotation on every run.",
  },
  "gf-ci-gate": {
    mode: "status-grafana-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    annotationMode: "degraded-only",
    dashboardUid: "vendor-sla-uid",
    snapshotStoreKey: "STATUS_GRAFANA_SNAPSHOTS",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncidents: true,
    note: "Runs status-page-sla-grafana.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Grafana annotation, and fails the job when fail_on_incidents=true.",
  },
};

function buildStatusGrafanaCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-grafana-ci" ? "status-grafana-ci" : "status-grafana";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const annotationMode = o.annotationMode === "always" ? "always" : "degraded-only";
  const dashboardUid = o.dashboardUid ? String(o.dashboardUid).trim() : "";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "STATUS_GRAFANA_SNAPSHOTS";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : true;
  const failOnIncidents =
    o.failOnIncidents !== undefined ? Boolean(o.failOnIncidents) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-grafana-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-grafana.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f annotation_mode="' +
      annotationMode +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f max_incidents="' +
      maxIncidents +
      '" \\\n' +
      '  -f fail_on_incidents="' +
      (failOnIncidents ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-grafana.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-grafana.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GRAFANA_URL="https://grafana.example.com"\n' +
    'export GRAFANA_API_TOKEN="<your-grafana-service-account-token>"\n' +
    (dashboardUid
      ? 'export GRAFANA_DASHBOARD_UID="' + dashboardUid.replace(/"/g, '\\"') + '"\n'
      : '# Optional: export GRAFANA_DASHBOARD_UID="vendor-sla-uid"\n') +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-grafana.json (Grafana Annotations API)",
    ciCommand: n8nCommand,
  };
}

function initStatusGrafanaCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-gf-mode");
  const urlEl = document.getElementById("sla-gf-url");
  const annotationModeEl = document.getElementById("sla-gf-annotation-mode");
  const dashboardUidEl = document.getElementById("sla-gf-dashboard-uid");
  const snapshotKeyEl = document.getElementById("sla-gf-snapshot-key");
  const repoEl = document.getElementById("sla-gf-repo");
  const maxIncidentsEl = document.getElementById("sla-gf-max-incidents");
  const includeResolvedEl = document.getElementById("sla-gf-include-resolved");
  const failIncidentsEl = document.getElementById("sla-gf-fail-incidents");
  const summaryEl = document.getElementById("sla-gf-summary");
  const payloadEl = document.getElementById("sla-gf-payload-code");
  const curlEl = document.getElementById("sla-gf-curl-code");
  const ciLabelEl = document.getElementById("sla-gf-ci-label");
  const ciEl = document.getElementById("sla-gf-ci-code");
  const copyPayloadBtn = document.getElementById("sla-gf-copy-payload");
  const copyCurlBtn = document.getElementById("sla-gf-copy-curl");
  const copyCiBtn = document.getElementById("sla-gf-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-gf-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_GRAFANA_CI_PRESETS["gf-github"].note;

  function render() {
    const result = buildStatusGrafanaCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      annotationMode: annotationModeEl ? annotationModeEl.value : "degraded-only",
      dashboardUid: dashboardUidEl ? dashboardUidEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "STATUS_GRAFANA_SNAPSHOTS",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : true,
      failOnIncidents: failIncidentsEl ? failIncidentsEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-gf-preset") || "gf-github";
      const preset = STATUS_GRAFANA_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (annotationModeEl) annotationModeEl.value = preset.annotationMode;
      if (dashboardUidEl) dashboardUidEl.value = preset.dashboardUid;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failIncidentsEl) failIncidentsEl.checked = Boolean(preset.failOnIncidents);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    annotationModeEl,
    dashboardUidEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failIncidentsEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_GCHAT_CI_PRESETS = {
  "gc-github": {
    mode: "status-gchat",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "changes-only",
    snapshotStoreKey: "status-page-gchat-snapshots",
    maxIncidents: 20,
    includeResolved: false,
    failOnDegraded: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and posts a Google Chat message when diff.hasChanged, diff.statusChanged, or diff.newIncidents indicates a status change.",
  },
  "gc-cloudflare": {
    mode: "status-gchat",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    snapshotStoreKey: "cloudflare-gchat-snapshots",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and posts a Google Chat SLA summary on every run.",
  },
  "gc-ci-gate": {
    mode: "status-gchat-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    snapshotStoreKey: "github-actions-sla-gchat",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs status-page-sla-gchat.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Google Chat alert when degraded, and fails the job when fail_on_degraded=true.",
  },
};

function buildStatusGchatCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-gchat-ci" ? "status-gchat-ci" : "status-gchat";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "degraded-only"
      ? o.alertMode
      : "changes-only";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "status-page-gchat-snapshots";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : false;
  const failOnDegraded =
    o.failOnDegraded !== undefined ? Boolean(o.failOnDegraded) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-gchat-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-gchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-gchat.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-gchat.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GOOGLE_CHAT_WEBHOOK_URL="https://chat.googleapis.com/v1/spaces/.../messages?key=...&token=..."\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-gchat.json (Google Chat Webhook)",
    ciCommand: n8nCommand,
  };
}

function initStatusGchatCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-gc-mode");
  const urlEl = document.getElementById("sla-gc-url");
  const alertModeEl = document.getElementById("sla-gc-alert-mode");
  const snapshotKeyEl = document.getElementById("sla-gc-snapshot-key");
  const repoEl = document.getElementById("sla-gc-repo");
  const maxIncidentsEl = document.getElementById("sla-gc-max-incidents");
  const includeResolvedEl = document.getElementById("sla-gc-include-resolved");
  const failDegradedEl = document.getElementById("sla-gc-fail-degraded");
  const summaryEl = document.getElementById("sla-gc-summary");
  const payloadEl = document.getElementById("sla-gc-payload-code");
  const curlEl = document.getElementById("sla-gc-curl-code");
  const ciLabelEl = document.getElementById("sla-gc-ci-label");
  const ciEl = document.getElementById("sla-gc-ci-code");
  const copyPayloadBtn = document.getElementById("sla-gc-copy-payload");
  const copyCurlBtn = document.getElementById("sla-gc-copy-curl");
  const copyCiBtn = document.getElementById("sla-gc-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-gc-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_GCHAT_CI_PRESETS["gc-github"].note;

  function render() {
    const result = buildStatusGchatCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "status-page-gchat-snapshots",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-gc-preset") || "gc-github";
      const preset = STATUS_GCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failDegradedEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_TELEGRAM_CI_PRESETS = {
  "tg-github": {
    mode: "status-telegram",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "changes-only",
    snapshotStoreKey: "status-page-telegram-snapshots",
    maxIncidents: 20,
    includeResolved: false,
    failOnDegraded: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and posts a Telegram Bot sendMessage alert when diff.hasChanged, diff.statusChanged, or diff.newIncidents indicates a status change.",
  },
  "tg-cloudflare": {
    mode: "status-telegram",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    snapshotStoreKey: "cloudflare-telegram-snapshots",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and posts a Telegram Bot SLA summary on every run.",
  },
  "tg-ci-gate": {
    mode: "status-telegram-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    snapshotStoreKey: "github-actions-sla-telegram",
    maxIncidents: 20,
    includeResolved: true,
    failOnDegraded: true,
    note: "Runs status-page-sla-telegram.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Telegram Bot alert when degraded, and fails the job when fail_on_degraded=true.",
  },
};

function buildStatusTelegramCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-telegram-ci" ? "status-telegram-ci" : "status-telegram";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "degraded-only"
      ? o.alertMode
      : "changes-only";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "status-page-telegram-snapshots";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : false;
  const failOnDegraded =
    o.failOnDegraded !== undefined ? Boolean(o.failOnDegraded) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-telegram-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-telegram.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_degraded="' +
      (failOnDegraded ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-telegram.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-telegram.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export TELEGRAM_BOT_TOKEN="<your-telegram-bot-token>"\n' +
    'export TELEGRAM_CHAT_ID="<your-telegram-chat-id>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-telegram.json (Telegram Bot API)",
    ciCommand: n8nCommand,
  };
}

function initStatusTelegramCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-tg-mode");
  const urlEl = document.getElementById("sla-tg-url");
  const alertModeEl = document.getElementById("sla-tg-alert-mode");
  const snapshotKeyEl = document.getElementById("sla-tg-snapshot-key");
  const repoEl = document.getElementById("sla-tg-repo");
  const maxIncidentsEl = document.getElementById("sla-tg-max-incidents");
  const includeResolvedEl = document.getElementById("sla-tg-include-resolved");
  const failDegradedEl = document.getElementById("sla-tg-fail-degraded");
  const summaryEl = document.getElementById("sla-tg-summary");
  const payloadEl = document.getElementById("sla-tg-payload-code");
  const curlEl = document.getElementById("sla-tg-curl-code");
  const ciLabelEl = document.getElementById("sla-tg-ci-label");
  const ciEl = document.getElementById("sla-tg-ci-code");
  const copyPayloadBtn = document.getElementById("sla-tg-copy-payload");
  const copyCurlBtn = document.getElementById("sla-tg-copy-curl");
  const copyCiBtn = document.getElementById("sla-tg-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-tg-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_TELEGRAM_CI_PRESETS["tg-github"].note;

  function render() {
    const result = buildStatusTelegramCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "status-page-telegram-snapshots",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-tg-preset") || "tg-github";
      const preset = STATUS_TELEGRAM_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failDegradedEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_RESEND_CI_PRESETS = {
  "rs-github": {
    mode: "status-resend",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "changes-only",
    snapshotStoreKey: "status-page-resend-snapshots",
    maxIncidents: 20,
    includeResolved: false,
    failOnChanges: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and sends a Resend email alert when diff.hasChanges or overallIndicator indicates a status change.",
  },
  "rs-cloudflare": {
    mode: "status-resend",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    snapshotStoreKey: "cloudflare-resend-snapshots",
    maxIncidents: 20,
    includeResolved: true,
    failOnChanges: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and sends a Resend SLA email digest on every run.",
  },
  "rs-ci-gate": {
    mode: "status-resend-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "degraded-only",
    snapshotStoreKey: "github-actions-sla-resend",
    maxIncidents: 20,
    includeResolved: true,
    failOnChanges: true,
    note: "Runs status-page-sla-resend.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, sends an optional Resend email alert when degraded, and fails the job when fail_on_changes=true.",
  },
};

function buildStatusResendCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "status-resend-ci" ? "status-resend-ci" : "status-resend";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "degraded-only"
      ? o.alertMode
      : "changes-only";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "status-page-resend-snapshots";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : false;
  const failOnChanges =
    o.failOnChanges !== undefined ? Boolean(o.failOnChanges) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-resend-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-resend.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-resend.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-resend.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export RESEND_API_KEY="<your-resend-api-key>"\n' +
    'export RESEND_TO_EMAIL="<alerts@yourcompany.com>"\n' +
    "# 3. Configure Fetch & Diff Vendor Status (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-resend.json (Resend Email API)",
    ciCommand: n8nCommand,
  };
}

function initStatusResendCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-rs-mode");
  const urlEl = document.getElementById("sla-rs-url");
  const alertModeEl = document.getElementById("sla-rs-alert-mode");
  const snapshotKeyEl = document.getElementById("sla-rs-snapshot-key");
  const repoEl = document.getElementById("sla-rs-repo");
  const maxIncidentsEl = document.getElementById("sla-rs-max-incidents");
  const includeResolvedEl = document.getElementById("sla-rs-include-resolved");
  const failChangesEl = document.getElementById("sla-rs-fail-changes");
  const summaryEl = document.getElementById("sla-rs-summary");
  const payloadEl = document.getElementById("sla-rs-payload-code");
  const curlEl = document.getElementById("sla-rs-curl-code");
  const ciLabelEl = document.getElementById("sla-rs-ci-label");
  const ciEl = document.getElementById("sla-rs-ci-code");
  const copyPayloadBtn = document.getElementById("sla-rs-copy-payload");
  const copyCurlBtn = document.getElementById("sla-rs-copy-curl");
  const copyCiBtn = document.getElementById("sla-rs-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-rs-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_RESEND_CI_PRESETS["rs-github"].note;

  function render() {
    const result = buildStatusResendCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "status-page-resend-snapshots",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnChanges: failChangesEl ? failChangesEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-rs-preset") || "rs-github";
      const preset = STATUS_RESEND_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failChangesEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const SHOPIFY_NTFY_CI_PRESETS = {
  "shopify-ntfy-allbirds": {
    mode: "shopify-ntfy-n8n",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 50,
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: false,
    note: "Polls Allbirds catalog and tech stack at 256 MB (0.25 CU) and sends an ntfy.sh push alert when discounted products or catalog changes are detected.",
  },
  "shopify-ntfy-gymshark": {
    mode: "shopify-ntfy-n8n",
    storeUrl: "https://www.gymshark.com",
    alertMode: "always",
    maxProductsPerStore: 50,
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: false,
    note: "Polls Gymshark catalog and tech stack at 256 MB (0.25 CU) and sends an ntfy.sh push summary on every run.",
  },
  "shopify-ntfy-ci": {
    mode: "shopify-ntfy-ci",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: true,
    note: "Runs shopify-catalog-ntfy.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY catalog table, sends an optional ntfy.sh push alert, and fails the job when fail_on_changes=true.",
  },
};

function buildShopifyNtfyCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "shopify-ntfy-ci" ? "shopify-ntfy-ci" : "shopify-ntfy-n8n";
  const storeUrl =
    (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "changes-only"
      ? o.alertMode
      : "discounted-only";
  const parsedMax =
    o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 50;
  const maxProductsPerStore =
    Number.isFinite(parsedMax) && parsedMax > 0
      ? Math.min(5000, Math.floor(parsedMax))
      : 50;
  const includeTechStack =
    o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
  const includeCollections =
    o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;
  const failOnChanges =
    o.failOnChanges !== undefined ? Boolean(o.failOnChanges) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    storeUrls: [storeUrl],
    maxProductsPerStore: maxProductsPerStore,
    includeTechStack: includeTechStack,
    includeCollections: includeCollections,
    requestDelayMs: 250,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "shopify-ntfy-ci") {
    const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run shopify-catalog-ntfy.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      maxProductsPerStore +
      '" \\\n' +
      '  -f include_tech_stack="' +
      (includeTechStack ? "true" : "false") +
      '" \\\n' +
      '  -f include_collections="' +
      (includeCollections ? "true" : "false") +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run shopify-catalog-ntfy.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/shopify-catalog-ntfy.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export NTFY_TOPIC="<your-ntfy-topic>"\n' +
    'export NTFY_BASE_URL="https://ntfy.sh"\n' +
    "# Optional if using a protected ntfy server:\n" +
    'export NTFY_TOKEN="<your-ntfy-bearer-token>"\n' +
    "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
    "#    storeUrls: " +
    JSON.stringify([storeUrl]) +
    " | maxProductsPerStore: " +
    maxProductsPerStore +
    " | includeTechStack: " +
    String(includeTechStack) +
    " | includeCollections: " +
    String(includeCollections) +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: shopify-catalog-ntfy.json (ntfy.sh Push)",
    ciCommand: n8nCommand,
  };
}

function initShopifyNtfyCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("shopify-ntfy-mode");
  const urlEl = document.getElementById("shopify-ntfy-url");
  const alertModeEl = document.getElementById("shopify-ntfy-alert-mode");
  const maxProductsEl = document.getElementById("shopify-ntfy-max-products");
  const repoEl = document.getElementById("shopify-ntfy-repo");
  const techStackEl = document.getElementById("shopify-ntfy-tech-stack");
  const collectionsEl = document.getElementById("shopify-ntfy-collections");
  const failChangesEl = document.getElementById("shopify-ntfy-fail-changes");
  const summaryEl = document.getElementById("shopify-ntfy-summary");
  const payloadEl = document.getElementById("shopify-ntfy-payload-code");
  const curlEl = document.getElementById("shopify-ntfy-curl-code");
  const ciLabelEl = document.getElementById("shopify-ntfy-ci-label");
  const ciEl = document.getElementById("shopify-ntfy-ci-code");
  const copyPayloadBtn = document.getElementById("shopify-ntfy-copy-payload");
  const copyCurlBtn = document.getElementById("shopify-ntfy-copy-curl");
  const copyCiBtn = document.getElementById("shopify-ntfy-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-shopify-ntfy-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = SHOPIFY_NTFY_CI_PRESETS["shopify-ntfy-allbirds"].note;

  function render() {
    const result = buildShopifyNtfyCiSnippets({
      mode: modeEl.value,
      storeUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
      maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 50,
      includeTechStack: techStackEl ? techStackEl.checked : true,
      includeCollections: collectionsEl ? collectionsEl.checked : true,
      failOnChanges: failChangesEl ? failChangesEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-shopify-ntfy-preset") || "shopify-ntfy-allbirds";
      const preset = SHOPIFY_NTFY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.storeUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxProductsEl) maxProductsEl.value = String(preset.maxProductsPerStore);
      if (techStackEl) techStackEl.checked = Boolean(preset.includeTechStack);
      if (collectionsEl) collectionsEl.checked = Boolean(preset.includeCollections);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    maxProductsEl,
    repoEl,
    techStackEl,
    collectionsEl,
    failChangesEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const STATUS_PAGE_MATTERMOST_CI_PRESETS = {
  "mm-github": {
    mode: "status-mattermost-n8n",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "changes-only",
    snapshotStoreKey: "status-page-sla-mattermost-snapshots",
    maxIncidents: 20,
    includeResolved: false,
    failOnIncident: false,
    note: "Polls GitHub Status at 256 MB (0.25 CU) and posts a Mattermost incoming webhook alert only when incidents or component statuses change or degrade.",
  },
  "mm-cloudflare": {
    mode: "status-mattermost-n8n",
    statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
    alertMode: "always",
    snapshotStoreKey: "cloudflare-mattermost-snapshots",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncident: false,
    note: "Polls Cloudflare Status at 256 MB (0.25 CU) with includeResolved=true and posts a Mattermost SLA summary on every run.",
  },
  "mm-ci-gate": {
    mode: "status-mattermost-ci",
    statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
    alertMode: "changes-only",
    snapshotStoreKey: "github-actions-sla-mattermost",
    maxIncidents: 20,
    includeResolved: true,
    failOnIncident: true,
    note: "Runs status-page-sla-mattermost.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Mattermost webhook alert, and fails the job when fail_on_incident=true.",
  },
};

function buildStatusPageMattermostCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "status-mattermost-ci" ? "status-mattermost-ci" : "status-mattermost-n8n";
  const statusUrl =
    (o.statusUrl ? String(o.statusUrl).trim() : "") ||
    "https://www.githubstatus.com/api/v2/summary.json";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "status-page-sla-mattermost-snapshots";
  const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
  const maxIncidents =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;
  const includeResolved =
    o.includeResolved !== undefined ? Boolean(o.includeResolved) : false;
  const failOnIncident =
    o.failOnIncident !== undefined ? Boolean(o.failOnIncident) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    statusUrls: [statusUrl],
    snapshotStoreKey: snapshotStoreKey,
    includeResolved: includeResolved,
    maxIncidents: maxIncidents,
    computeDiff: true,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "status-mattermost-ci") {
    const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run status-page-sla-mattermost.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f status_urls_json="' +
      statusUrlsFlag +
      '" \\\n' +
      '  -f include_resolved="' +
      (includeResolved ? "true" : "false") +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_incident="' +
      (failOnIncident ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run status-page-sla-mattermost.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/status-page-sla-mattermost.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATTERMOST_WEBHOOK_URL="https://mattermost.example.com/hooks/<hook-id>"\n' +
    "# 3. Configure Run Status Page SLA Monitor (Apify) node with:\n" +
    "#    statusUrls: " +
    JSON.stringify([statusUrl]) +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | includeResolved: " +
    String(includeResolved) +
    " | maxIncidents: " +
    maxIncidents +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: status-page-sla-mattermost.json (Mattermost Webhook)",
    ciCommand: n8nCommand,
  };
}

function initStatusPageMattermostCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("sla-mm-mode");
  const urlEl = document.getElementById("sla-mm-url");
  const alertModeEl = document.getElementById("sla-mm-alert-mode");
  const snapshotKeyEl = document.getElementById("sla-mm-snapshot-key");
  const repoEl = document.getElementById("sla-mm-repo");
  const maxIncidentsEl = document.getElementById("sla-mm-max-incidents");
  const includeResolvedEl = document.getElementById("sla-mm-include-resolved");
  const failIncidentEl = document.getElementById("sla-mm-fail-incident");
  const summaryEl = document.getElementById("sla-mm-summary");
  const payloadEl = document.getElementById("sla-mm-payload-code");
  const curlEl = document.getElementById("sla-mm-curl-code");
  const ciLabelEl = document.getElementById("sla-mm-ci-label");
  const ciEl = document.getElementById("sla-mm-ci-code");
  const copyPayloadBtn = document.getElementById("sla-mm-copy-payload");
  const copyCurlBtn = document.getElementById("sla-mm-copy-curl");
  const copyCiBtn = document.getElementById("sla-mm-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-sla-mm-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = STATUS_PAGE_MATTERMOST_CI_PRESETS["mm-github"].note;

  function render() {
    const result = buildStatusPageMattermostCiSnippets({
      mode: modeEl.value,
      statusUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      snapshotStoreKey: snapshotKeyEl
        ? snapshotKeyEl.value
        : "status-page-sla-mattermost-snapshots",
      maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
      includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
      failOnIncident: failIncidentEl ? failIncidentEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sla-mm-preset") || "mm-github";
      const preset = STATUS_PAGE_MATTERMOST_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.statusUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
      if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
      if (failIncidentEl) failIncidentEl.checked = Boolean(preset.failOnIncident);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    snapshotKeyEl,
    repoEl,
    maxIncidentsEl,
    includeResolvedEl,
    failIncidentEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const SHOPIFY_ZULIP_CI_PRESETS = {
  "shopify-zulip-allbirds": {
    mode: "shopify-zulip-n8n",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Allbirds catalog and tech stack at 256 MB (0.25 CU) and posts a Zulip stream alert when discounted products are detected.",
  },
  "shopify-zulip-gymshark": {
    mode: "shopify-zulip-n8n",
    storeUrl: "https://www.gymshark.com",
    alertMode: "always",
    maxProductsPerStore: 50,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Gymshark catalog and tech stack at 256 MB (0.25 CU) and posts a Zulip stream summary on every run.",
  },
  "shopify-zulip-ci": {
    mode: "shopify-zulip-ci",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: true,
    note: "Runs shopify-catalog-zulip.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY catalog table, sends an optional Zulip webhook alert, and fails the job when fail_on_discounts=true.",
  },
};

function buildShopifyZulipCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "shopify-zulip-ci" ? "shopify-zulip-ci" : "shopify-zulip-n8n";
  const storeUrl =
    (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "changes-only"
      ? o.alertMode
      : "discounted-only";
  const parsedMax =
    o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 25;
  const maxProductsPerStore =
    Number.isFinite(parsedMax) && parsedMax > 0
      ? Math.min(5000, Math.floor(parsedMax))
      : 25;
  const includeTechStack =
    o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
  const includeCollections =
    o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;
  const failOnDiscounts =
    o.failOnDiscounts !== undefined ? Boolean(o.failOnDiscounts) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    storeUrls: [storeUrl],
    maxProductsPerStore: maxProductsPerStore,
    includeTechStack: includeTechStack,
    includeCollections: includeCollections,
    requestDelayMs: 250,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "shopify-zulip-ci") {
    const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run shopify-catalog-zulip.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      maxProductsPerStore +
      '" \\\n' +
      '  -f include_tech_stack="' +
      (includeTechStack ? "true" : "false") +
      '" \\\n' +
      '  -f include_collections="' +
      (includeCollections ? "true" : "false") +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_discounts="' +
      (failOnDiscounts ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run shopify-catalog-zulip.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/shopify-catalog-zulip.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ZULIP_WEBHOOK_URL="https://your-org.zulipchat.com/api/v1/external/slack_incoming?api_key=<your-zulip-bot-key>&stream=ecommerce-alerts"\n' +
    "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
    "#    storeUrls: " +
    JSON.stringify([storeUrl]) +
    " | maxProductsPerStore: " +
    maxProductsPerStore +
    " | includeTechStack: " +
    String(includeTechStack) +
    " | includeCollections: " +
    String(includeCollections) +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: shopify-catalog-zulip.json (Zulip Stream Alert)",
    ciCommand: n8nCommand,
  };
}

function initShopifyZulipCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("shopify-zulip-mode");
  const urlEl = document.getElementById("shopify-zulip-url");
  const alertModeEl = document.getElementById("shopify-zulip-alert-mode");
  const maxProductsEl = document.getElementById("shopify-zulip-max-products");
  const repoEl = document.getElementById("shopify-zulip-repo");
  const techStackEl = document.getElementById("shopify-zulip-tech-stack");
  const collectionsEl = document.getElementById("shopify-zulip-collections");
  const failDiscountsEl = document.getElementById("shopify-zulip-fail-discounts");
  const summaryEl = document.getElementById("shopify-zulip-summary");
  const payloadEl = document.getElementById("shopify-zulip-payload-code");
  const curlEl = document.getElementById("shopify-zulip-curl-code");
  const ciLabelEl = document.getElementById("shopify-zulip-ci-label");
  const ciEl = document.getElementById("shopify-zulip-ci-code");
  const copyPayloadBtn = document.getElementById("shopify-zulip-copy-payload");
  const copyCurlBtn = document.getElementById("shopify-zulip-copy-curl");
  const copyCiBtn = document.getElementById("shopify-zulip-copy-ci");
  const presetBtns = Array.from(document.querySelectorAll("[data-shopify-zulip-preset]"));

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = SHOPIFY_ZULIP_CI_PRESETS["shopify-zulip-allbirds"].note;

  function render() {
    const result = buildShopifyZulipCiSnippets({
      mode: modeEl.value,
      storeUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
      maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 25,
      includeTechStack: techStackEl ? techStackEl.checked : true,
      includeCollections: collectionsEl ? collectionsEl.checked : true,
      failOnDiscounts: failDiscountsEl ? failDiscountsEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-shopify-zulip-preset") || "shopify-zulip-allbirds";
      const preset = SHOPIFY_ZULIP_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.storeUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxProductsEl) maxProductsEl.value = String(preset.maxProductsPerStore);
      if (techStackEl) techStackEl.checked = Boolean(preset.includeTechStack);
      if (collectionsEl) collectionsEl.checked = Boolean(preset.includeCollections);
      if (failDiscountsEl) failDiscountsEl.checked = Boolean(preset.failOnDiscounts);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    maxProductsEl,
    repoEl,
    techStackEl,
    collectionsEl,
    failDiscountsEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const SHOPIFY_ROCKETCHAT_CI_PRESETS = {
  "shopify-rocketchat-allbirds": {
    mode: "shopify-rocketchat-n8n",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Allbirds catalog and tech stack at 256 MB (0.25 CU) and posts a Rocket.Chat webhook alert when discounted products are detected.",
  },
  "shopify-rocketchat-gymshark": {
    mode: "shopify-rocketchat-n8n",
    storeUrl: "https://www.gymshark.com",
    alertMode: "always",
    maxProductsPerStore: 50,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Gymshark catalog and tech stack at 256 MB (0.25 CU) and posts a Rocket.Chat webhook summary on every run.",
  },
  "shopify-rocketchat-ci": {
    mode: "shopify-rocketchat-ci",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: true,
    note: "Runs shopify-catalog-rocketchat.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY catalog table, sends an optional Rocket.Chat webhook alert, and fails the job when fail_on_discounts=true.",
  },
};

function buildShopifyRocketchatCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "shopify-rocketchat-ci"
      ? "shopify-rocketchat-ci"
      : "shopify-rocketchat-n8n";
  const storeUrl =
    (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
  const alertMode =
    o.alertMode === "always" || o.alertMode === "changes-only"
      ? o.alertMode
      : "discounted-only";
  const parsedMax =
    o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 25;
  const maxProductsPerStore =
    Number.isFinite(parsedMax) && parsedMax > 0
      ? Math.min(5000, Math.floor(parsedMax))
      : 25;
  const includeTechStack =
    o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
  const includeCollections =
    o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;
  const failOnDiscounts =
    o.failOnDiscounts !== undefined ? Boolean(o.failOnDiscounts) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    storeUrls: [storeUrl],
    maxProductsPerStore: maxProductsPerStore,
    includeTechStack: includeTechStack,
    includeCollections: includeCollections,
    requestDelayMs: 250,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "shopify-rocketchat-ci") {
    const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run shopify-catalog-rocketchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      maxProductsPerStore +
      '" \\\n' +
      '  -f include_tech_stack="' +
      (includeTechStack ? "true" : "false") +
      '" \\\n' +
      '  -f include_collections="' +
      (includeCollections ? "true" : "false") +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_discounts="' +
      (failOnDiscounts ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run shopify-catalog-rocketchat.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/shopify-catalog-rocketchat.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ROCKETCHAT_WEBHOOK_URL="https://your-rocketchat.example.com/hooks/<hook-id>/<token>"\n' +
    "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
    "#    storeUrls: " +
    JSON.stringify([storeUrl]) +
    " | maxProductsPerStore: " +
    maxProductsPerStore +
    " | includeTechStack: " +
    String(includeTechStack) +
    " | includeCollections: " +
    String(includeCollections) +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: shopify-catalog-rocketchat.json (Rocket.Chat Webhook)",
    ciCommand: n8nCommand,
  };
}

function initShopifyRocketchatCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("shopify-rocketchat-mode");
  const urlEl = document.getElementById("shopify-rocketchat-url");
  const alertModeEl = document.getElementById("shopify-rocketchat-alert-mode");
  const maxProductsEl = document.getElementById("shopify-rocketchat-max-products");
  const repoEl = document.getElementById("shopify-rocketchat-repo");
  const techStackEl = document.getElementById("shopify-rocketchat-tech-stack");
  const collectionsEl = document.getElementById("shopify-rocketchat-collections");
  const failDiscountsEl = document.getElementById("shopify-rocketchat-fail-discounts");
  const summaryEl = document.getElementById("shopify-rocketchat-summary");
  const payloadEl = document.getElementById("shopify-rocketchat-payload-code");
  const curlEl = document.getElementById("shopify-rocketchat-curl-code");
  const ciLabelEl = document.getElementById("shopify-rocketchat-ci-label");
  const ciEl = document.getElementById("shopify-rocketchat-ci-code");
  const copyPayloadBtn = document.getElementById("shopify-rocketchat-copy-payload");
  const copyCurlBtn = document.getElementById("shopify-rocketchat-copy-curl");
  const copyCiBtn = document.getElementById("shopify-rocketchat-copy-ci");
  const presetBtns = Array.from(
    document.querySelectorAll("[data-shopify-rocketchat-preset]")
  );

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote = SHOPIFY_ROCKETCHAT_CI_PRESETS["shopify-rocketchat-allbirds"].note;

  function render() {
    const result = buildShopifyRocketchatCiSnippets({
      mode: modeEl.value,
      storeUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
      maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 25,
      includeTechStack: techStackEl ? techStackEl.checked : true,
      includeCollections: collectionsEl ? collectionsEl.checked : true,
      failOnDiscounts: failDiscountsEl ? failDiscountsEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key =
        btn.getAttribute("data-shopify-rocketchat-preset") ||
        "shopify-rocketchat-allbirds";
      const preset = SHOPIFY_ROCKETCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.storeUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxProductsEl) maxProductsEl.value = String(preset.maxProductsPerStore);
      if (techStackEl) techStackEl.checked = Boolean(preset.includeTechStack);
      if (collectionsEl) techStackEl.checked = Boolean(preset.includeCollections);
      if (failDiscountsEl) failDiscountsEl.checked = Boolean(preset.failOnDiscounts);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    maxProductsEl,
    repoEl,
    techStackEl,
    collectionsEl,
    failDiscountsEl,
  ].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const SHOPIFY_GITLAB_ISSUE_CI_PRESETS = {
  "shopify-gitlab-issue-allbirds": {
    mode: "shopify-gitlab-issue-n8n",
    storeUrl: "https://allbirds.com",
    alertMode: "changes-only",
    maxProductsPerStore: 25,
    gitlabLabels: "shopify-monitor,catalog-signal",
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: false,
    note: "Polls Allbirds catalog and tech stack at 256 MB (0.25 CU) and opens a GitLab Issue via API v4 when discounted products or price changes are detected.",
  },
  "shopify-gitlab-issue-gymshark": {
    mode: "shopify-gitlab-issue-n8n",
    storeUrl: "https://www.gymshark.com",
    alertMode: "always",
    maxProductsPerStore: 50,
    gitlabLabels: "shopify-monitor,competitor-audit",
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: false,
    note: "Polls Gymshark catalog and tech stack at 256 MB (0.25 CU) and opens a GitLab Issue summary on every run.",
  },
  "shopify-gitlab-issue-ci": {
    mode: "shopify-gitlab-issue-ci",
    storeUrl: "https://allbirds.com",
    alertMode: "changes-only",
    maxProductsPerStore: 25,
    gitlabLabels: "shopify-monitor,catalog-signal",
    includeTechStack: true,
    includeCollections: true,
    failOnChanges: true,
    note: "Runs shopify-catalog-gitlab-issue.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY catalog table, opens an optional GitLab Issue via API v4, and fails the job when fail_on_changes=true.",
  },
};

function buildShopifyGitlabIssueCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "shopify-gitlab-issue-ci"
      ? "shopify-gitlab-issue-ci"
      : "shopify-gitlab-issue-n8n";
  const storeUrl =
    (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const parsedMax =
    o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 25;
  const maxProductsPerStore =
    Number.isFinite(parsedMax) && parsedMax > 0
      ? Math.min(5000, Math.floor(parsedMax))
      : 25;
  const gitlabLabels =
    (o.gitlabLabels ? String(o.gitlabLabels).trim() : "") ||
    "shopify-monitor,catalog-signal";
  const includeTechStack =
    o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
  const includeCollections =
    o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;
  const failOnChanges =
    o.failOnChanges !== undefined ? Boolean(o.failOnChanges) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    storeUrls: [storeUrl],
    maxProductsPerStore: maxProductsPerStore,
    includeTechStack: includeTechStack,
    includeCollections: includeCollections,
    requestDelayMs: 250,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "shopify-gitlab-issue-ci") {
    const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run shopify-catalog-gitlab-issue.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      maxProductsPerStore +
      '" \\\n' +
      '  -f include_tech_stack="' +
      (includeTechStack ? "true" : "false") +
      '" \\\n' +
      '  -f include_collections="' +
      (includeCollections ? "true" : "false") +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f gitlab_labels="' +
      gitlabLabels.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run shopify-catalog-gitlab-issue.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/shopify-catalog-gitlab-issue.json\n" +
    "# 2. Export env vars (Authorization: Bearer and PRIVATE-TOKEN header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GITLAB_PROJECT_ID="<your-gitlab-project-id>"\n' +
    'export GITLAB_TOKEN="<your-gitlab-token>"\n' +
    'export GITLAB_BASE_URL="https://gitlab.com"\n' +
    "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
    "#    storeUrls: " +
    JSON.stringify([storeUrl]) +
    " | maxProductsPerStore: " +
    maxProductsPerStore +
    " | includeTechStack: " +
    String(includeTechStack) +
    " | includeCollections: " +
    String(includeCollections) +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: shopify-catalog-gitlab-issue.json (GitLab Issues API v4)",
    ciCommand: n8nCommand,
  };
}

function initShopifyGitlabIssueCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("shopify-gitlab-issue-mode");
  const urlEl = document.getElementById("shopify-gitlab-issue-url");
  const alertModeEl = document.getElementById("shopify-gitlab-issue-alert-mode");
  const maxProductsEl = document.getElementById("shopify-gitlab-issue-max-products");
  const repoEl = document.getElementById("shopify-gitlab-issue-repo");
  const labelsEl = document.getElementById("shopify-gitlab-issue-labels");
  const techStackEl = document.getElementById("shopify-gitlab-issue-tech-stack");
  const collectionsEl = document.getElementById("shopify-gitlab-issue-collections");
  const failChangesEl = document.getElementById("shopify-gitlab-issue-fail-changes");
  const summaryEl = document.getElementById("shopify-gitlab-issue-summary");
  const payloadEl = document.getElementById("shopify-gitlab-issue-payload-code");
  const curlEl = document.getElementById("shopify-gitlab-issue-curl-code");
  const ciLabelEl = document.getElementById("shopify-gitlab-issue-ci-label");
  const ciEl = document.getElementById("shopify-gitlab-issue-ci-code");
  const copyPayloadBtn = document.getElementById("shopify-gitlab-issue-copy-payload");
  const copyCurlBtn = document.getElementById("shopify-gitlab-issue-copy-curl");
  const copyCiBtn = document.getElementById("shopify-gitlab-issue-copy-ci");
  const presetBtns = Array.from(
    document.querySelectorAll("[data-shopify-gitlab-issue-preset]")
  );

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote =
    SHOPIFY_GITLAB_ISSUE_CI_PRESETS["shopify-gitlab-issue-allbirds"].note;

  function render() {
    const result = buildShopifyGitlabIssueCiSnippets({
      mode: modeEl.value,
      storeUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 25,
      gitlabLabels: labelsEl ? labelsEl.value : "shopify-monitor,catalog-signal",
      includeTechStack: techStackEl ? techStackEl.checked : true,
      includeCollections: collectionsEl ? collectionsEl.checked : true,
      failOnChanges: failChangesEl ? failChangesEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote +
        " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key =
        btn.getAttribute("data-shopify-gitlab-issue-preset") ||
        "shopify-gitlab-issue-allbirds";
      const preset = SHOPIFY_GITLAB_ISSUE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.storeUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxProductsEl) maxProductsEl.value = String(preset.maxProductsPerStore);
      if (labelsEl) labelsEl.value = preset.gitlabLabels;
      if (techStackEl) techStackEl.checked = Boolean(preset.includeTechStack);
      if (collectionsEl) collectionsEl.checked = Boolean(preset.includeCollections);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    maxProductsEl,
    repoEl,
    labelsEl,
    techStackEl,
    collectionsEl,
    failChangesEl,
  ].forEach((el) => {
    if (!el) return;
    const evt =
      el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
}

const SHOPIFY_MATRIX_ALERT_CI_PRESETS = {
  "shopify-matrix-allbirds": {
    mode: "shopify-matrix-n8n",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Allbirds catalog and tech stack at 256 MB (0.25 CU) and sends a Matrix Client-Server API v3 room message when discounted products or catalog changes are detected.",
  },
  "shopify-matrix-gymshark": {
    mode: "shopify-matrix-n8n",
    storeUrl: "https://www.gymshark.com",
    alertMode: "always",
    maxProductsPerStore: 50,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: false,
    note: "Polls Gymshark catalog and tech stack at 256 MB (0.25 CU) and posts a Matrix room summary on every run.",
  },
  "shopify-matrix-ci": {
    mode: "shopify-matrix-ci",
    storeUrl: "https://allbirds.com",
    alertMode: "discounted-only",
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
    failOnDiscounts: true,
    note: "Runs shopify-catalog-matrix.yml in GitHub Actions at 256 MB, writes a GITHUB_STEP_SUMMARY catalog table, posts an optional Matrix Client-Server API v3 room message, and fails the job when fail_on_discounts=true.",
  },
};

function buildShopifyMatrixAlertCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "shopify-matrix-ci"
      ? "shopify-matrix-ci"
      : "shopify-matrix-n8n";
  const storeUrl =
    (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
  const alertMode =
    o.alertMode === "always"
      ? "always"
      : o.alertMode === "changes-only"
      ? "changes-only"
      : "discounted-only";
  const parsedMax =
    o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 25;
  const maxProductsPerStore =
    Number.isFinite(parsedMax) && parsedMax > 0
      ? Math.min(5000, Math.floor(parsedMax))
      : 25;
  const includeTechStack =
    o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
  const includeCollections =
    o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;
  const failOnDiscounts =
    o.failOnDiscounts !== undefined ? Boolean(o.failOnDiscounts) : false;
  const repo =
    (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";

  const payload = {
    storeUrls: [storeUrl],
    maxProductsPerStore: maxProductsPerStore,
    includeTechStack: includeTechStack,
    includeCollections: includeCollections,
    requestDelayMs: 250,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "shopify-matrix-ci") {
    const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run shopify-catalog-matrix.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      maxProductsPerStore +
      '" \\\n' +
      '  -f include_tech_stack="' +
      (includeTechStack ? "true" : "false") +
      '" \\\n' +
      '  -f include_collections="' +
      (includeCollections ? "true" : "false") +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_discounts="' +
      (failOnDiscounts ? "true" : "false") +
      '"';

    return {
      mode: mode,
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet: curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run shopify-catalog-matrix.yml",
      ciCommand: ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/shopify-catalog-matrix.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATRIX_HOMESERVER_URL="https://matrix.org"\n' +
    'export MATRIX_ROOM_ID="!<room-id>:matrix.org"\n' +
    'export MATRIX_ACCESS_TOKEN="<your-matrix-access-token>"\n' +
    "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
    "#    storeUrls: " +
    JSON.stringify([storeUrl]) +
    " | maxProductsPerStore: " +
    maxProductsPerStore +
    " | includeTechStack: " +
    String(includeTechStack) +
    " | includeCollections: " +
    String(includeCollections) +
    " | memory=256";

  return {
    mode: mode,
    payloadJson: JSON.stringify(payload, null, 2),
    curlSnippet: curlSnippet,
    ciLabel: "n8n workflow: shopify-catalog-matrix.json (Matrix Client-Server API v3)",
    ciCommand: n8nCommand,
  };
}

function initShopifyMatrixAlertCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("shopify-matrix-mode");
  const urlEl = document.getElementById("shopify-matrix-url");
  const alertModeEl = document.getElementById("shopify-matrix-alert-mode");
  const maxProductsEl = document.getElementById("shopify-matrix-max-products");
  const repoEl = document.getElementById("shopify-matrix-repo");
  const techStackEl = document.getElementById("shopify-matrix-tech-stack");
  const collectionsEl = document.getElementById("shopify-matrix-collections");
  const failDiscountsEl = document.getElementById("shopify-matrix-fail-discounts");
  const summaryEl = document.getElementById("shopify-matrix-summary");
  const payloadEl = document.getElementById("shopify-matrix-payload-code");
  const curlEl = document.getElementById("shopify-matrix-curl-code");
  const ciLabelEl = document.getElementById("shopify-matrix-ci-label");
  const ciEl = document.getElementById("shopify-matrix-ci-code");
  const copyPayloadBtn = document.getElementById("shopify-matrix-copy-payload");
  const copyCurlBtn = document.getElementById("shopify-matrix-copy-curl");
  const copyCiBtn = document.getElementById("shopify-matrix-copy-ci");
  const presetBtns = Array.from(
    document.querySelectorAll("[data-shopify-matrix-preset]")
  );

  if (!modeEl || !urlEl || !payloadEl || !curlEl || !ciEl) return;

  let activeNote =
    SHOPIFY_MATRIX_ALERT_CI_PRESETS["shopify-matrix-allbirds"].note;

  function render() {
    const result = buildShopifyMatrixAlertCiSnippets({
      mode: modeEl.value,
      storeUrl: urlEl.value,
      alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
      maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 25,
      includeTechStack: techStackEl ? techStackEl.checked : true,
      includeCollections: collectionsEl ? collectionsEl.checked : true,
      failOnDiscounts: failDiscountsEl ? failDiscountsEl.checked : false,
      repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
    });
    payloadEl.textContent = result.payloadJson;
    curlEl.textContent = result.curlSnippet;
    ciEl.textContent = result.ciCommand;
    if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote +
        " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key =
        btn.getAttribute("data-shopify-matrix-preset") ||
        "shopify-matrix-allbirds";
      const preset = SHOPIFY_MATRIX_ALERT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      urlEl.value = preset.storeUrl;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxProductsEl) maxProductsEl.value = String(preset.maxProductsPerStore);
      if (techStackEl) techStackEl.checked = Boolean(preset.includeTechStack);
      if (collectionsEl) collectionsEl.checked = Boolean(preset.includeCollections);
      if (failDiscountsEl) failDiscountsEl.checked = Boolean(preset.failOnDiscounts);
      activeNote = preset.note;
      render();
    });
  }

  [
    modeEl,
    urlEl,
    alertModeEl,
    maxProductsEl,
    repoEl,
    techStackEl,
    collectionsEl,
    failDiscountsEl,
  ].forEach((el) => {
    if (!el) return;
    const evt =
      el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener("click", () =>
      copyWithFeedback(copyPayloadBtn, payloadEl.textContent || "")
    );
  }
  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () =>
      copyWithFeedback(copyCurlBtn, curlEl.textContent || "")
    );
  }
  if (copyCiBtn) {
    copyCiBtn.addEventListener("click", () =>
      copyWithFeedback(copyCiBtn, ciEl.textContent || "")
    );
  }

  render();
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
    validateMcpJsonRpc,
    buildMcpCurl,
    buildMcpClientConfig,
    MCP_TOOL_CATALOG,
    MCP_TOOL_SAMPLES,
    buildMcpCurlAndFetch,
    ERROR_TROUBLESHOOTING_MATRIX,
    buildErrorDiagnosticCurl,
    renderErrorTroubleshooting,
    calculateMcpRateBudget,
    initMcpRateBudget,
    buildRegulatoryIssueArchiveCiSnippets,
    initRegulatoryIssueArchiveCi,
    buildStatusNotionIssueCiSnippets,
    initStatusNotionIssueCi,
    buildStatusLinearPrCiSnippets,
    initStatusLinearPrCi,
    buildStatusJiraReleaseCiSnippets,
    initStatusJiraReleaseCi,
    STATUS_PAGERDUTY_CI_PRESETS,
    buildStatusPagerdutyCiSnippets,
    initStatusPagerdutyCi,
    STATUS_AIRTABLE_CI_PRESETS,
    buildStatusAirtableCiSnippets,
    initStatusAirtableCi,
    STATUS_DATADOG_CI_PRESETS,
    buildStatusDatadogCiSnippets,
    initStatusDatadogCi,
    STATUS_OPSGENIE_CI_PRESETS,
    buildStatusOpsgenieCiSnippets,
    initStatusOpsgenieCi,
    STATUS_GRAFANA_CI_PRESETS,
    buildStatusGrafanaCiSnippets,
    initStatusGrafanaCi,
    STATUS_GCHAT_CI_PRESETS,
    buildStatusGchatCiSnippets,
    initStatusGchatCi,
    STATUS_TELEGRAM_CI_PRESETS,
    buildStatusTelegramCiSnippets,
    initStatusTelegramCi,
    STATUS_RESEND_CI_PRESETS,
    buildStatusResendCiSnippets,
    initStatusResendCi,
    SHOPIFY_NTFY_CI_PRESETS,
    buildShopifyNtfyCiSnippets,
    initShopifyNtfyCi,
    STATUS_PAGE_MATTERMOST_CI_PRESETS,
    buildStatusPageMattermostCiSnippets,
    initStatusPageMattermostCi,
    SHOPIFY_ZULIP_CI_PRESETS,
    buildShopifyZulipCiSnippets,
    initShopifyZulipCi,
    SHOPIFY_ROCKETCHAT_CI_PRESETS,
    buildShopifyRocketchatCiSnippets,
    initShopifyRocketchatCi,
    SHOPIFY_GITLAB_ISSUE_CI_PRESETS,
    buildShopifyGitlabIssueCiSnippets,
    initShopifyGitlabIssueCi,
    SHOPIFY_MATRIX_ALERT_CI_PRESETS,
    buildShopifyMatrixAlertCiSnippets,
    initShopifyMatrixAlertCi,
  };
}
