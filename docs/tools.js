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
  };
}
