"use strict";

(function initPricingMonitor() {
  if (typeof document === "undefined") return;
  const PRESETS = {
    "linear-tiers": {
      baseline: {
        domain: "example-tracker.dev",
        capturedAt: "2026-12-01T00:00:00Z",
        pricingTiers: [
          {
            name: "Free",
            monthlyPrice: 0,
            annualPrice: 0,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited members", "250 active issues", "Slack integration"]
          },
          {
            name: "Basic",
            monthlyPrice: 8,
            annualPrice: 8,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited issues", "5 teams", "Admin roles"]
          },
          {
            name: "Plus",
            monthlyPrice: 14,
            annualPrice: 12,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited teams", "SAML SSO", "Insights"]
          }
        ],
        changelogEntries: [
          {
            title: "Improved GitHub PR sync speed",
            date: "2026-11-20",
            category: "Integration",
            summary: "Reduced webhook latency for large monorepos."
          }
        ]
      },
      current: {
        domain: "example-tracker.dev",
        capturedAt: "2026-12-25T00:00:00Z",
        pricingTiers: [
          {
            name: "Free",
            monthlyPrice: 0,
            annualPrice: 0,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited members", "250 active issues", "Slack integration"]
          },
          {
            name: "Basic",
            monthlyPrice: 10,
            annualPrice: 8,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited issues", "Unlimited teams", "Admin roles"]
          },
          {
            name: "Plus",
            monthlyPrice: 16,
            annualPrice: 14,
            currency: "USD",
            billingUnit: "user/month",
            features: ["Unlimited teams", "SAML SSO", "Insights", "AI Triage Assistant"]
          }
        ],
        changelogEntries: [
          {
            title: "Improved GitHub PR sync speed",
            date: "2026-11-20",
            category: "Integration",
            summary: "Reduced webhook latency for large monorepos."
          },
          {
            title: "AI Triage Assistant general availability",
            date: "2026-12-18",
            category: "Feature",
            summary: "Auto-suggests labels, duplicate issues, and team routing."
          }
        ]
      }
    },
    "api-usage": {
      baseline: {
        domain: "example-api.io",
        capturedAt: "2026-12-01T00:00:00Z",
        pricingTiers: [
          {
            name: "Developer",
            monthlyPrice: 29,
            annualPrice: 24,
            currency: "USD",
            billingUnit: "workspace/month",
            features: ["100k requests/mo", "60 req/min burst", "Email support"]
          },
          {
            name: "Scale",
            monthlyPrice: 99,
            annualPrice: 79,
            currency: "USD",
            billingUnit: "workspace/month",
            features: ["1M requests/mo", "600 req/min burst", "99.9% SLA"]
          }
        ],
        changelogEntries: [
          {
            title: "Added EU-West edge region",
            date: "2026-11-15",
            category: "Infrastructure",
            summary: "Lower latency for European API consumers."
          }
        ]
      },
      current: {
        domain: "example-api.io",
        capturedAt: "2026-12-25T00:00:00Z",
        pricingTiers: [
          {
            name: "Developer",
            monthlyPrice: 25,
            annualPrice: 20,
            currency: "USD",
            billingUnit: "workspace/month",
            features: ["150k requests/mo", "120 req/min burst", "Email support"]
          },
          {
            name: "Scale",
            monthlyPrice: 129,
            annualPrice: 99,
            currency: "USD",
            billingUnit: "workspace/month",
            features: ["1M requests/mo", "600 req/min burst", "99.95% SLA", "Audit logs"]
          },
          {
            name: "Dedicated",
            monthlyPrice: 499,
            annualPrice: 399,
            currency: "USD",
            billingUnit: "workspace/month",
            features: ["10M requests/mo", "Private VPC peering", "Dedicated Slack"]
          }
        ],
        changelogEntries: [
          {
            title: "Added EU-West edge region",
            date: "2026-11-15",
            category: "Infrastructure",
            summary: "Lower latency for European API consumers."
          },
          {
            title: "Audit logs and 99.95% SLA on Scale",
            date: "2026-12-22",
            category: "Security",
            summary: "SOC2 exportable audit trail added for Scale and Dedicated."
          }
        ]
      }
    },
    "enterprise-shift": {
      baseline: {
        domain: "example-cloud.com",
        capturedAt: "2026-12-01T00:00:00Z",
        pricingTiers: [
          {
            name: "Starter",
            monthlyPrice: 19,
            annualPrice: 15,
            currency: "USD",
            billingUnit: "seat/month",
            features: ["5 projects", "30-day retention", "API access"]
          },
          {
            name: "Team",
            monthlyPrice: 49,
            annualPrice: 39,
            currency: "USD",
            billingUnit: "seat/month",
            features: ["Unlimited projects", "90-day retention", "API access", "Webhooks"]
          },
          {
            name: "Legacy Pro",
            monthlyPrice: 79,
            annualPrice: 69,
            currency: "USD",
            billingUnit: "seat/month",
            features: ["Custom retention", "Priority support"]
          }
        ],
        changelogEntries: [
          {
            title: "Webhook signature verification v2",
            date: "2026-11-10",
            category: "Security",
            summary: "HMAC-SHA256 headers added to all outgoing alerts."
          }
        ]
      },
      current: {
        domain: "example-cloud.com",
        capturedAt: "2026-12-25T00:00:00Z",
        pricingTiers: [
          {
            name: "Starter",
            monthlyPrice: 19,
            annualPrice: 15,
            currency: "USD",
            billingUnit: "seat/month",
            features: ["5 projects", "14-day retention"]
          },
          {
            name: "Team",
            monthlyPrice: 59,
            annualPrice: 49,
            currency: "USD",
            billingUnit: "seat/month",
            features: ["Unlimited projects", "90-day retention", "API access", "Webhooks", "SCIM"]
          }
        ],
        changelogEntries: [
          {
            title: "Webhook signature verification v2",
            date: "2026-11-10",
            category: "Security",
            summary: "HMAC-SHA256 headers added to all outgoing alerts."
          },
          {
            title: "Retired Legacy Pro plan for new signups",
            date: "2026-12-20",
            category: "Pricing",
            summary: "New accounts choose Starter or Team; SCIM moved to Team."
          }
        ]
      }
    }
  };

  const PRICING_PRESET_META = {
    "linear-tiers": {
      id: "linear-tiers",
      label: "SaaS Seat + AI Add-On Change",
      summary: "Detects +$2/mo seat price increases on Basic and Plus plus the AI Triage Assistant changelog release.",
      ppeCost: "$0.01/pricing page, $0.005/changelog, $0.002/diff, $0.003/MCP call",
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog"
    },
    "api-usage": {
      id: "api-usage",
      label: "Usage-Based API & Rate-Limit Update",
      summary: "Captures Developer price drop (-$4/mo), Scale price increase (+$30/mo), and new Dedicated $499/mo tier.",
      ppeCost: "$0.01/pricing page, $0.005/changelog, $0.002/diff, $0.003/MCP call",
      domain: "example-api.io",
      pricingUrl: "https://example-api.io/pricing",
      changelogUrl: "https://example-api.io/changelog"
    },
    "enterprise-shift": {
      id: "enterprise-shift",
      label: "Plan Rename & Feature Gating",
      summary: "Flags retired Legacy Pro tier, Starter retention reduction, and SCIM gating on the Team plan.",
      ppeCost: "$0.01/pricing page, $0.005/changelog, $0.002/diff, $0.003/MCP call",
      domain: "example-cloud.com",
      pricingUrl: "https://example-cloud.com/pricing",
      changelogUrl: "https://example-cloud.com/changelog"
    }
  };

  const presetEl = document.getElementById("pm-preset");
  const presetBarEl = document.getElementById("pricing-preset-bar");
  const presetMetaEl = document.getElementById("pricing-preset-meta");
  const presetCopyCurlBtn = document.getElementById("pricing-preset-copy-curl");
  const presetBtns = Array.from(document.querySelectorAll("[data-pricing-preset]"));
  const baselineEl = document.getElementById("pm-baseline");
  const currentEl = document.getElementById("pm-current");
  const errorEl = document.getElementById("pm-error");

  const statStatusEl = document.getElementById("pm-stat-status");
  const statAlertsEl = document.getElementById("pm-stat-alerts");
  const statUpdatesEl = document.getElementById("pm-stat-updates");
  const statChangelogEl = document.getElementById("pm-stat-changelog");

  const badgeAlertsEl = document.getElementById("pm-badge-alerts");
  const badgeUpdatesEl = document.getElementById("pm-badge-updates");
  const listAlertsEl = document.getElementById("pm-list-alerts");
  const listUpdatesEl = document.getElementById("pm-list-updates");

  let lastDiff = null;

  function showError(msg) {
    if (!errorEl) return;
    if (!msg) {
      errorEl.hidden = true;
      errorEl.textContent = "";
      return;
    }
    errorEl.hidden = false;
    errorEl.textContent = msg;
  }

  function normalizeSnapshot(raw) {
    if (Array.isArray(raw)) {
      return { domain: "custom", pricingTiers: raw, changelogEntries: [] };
    }
    if (raw && typeof raw === "object") {
      const tiers = Array.isArray(raw.pricingTiers)
        ? raw.pricingTiers
        : Array.isArray(raw.plans)
          ? raw.plans
          : Array.isArray(raw.tiers)
            ? raw.tiers
            : [];
      const entries = Array.isArray(raw.changelogEntries)
        ? raw.changelogEntries
        : Array.isArray(raw.changelog)
          ? raw.changelog
          : [];
      return {
        domain: typeof raw.domain === "string" ? raw.domain : "custom",
        pricingTiers: tiers,
        changelogEntries: entries
      };
    }
    throw new Error("Snapshot must be a JSON object with pricingTiers/changelogEntries or an array of tiers.");
  }

  function tierKey(tier) {
    return String(tier && tier.name ? tier.name : "").trim().toLowerCase();
  }

  function entryKey(entry) {
    const title = String(entry && entry.title ? entry.title : "").trim().toLowerCase();
    const date = String(entry && entry.date ? entry.date : "").trim();
    return date ? date + "::" + title : title;
  }

  function formatPrice(val, currency) {
    if (typeof val !== "number" || Number.isNaN(val)) return "n/a";
    const cur = currency || "USD";
    return cur === "USD" ? "$" + val : val + " " + cur;
  }

  function computeDiff(baseRaw, currRaw) {
    const base = normalizeSnapshot(baseRaw);
    const curr = normalizeSnapshot(currRaw);

    const alerts = [];
    const updates = [];
    let newChangelogCount = 0;

    const baseTierMap = new Map();
    for (const t of base.pricingTiers) {
      const k = tierKey(t);
      if (k) baseTierMap.set(k, t);
    }

    const currTierMap = new Map();
    for (const t of curr.pricingTiers) {
      const k = tierKey(t);
      if (k) currTierMap.set(k, t);
    }

    for (const [k, bTier] of baseTierMap.entries()) {
      const cTier = currTierMap.get(k);
      if (!cTier) {
        alerts.push({
          type: "tier-removed",
          tier: bTier.name,
          detail: "Tier removed (" + formatPrice(bTier.monthlyPrice, bTier.currency) + "/mo)"
        });
        continue;
      }

      const curCode = cTier.currency || bTier.currency || "USD";
      if (typeof bTier.monthlyPrice === "number" && typeof cTier.monthlyPrice === "number" && bTier.monthlyPrice !== cTier.monthlyPrice) {
        const delta = cTier.monthlyPrice - bTier.monthlyPrice;
        const pct = bTier.monthlyPrice > 0 ? " (" + (delta > 0 ? "+" : "") + Math.round((delta / bTier.monthlyPrice) * 100) + "%)" : "";
        const item = {
          type: delta > 0 ? "price-increase" : "price-decrease",
          tier: cTier.name,
          detail: "Monthly price " + formatPrice(bTier.monthlyPrice, curCode) + " -> " + formatPrice(cTier.monthlyPrice, curCode) + pct
        };
        if (delta > 0) alerts.push(item);
        else updates.push(item);
      }

      if (typeof bTier.annualPrice === "number" && typeof cTier.annualPrice === "number" && bTier.annualPrice !== cTier.annualPrice) {
        const delta = cTier.annualPrice - bTier.annualPrice;
        const item = {
          type: delta > 0 ? "annual-increase" : "annual-decrease",
          tier: cTier.name,
          detail: "Annual price " + formatPrice(bTier.annualPrice, curCode) + " -> " + formatPrice(cTier.annualPrice, curCode)
        };
        if (delta > 0) alerts.push(item);
        else updates.push(item);
      }

      if ((bTier.billingUnit || "") !== (cTier.billingUnit || "")) {
        alerts.push({
          type: "unit-changed",
          tier: cTier.name,
          detail: "Billing unit changed: " + (bTier.billingUnit || "n/a") + " -> " + (cTier.billingUnit || "n/a")
        });
      }

      const bFeatures = new Set((Array.isArray(bTier.features) ? bTier.features : []).map((f) => String(f)));
      const cFeatures = new Set((Array.isArray(cTier.features) ? cTier.features : []).map((f) => String(f)));

      for (const f of bFeatures) {
        if (!cFeatures.has(f)) {
          alerts.push({
            type: "feature-removed",
            tier: cTier.name,
            detail: "Removed feature: " + f
          });
        }
      }
      for (const f of cFeatures) {
        if (!bFeatures.has(f)) {
          updates.push({
            type: "feature-added",
            tier: cTier.name,
            detail: "Added feature: " + f
          });
        }
      }
    }

    for (const [k, cTier] of currTierMap.entries()) {
      if (!baseTierMap.has(k)) {
        updates.push({
          type: "tier-added",
          tier: cTier.name,
          detail: "New tier at " + formatPrice(cTier.monthlyPrice, cTier.currency) + " (" + (cTier.billingUnit || "month") + ")"
        });
      }
    }

    const baseEntries = new Set(base.changelogEntries.map(entryKey));
    for (const entry of curr.changelogEntries) {
      const k = entryKey(entry);
      if (k && !baseEntries.has(k)) {
        newChangelogCount += 1;
        updates.push({
          type: "changelog-added",
          tier: (entry.date || "Recent") + (entry.category ? " [" + entry.category + "]" : ""),
          detail: (entry.title || "Update") + (entry.summary ? ": " + entry.summary : "")
        });
      }
    }

    return {
      domain: curr.domain || base.domain,
      alerts,
      updates,
      newChangelogCount,
      hasChanges: alerts.length > 0 || updates.length > 0
    };
  }

  function renderList(el, items, emptyText, isAlert) {
    if (!el) return;
    el.textContent = "";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "change-empty";
      li.textContent = emptyText;
      el.appendChild(li);
      return;
    }
    for (const item of items) {
      const li = document.createElement("li");
      li.className = "change-item " + (isAlert ? "change-breaking" : "change-safe");

      const head = document.createElement("div");
      head.className = "change-head";

      const tag = document.createElement("span");
      tag.className = "change-tag";
      tag.textContent = item.type;

      const title = document.createElement("strong");
      title.textContent = item.tier;

      head.appendChild(tag);
      head.appendChild(title);

      const desc = document.createElement("p");
      desc.className = "change-desc";
      desc.textContent = item.detail;

      li.appendChild(head);
      li.appendChild(desc);
      el.appendChild(li);
    }
  }

  function runPreview() {
    showError("");
    try {
      const baseJson = JSON.parse(baselineEl.value);
      const currJson = JSON.parse(currentEl.value);
      const diff = computeDiff(baseJson, currJson);
      lastDiff = diff;

      statStatusEl.textContent = diff.hasChanges ? "CHANGED" : "NO DIFF";
      statAlertsEl.textContent = String(diff.alerts.length);
      statUpdatesEl.textContent = String(diff.updates.length);
      statChangelogEl.textContent = String(diff.newChangelogCount);

      badgeAlertsEl.textContent = String(diff.alerts.length);
      badgeUpdatesEl.textContent = String(diff.updates.length);

      renderList(listAlertsEl, diff.alerts, "No price increases, removed tiers, or removed features.", true);
      renderList(listUpdatesEl, diff.updates, "No new tiers, price drops, or new changelog entries.", false);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Invalid JSON input.");
    }
  }

  function loadPreset(key) {
    const p = PRESETS[key] || PRESETS["linear-tiers"];
    baselineEl.value = JSON.stringify(p.baseline, null, 2);
    currentEl.value = JSON.stringify(p.current, null, 2);
    runPreview();
  }

  function toMarkdown(diff) {
    const lines = [
      "## SaaS Pricing & Changelog Diff (" + diff.domain + ")",
      "",
      "- Price Increases / Removals: " + diff.alerts.length,
      "- Additions / Price Drops / Changelog: " + diff.updates.length,
      "- New Changelog Entries: " + diff.newChangelogCount,
      ""
    ];
    if (diff.alerts.length) {
      lines.push("### Price Increases & Removals");
      for (const a of diff.alerts) {
        lines.push("- **[" + a.type + "] " + a.tier + "**: " + a.detail);
      }
      lines.push("");
    }
    if (diff.updates.length) {
      lines.push("### Additions, Price Drops & Changelog");
      for (const u of diff.updates) {
        lines.push("- **[" + u.type + "] " + u.tier + "**: " + u.detail);
      }
      lines.push("");
    }
    lines.push("Generated with `saas-pricing-changelog-monitor` previewer (recommended: 256 MB / 0.25 CU).");
    return lines.join("\n");
  }

  async function copyText(text, btn) {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(text);
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1400);
    }
  }

  let activePresetId = "linear-tiers";

  function buildPresetCurl(id) {
    const meta = PRICING_PRESET_META[id] || PRICING_PRESET_META["linear-tiers"];
    const payload = JSON.stringify({
      targets: [
        {
          domain: meta.domain,
          pricingUrl: meta.pricingUrl,
          changelogUrl: meta.changelogUrl
        }
      ],
      computeDiff: true
    });
    return (
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" ' +
      '-H "Authorization: Bearer $APIFY_TOKEN" ' +
      '-H "Content-Type: application/json" ' +
      "-d '" + payload + "'"
    );
  }

  function syncPresetBar(id) {
    const resolved = PRICING_PRESET_META[id] ? id : "linear-tiers";
    activePresetId = resolved;
    const meta = PRICING_PRESET_META[resolved];
    if (presetEl && presetEl.value !== resolved) {
      presetEl.value = resolved;
    }
    presetBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-pricing-preset") === resolved);
    });
    if (presetMetaEl) {
      presetMetaEl.innerHTML =
        "<span><strong>" + meta.label + ":</strong> " + meta.summary + "</span>" +
        "<span>PPE: <strong>" + meta.ppeCost + "</strong> | Container: <strong>256 MB (0.25 CU)</strong> | Peak RSS: 122.24 MB</span>";
    }
  }

  if (presetEl) {
    presetEl.addEventListener("change", () => {
      syncPresetBar(presetEl.value);
      loadPreset(presetEl.value);
    });
  }
  if (presetBarEl && presetBtns.length > 0) {
    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pricing-preset") || "linear-tiers";
        syncPresetBar(id);
        loadPreset(id);
      });
    });
  }
  if (presetCopyCurlBtn) {
    presetCopyCurlBtn.addEventListener("click", () => {
      copyText(buildPresetCurl(activePresetId), presetCopyCurlBtn);
    });
  }
  document.getElementById("pm-run")?.addEventListener("click", runPreview);
  document.getElementById("pm-swap")?.addEventListener("click", () => {
    const tmp = baselineEl.value;
    baselineEl.value = currentEl.value;
    currentEl.value = tmp;
    runPreview();
  });
  document.getElementById("pm-clear")?.addEventListener("click", () => {
    baselineEl.value = "";
    currentEl.value = "";
    lastDiff = null;
    showError("");
    statStatusEl.textContent = "READY";
    statAlertsEl.textContent = "0";
    statUpdatesEl.textContent = "0";
    statChangelogEl.textContent = "0";
    badgeAlertsEl.textContent = "0";
    badgeUpdatesEl.textContent = "0";
    renderList(listAlertsEl, [], "Paste baseline and current JSON, then click Compute Semantic Diff.", true);
    renderList(listUpdatesEl, [], "Paste baseline and current JSON, then click Compute Semantic Diff.", false);
  });
  document.getElementById("pm-copy-md")?.addEventListener("click", (e) => {
    if (!lastDiff) runPreview();
    if (lastDiff) copyText(toMarkdown(lastDiff), e.currentTarget);
  });
  document.getElementById("pm-copy-json")?.addEventListener("click", (e) => {
    if (!lastDiff) runPreview();
    if (lastDiff) copyText(JSON.stringify(lastDiff, null, 2), e.currentTarget);
  });

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-copy-target");
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) copyText(target.textContent || "", btn);
    });
  });

  syncPresetBar("linear-tiers");
  loadPreset("linear-tiers");
})();

function sanitizeTargetDomain(rawDomain, pricingUrl) {
  const cleaned = String(rawDomain || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
  if (cleaned) return cleaned;
  if (pricingUrl) {
    try {
      return new URL(pricingUrl).hostname.toLowerCase();
    } catch {
      return "linear.app";
    }
  }
  return "linear.app";
}

function buildPricingRunInput(opts) {
  const o = opts || {};
  const pricingUrl = String(o.pricingUrl || "").trim();
  const changelogUrl = String(o.changelogUrl || "").trim();
  const rssUrl = String(o.rssUrl || "").trim();
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);

  const target = { domain };
  if (pricingUrl) target.pricingUrl = pricingUrl;
  if (changelogUrl) target.changelogUrl = changelogUrl;
  if (rssUrl) target.rssUrl = rssUrl;

  const maxEntries = Number.isFinite(Number(o.maxEntriesPerChangelog))
    ? Math.min(100, Math.max(1, Math.round(Number(o.maxEntriesPerChangelog))))
    : 20;

  return {
    targets: [target],
    computeDiff: o.computeDiff !== false,
    maxEntriesPerChangelog: maxEntries
  };
}

function buildPricingRunSnippet(opts) {
  const o = opts || {};
  const format = o.format || "curl";
  const endpoint = "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256";
  const payload = buildPricingRunInput(o);
  const compactJson = JSON.stringify(payload);
  const prettyJson = JSON.stringify(payload, null, 2);

  if (format === "powershell") {
    return [
      "$body = @'",
      prettyJson,
      "'@",
      "Invoke-RestMethod -Method Post `",
      `  -Uri "${endpoint}" \``,
      '  -Headers @{ "Authorization" = "Bearer $env:APIFY_TOKEN" } `',
      '  -ContentType "application/json" `',
      "  -Body $body"
    ].join("\n");
  }

  if (format === "node") {
    return [
      `const res = await fetch("${endpoint}", {`,
      '  method: "POST",',
      "  headers: {",
      '    "Authorization": `Bearer ${process.env.APIFY_TOKEN}`,',
      '    "Content-Type": "application/json"',
      "  },",
      `  body: JSON.stringify(${prettyJson.split("\n").join("\n  ")})`,
      "});",
      "const items = await res.json();",
      "console.log(items);"
    ].join("\n");
  }

  const singleQuotedSafe = compactJson.replace(/'/g, "'\\''");
  return [
    `curl -sS -X POST "${endpoint}" \\`,
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\',
    '  -H "Content-Type: application/json" \\',
    `  -d '${singleQuotedSafe}'`
  ].join("\n");
}

function buildPricingSampleOutput(opts) {
  const input = buildPricingRunInput(opts);
  const target = input.targets[0];
  const domain = target.domain;
  const pricingUrl = target.pricingUrl || ("https://" + domain + "/pricing");
  const changelogUrl = target.changelogUrl || null;
  const rssUrl = target.rssUrl || null;

  return [
    {
      domain,
      pricingUrl,
      changelogUrl,
      rssUrl,
      contentHash: "a94f3c2e8d1b7041",
      pricingTiers: [
        {
          planName: "Free",
          monthlyPrice: 0,
          annualPrice: 0,
          currency: "USD",
          billingUnit: "user/month",
          billingPeriodText: "Free forever",
          isPopular: false,
          features: ["Unlimited members", "250 active issues"],
          ctaText: "Get started"
        },
        {
          planName: "Plus",
          monthlyPrice: 16,
          annualPrice: 14,
          currency: "USD",
          billingUnit: "user/month",
          billingPeriodText: "per user/month",
          isPopular: true,
          features: ["Unlimited teams", "SAML SSO", "AI Triage Assistant"],
          ctaText: "Start trial"
        }
      ],
      changelogEntries: changelogUrl || rssUrl
        ? [
            {
              id: "2026-12-18-ai-triage",
              title: "AI Triage Assistant general availability",
              publishedAt: "2026-12-18",
              url: (changelogUrl || rssUrl) + "#ai-triage",
              summary: "Auto-suggests labels, duplicate issues, and team routing.",
              tags: ["Feature"]
            }
          ]
        : [],
      diff: input.computeDiff
        ? {
            hasChanged: true,
            baselineFound: true,
            previousHash: "7c12e904b8a51f03",
            currentHash: "a94f3c2e8d1b7041",
            addedTiers: [],
            removedTiers: [],
            priceChanges: [
              {
                planName: "Plus",
                field: "monthlyPrice",
                previousValue: 14,
                currentValue: 16
              }
            ],
            newChangelogEntries: changelogUrl || rssUrl
              ? [
                  {
                    id: "2026-12-18-ai-triage",
                    title: "AI Triage Assistant general availability",
                    publishedAt: "2026-12-18",
                    url: (changelogUrl || rssUrl) + "#ai-triage",
                    summary: "Auto-suggests labels, duplicate issues, and team routing.",
                    tags: ["Feature"]
                  }
                ]
              : []
          }
        : null
    }
  ];
}

(function initPricingRunBuilder() {
  if (typeof document === "undefined") return;
  const domainEl = document.getElementById("prb-domain");
  const pricingUrlEl = document.getElementById("prb-pricing-url");
  const changelogUrlEl = document.getElementById("prb-changelog-url");
  const rssUrlEl = document.getElementById("prb-rss-url");
  const computeDiffEl = document.getElementById("prb-compute-diff");
  const maxEntriesEl = document.getElementById("prb-max-entries");
  const formatEl = document.getElementById("prb-format");
  const snippetOutEl = document.getElementById("prb-snippet-output");
  const sampleOutEl = document.getElementById("prb-sample-output");
  const costNoteEl = document.getElementById("prb-cost-estimate");
  const copySnippetBtn = document.getElementById("prb-copy-snippet");
  const copySampleBtn = document.getElementById("prb-copy-sample");

  if (!domainEl || !snippetOutEl || !sampleOutEl) return;

  function readOpts() {
    return {
      domain: domainEl.value,
      pricingUrl: pricingUrlEl ? pricingUrlEl.value : "",
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      rssUrl: rssUrlEl ? rssUrlEl.value : "",
      computeDiff: computeDiffEl ? computeDiffEl.checked : true,
      maxEntriesPerChangelog: maxEntriesEl ? Number(maxEntriesEl.value) : 20,
      format: formatEl ? formatEl.value : "curl"
    };
  }

  function renderBuilder() {
    const opts = readOpts();
    snippetOutEl.textContent = buildPricingRunSnippet(opts);
    sampleOutEl.textContent = JSON.stringify(buildPricingSampleOutput(opts), null, 2);

    if (costNoteEl) {
      let total = 0;
      const parts = [];
      if (opts.pricingUrl.trim()) {
        total += 0.01;
        parts.push("$0.01 pricing");
      }
      if (opts.changelogUrl.trim() || opts.rssUrl.trim()) {
        total += 0.005;
        parts.push("$0.005 changelog");
      }
      if (opts.computeDiff) {
        total += 0.002;
        parts.push("$0.002 diff");
      }
      costNoteEl.textContent =
        "Estimated PPE per run at 256 MB (0.25 CU): $" +
        total.toFixed(3) +
        (parts.length ? " (" + parts.join(" + ") + ")" : "");
    }
  }

  function copyFromEl(el, btn) {
    if (!el || !navigator.clipboard) return;
    navigator.clipboard.writeText(el.textContent || "").then(() => {
      if (!btn) return;
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1400);
    });
  }

  [domainEl, pricingUrlEl, changelogUrlEl, rssUrlEl, maxEntriesEl, formatEl].forEach((el) => {
    if (el) el.addEventListener("input", renderBuilder);
    if (el) el.addEventListener("change", renderBuilder);
  });
  if (computeDiffEl) computeDiffEl.addEventListener("change", renderBuilder);

  if (copySnippetBtn) {
    copySnippetBtn.addEventListener("click", () => copyFromEl(snippetOutEl, copySnippetBtn));
  }
  if (copySampleBtn) {
    copySampleBtn.addEventListener("click", () => copyFromEl(sampleOutEl, copySampleBtn));
  }

  renderBuilder();
})();

const WEBHOOK_SCENARIOS = {
  "price-increase": {
    label: "Price Increase + Changelog",
    pricingSummary: "Plus monthlyPrice: $14 -> $16 (+14%)",
    changelogSummary: "2026-12-18: AI Triage Assistant general availability",
    severityColor: 15158332,
    alertCount: 1,
    updateCount: 2
  },
  "new-tier": {
    label: "New Enterprise Tier",
    pricingSummary: "Added Dedicated tier at $499/mo; Scale SLA 99.9% -> 99.95%",
    changelogSummary: "2026-12-22: Audit logs and 99.95% SLA on Scale",
    severityColor: 3066993,
    alertCount: 0,
    updateCount: 3
  },
  "tier-retired": {
    label: "Legacy Tier Retired",
    pricingSummary: "Removed Legacy Pro ($79/mo); Team monthlyPrice: $49 -> $59",
    changelogSummary: "2026-12-20: Retired Legacy Pro plan for new signups",
    severityColor: 15105570,
    alertCount: 2,
    updateCount: 1
  }
};

function buildWebhookPayload(opts) {
  const o = opts || {};
  const target = o.target === "discord" || o.target === "teams" ? o.target : "slack";
  const scenarioKey = WEBHOOK_SCENARIOS[o.scenario] ? o.scenario : "price-increase";
  const scenario = WEBHOOK_SCENARIOS[scenarioKey];
  const domain = sanitizeTargetDomain(o.domain, "");
  const pricingUrl = "https://" + domain + "/pricing";
  const storeUrl = "https://apify.com/thienphucnt/saas-pricing-changelog-monitor";

  if (target === "discord") {
    return {
      username: "SaaS Pricing Monitor",
      embeds: [
        {
          title: "Pricing & Changelog Update: " + domain,
          url: pricingUrl,
          color: scenario.severityColor,
          fields: [
            {
              name: "Pricing Diff",
              value: scenario.pricingSummary,
              inline: false
            },
            {
              name: "Changelog",
              value: scenario.changelogSummary,
              inline: false
            },
            {
              name: "Alerts / Updates",
              value: scenario.alertCount + " alert(s), " + scenario.updateCount + " update(s)",
              inline: true
            },
            {
              name: "Run Cost",
              value: "$0.017 (256 MB / 0.25 CU)",
              inline: true
            }
          ],
          footer: {
            text: "saas-pricing-changelog-monitor | Apify Store"
          },
          timestamp: "2026-12-25T00:00:00.000Z"
        }
      ]
    };
  }

  if (target === "teams") {
    return {
      type: "message",
      attachments: [
        {
          contentType: "application/vnd.microsoft.card.adaptive",
          content: {
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            type: "AdaptiveCard",
            version: "1.4",
            body: [
              {
                type: "TextBlock",
                text: "SaaS Pricing & Changelog Alert: " + domain,
                weight: "Bolder",
                size: "Medium"
              },
              {
                type: "FactSet",
                facts: [
                  { title: "Domain", value: domain },
                  { title: "Pricing Diff", value: scenario.pricingSummary },
                  { title: "Changelog", value: scenario.changelogSummary },
                  { title: "Counts", value: scenario.alertCount + " alert(s), " + scenario.updateCount + " update(s)" },
                  { title: "Actor Memory", value: "256 MB (0.25 CU)" }
                ]
              }
            ],
            actions: [
              {
                type: "Action.OpenUrl",
                title: "Inspect Pricing Page",
                url: pricingUrl
              },
              {
                type: "Action.OpenUrl",
                title: "Run on Apify (256 MB)",
                url: storeUrl
              }
            ]
          }
        }
      ]
    };
  }

  return {
    text: "SaaS Pricing & Changelog Alert (" + domain + "): " + scenario.pricingSummary,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "Pricing & Changelog Alert: " + domain
        }
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: "*Domain:*\n<" + pricingUrl + "|" + domain + ">"
          },
          {
            type: "mrkdwn",
            text: "*Summary:*\n" + scenario.alertCount + " alert(s), " + scenario.updateCount + " update(s)"
          }
        ]
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "*Pricing Diff:* " + scenario.pricingSummary + "\n*Changelog:* " + scenario.changelogSummary
        }
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "Source: <" + storeUrl + "|saas-pricing-changelog-monitor> | 256 MB (0.25 CU)"
          }
        ]
      }
    ]
  };
}

(function initWebhookSimulator() {
  if (typeof document === "undefined") return;
  const targetEl = document.getElementById("ws-target");
  const scenarioEl = document.getElementById("ws-scenario");
  const domainEl = document.getElementById("ws-domain");
  const targetLabelEl = document.getElementById("ws-target-label");
  const payloadOutEl = document.getElementById("ws-payload-output");
  const summaryEl = document.getElementById("ws-summary");
  const copyBtn = document.getElementById("ws-copy-json");

  if (!targetEl || !scenarioEl || !domainEl || !payloadOutEl) return;

  const LABELS = {
    slack: "Slack Block Kit Payload",
    discord: "Discord Embed Payload",
    teams: "MS Teams Adaptive Card Payload"
  };

  function renderWebhook() {
    const target = targetEl.value;
    const scenario = scenarioEl.value;
    const domain = domainEl.value;
    const payload = buildWebhookPayload({ target, scenario, domain });
    const jsonText = JSON.stringify(payload, null, 2);

    if (targetLabelEl) {
      targetLabelEl.textContent = LABELS[target] || LABELS.slack;
    }
    payloadOutEl.textContent = jsonText;
    if (summaryEl) {
      summaryEl.textContent =
        (LABELS[target] || LABELS.slack) +
        " (" +
        jsonText.length +
        " bytes). Pairs with n8n or GitHub Actions at $0.017 per 256 MB check.";
    }
  }

  [targetEl, scenarioEl, domainEl].forEach((el) => {
    el.addEventListener("input", renderWebhook);
    el.addEventListener("change", renderWebhook);
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(payloadOutEl.textContent || "").then(() => {
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = prev;
        }, 1400);
      });
    });
  }

  renderWebhook();
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    buildPricingRunInput,
    buildPricingRunSnippet,
    buildPricingSampleOutput,
    buildWebhookPayload
  };
}
