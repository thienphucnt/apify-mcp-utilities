(() => {
  const CU_RATE_USD_PER_HR = 0.40;
  const RECOMMENDED_CU = 0.25; // 256 MB

  const ACTORS = {
    "openapi-docs-diff-mcp": {
      slug: "openapi-docs-diff-mcp",
      batchUnitUsd: 0.015, // $0.005 spec-parsed + $0.01 spec-diffed
      batchDetail: "$0.005 spec-parsed + $0.01 spec-diffed",
      mcpUnitUsd: 0.002,
      mcpDetail: "$0.002 per mcp-tool-call",
      avgSecBatch: 2.0,
      avgSecMcp: 1.0,
      peakRssMb: 124.56
    },
    "saas-pricing-changelog-monitor": {
      slug: "saas-pricing-changelog-monitor",
      batchUnitUsd: 0.017, // $0.01 pricing-page-checked + $0.005 changelog-feed-checked + $0.002 snapshot-diff-computed
      batchDetail: "$0.01 pricing + $0.005 changelog + $0.002 diff",
      mcpUnitUsd: 0.003,
      mcpDetail: "$0.003 per mcp-tool-call",
      avgSecBatch: 2.5,
      avgSecMcp: 1.5,
      peakRssMb: 122.24
    }
  };

  const BASELINES = {
    "saas-49": {
      label: "Fixed SaaS Starter Plan ($49/mo)",
      fixedUsd: 49,
      perRunUsd: 0,
      detail: "Flat $49/mo subscription (regardless of run count)"
    },
    "saas-99": {
      label: "Fixed SaaS Team CI / Intel Plan ($99/mo)",
      fixedUsd: 99,
      perRunUsd: 0,
      detail: "Flat $99/mo team seat/quota tier"
    },
    "saas-199": {
      label: "Fixed SaaS Enterprise Monitor ($199/mo)",
      fixedUsd: 199,
      perRunUsd: 0,
      detail: "Flat $199/mo enterprise monitoring tier"
    },
    "chromium": {
      label: "Self-Managed Headless Chromium (2048 MB + $29/mo proxy)",
      fixedUsd: 29,
      perRunUsd: (2.0 * (8.0 / 3600)) * CU_RATE_USD_PER_HR, // 2048 MB (2.0 CU) * 8s browser run
      detail: "$29/mo proxy pool + 2048 MB (2.0 CU) x 8s Chromium compute"
    }
  };

  const el = (id) => document.getElementById(id);
  const actorSelect = el("cmp-actor");
  const modeSelect = el("cmp-mode");
  const runsSlider = el("cmp-runs");
  const runsLabel = el("cmp-runs-label");
  const baselineSelect = el("cmp-baseline");
  const customWrap = el("cmp-custom-wrap");
  const customInput = el("cmp-custom-usd");
  const copyBtn = el("cmp-copy-md");
  const builderLink = el("cmp-builder-link");

  const apifyTotalEl = el("cmp-apify-total");
  const apifyBreakdownEl = el("cmp-apify-breakdown");
  const compTotalEl = el("cmp-comp-total");
  const compDetailEl = el("cmp-comp-detail");
  const savingsEl = el("cmp-savings");
  const savingsPctEl = el("cmp-savings-pct");
  const breakevenEl = el("cmp-breakeven");
  const rssNoteEl = el("cmp-rss-note");

  let lastMarkdown = "";

  function computeMetrics() {
    const actor = ACTORS[actorSelect.value] || ACTORS["openapi-docs-diff-mcp"];
    const mode = modeSelect.value === "mcp" ? "mcp" : "batch";
    const runs = Math.max(1, Number(runsSlider.value) || 250);

    const ppePerUnit = mode === "mcp" ? actor.mcpUnitUsd : actor.batchUnitUsd;
    const avgSec = mode === "mcp" ? actor.avgSecMcp : actor.avgSecBatch;
    const computePerUnit = RECOMMENDED_CU * (avgSec / 3600) * CU_RATE_USD_PER_HR;
    const apifyPerUnit = ppePerUnit + computePerUnit;

    const ppeTotal = runs * ppePerUnit;
    const computeTotal = runs * computePerUnit;
    const apifyTotal = ppeTotal + computeTotal;

    let compFixed = 49;
    let compPerRun = 0;
    let compDetail = "";
    let compLabel = "";

    if (baselineSelect.value === "custom") {
      compFixed = Math.max(0, Number(customInput.value) || 0);
      compLabel = `Custom Baseline ($${compFixed.toFixed(0)}/mo)`;
      compDetail = `Custom flat $${compFixed.toFixed(2)}/mo baseline`;
    } else {
      const base = BASELINES[baselineSelect.value] || BASELINES["saas-49"];
      compFixed = base.fixedUsd;
      compPerRun = base.perRunUsd;
      compLabel = base.label;
      compDetail = base.detail;
    }

    const compTotal = compFixed + runs * compPerRun;
    const savings = compTotal - apifyTotal;
    const savingsPct = compTotal > 0 ? (savings / compTotal) * 100 : 0;

    let breakevenText = "Always cheaper";
    if (apifyPerUnit > compPerRun && compFixed > 0) {
      const beRuns = Math.floor(compFixed / (apifyPerUnit - compPerRun));
      breakevenText = `${beRuns.toLocaleString("en-US")} runs/mo`;
    } else if (compFixed <= 0) {
      breakevenText = "N/A ($0 baseline)";
    }

    return {
      actor,
      mode,
      runs,
      ppePerUnit,
      ppeTotal,
      computeTotal,
      apifyTotal,
      compLabel,
      compTotal,
      compDetail,
      savings,
      savingsPct,
      breakevenText
    };
  }

  function render() {
    customWrap.hidden = baselineSelect.value !== "custom";
    const m = computeMetrics();

    runsLabel.textContent = m.runs.toLocaleString("en-US");
    apifyTotalEl.textContent = `$${m.apifyTotal.toFixed(2)}`;
    apifyBreakdownEl.textContent = `PPE (${m.mode === "mcp" ? m.actor.mcpDetail : m.actor.batchDetail}): $${m.ppeTotal.toFixed(2)} + 256 MB Compute: $${m.computeTotal.toFixed(3)}`;
    compTotalEl.textContent = `$${m.compTotal.toFixed(2)}`;
    compDetailEl.textContent = m.compDetail;

    if (m.savings >= 0) {
      savingsEl.textContent = `$${m.savings.toFixed(2)}`;
      savingsPctEl.textContent = `${m.savingsPct.toFixed(1)}% lower monthly cost`;
    } else {
      savingsEl.textContent = `-$${Math.abs(m.savings).toFixed(2)}`;
      savingsPctEl.textContent = `${Math.abs(m.savingsPct).toFixed(1)}% above baseline at this volume`;
    }

    breakevenEl.textContent = m.breakevenText;
    rssNoteEl.textContent = `Measured Peak RSS: ${m.actor.peakRssMb.toFixed(2)} MB (fits inside 256 MB / 0.25 CU)`;
    builderLink.href = `./quickstart.html?actor=${encodeURIComponent(m.actor.slug)}`;

    lastMarkdown = [
      `## Apify PPE vs. Fixed-SaaS ROI (${m.actor.slug})`,
      `- Mode: ${m.mode === "mcp" ? "Standby MCP (/mcp)" : "Batch Run (256 MB)"}`,
      `- Volume: ${m.runs.toLocaleString("en-US")} calls/mo`,
      `- Apify Total (PPE + 256 MB Compute): $${m.apifyTotal.toFixed(2)}/mo (PPE $${m.ppeTotal.toFixed(2)} + Compute $${m.computeTotal.toFixed(3)})`,
      `- ${m.compLabel}: $${m.compTotal.toFixed(2)}/mo`,
      `- Monthly Savings: $${m.savings.toFixed(2)}/mo (${m.savingsPct.toFixed(1)}%)`,
      `- Break-even Volume: ${m.breakevenText}`
    ].join("\n");
  }

  document.querySelectorAll(".cmp-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      runsSlider.value = btn.getAttribute("data-runs") || "250";
      render();
    });
  });

  [actorSelect, modeSelect, runsSlider, baselineSelect, customInput].forEach((node) => {
    node.addEventListener("input", render);
    node.addEventListener("change", render);
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(lastMarkdown);
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = prev;
        }, 1500);
      } catch {
        // Clipboard unavailable in non-secure context
      }
    });
  }

  render();

  // 5-Actor PPE Budget & Monthly Run Estimator (#ppe-estimator)
  const FIVE_ACTORS = [
    {
      slug: "openapi-docs-diff-mcp",
      batchPpeUsd: 0.015,
      batchLabel: "$0.005 parse + $0.01 diff",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 2.0,
      avgSecMcp: 1.0,
      peakRssMb: 124.56
    },
    {
      slug: "saas-pricing-changelog-monitor",
      batchPpeUsd: 0.017,
      batchLabel: "$0.01 pricing + $0.005 changelog + $0.002 diff",
      mcpPpeUsd: 0.003,
      mcpLabel: "$0.003 / mcp-tool-call",
      avgSecBatch: 2.5,
      avgSecMcp: 1.5,
      peakRssMb: 122.24
    },
    {
      slug: "shopify-catalog-techstack-mcp",
      batchPpeUsd: 0.005,
      batchPerProductUsd: 0.0005,
      batchLabel: "$0.005 store + $0.0005/product",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 3.0,
      avgSecMcp: 1.5,
      peakRssMb: 71.74
    },
    {
      slug: "status-page-sla-monitor",
      batchPpeUsd: 0.012,
      batchLabel: "$0.004 check + $0.008 diff",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 1.5,
      avgSecMcp: 1.0,
      peakRssMb: 126.71
    },
    {
      slug: "regulatory-feed-structurer",
      batchPpeUsd: 0.015,
      batchLabel: "$0.005 feed + $0.01 diff",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 1.8,
      avgSecMcp: 1.0,
      peakRssMb: 126.94
    }
  ];

  const ppeBudgetInput = el("ppe-budget-usd");
  const ppeModeSelect = el("ppe-mode");
  const ppeShopifyWrap = el("ppe-shopify-wrap");
  const ppeShopifySlider = el("ppe-shopify-products");
  const ppeShopifyLabel = el("ppe-shopify-label");
  const ppeBody = el("ppe-estimator-body");
  const ppeCopyBtn = el("ppe-copy-md");

  let lastPpeMarkdown = "";

  function renderPpeEstimator() {
    if (!ppeBudgetInput || !ppeModeSelect || !ppeBody) return;
    const budget = Math.max(1, Number(ppeBudgetInput.value) || 10);
    const mode = ppeModeSelect.value === "mcp" ? "mcp" : "batch";
    const shopifyProducts = Math.max(0, Number(ppeShopifySlider ? ppeShopifySlider.value : 50) || 0);

    if (ppeShopifyWrap) {
      ppeShopifyWrap.hidden = mode === "mcp";
    }
    if (ppeShopifyLabel) {
      ppeShopifyLabel.textContent = String(shopifyProducts);
    }

    const rowsHtml = [];
    const mdRows = [
      `## 5-Actor PPE Budget Estimate ($${budget.toFixed(2)}/mo, ${mode === "mcp" ? "Standby MCP" : "Batch 256 MB"})`,
      `| Actor | Unit Cost (PPE + 256 MB Compute) | Peak RSS | Est. Monthly Runs |`,
      `|---|---:|---:|---:|`
    ];

    for (const a of FIVE_ACTORS) {
      const ppeUsd =
        mode === "mcp"
          ? a.mcpPpeUsd
          : a.batchPpeUsd + (a.batchPerProductUsd ? shopifyProducts * a.batchPerProductUsd : 0);
      const sec = mode === "mcp" ? a.avgSecMcp : a.avgSecBatch;
      const computeUsd = RECOMMENDED_CU * (sec / 3600) * CU_RATE_USD_PER_HR;
      const totalUnitUsd = ppeUsd + computeUsd;
      const estRuns = Math.floor(budget / totalUnitUsd);
      const detail =
        mode === "mcp"
          ? a.mcpLabel
          : a.batchPerProductUsd
            ? `$0.005 + ${shopifyProducts} x $0.0005`
            : a.batchLabel;

      const consoleUrl = `https://apify.com/thienphucnt/${a.slug}`;
      const builderUrl = `./quickstart.html?actor=${encodeURIComponent(a.slug)}`;

      rowsHtml.push(
        `<tr style="border-bottom: 1px solid var(--border);">` +
          `<td style="padding: 0.75rem;"><code>${a.slug}</code></td>` +
          `<td style="padding: 0.75rem;"><strong>$${totalUnitUsd.toFixed(4)}</strong><br><span class="result-sub">${detail} + $${computeUsd.toFixed(5)} compute</span></td>` +
          `<td style="padding: 0.75rem;">${a.peakRssMb.toFixed(2)} MB</td>` +
          `<td style="padding: 0.75rem; color: var(--green);"><strong>${estRuns.toLocaleString("en-US")}</strong> ${mode === "mcp" ? "calls/mo" : "runs/mo"}</td>` +
          `<td style="padding: 0.75rem; white-space: nowrap;">` +
            `<a class="btn btn-primary" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem; margin-right: 0.4rem;" href="${consoleUrl}" target="_blank" rel="noopener noreferrer">Run on Apify</a>` +
            `<a class="btn btn-ghost" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem;" href="${builderUrl}">Builder</a>` +
          `</td>` +
        `</tr>`
      );

      mdRows.push(
        `| ${a.slug} | $${totalUnitUsd.toFixed(4)} | ${a.peakRssMb.toFixed(2)} MB | ${estRuns.toLocaleString("en-US")} |`
      );
    }

    ppeBody.innerHTML = rowsHtml.join("");
    lastPpeMarkdown = mdRows.join("\n");
  }

  document.querySelectorAll(".ppe-budget-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ppeBudgetInput) {
        ppeBudgetInput.value = btn.getAttribute("data-budget") || "10";
        renderPpeEstimator();
      }
    });
  });

  [ppeBudgetInput, ppeModeSelect, ppeShopifySlider].forEach((node) => {
    if (!node) return;
    node.addEventListener("input", renderPpeEstimator);
    node.addEventListener("change", renderPpeEstimator);
  });

  if (ppeCopyBtn) {
    ppeCopyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(lastPpeMarkdown);
        const prev = ppeCopyBtn.textContent;
        ppeCopyBtn.textContent = "Copied";
        setTimeout(() => {
          ppeCopyBtn.textContent = prev;
        }, 1500);
      } catch {
        // Clipboard unavailable in non-secure context
      }
    });
  }

  renderPpeEstimator();

  // Top-2 Actor ROI & 256 MB Launch Bar (#top2-roi-bar)
  const top2Container = el("top2-roi-cards");
  const top2CadenceBtns = document.querySelectorAll(".top2-cadence-btn");
  let top2Runs = 250;

  const TOP2_META = [
    {
      slug: "openapi-docs-diff-mcp",
      title: "openapi-docs-diff-mcp",
      useCase: "CI/CD OpenAPI 2.0/3.0/3.1 breaking-change gate",
      quickstartCmd:
        'curl -s -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/runs?memory=256" -H "Authorization: Bearer $APIFY_TOKEN" -H "Content-Type: application/json" -d \'{"mode":"diff","baseSpecUrl":"https://petstore3.swagger.io/api/v3/openapi.json","headSpecUrl":"https://petstore3.swagger.io/api/v3/openapi.json"}\''
    },
    {
      slug: "saas-pricing-changelog-monitor",
      title: "saas-pricing-changelog-monitor",
      useCase: "Scheduled SaaS pricing tier & changelog diff alerts",
      quickstartCmd:
        'curl -s -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/runs?memory=256" -H "Authorization: Bearer $APIFY_TOKEN" -H "Content-Type: application/json" -d \'{"pricingUrl":"https://linear.app/pricing","changelogUrl":"https://linear.app/changelog/rss.xml"}\''
    }
  ];

  function renderTop2Bar() {
    if (!top2Container) return;
    const fixedSaasMonthly = 49;

    top2Container.innerHTML = TOP2_META.map((meta) => {
      const actor = ACTORS[meta.slug];
      const computePerRun = RECOMMENDED_CU * (actor.avgSecBatch / 3600) * CU_RATE_USD_PER_HR;
      const monthlyTotal = top2Runs * (actor.batchUnitUsd + computePerRun);
      const savedUsd = Math.max(0, fixedSaasMonthly - monthlyTotal);
      const savedPct = (savedUsd / fixedSaasMonthly) * 100;
      const storeUrl = `https://apify.com/thienphucnt/${meta.slug}`;
      const builderUrl = `./quickstart.html?actor=${encodeURIComponent(meta.slug)}`;

      return (
        `<article class="actor-card">` +
          `<div class="actor-head">` +
            `<h3>${meta.title}</h3>` +
            `<span class="badge">256 MB (0.25 CU)</span>` +
          `</div>` +
          `<p class="actor-desc">${meta.useCase}</p>` +
          `<div class="actor-meta">` +
            `<span>${top2Runs} runs/mo: <strong>$${monthlyTotal.toFixed(2)}/mo</strong></span>` +
            `<span style="color: var(--green);">Saves $${savedUsd.toFixed(2)}/mo (${savedPct.toFixed(1)}%) vs $49 SaaS</span>` +
            `<span>Peak RSS: ${actor.peakRssMb.toFixed(2)} MB</span>` +
          `</div>` +
          `<div class="actor-actions">` +
            `<a class="btn btn-primary" href="${storeUrl}" target="_blank" rel="noopener noreferrer">Run on Apify (256 MB)</a>` +
            `<a class="btn btn-secondary" href="${builderUrl}">Run Builder</a>` +
            `<button type="button" class="btn btn-ghost top2-copy-curl" data-slug="${meta.slug}">Copy 256 MB curl</button>` +
          `</div>` +
        `</article>`
      );
    }).join("");

    top2Container.querySelectorAll(".top2-copy-curl").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-slug");
        const meta = TOP2_META.find((item) => item.slug === slug);
        if (!meta) return;
        try {
          await navigator.clipboard.writeText(meta.quickstartCmd);
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        } catch {
          // Clipboard unavailable in non-secure context
        }
      });
    });
  }

  top2CadenceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      top2Runs = Math.max(1, Number(btn.getAttribute("data-runs")) || 250);
      top2CadenceBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderTop2Bar();
    });
  });

  renderTop2Bar();
})();
