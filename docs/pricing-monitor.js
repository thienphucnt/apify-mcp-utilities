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
  const automateBridgeEl = document.getElementById("pm-automate-bridge");
  const automateSummaryEl = document.getElementById("pm-automate-summary");
  const automateGhaEl = document.getElementById("pm-automate-gha");
  const automateScheduleEl = document.getElementById("pm-automate-schedule");

  let lastDiff = null;

  function resolvePricingTarget(diff) {
    const rawDomain = String((diff && diff.domain) || "example.com").trim();
    const cleanDomain = rawDomain.replace(/^https?:\/\//i, "").replace(/\/.*$/, "") || "example.com";
    const meta = PRICING_PRESET_META[activePresetId];
    const isPresetDomain = meta && (cleanDomain === meta.domain || (PRESETS[activePresetId] && PRESETS[activePresetId].current.domain === cleanDomain));
    const pricingUrl = isPresetDomain ? meta.pricingUrl : "https://" + cleanDomain + "/pricing";
    const changelogUrl = isPresetDomain ? meta.changelogUrl : "https://" + cleanDomain + "/changelog";
    const snapshotKey = cleanDomain.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + "-pricing";
    return { domain: cleanDomain, pricingUrl, changelogUrl, snapshotKey };
  }

  function updateAutomateBridge(diff) {
    if (!automateBridgeEl || !automateGhaEl || !automateScheduleEl) return;
    const target = resolvePricingTarget(diff);

    if (automateSummaryEl) {
      const alertNote = diff.alerts.length > 0
        ? diff.alerts.length + " pricing/removal alert(s) detected for " + target.domain + "."
        : "Diff computed for " + target.domain + ".";
      automateSummaryEl.textContent = alertNote + " Schedule this check daily on Apify (memory=256) or run it from GitHub Actions.";
    }

    const apiInput = JSON.stringify({
      targets: [
        {
          domain: target.domain,
          pricingUrl: target.pricingUrl,
          changelogUrl: target.changelogUrl
        }
      ],
      computeDiff: true,
      snapshotKey: target.snapshotKey
    });

    automateGhaEl.textContent = [
      "name: SaaS Pricing & Changelog Monitor",
      "on:",
      "  schedule:",
      "    - cron: '0 9 * * *'",
      "  workflow_dispatch: {}",
      "jobs:",
      "  monitor-pricing:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - name: Run saas-pricing-changelog-monitor (256 MB)",
      "        env:",
      "          APIFY_TOKEN: ${{ secrets.APIFY_TOKEN }}",
      "        run: |",
      "          curl -sS -X POST \\",
      "            \"https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256\" \\",
      "            -H \"Authorization: Bearer $APIFY_TOKEN\" \\",
      "            -H \"Content-Type: application/json\" \\",
      "            -d '" + apiInput + "' > pricing-diff.json"
    ].join("\n");

    const schedulePayload = {
      actorId: "thienphucnt/saas-pricing-changelog-monitor",
      memoryMbytes: 256,
      cronExpression: "0 9 * * *",
      input: {
        targets: [
          {
            domain: target.domain,
            pricingUrl: target.pricingUrl,
            changelogUrl: target.changelogUrl
          }
        ],
        computeDiff: true,
        snapshotKey: target.snapshotKey
      }
    };
    automateScheduleEl.textContent = JSON.stringify(schedulePayload, null, 2);
    automateBridgeEl.hidden = false;
  }

  function hideAutomateBridge() {
    if (automateBridgeEl) {
      automateBridgeEl.hidden = true;
    }
  }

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
      updateAutomateBridge(diff);
      if (alertPreview) {
        alertPreview.update(diff);
      }
    } catch (err) {
      hideAutomateBridge();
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
    hideAutomateBridge();
    if (alertPreview) {
      alertPreview.update(null);
    }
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

  const alertPreview = initPricingAlertPreview();
  initPricingGithubIssueCi();
  initPricingLinearPrCi();
  initPricingJiraReleaseCi();
  initPricingPagerdutyCi();
  initPricingAirtableCi();
  initPricingDatadogCi();
  initPricingOpsgenieCi();
  initPricingGrafanaCi();
  initPricingGchatCi();
  initPricingTelegramCi();
  initPricingResendCi();
  initPricingNtfyCi();
  initSaasPricingMattermostCi();
  initPricingZulipCi();
  initPricingRocketchatCi();
  initPricingGitlabIssueCi();
  initPricingMatrixAlertCi();
  initPricingSupabaseSyncCi();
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

function buildPricingAlertPayload(diff, channel = "slack") {
  const safeDiff = diff || {
    domain: "example-tracker.dev",
    hasChanges: false,
    alerts: [],
    updates: [],
    newChangelogCount: 0
  };

  const alerts = Array.isArray(safeDiff.alerts) ? safeDiff.alerts : [];
  const updates = Array.isArray(safeDiff.updates) ? safeDiff.updates : [];
  const newChangelogCount = Number.isFinite(Number(safeDiff.newChangelogCount))
    ? Number(safeDiff.newChangelogCount)
    : 0;
  const statusText = safeDiff.hasChanges ? "CHANGED" : "NO DIFF";

  const topChanges = alerts
    .concat(updates)
    .slice(0, 5)
    .map((item) => "- [" + item.type + "] " + item.tier + ": " + item.detail);
  const summaryLines = topChanges.length > 0 ? topChanges.join("\n") : "No pricing or changelog changes detected.";

  if (channel === "discord") {
    return {
      username: "saas-pricing-changelog-monitor",
      embeds: [
        {
          title: "Pricing & Changelog Diff: " + safeDiff.domain + " (" + statusText + ")",
          description:
            "Alerts: " +
            alerts.length +
            " | Updates: " +
            updates.length +
            " | New Changelog: " +
            newChangelogCount,
          color: alerts.length > 0 ? 15548997 : safeDiff.hasChanges ? 2278750 : 6579300,
          fields: [
            {
              name: "Detected Changes",
              value: summaryLines,
              inline: false
            }
          ],
          footer: {
            text: "Powered by saas-pricing-changelog-monitor (256 MB)"
          }
        }
      ]
    };
  }

  if (channel === "teams") {
    return {
      "@type": "MessageCard",
      "@context": "https://schema.org/extensions",
      themeColor: alerts.length > 0 ? "EF4444" : safeDiff.hasChanges ? "22C55E" : "64748B",
      summary: "Pricing & Changelog Diff " + statusText + ": " + safeDiff.domain,
      title: "SaaS Pricing & Changelog Alert: " + statusText,
      sections: [
        {
          activityTitle: safeDiff.domain,
          facts: [
            { name: "Price Increases / Removals", value: String(alerts.length) },
            { name: "Additions / Drops", value: String(updates.length) },
            { name: "New Changelog Entries", value: String(newChangelogCount) }
          ],
          text: summaryLines
        }
      ]
    };
  }

  return {
    text: "Pricing & Changelog Diff " + statusText + ": " + safeDiff.domain,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "SaaS Pricing & Changelog Alert: " + statusText
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            "*Domain:* " +
            safeDiff.domain +
            "\n*Alerts:* " +
            alerts.length +
            " | *Updates:* " +
            updates.length +
            " | *New Changelog:* " +
            newChangelogCount
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "*Detected Changes:*\n" + summaryLines
        }
      }
    ]
  };
}

function buildPricingWebhookCurl(channel, payload) {
  const envVar =
    channel === "discord"
      ? "DISCORD_WEBHOOK_URL"
      : channel === "teams"
        ? "TEAMS_WEBHOOK_URL"
        : "SLACK_WEBHOOK_URL";
  const compactJson = JSON.stringify(payload).replace(/'/g, "'\\''");
  return (
    'curl -s -X POST "$' +
    envVar +
    '" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactJson +
    "'"
  );
}

function initPricingAlertPreview() {
  if (typeof document === "undefined") {
    return { update: function () {} };
  }
  const channelBtns = Array.from(document.querySelectorAll("[data-pricing-alert-channel]"));
  const statusBadgeEl = document.getElementById("pap-status-badge");
  const summaryEl = document.getElementById("pap-summary");
  const jsonLabelEl = document.getElementById("pap-json-label");
  const curlLabelEl = document.getElementById("pap-curl-label");
  const jsonCodeEl = document.getElementById("pap-json-code");
  const curlCodeEl = document.getElementById("pap-curl-code");

  let activeChannel = "slack";
  let currentDiff = null;

  function render() {
    if (!jsonCodeEl || !curlCodeEl) return;

    const payload = buildPricingAlertPayload(currentDiff, activeChannel);
    const hasAlerts = Boolean(currentDiff && Array.isArray(currentDiff.alerts) && currentDiff.alerts.length > 0);
    const hasChanges = Boolean(currentDiff && currentDiff.hasChanges);

    if (statusBadgeEl) {
      statusBadgeEl.textContent = currentDiff ? (hasChanges ? "CHANGED" : "NO DIFF") : "READY";
      statusBadgeEl.className = "diff-badge " + (hasAlerts ? "diff-badge-breaking" : "diff-badge-safe");
    }

    if (summaryEl) {
      summaryEl.textContent = currentDiff
        ? "Previewing " +
          activeChannel.toUpperCase() +
          " webhook payload for " +
          currentDiff.domain +
          " (" +
          currentDiff.alerts.length +
          " alert(s), " +
          currentDiff.updates.length +
          " update(s), " +
          currentDiff.newChangelogCount +
          " new changelog)."
        : "Compute a semantic diff above to populate live pricing and changelog alert payloads.";
    }

    if (jsonLabelEl) {
      jsonLabelEl.textContent = activeChannel + "-webhook-payload.json";
    }
    if (curlLabelEl) {
      curlLabelEl.textContent = "send-" + activeChannel + "-alert.sh";
    }

    jsonCodeEl.textContent = JSON.stringify(payload, null, 2);
    curlCodeEl.textContent = buildPricingWebhookCurl(activeChannel, payload);
  }

  for (const btn of channelBtns) {
    btn.addEventListener("click", () => {
      activeChannel = btn.getAttribute("data-pricing-alert-channel") || "slack";
      for (const b of channelBtns) {
        b.classList.toggle("active", b === btn);
      }
      render();
    });
  }

  render();

  return {
    update: function (diff) {
      currentDiff = diff;
      render();
    }
  };
}

const PRICING_GITHUB_CI_PRESETS = {
  "linear-digest": {
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    workflow: "saas-pricing-issue-digest.yml",
    mode: "changes-only",
    note: "Opens or updates a GitHub issue only when Linear pricing tiers or changelog entries change ($0.017/run at 256 MB)."
  },
  "competitor-watch": {
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    workflow: "saas-pricing-issue-digest.yml",
    mode: "always",
    note: "Posts a scheduled GitHub issue digest on every run for competitor pricing and changelog tracking."
  },
  "archive-commit": {
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    workflow: "saas-pricing-json-archive-commit.yml",
    mode: "changes-only",
    note: "Archives the normalized pricing snapshot JSON into your repo when diff.hasChanged is true."
  }
};

function initPricingGithubIssueCi() {
  if (typeof document === "undefined") return;
  const domainEl = document.getElementById("pgci-domain");
  const pricingUrlEl = document.getElementById("pgci-pricing-url");
  const changelogUrlEl = document.getElementById("pgci-changelog-url");
  const repoEl = document.getElementById("pgci-repo");
  const workflowEl = document.getElementById("pgci-workflow");
  const modeEl = document.getElementById("pgci-mode");
  const summaryEl = document.getElementById("pgci-summary");
  const payloadEl = document.getElementById("pgci-payload-code");
  const curlEl = document.getElementById("pgci-curl-code");
  const ghEl = document.getElementById("pgci-gh-code");
  const ghLabelEl = document.getElementById("pgci-gh-label");
  const presetBtns = Array.from(document.querySelectorAll("[data-pgci-preset]"));

  if (!domainEl || !pricingUrlEl || !payloadEl || !curlEl || !ghEl) return;

  let activeNote = PRICING_GITHUB_CI_PRESETS["linear-digest"].note;

  function render() {
    const pricingUrl = pricingUrlEl.value.trim() || "https://linear.app/pricing";
    const changelogUrl = changelogUrlEl ? changelogUrlEl.value.trim() : "";
    const domain = sanitizeTargetDomain(domainEl.value, pricingUrl);
    const repo = (repoEl && repoEl.value.trim()) || "thienphucnt/apify-mcp-utilities";
    const workflow = (workflowEl && workflowEl.value) || "saas-pricing-issue-digest.yml";
    const mode = (modeEl && modeEl.value) || "changes-only";

    const target = { domain, pricingUrl };
    if (changelogUrl) target.changelogUrl = changelogUrl;

    const payload = {
      targets: [target],
      computeDiff: true,
      maxEntriesPerChangelog: 20
    };
    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');

    payloadEl.textContent = JSON.stringify(payload, null, 2);
    curlEl.textContent =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" + compactPayload + "'";

    const modeFlagName = workflow === "saas-pricing-json-archive-commit.yml" ? "commit_mode" : "issue_mode";
    ghEl.textContent =
      "gh workflow run " + workflow + " \\\n" +
      '  --repo "' + repo + '" \\\n' +
      '  -f targets_json="' + targetsJsonFlag + '" \\\n' +
      "  -f " + modeFlagName + '="' + mode + '"';

    if (ghLabelEl) {
      ghLabelEl.textContent = "gh workflow run " + workflow;
    }
    if (summaryEl) {
      summaryEl.textContent = activeNote + " Mode: " + modeFlagName + "=" + mode + ".";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pgci-preset") || "linear-digest";
      const preset = PRICING_GITHUB_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (workflowEl) workflowEl.value = preset.workflow;
      if (modeEl) modeEl.value = preset.mode;
      activeNote = preset.note;
      render();
    });
  }

  [domainEl, pricingUrlEl, changelogUrlEl, repoEl, workflowEl, modeEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  render();
}

const PRICING_LINEAR_PR_CI_PRESETS = {
  "linear-saas": {
    mode: "pricing-linear",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-linear-snapshots",
    commentMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog every 24h against KVS and creates a Linear issue only when diff.hasChanged or diff.hasChanges is true."
  },
  "linear-competitor": {
    mode: "pricing-linear",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "saas-pricing-vercel-linear",
    commentMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors a competitor pricing page and changelog and routes detected updates into Linear via GraphQL."
  },
  "pr-summary-ci": {
    mode: "pricing-pr-summary",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-changelog-snapshots",
    commentMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Summarizes SaaS pricing tiers, price changes, and new changelog entries into $GITHUB_STEP_SUMMARY and upserts a PR comment."
  }
};

function buildPricingLinearPrCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-pr-summary" ? "pricing-pr-summary" : "pricing-linear";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const defaultSnapshotKey =
    mode === "pricing-pr-summary"
      ? "saas-pricing-changelog-snapshots"
      : "saas-pricing-linear-snapshots";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") || defaultSnapshotKey;
  const commentMode = o.commentMode === "changes-only" ? "changes-only" : "always";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-pr-summary") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-pr-summary.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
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
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-pr-summary.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-linear-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export LINEAR_API_KEY="<your-linear-api-key>"\n' +
    'export LINEAR_TEAM_ID="<your-linear-team-id>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-linear-issue.json (Linear GraphQL API)",
    ciCommand: n8nCommand
  };
}

function initPricingLinearPrCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("plpc-mode");
  const domainEl = document.getElementById("plpc-domain");
  const pricingUrlEl = document.getElementById("plpc-pricing-url");
  const changelogUrlEl = document.getElementById("plpc-changelog-url");
  const snapshotKeyEl = document.getElementById("plpc-snapshot-key");
  const repoEl = document.getElementById("plpc-repo");
  const commentModeEl = document.getElementById("plpc-comment-mode");
  const maxEntriesEl = document.getElementById("plpc-max-entries");
  const failChangesEl = document.getElementById("plpc-fail-changes");
  const summaryEl = document.getElementById("plpc-summary");
  const payloadEl = document.getElementById("plpc-payload-code");
  const curlEl = document.getElementById("plpc-curl-code");
  const ciLabelEl = document.getElementById("plpc-ci-label");
  const ciCodeEl = document.getElementById("plpc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-plpc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_LINEAR_PR_CI_PRESETS["linear-saas"].note;

  function render() {
    const out = buildPricingLinearPrCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      commentMode: commentModeEl ? commentModeEl.value : "always",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-plpc-preset") || "linear-saas";
      const preset = PRICING_LINEAR_PR_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (commentModeEl) commentModeEl.value = preset.commentMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    commentModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_JIRA_RELEASE_CI_PRESETS = {
  "jira-saas": {
    mode: "pricing-jira",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-jira-snapshots",
    outputPath: "saas-pricing-release-notes.md",
    commitMode: "never",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog every 24h against KVS and creates a Jira Cloud issue via REST API v3 only when diff.hasChanged or diff.hasChanges is true."
  },
  "jira-competitor": {
    mode: "pricing-jira",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "saas-pricing-vercel-jira",
    outputPath: "saas-pricing-release-notes.md",
    commitMode: "never",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors a competitor pricing page and changelog and routes detected updates into Jira Cloud via /rest/api/3/issue."
  },
  "release-notes-ci": {
    mode: "pricing-release-notes",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-release-notes-snapshots",
    outputPath: "saas-pricing-release-notes.md",
    commitMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Builds competitive pricing and changelog markdown release notes into $GITHUB_STEP_SUMMARY with optional artifact upload and repo commit."
  }
};

function buildPricingJiraReleaseCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-release-notes" ? "pricing-release-notes" : "pricing-jira";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const defaultSnapshotKey =
    mode === "pricing-release-notes"
      ? "saas-pricing-release-notes-snapshots"
      : "saas-pricing-jira-snapshots";
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") || defaultSnapshotKey;
  const outputPath =
    (o.outputPath ? String(o.outputPath).trim() : "") || "saas-pricing-release-notes.md";
  const commitMode =
    o.commitMode === "changes-only" || o.commitMode === "always" ? o.commitMode : "never";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-release-notes") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-release-notes.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f snapshot_store_key="' +
      snapshotStoreKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f output_path="' +
      outputPath.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f commit_mode="' +
      commitMode +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-release-notes.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-jira-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export JIRA_BASE_URL="https://your-org.atlassian.net"\n' +
    'export JIRA_BASIC_AUTH="<base64-email-colon-api-token>"\n' +
    'export JIRA_PROJECT_KEY="COMP"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-jira-issue.json (Jira Cloud REST API v3)",
    ciCommand: n8nCommand
  };
}

function initPricingJiraReleaseCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pjrc-mode");
  const domainEl = document.getElementById("pjrc-domain");
  const pricingUrlEl = document.getElementById("pjrc-pricing-url");
  const changelogUrlEl = document.getElementById("pjrc-changelog-url");
  const snapshotKeyEl = document.getElementById("pjrc-snapshot-key");
  const repoEl = document.getElementById("pjrc-repo");
  const outputPathEl = document.getElementById("pjrc-output-path");
  const commitModeEl = document.getElementById("pjrc-commit-mode");
  const maxEntriesEl = document.getElementById("pjrc-max-entries");
  const failChangesEl = document.getElementById("pjrc-fail-changes");
  const summaryEl = document.getElementById("pjrc-summary");
  const payloadEl = document.getElementById("pjrc-payload-code");
  const curlEl = document.getElementById("pjrc-curl-code");
  const ciLabelEl = document.getElementById("pjrc-ci-label");
  const ciCodeEl = document.getElementById("pjrc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pjrc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_JIRA_RELEASE_CI_PRESETS["jira-saas"].note;

  function render() {
    const out = buildPricingJiraReleaseCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      outputPath: outputPathEl ? outputPathEl.value : "saas-pricing-release-notes.md",
      commitMode: commitModeEl ? commitModeEl.value : "never",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pjrc-preset") || "jira-saas";
      const preset = PRICING_JIRA_RELEASE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (outputPathEl) outputPathEl.value = preset.outputPath;
      if (commitModeEl) commitModeEl.value = preset.commitMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    outputPathEl,
    commitModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_PAGERDUTY_CI_PRESETS = {
  "pagerduty-linear": {
    mode: "pricing-pagerduty-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-pagerduty-snapshots",
    alertMode: "changes-only",
    severity: "warning",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and triggers a PagerDuty Events API v2 incident only when diff.hasChanged is true."
  },
  "pagerduty-vercel": {
    mode: "pricing-pagerduty-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-pagerduty-snapshots",
    alertMode: "changes-only",
    severity: "critical",
    maxEntriesPerChangelog: 20,
    failOnChanges: true,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and triggers a critical PagerDuty incident via events.pagerduty.com/v2/enqueue."
  },
  "pagerduty-ci": {
    mode: "pricing-pagerduty-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-pagerduty-snapshots",
    alertMode: "changes-only",
    severity: "warning",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-pagerduty.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, triggers PagerDuty if configured, and fails on changes."
  }
};

function buildPricingPagerdutyCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-pagerduty-ci" ? "pricing-pagerduty-ci" : "pricing-pagerduty-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-pagerduty-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const severity =
    o.severity === "critical" || o.severity === "error" || o.severity === "info"
      ? o.severity
      : "warning";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-pagerduty-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-pagerduty.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f severity="' +
      severity +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-pagerduty.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-pagerduty.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export PAGERDUTY_ROUTING_KEY="<your-pagerduty-events-v2-routing-key>"\n' +
    'export PAGERDUTY_SEVERITY="' +
    severity +
    '"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-pagerduty.json (PagerDuty Events API v2)",
    ciCommand: n8nCommand
  };
}

function initPricingPagerdutyCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("ppdc-mode");
  const domainEl = document.getElementById("ppdc-domain");
  const pricingUrlEl = document.getElementById("ppdc-pricing-url");
  const changelogUrlEl = document.getElementById("ppdc-changelog-url");
  const snapshotKeyEl = document.getElementById("ppdc-snapshot-key");
  const repoEl = document.getElementById("ppdc-repo");
  const alertModeEl = document.getElementById("ppdc-alert-mode");
  const severityEl = document.getElementById("ppdc-severity");
  const maxEntriesEl = document.getElementById("ppdc-max-entries");
  const failChangesEl = document.getElementById("ppdc-fail-changes");
  const summaryEl = document.getElementById("ppdc-summary");
  const payloadEl = document.getElementById("ppdc-payload-code");
  const curlEl = document.getElementById("ppdc-curl-code");
  const ciLabelEl = document.getElementById("ppdc-ci-label");
  const ciCodeEl = document.getElementById("ppdc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ppdc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_PAGERDUTY_CI_PRESETS["pagerduty-linear"].note;

  function render() {
    const out = buildPricingPagerdutyCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      severity: severityEl ? severityEl.value : "warning",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ppdc-preset") || "pagerduty-linear";
      const preset = PRICING_PAGERDUTY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (severityEl) severityEl.value = preset.severity;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    severityEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_AIRTABLE_CI_PRESETS = {
  "airtable-linear": {
    mode: "pricing-airtable-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-airtable-snapshots",
    tableName: "SaaS Pricing Changes",
    syncMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and creates an Airtable REST API v0 record only when diff.hasChanged is true."
  },
  "airtable-vercel": {
    mode: "pricing-airtable-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-airtable-snapshots",
    tableName: "SaaS Pricing Changes",
    syncMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and logs every snapshot summary to Airtable."
  },
  "airtable-ci": {
    mode: "pricing-airtable-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-airtable-snapshots",
    tableName: "SaaS Pricing Changes",
    syncMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-airtable.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, syncs optional Airtable records, and fails on changes."
  }
};

function buildPricingAirtableCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-airtable-ci" ? "pricing-airtable-ci" : "pricing-airtable-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-airtable-snapshots";
  const tableName =
    (o.tableName ? String(o.tableName).trim() : "") || "SaaS Pricing Changes";
  const syncMode = o.syncMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-airtable-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-airtable.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f airtable_table_name="' +
      tableName.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f sync_mode="' +
      syncMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-airtable.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-airtable.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export AIRTABLE_TOKEN="<your-airtable-pat>"\n' +
    'export AIRTABLE_BASE_ID="<your-airtable-base-id>"\n' +
    'export AIRTABLE_TABLE_NAME="' +
    tableName +
    '"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-airtable.json (Airtable REST API v0)",
    ciCommand: n8nCommand
  };
}

function initPricingAirtableCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pac-mode");
  const domainEl = document.getElementById("pac-domain");
  const pricingUrlEl = document.getElementById("pac-pricing-url");
  const changelogUrlEl = document.getElementById("pac-changelog-url");
  const snapshotKeyEl = document.getElementById("pac-snapshot-key");
  const repoEl = document.getElementById("pac-repo");
  const tableNameEl = document.getElementById("pac-table-name");
  const syncModeEl = document.getElementById("pac-sync-mode");
  const maxEntriesEl = document.getElementById("pac-max-entries");
  const failChangesEl = document.getElementById("pac-fail-changes");
  const summaryEl = document.getElementById("pac-summary");
  const payloadEl = document.getElementById("pac-payload-code");
  const curlEl = document.getElementById("pac-curl-code");
  const ciLabelEl = document.getElementById("pac-ci-label");
  const ciCodeEl = document.getElementById("pac-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pac-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_AIRTABLE_CI_PRESETS["airtable-linear"].note;

  function render() {
    const out = buildPricingAirtableCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      tableName: tableNameEl ? tableNameEl.value : "SaaS Pricing Changes",
      syncMode: syncModeEl ? syncModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pac-preset") || "airtable-linear";
      const preset = PRICING_AIRTABLE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (tableNameEl) tableNameEl.value = preset.tableName;
      if (syncModeEl) syncModeEl.value = preset.syncMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    tableNameEl,
    syncModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_DATADOG_CI_PRESETS = {
  "datadog-linear": {
    mode: "pricing-datadog-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-datadog-snapshots",
    alertMode: "changes-only",
    priority: "normal",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Datadog Events API v1 event only when diff.hasChanged is true."
  },
  "datadog-vercel": {
    mode: "pricing-datadog-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-datadog-snapshots",
    alertMode: "always",
    priority: "low",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a low-noise summary event to Datadog on every run."
  },
  "datadog-ci": {
    mode: "pricing-datadog-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-datadog-snapshots",
    alertMode: "changes-only",
    priority: "normal",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-datadog.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Datadog event, and fails on changes."
  }
};

function buildPricingDatadogCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-datadog-ci" ? "pricing-datadog-ci" : "pricing-datadog-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-datadog-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const priority = o.priority === "low" ? "low" : "normal";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-datadog-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-datadog.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-datadog.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-datadog.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export DATADOG_API_KEY="<your-datadog-api-key>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-datadog.json (Datadog Events API v1)",
    ciCommand: n8nCommand
  };
}

function initPricingDatadogCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pddc-mode");
  const domainEl = document.getElementById("pddc-domain");
  const pricingUrlEl = document.getElementById("pddc-pricing-url");
  const changelogUrlEl = document.getElementById("pddc-changelog-url");
  const snapshotKeyEl = document.getElementById("pddc-snapshot-key");
  const repoEl = document.getElementById("pddc-repo");
  const alertModeEl = document.getElementById("pddc-alert-mode");
  const priorityEl = document.getElementById("pddc-priority");
  const maxEntriesEl = document.getElementById("pddc-max-entries");
  const failChangesEl = document.getElementById("pddc-fail-changes");
  const summaryEl = document.getElementById("pddc-summary");
  const payloadEl = document.getElementById("pddc-payload-code");
  const curlEl = document.getElementById("pddc-curl-code");
  const ciLabelEl = document.getElementById("pddc-ci-label");
  const ciCodeEl = document.getElementById("pddc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pddc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_DATADOG_CI_PRESETS["datadog-linear"].note;

  function render() {
    const out = buildPricingDatadogCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      priority: priorityEl ? priorityEl.value : "normal",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pddc-preset") || "datadog-linear";
      const preset = PRICING_DATADOG_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (priorityEl) priorityEl.value = preset.priority;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    priorityEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_OPSGENIE_CI_PRESETS = {
  "opsgenie-linear": {
    mode: "pricing-opsgenie-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-opsgenie-snapshots",
    alertMode: "changes-only",
    priority: "P3",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and creates an Opsgenie Alerts API v2 alert only when diff.hasChanged is true."
  },
  "opsgenie-vercel": {
    mode: "pricing-opsgenie-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-opsgenie-snapshots",
    alertMode: "always",
    priority: "P4",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and creates a low-noise Opsgenie summary alert on every run."
  },
  "opsgenie-ci": {
    mode: "pricing-opsgenie-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-opsgenie-snapshots",
    alertMode: "changes-only",
    priority: "P2",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-opsgenie.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, creates an optional Opsgenie alert, and fails on changes."
  }
};

function buildPricingOpsgenieCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-opsgenie-ci" ? "pricing-opsgenie-ci" : "pricing-opsgenie-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-opsgenie-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const rawPriority = o.priority ? String(o.priority).trim() : "P3";
  const priority = ["P1", "P2", "P3", "P4", "P5"].includes(rawPriority) ? rawPriority : "P3";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-opsgenie-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-opsgenie.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-opsgenie.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-opsgenie.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export OPSGENIE_API_KEY="<your-opsgenie-api-key>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-opsgenie.json (Opsgenie Alerts API v2)",
    ciCommand: n8nCommand
  };
}

function initPricingOpsgenieCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pogc-mode");
  const domainEl = document.getElementById("pogc-domain");
  const pricingUrlEl = document.getElementById("pogc-pricing-url");
  const changelogUrlEl = document.getElementById("pogc-changelog-url");
  const snapshotKeyEl = document.getElementById("pogc-snapshot-key");
  const repoEl = document.getElementById("pogc-repo");
  const alertModeEl = document.getElementById("pogc-alert-mode");
  const priorityEl = document.getElementById("pogc-priority");
  const maxEntriesEl = document.getElementById("pogc-max-entries");
  const failChangesEl = document.getElementById("pogc-fail-changes");
  const summaryEl = document.getElementById("pogc-summary");
  const payloadEl = document.getElementById("pogc-payload-code");
  const curlEl = document.getElementById("pogc-curl-code");
  const ciLabelEl = document.getElementById("pogc-ci-label");
  const ciCodeEl = document.getElementById("pogc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pogc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_OPSGENIE_CI_PRESETS["opsgenie-linear"].note;

  function render() {
    const out = buildPricingOpsgenieCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      priority: priorityEl ? priorityEl.value : "P3",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pogc-preset") || "opsgenie-linear";
      const preset = PRICING_OPSGENIE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (priorityEl) priorityEl.value = preset.priority;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    priorityEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_GRAFANA_CI_PRESETS = {
  "grafana-linear": {
    mode: "pricing-grafana-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-grafana-snapshots",
    annotationMode: "changes-only",
    dashboardUid: "",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Grafana /api/annotations event only when diff.hasChanged is true."
  },
  "grafana-vercel": {
    mode: "pricing-grafana-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-grafana-snapshots",
    annotationMode: "always",
    dashboardUid: "competitor-pricing-uid",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Grafana dashboard annotation on every run."
  },
  "grafana-ci": {
    mode: "pricing-grafana-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-grafana-snapshots",
    annotationMode: "changes-only",
    dashboardUid: "",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-grafana.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Grafana annotation, and fails on changes."
  }
};

function buildPricingGrafanaCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-grafana-ci" ? "pricing-grafana-ci" : "pricing-grafana-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-grafana-snapshots";
  const annotationMode = o.annotationMode === "always" ? "always" : "changes-only";
  const dashboardUid = o.dashboardUid ? String(o.dashboardUid).trim() : "";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-grafana-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-grafana.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f annotation_mode="' +
      annotationMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-grafana.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-grafana.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GRAFANA_URL="https://your-org.grafana.net"\n' +
    'export GRAFANA_API_TOKEN="<your-grafana-service-account-token>"\n' +
    (dashboardUid ? 'export GRAFANA_DASHBOARD_UID="' + dashboardUid + '"\n' : "") +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-grafana.json (Grafana Annotations API)",
    ciCommand: n8nCommand
  };
}

function initPricingGrafanaCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pgfc-mode");
  const domainEl = document.getElementById("pgfc-domain");
  const pricingUrlEl = document.getElementById("pgfc-pricing-url");
  const changelogUrlEl = document.getElementById("pgfc-changelog-url");
  const snapshotKeyEl = document.getElementById("pgfc-snapshot-key");
  const repoEl = document.getElementById("pgfc-repo");
  const annotationModeEl = document.getElementById("pgfc-annotation-mode");
  const dashboardUidEl = document.getElementById("pgfc-dashboard-uid");
  const maxEntriesEl = document.getElementById("pgfc-max-entries");
  const failChangesEl = document.getElementById("pgfc-fail-changes");
  const summaryEl = document.getElementById("pgfc-summary");
  const payloadEl = document.getElementById("pgfc-payload-code");
  const curlEl = document.getElementById("pgfc-curl-code");
  const ciLabelEl = document.getElementById("pgfc-ci-label");
  const ciCodeEl = document.getElementById("pgfc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pgfc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_GRAFANA_CI_PRESETS["grafana-linear"].note;

  function render() {
    const out = buildPricingGrafanaCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      annotationMode: annotationModeEl ? annotationModeEl.value : "changes-only",
      dashboardUid: dashboardUidEl ? dashboardUidEl.value : "",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pgfc-preset") || "grafana-linear";
      const preset = PRICING_GRAFANA_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (annotationModeEl) annotationModeEl.value = preset.annotationMode;
      if (dashboardUidEl) dashboardUidEl.value = preset.dashboardUid;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    annotationModeEl,
    dashboardUidEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_GCHAT_CI_PRESETS = {
  "gchat-linear": {
    mode: "pricing-gchat-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-gchat-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Google Chat Incoming Webhook message only when diff.hasChanged is true."
  },
  "gchat-vercel": {
    mode: "pricing-gchat-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-gchat-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Google Chat summary message on every run."
  },
  "gchat-ci": {
    mode: "pricing-gchat-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-gchat-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-gchat.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Google Chat alert, and fails on changes."
  }
};

function buildPricingGchatCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-gchat-ci" ? "pricing-gchat-ci" : "pricing-gchat-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-gchat-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-gchat-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-gchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-gchat.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-gchat.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GOOGLE_CHAT_WEBHOOK_URL="<your-google-chat-incoming-webhook-url>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-gchat.json (Google Chat Webhook)",
    ciCommand: n8nCommand
  };
}

function initPricingGchatCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pgcc-mode");
  const domainEl = document.getElementById("pgcc-domain");
  const pricingUrlEl = document.getElementById("pgcc-pricing-url");
  const changelogUrlEl = document.getElementById("pgcc-changelog-url");
  const snapshotKeyEl = document.getElementById("pgcc-snapshot-key");
  const repoEl = document.getElementById("pgcc-repo");
  const alertModeEl = document.getElementById("pgcc-alert-mode");
  const maxEntriesEl = document.getElementById("pgcc-max-entries");
  const failChangesEl = document.getElementById("pgcc-fail-changes");
  const summaryEl = document.getElementById("pgcc-summary");
  const payloadEl = document.getElementById("pgcc-payload-code");
  const curlEl = document.getElementById("pgcc-curl-code");
  const ciLabelEl = document.getElementById("pgcc-ci-label");
  const ciCodeEl = document.getElementById("pgcc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pgcc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_GCHAT_CI_PRESETS["gchat-linear"].note;

  function render() {
    const out = buildPricingGchatCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pgcc-preset") || "gchat-linear";
      const preset = PRICING_GCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_TELEGRAM_CI_PRESETS = {
  "telegram-linear": {
    mode: "pricing-telegram-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-telegram-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and sends a Telegram Bot sendMessage alert only when diff.hasChanged is true."
  },
  "telegram-vercel": {
    mode: "pricing-telegram-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-telegram-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and sends a Telegram summary message on every run."
  },
  "telegram-ci": {
    mode: "pricing-telegram-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-telegram-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-telegram.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, sends an optional Telegram Bot alert, and fails on changes."
  }
};

function buildPricingTelegramCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-telegram-ci" ? "pricing-telegram-ci" : "pricing-telegram-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-telegram-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-telegram-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-telegram.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-telegram.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-telegram.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export TELEGRAM_BOT_TOKEN="<your-telegram-bot-token>"\n' +
    'export TELEGRAM_CHAT_ID="<your-telegram-chat-id>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-telegram.json (Telegram Bot sendMessage)",
    ciCommand: n8nCommand
  };
}

function initPricingTelegramCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("ptgc-mode");
  const domainEl = document.getElementById("ptgc-domain");
  const pricingUrlEl = document.getElementById("ptgc-pricing-url");
  const changelogUrlEl = document.getElementById("ptgc-changelog-url");
  const snapshotKeyEl = document.getElementById("ptgc-snapshot-key");
  const repoEl = document.getElementById("ptgc-repo");
  const alertModeEl = document.getElementById("ptgc-alert-mode");
  const maxEntriesEl = document.getElementById("ptgc-max-entries");
  const failChangesEl = document.getElementById("ptgc-fail-changes");
  const summaryEl = document.getElementById("ptgc-summary");
  const payloadEl = document.getElementById("ptgc-payload-code");
  const curlEl = document.getElementById("ptgc-curl-code");
  const ciLabelEl = document.getElementById("ptgc-ci-label");
  const ciCodeEl = document.getElementById("ptgc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ptgc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_TELEGRAM_CI_PRESETS["telegram-linear"].note;

  function render() {
    const out = buildPricingTelegramCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ptgc-preset") || "telegram-linear";
      const preset = PRICING_TELEGRAM_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    buildPricingRunInput,
    buildPricingRunSnippet,
    buildPricingSampleOutput,
    buildWebhookPayload,
    buildPricingAlertPayload,
    buildPricingWebhookCurl,
    initPricingAlertPreview,
    initPricingGithubIssueCi,
    buildPricingLinearPrCiSnippets,
    initPricingLinearPrCi,
    buildPricingJiraReleaseCiSnippets,
    initPricingJiraReleaseCi,
    buildPricingPagerdutyCiSnippets,
    initPricingPagerdutyCi,
    buildPricingAirtableCiSnippets,
    initPricingAirtableCi,
    buildPricingDatadogCiSnippets,
    initPricingDatadogCi,
    buildPricingOpsgenieCiSnippets,
    initPricingOpsgenieCi,
    buildPricingGrafanaCiSnippets,
    initPricingGrafanaCi,
    buildPricingGchatCiSnippets,
    initPricingGchatCi,
    buildPricingTelegramCiSnippets,
    initPricingTelegramCi,
    buildPricingResendCiSnippets,
    initPricingResendCi,
    buildPricingNtfyCiSnippets,
    initPricingNtfyCi
  };
}

const PRICING_RESEND_CI_PRESETS = {
  "resend-linear": {
    mode: "pricing-resend-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-resend-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and sends a Resend email alert only when diff.hasChanged is true."
  },
  "resend-vercel": {
    mode: "pricing-resend-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-resend-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and sends a Resend email digest on every run."
  },
  "resend-ci": {
    mode: "pricing-resend-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-resend-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-resend.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, sends an optional Resend email alert, and fails on changes."
  }
};

function buildPricingResendCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-resend-ci" ? "pricing-resend-ci" : "pricing-resend-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-resend-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-resend-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-resend.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-resend.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-resend.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export RESEND_API_KEY="<your-resend-api-key>"\n' +
    'export RESEND_TO_EMAIL="<alerts@yourcompany.com>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-resend.json (Resend Email API)",
    ciCommand: n8nCommand
  };
}

function initPricingResendCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("prsc-mode");
  const domainEl = document.getElementById("prsc-domain");
  const pricingUrlEl = document.getElementById("prsc-pricing-url");
  const changelogUrlEl = document.getElementById("prsc-changelog-url");
  const snapshotKeyEl = document.getElementById("prsc-snapshot-key");
  const repoEl = document.getElementById("prsc-repo");
  const alertModeEl = document.getElementById("prsc-alert-mode");
  const maxEntriesEl = document.getElementById("prsc-max-entries");
  const failChangesEl = document.getElementById("prsc-fail-changes");
  const summaryEl = document.getElementById("prsc-summary");
  const payloadEl = document.getElementById("prsc-payload-code");
  const curlEl = document.getElementById("prsc-curl-code");
  const ciLabelEl = document.getElementById("prsc-ci-label");
  const ciCodeEl = document.getElementById("prsc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-prsc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_RESEND_CI_PRESETS["resend-linear"].note;

  function render() {
    const out = buildPricingResendCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-prsc-preset") || "resend-linear";
      const preset = PRICING_RESEND_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_NTFY_CI_PRESETS = {
  "ntfy-linear": {
    mode: "pricing-ntfy-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-ntfy-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and sends an ntfy.sh push alert only when diff.hasChanged is true."
  },
  "ntfy-vercel": {
    mode: "pricing-ntfy-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-ntfy-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and sends an ntfy.sh summary push on every run."
  },
  "ntfy-ci": {
    mode: "pricing-ntfy-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-ntfy-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-ntfy.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, sends an optional ntfy.sh push alert, and fails on changes."
  }
};

function buildPricingNtfyCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-ntfy-ci" ? "pricing-ntfy-ci" : "pricing-ntfy-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-ntfy-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-ntfy-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-ntfy.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-ntfy.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-ntfy.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export NTFY_TOPIC="<your-ntfy-topic>"\n' +
    '# Optional: export NTFY_BASE_URL="https://ntfy.sh" and NTFY_TOKEN="<your-ntfy-token>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-ntfy.json (ntfy.sh Push)",
    ciCommand: n8nCommand
  };
}

function initPricingNtfyCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pnc-mode");
  const domainEl = document.getElementById("pnc-domain");
  const pricingUrlEl = document.getElementById("pnc-pricing-url");
  const changelogUrlEl = document.getElementById("pnc-changelog-url");
  const snapshotKeyEl = document.getElementById("pnc-snapshot-key");
  const repoEl = document.getElementById("pnc-repo");
  const alertModeEl = document.getElementById("pnc-alert-mode");
  const maxEntriesEl = document.getElementById("pnc-max-entries");
  const failChangesEl = document.getElementById("pnc-fail-changes");
  const summaryEl = document.getElementById("pnc-summary");
  const payloadEl = document.getElementById("pnc-payload-code");
  const curlEl = document.getElementById("pnc-curl-code");
  const ciLabelEl = document.getElementById("pnc-ci-label");
  const ciCodeEl = document.getElementById("pnc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pnc-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_NTFY_CI_PRESETS["ntfy-linear"].note;

  function render() {
    const out = buildPricingNtfyCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pnc-preset") || "ntfy-linear";
      const preset = PRICING_NTFY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}


const SAAS_PRICING_MATTERMOST_CI_PRESETS = {
  "mattermost-linear": {
    mode: "pricing-mattermost-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-mattermost-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Mattermost incoming webhook via MATTERMOST_WEBHOOK_URL only when diff.hasChanged is true."
  },
  "mattermost-vercel": {
    mode: "pricing-mattermost-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-mattermost-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Mattermost summary webhook on every run."
  },
  "mattermost-ci": {
    mode: "pricing-mattermost-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-mattermost-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-mattermost.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Mattermost webhook alert, and fails on changes."
  }
};

function buildSaasPricingMattermostCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-mattermost-ci" ? "pricing-mattermost-ci" : "pricing-mattermost-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-mattermost-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-mattermost-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-mattermost.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-mattermost.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-mattermost.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATTERMOST_WEBHOOK_URL="https://mattermost.example.com/hooks/<hook-id>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-mattermost.json (Mattermost Webhook)",
    ciCommand: n8nCommand
  };
}

function initSaasPricingMattermostCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmm-mode");
  const domainEl = document.getElementById("pmm-domain");
  const pricingUrlEl = document.getElementById("pmm-pricing-url");
  const changelogUrlEl = document.getElementById("pmm-changelog-url");
  const snapshotKeyEl = document.getElementById("pmm-snapshot-key");
  const repoEl = document.getElementById("pmm-repo");
  const alertModeEl = document.getElementById("pmm-alert-mode");
  const maxEntriesEl = document.getElementById("pmm-max-entries");
  const failChangesEl = document.getElementById("pmm-fail-changes");
  const summaryEl = document.getElementById("pmm-summary");
  const payloadEl = document.getElementById("pmm-payload-code");
  const curlEl = document.getElementById("pmm-curl-code");
  const ciLabelEl = document.getElementById("pmm-ci-label");
  const ciCodeEl = document.getElementById("pmm-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmm-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = SAAS_PRICING_MATTERMOST_CI_PRESETS["mattermost-linear"].note;

  function render() {
    const out = buildSaasPricingMattermostCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmm-preset") || "mattermost-linear";
      const preset = SAAS_PRICING_MATTERMOST_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_ZULIP_CI_PRESETS = {
  "zulip-linear": {
    mode: "pricing-zulip-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-zulip-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Zulip incoming webhook via ZULIP_WEBHOOK_URL only when diff.hasChanged is true."
  },
  "zulip-vercel": {
    mode: "pricing-zulip-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-zulip-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Zulip summary webhook on every run."
  },
  "zulip-ci": {
    mode: "pricing-zulip-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-zulip-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-zulip.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Zulip webhook alert, and fails on changes."
  }
};

function buildPricingZulipCiSnippets(opts) {
  const o = opts || {};
  const mode = o.mode === "pricing-zulip-ci" ? "pricing-zulip-ci" : "pricing-zulip-n8n";
  const pricingUrl = (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-zulip-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-zulip-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-zulip.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-zulip.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-zulip.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ZULIP_WEBHOOK_URL="https://zulip.example.com/api/v1/external/slack_incoming?api_key=<key>&stream=pricing-alerts"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-zulip.json (Zulip Webhook)",
    ciCommand: n8nCommand
  };
}

function initPricingZulipCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmz-mode");
  const domainEl = document.getElementById("pmz-domain");
  const pricingUrlEl = document.getElementById("pmz-pricing-url");
  const changelogUrlEl = document.getElementById("pmz-changelog-url");
  const snapshotKeyEl = document.getElementById("pmz-snapshot-key");
  const repoEl = document.getElementById("pmz-repo");
  const alertModeEl = document.getElementById("pmz-alert-mode");
  const maxEntriesEl = document.getElementById("pmz-max-entries");
  const failChangesEl = document.getElementById("pmz-fail-changes");
  const summaryEl = document.getElementById("pmz-summary");
  const payloadEl = document.getElementById("pmz-payload-code");
  const curlEl = document.getElementById("pmz-curl-code");
  const ciLabelEl = document.getElementById("pmz-ci-label");
  const ciCodeEl = document.getElementById("pmz-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmz-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_ZULIP_CI_PRESETS["zulip-linear"].note;

  function render() {
    const out = buildPricingZulipCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmz-preset") || "zulip-linear";
      const preset = PRICING_ZULIP_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_ROCKETCHAT_CI_PRESETS = {
  "rocketchat-linear": {
    mode: "pricing-rocketchat-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-rocketchat-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and posts a Rocket.Chat incoming webhook via ROCKETCHAT_WEBHOOK_URL only when diff.hasChanged is true."
  },
  "rocketchat-vercel": {
    mode: "pricing-rocketchat-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-rocketchat-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Rocket.Chat summary webhook on every run."
  },
  "rocketchat-ci": {
    mode: "pricing-rocketchat-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-rocketchat-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-rocketchat.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Rocket.Chat webhook alert, and fails on changes."
  }
};

function buildPricingRocketchatCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "pricing-rocketchat-ci" ? "pricing-rocketchat-ci" : "pricing-rocketchat-n8n";
  const pricingUrl =
    (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-rocketchat-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-rocketchat-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-rocketchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-rocketchat.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-rocketchat.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ROCKETCHAT_WEBHOOK_URL="https://rocketchat.example.com/hooks/<token>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-rocketchat.json (Rocket.Chat Webhook)",
    ciCommand: n8nCommand
  };
}

function initPricingRocketchatCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmr-mode");
  const domainEl = document.getElementById("pmr-domain");
  const pricingUrlEl = document.getElementById("pmr-pricing-url");
  const changelogUrlEl = document.getElementById("pmr-changelog-url");
  const snapshotKeyEl = document.getElementById("pmr-snapshot-key");
  const repoEl = document.getElementById("pmr-repo");
  const alertModeEl = document.getElementById("pmr-alert-mode");
  const maxEntriesEl = document.getElementById("pmr-max-entries");
  const failChangesEl = document.getElementById("pmr-fail-changes");
  const summaryEl = document.getElementById("pmr-summary");
  const payloadEl = document.getElementById("pmr-payload-code");
  const curlEl = document.getElementById("pmr-curl-code");
  const ciLabelEl = document.getElementById("pmr-ci-label");
  const ciCodeEl = document.getElementById("pmr-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmr-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_ROCKETCHAT_CI_PRESETS["rocketchat-linear"].note;

  function render() {
    const out = buildPricingRocketchatCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmr-preset") || "rocketchat-linear";
      const preset = PRICING_ROCKETCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}


const PRICING_GITLAB_ISSUE_CI_PRESETS = {
  "gitlab-linear": {
    mode: "pricing-gitlab-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-gitlab-snapshots",
    alertMode: "changes-only",
    gitlabLabels: "pricing-watch,changelog",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog daily at 256 MB ($0.005/target) and opens a GitLab Issue via PRIVATE-TOKEN only when diff.hasChanged is true."
  },
  "gitlab-vercel": {
    mode: "pricing-gitlab-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "vercel-pricing-gitlab-snapshots",
    alertMode: "always",
    gitlabLabels: "pricing-watch,vercel",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and opens a GitLab summary Issue on every run."
  },
  "gitlab-ci": {
    mode: "pricing-gitlab-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-gitlab-snapshots",
    alertMode: "changes-only",
    gitlabLabels: "pricing-watch,changelog",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-gitlab-issue.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, opens an optional GitLab Issue, and fails on changes."
  }
};

function buildPricingGitlabIssueCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "pricing-gitlab-ci" ? "pricing-gitlab-ci" : "pricing-gitlab-n8n";
  const pricingUrl =
    (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-gitlab-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const gitlabLabels =
    (o.gitlabLabels ? String(o.gitlabLabels).trim() : "") || "pricing-watch,changelog";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-gitlab-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-gitlab-issue.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f gitlab_labels="' +
      gitlabLabels.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-gitlab-issue.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-gitlab-issue.json\n" +
    "# 2. Export env vars (Authorization & PRIVATE-TOKEN header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GITLAB_PROJECT_ID="<gitlab-project-id>"\n' +
    'export GITLAB_TOKEN="<gitlab-pat-or-project-token>"\n' +
    'export GITLAB_BASE_URL="https://gitlab.com"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | labels: " +
    gitlabLabels +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-gitlab-issue.json (GitLab Issues API v4)",
    ciCommand: n8nCommand
  };
}

function initPricingGitlabIssueCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmgi-mode");
  const domainEl = document.getElementById("pmgi-domain");
  const pricingUrlEl = document.getElementById("pmgi-pricing-url");
  const changelogUrlEl = document.getElementById("pmgi-changelog-url");
  const snapshotKeyEl = document.getElementById("pmgi-snapshot-key");
  const repoEl = document.getElementById("pmgi-repo");
  const alertModeEl = document.getElementById("pmgi-alert-mode");
  const gitlabLabelsEl = document.getElementById("pmgi-gitlab-labels");
  const maxEntriesEl = document.getElementById("pmgi-max-entries");
  const failChangesEl = document.getElementById("pmgi-fail-changes");
  const summaryEl = document.getElementById("pmgi-summary");
  const payloadEl = document.getElementById("pmgi-payload-code");
  const curlEl = document.getElementById("pmgi-curl-code");
  const ciLabelEl = document.getElementById("pmgi-ci-label");
  const ciCodeEl = document.getElementById("pmgi-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmgi-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_GITLAB_ISSUE_CI_PRESETS["gitlab-linear"].note;

  function render() {
    const out = buildPricingGitlabIssueCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      gitlabLabels: gitlabLabelsEl ? gitlabLabelsEl.value : "pricing-watch,changelog",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmgi-preset") || "gitlab-linear";
      const preset = PRICING_GITLAB_ISSUE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (gitlabLabelsEl) gitlabLabelsEl.value = preset.gitlabLabels;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    gitlabLabelsEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_MATRIX_ALERT_CI_PRESETS = {
  "matrix-linear": {
    mode: "pricing-matrix-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-matrix-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog at 256 MB ($0.005/target) and posts a Matrix room message via MATRIX_HOMESERVER_URL, MATRIX_ROOM_ID, and Authorization: Bearer MATRIX_ACCESS_TOKEN only when pricing or changelog changes appear."
  },
  "matrix-vercel": {
    mode: "pricing-matrix-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "saas-pricing-matrix-snapshots",
    alertMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and posts a Matrix room summary message on every run."
  },
  "matrix-ci": {
    mode: "pricing-matrix-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-matrix-snapshots",
    alertMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-matrix.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, posts an optional Matrix room alert, and fails on changes."
  }
};

function buildPricingMatrixAlertCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "pricing-matrix-ci" ? "pricing-matrix-ci" : "pricing-matrix-n8n";
  const pricingUrl =
    (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-matrix-snapshots";
  const alertMode = o.alertMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-matrix-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-matrix.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-matrix.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-matrix.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATRIX_HOMESERVER_URL="https://matrix.example.org"\n' +
    'export MATRIX_ROOM_ID="!roomid:example.org"\n' +
    'export MATRIX_ACCESS_TOKEN="<your-matrix-access-token>"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-matrix.json (Matrix Room)",
    ciCommand: n8nCommand
  };
}

function initPricingMatrixAlertCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmmx-mode");
  const domainEl = document.getElementById("pmmx-domain");
  const pricingUrlEl = document.getElementById("pmmx-pricing-url");
  const changelogUrlEl = document.getElementById("pmmx-changelog-url");
  const snapshotKeyEl = document.getElementById("pmmx-snapshot-key");
  const repoEl = document.getElementById("pmmx-repo");
  const alertModeEl = document.getElementById("pmmx-alert-mode");
  const maxEntriesEl = document.getElementById("pmmx-max-entries");
  const failChangesEl = document.getElementById("pmmx-fail-changes");
  const summaryEl = document.getElementById("pmmx-summary");
  const payloadEl = document.getElementById("pmmx-payload-code");
  const curlEl = document.getElementById("pmmx-curl-code");
  const ciLabelEl = document.getElementById("pmmx-ci-label");
  const ciCodeEl = document.getElementById("pmmx-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmmx-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_MATRIX_ALERT_CI_PRESETS["matrix-linear"].note;

  function render() {
    const out = buildPricingMatrixAlertCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmmx-preset") || "matrix-linear";
      const preset = PRICING_MATRIX_ALERT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const PRICING_SUPABASE_SYNC_CI_PRESETS = {
  "supabase-linear": {
    mode: "pricing-supabase-n8n",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-supabase-snapshots",
    supabaseTable: "saas_pricing_changes",
    syncMode: "changes-only",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Polls Linear pricing and changelog at 256 MB ($0.005/target) and inserts a Supabase PostgREST row via SUPABASE_URL/rest/v1/SUPABASE_TABLE with apikey and Authorization: Bearer SUPABASE_SERVICE_ROLE_KEY only when pricing or changelog changes appear."
  },
  "supabase-vercel": {
    mode: "pricing-supabase-n8n",
    domain: "vercel.com",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    snapshotStoreKey: "saas-pricing-supabase-snapshots",
    supabaseTable: "saas_pricing_changes",
    syncMode: "always",
    maxEntriesPerChangelog: 20,
    failOnChanges: false,
    note: "Monitors Vercel pricing and changelog at 256 MB ($0.005/target) and inserts a Supabase PostgREST summary row on every run."
  },
  "supabase-ci": {
    mode: "pricing-supabase-ci",
    domain: "linear.app",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    snapshotStoreKey: "saas-pricing-supabase-snapshots",
    supabaseTable: "saas_pricing_changes",
    syncMode: "changes-only",
    maxEntriesPerChangelog: 10,
    failOnChanges: true,
    note: "Runs saas-pricing-supabase.yml in GitHub Actions at 256 MB ($0.005/target), writes a GITHUB_STEP_SUMMARY table, inserts an optional Supabase PostgREST row, and fails on changes."
  }
};

function buildPricingSupabaseSyncCiSnippets(opts) {
  const o = opts || {};
  const mode =
    o.mode === "pricing-supabase-ci" ? "pricing-supabase-ci" : "pricing-supabase-n8n";
  const pricingUrl =
    (o.pricingUrl ? String(o.pricingUrl).trim() : "") || "https://linear.app/pricing";
  const changelogUrl = o.changelogUrl ? String(o.changelogUrl).trim() : "";
  const domain = sanitizeTargetDomain(o.domain, pricingUrl);
  const snapshotStoreKey =
    (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
    "saas-pricing-supabase-snapshots";
  const supabaseTable =
    (o.supabaseTable ? String(o.supabaseTable).trim() : "") || "saas_pricing_changes";
  const syncMode = o.syncMode === "always" ? "always" : "changes-only";
  const failOnChanges = Boolean(o.failOnChanges);
  const repo = (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
  const parsedMax = o.maxEntriesPerChangelog !== undefined ? Number(o.maxEntriesPerChangelog) : 20;
  const maxEntriesPerChangelog =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.min(100, Math.floor(parsedMax)) : 20;

  const target = { domain, pricingUrl };
  if (changelogUrl) target.changelogUrl = changelogUrl;

  const payload = {
    targets: [target],
    snapshotStoreKey,
    computeDiff: true,
    maxEntriesPerChangelog
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "pricing-supabase-ci") {
    const targetsJsonFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const ciCommand =
      "gh workflow run saas-pricing-supabase.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f targets_json="' +
      targetsJsonFlag +
      '" \\\n' +
      '  -f supabase_table="' +
      supabaseTable.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f sync_mode="' +
      syncMode +
      '" \\\n' +
      '  -f max_entries_per_changelog="' +
      maxEntriesPerChangelog +
      '" \\\n' +
      '  -f fail_on_changes="' +
      (failOnChanges ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "GitHub Actions: gh workflow run saas-pricing-supabase.yml",
      ciCommand
    };
  }

  const n8nCommand =
    "# 1. Import n8n/saas-pricing-supabase.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export SUPABASE_URL="https://your-project.supabase.co"\n' +
    'export SUPABASE_SERVICE_ROLE_KEY="<your-supabase-service-role-key>"\n' +
    'export SUPABASE_TABLE="' +
    supabaseTable.replace(/"/g, '\\"') +
    '"\n' +
    "# 3. Configure Fetch & Diff SaaS Pricing (Apify) node with:\n" +
    "#    domain: " +
    domain +
    " | pricingUrl: " +
    pricingUrl +
    (changelogUrl ? " | changelogUrl: " + changelogUrl : "") +
    " | snapshotStoreKey: " +
    snapshotStoreKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: saas-pricing-supabase.json (Supabase PostgREST)",
    ciCommand: n8nCommand
  };
}

function initPricingSupabaseSyncCi() {
  if (typeof document === "undefined") return;
  const modeEl = document.getElementById("pmsb-mode");
  const domainEl = document.getElementById("pmsb-domain");
  const pricingUrlEl = document.getElementById("pmsb-pricing-url");
  const changelogUrlEl = document.getElementById("pmsb-changelog-url");
  const snapshotKeyEl = document.getElementById("pmsb-snapshot-key");
  const repoEl = document.getElementById("pmsb-repo");
  const supabaseTableEl = document.getElementById("pmsb-supabase-table");
  const syncModeEl = document.getElementById("pmsb-sync-mode");
  const maxEntriesEl = document.getElementById("pmsb-max-entries");
  const failChangesEl = document.getElementById("pmsb-fail-changes");
  const summaryEl = document.getElementById("pmsb-summary");
  const payloadEl = document.getElementById("pmsb-payload-code");
  const curlEl = document.getElementById("pmsb-curl-code");
  const ciLabelEl = document.getElementById("pmsb-ci-label");
  const ciCodeEl = document.getElementById("pmsb-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-pmsb-preset]"));

  if (!modeEl || !pricingUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = PRICING_SUPABASE_SYNC_CI_PRESETS["supabase-linear"].note;

  function render() {
    const out = buildPricingSupabaseSyncCiSnippets({
      mode: modeEl.value,
      domain: domainEl ? domainEl.value : "",
      pricingUrl: pricingUrlEl.value,
      changelogUrl: changelogUrlEl ? changelogUrlEl.value : "",
      snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      supabaseTable: supabaseTableEl ? supabaseTableEl.value : "saas_pricing_changes",
      syncMode: syncModeEl ? syncModeEl.value : "changes-only",
      maxEntriesPerChangelog: maxEntriesEl ? maxEntriesEl.value : 20,
      failOnChanges: failChangesEl ? failChangesEl.checked : false
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent =
        activeNote + " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pmsb-preset") || "supabase-linear";
      const preset = PRICING_SUPABASE_SYNC_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      if (domainEl) domainEl.value = preset.domain;
      pricingUrlEl.value = preset.pricingUrl;
      if (changelogUrlEl) changelogUrlEl.value = preset.changelogUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
      if (supabaseTableEl) supabaseTableEl.value = preset.supabaseTable;
      if (syncModeEl) syncModeEl.value = preset.syncMode;
      if (maxEntriesEl) maxEntriesEl.value = String(preset.maxEntriesPerChangelog);
      if (failChangesEl) failChangesEl.checked = Boolean(preset.failOnChanges);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    domainEl,
    pricingUrlEl,
    changelogUrlEl,
    snapshotKeyEl,
    repoEl,
    supabaseTableEl,
    syncModeEl,
    maxEntriesEl,
    failChangesEl
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}
