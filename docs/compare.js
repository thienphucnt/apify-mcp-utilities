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
      peakRssMb: 124.56,
      mcpToolName: "summarize_openapi_spec",
      restPayloadJson: '{"mode":"diff","baseSpecUrl":"https://petstore3.swagger.io/api/v3/openapi.json","headSpecUrl":"https://petstore3.swagger.io/api/v3/openapi.json"}',
      mcpArgsJson: '{"specUrl":"https://petstore3.swagger.io/api/v3/openapi.json","maxEndpoints":20}',
      parityPpeSummary: "REST: $0.005 - $0.015 | MCP: $0.002/call"
    },
    {
      slug: "saas-pricing-changelog-monitor",
      batchPpeUsd: 0.017,
      batchLabel: "$0.01 pricing + $0.005 changelog + $0.002 diff",
      mcpPpeUsd: 0.003,
      mcpLabel: "$0.003 / mcp-tool-call",
      avgSecBatch: 2.5,
      avgSecMcp: 1.5,
      peakRssMb: 122.24,
      mcpToolName: "extract_saas_pricing",
      restPayloadJson: '{"targets":[{"domain":"linear.app","pricingUrl":"https://linear.app/pricing","changelogUrl":"https://linear.app/changelog"}],"computeDiff":true,"maxEntriesPerChangelog":10}',
      mcpArgsJson: '{"pricingUrl":"https://linear.app/pricing"}',
      parityPpeSummary: "REST: $0.01 - $0.017 | MCP: $0.003/call"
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
      peakRssMb: 71.74,
      mcpToolName: "get_shopify_catalog",
      restPayloadJson: '{"storeUrls":["https://allbirds.com"],"maxProductsPerStore":10,"includeTechStack":true}',
      mcpArgsJson: '{"storeUrl":"https://allbirds.com","maxProducts":10}',
      parityPpeSummary: "REST: $0.005 + $0.0005/item | MCP: $0.002/call"
    },
    {
      slug: "status-page-sla-monitor",
      batchPpeUsd: 0.012,
      batchLabel: "$0.004 check + $0.008 diff",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 1.5,
      avgSecMcp: 1.0,
      peakRssMb: 126.71,
      mcpToolName: "check_status_page",
      restPayloadJson: '{"statusUrls":["https://www.githubstatus.com/api/v2/summary.json"],"computeDiff":true,"maxIncidents":10}',
      mcpArgsJson: '{"statusUrl":"https://www.githubstatus.com/api/v2/summary.json"}',
      parityPpeSummary: "REST: $0.004 - $0.012 | MCP: $0.002/call"
    },
    {
      slug: "regulatory-feed-structurer",
      batchPpeUsd: 0.015,
      batchLabel: "$0.005 feed + $0.01 diff",
      mcpPpeUsd: 0.002,
      mcpLabel: "$0.002 / mcp-tool-call",
      avgSecBatch: 1.8,
      avgSecMcp: 1.0,
      peakRssMb: 126.94,
      mcpToolName: "fetch_sec_submissions",
      restPayloadJson: '{"source":"auto","ciks":["0000320193"],"forms":["10-K","10-Q","8-K"],"maxItems":5}',
      mcpArgsJson: '{"ciks":["0000320193"],"forms":["10-K","10-Q","8-K"],"maxItems":5}',
      parityPpeSummary: "REST: $0.005 - $0.015 | MCP: $0.002/call"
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

  // 5-Actor Standby MCP vs. 256 MB REST Curl Parity (#mcp-rest-parity)
  const parityBody = el("mcp-rest-parity-body");
  const parityCopyMdBtn = el("parity-copy-md");
  let lastParityMarkdown = "";

  function buildRestCurl(actor) {
    return (
      `curl -s -X POST "https://api.apify.com/v2/acts/thienphucnt~${actor.slug}/run-sync-get-dataset-items?memory=256" ` +
      `-H "Authorization: Bearer $APIFY_TOKEN" ` +
      `-H "Content-Type: application/json" ` +
      `-d '${actor.restPayloadJson}'`
    );
  }

  function buildMcpCurl(actor) {
    return (
      `curl -s -X POST "https://thienphucnt--${actor.slug}.apify.actor/mcp" ` +
      `-H "Authorization: Bearer $APIFY_TOKEN" ` +
      `-H "Content-Type: application/json" ` +
      `-H "Accept: application/json, text/event-stream" ` +
      `-d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"${actor.mcpToolName}","arguments":${actor.mcpArgsJson}}}'`
    );
  }

  function renderMcpRestParity() {
    if (!parityBody) return;
    const rowsHtml = [];
    const mdRows = [
      `## 5-Actor Standby MCP vs. 256 MB REST Curl Parity`,
      `| Actor | REST Endpoint (256 MB) | MCP Tool (/mcp) | PPE Unit Cost |`,
      `|---|---|---|---|`
    ];

    for (const actor of FIVE_ACTORS) {
      const storeUrl = `https://apify.com/thienphucnt/${actor.slug}`;
      const builderUrl = `./quickstart.html?actor=${encodeURIComponent(actor.slug)}`;

      rowsHtml.push(
        `<tr style="border-bottom: 1px solid var(--border);">` +
          `<td style="padding: 0.75rem;"><code>${actor.slug}</code><br><span class="result-sub">Peak RSS: ${actor.peakRssMb.toFixed(2)} MB</span></td>` +
          `<td style="padding: 0.75rem;">` +
            `<button type="button" class="btn btn-secondary parity-copy-btn" data-kind="rest" data-slug="${actor.slug}" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem;">Copy 256 MB REST curl</button>` +
          `</td>` +
          `<td style="padding: 0.75rem;">` +
            `<button type="button" class="btn btn-secondary parity-copy-btn" data-kind="mcp" data-slug="${actor.slug}" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem;">Copy MCP (${actor.mcpToolName})</button>` +
          `</td>` +
          `<td style="padding: 0.75rem;"><strong>${actor.parityPpeSummary}</strong></td>` +
          `<td style="padding: 0.75rem; white-space: nowrap;">` +
            `<a class="btn btn-primary" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem; margin-right: 0.4rem;" href="${storeUrl}" target="_blank" rel="noopener noreferrer">Run on Apify</a>` +
            `<a class="btn btn-ghost" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem;" href="${builderUrl}">Builder</a>` +
          `</td>` +
        `</tr>`
      );

      mdRows.push(
        `| ${actor.slug} | \`thienphucnt~${actor.slug}?memory=256\` | \`${actor.mcpToolName}\` | ${actor.parityPpeSummary} |`
      );
    }

    parityBody.innerHTML = rowsHtml.join("");
    lastParityMarkdown = mdRows.join("\n");

    parityBody.querySelectorAll(".parity-copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-slug");
        const kind = btn.getAttribute("data-kind");
        const actor = FIVE_ACTORS.find((item) => item.slug === slug);
        if (!actor) return;
        const cmd = kind === "mcp" ? buildMcpCurl(actor) : buildRestCurl(actor);
        try {
          await navigator.clipboard.writeText(cmd);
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

  if (parityCopyMdBtn) {
    parityCopyMdBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(lastParityMarkdown);
        const prev = parityCopyMdBtn.textContent;
        parityCopyMdBtn.textContent = "Copied";
        setTimeout(() => {
          parityCopyMdBtn.textContent = prev;
        }, 1500);
      } catch {
        // Clipboard unavailable in non-secure context
      }
    });
  }

  renderMcpRestParity();

  // Interactive Cron & Monthly PPE Cost Planner (#cron-cost-planner)
  const CRON_SCHEDULES = {
    hourly: { label: "Hourly", runsPerMonth: 720, cronExpr: "0 * * * *" },
    every6h: { label: "Every 6 Hours", runsPerMonth: 120, cronExpr: "0 */6 * * *" },
    daily: { label: "Daily", runsPerMonth: 30, cronExpr: "0 9 * * *" },
    weekly: { label: "Weekly", runsPerMonth: 4, cronExpr: "0 9 * * 1" }
  };

  function computeCronMonthlyCost({ actorSlug, scheduleKey, targets, saasMonthlyUsd }) {
    const actor = FIVE_ACTORS.find((item) => item.slug === actorSlug) || FIVE_ACTORS[0];
    const sched = CRON_SCHEDULES[scheduleKey] || CRON_SCHEDULES.daily;
    const safeTargets = Math.max(1, Math.floor(Number(targets) || 1));
    const safeSaas = Math.max(0, Number(saasMonthlyUsd) || 49);

    const totalRuns = sched.runsPerMonth * safeTargets;
    const ppeCost = totalRuns * actor.batchPpeUsd;
    const computeCostPerRun = RECOMMENDED_CU * (actor.avgSecBatch / 3600) * CU_RATE_USD_PER_HR;
    const computeCost = totalRuns * computeCostPerRun;
    const totalCost = ppeCost + computeCost;
    const savingsUsd = safeSaas - totalCost;
    const savingsPct = safeSaas > 0 ? (savingsUsd / safeSaas) * 100 : 0;

    return {
      actor,
      sched,
      targets: safeTargets,
      saasMonthlyUsd: safeSaas,
      totalRuns,
      ppeCost,
      computeCost,
      totalCost,
      savingsUsd,
      savingsPct,
      fitsFreeTier: totalCost <= 5
    };
  }

  const cronActorEl = el("cron-actor");
  const cronScheduleEl = el("cron-schedule");
  const cronTargetsEl = el("cron-targets");
  const cronTargetsLabelEl = el("cron-targets-label");
  const cronSaasEl = el("cron-saas-usd");
  const cronRunsEl = el("cron-monthly-runs");
  const cronExprNoteEl = el("cron-expr-note");
  const cronApifyTotalEl = el("cron-apify-total");
  const cronApifyBreakdownEl = el("cron-apify-breakdown");
  const cronSavingsEl = el("cron-savings");
  const cronSavingsPctEl = el("cron-savings-pct");
  const cronFreeTierEl = el("cron-free-tier");
  const cronFreeTierNoteEl = el("cron-free-tier-note");
  const cronCopyBtn = el("cron-copy-md");
  const cronBuilderLink = el("cron-builder-link");
  const cronCadenceBtns = document.querySelectorAll(".cron-cadence-btn");

  let lastCronMarkdown = "";

  function renderCronPlanner() {
    if (!cronActorEl || !cronScheduleEl || !cronTargetsEl || !cronSaasEl) return;

    const res = computeCronMonthlyCost({
      actorSlug: cronActorEl.value,
      scheduleKey: cronScheduleEl.value,
      targets: cronTargetsEl.value,
      saasMonthlyUsd: cronSaasEl.value
    });

    if (cronTargetsLabelEl) {
      cronTargetsLabelEl.textContent = String(res.targets);
    }
    if (cronRunsEl) {
      cronRunsEl.textContent = `${res.totalRuns.toLocaleString("en-US")} runs/mo`;
    }
    if (cronExprNoteEl) {
      cronExprNoteEl.textContent = `Cron: ${res.sched.cronExpr} (${res.targets} target${res.targets === 1 ? "" : "s"} x ${res.sched.runsPerMonth} runs/mo)`;
    }
    if (cronApifyTotalEl) {
      cronApifyTotalEl.textContent = `$${res.totalCost.toFixed(2)}`;
    }
    if (cronApifyBreakdownEl) {
      cronApifyBreakdownEl.textContent = `PPE: $${res.ppeCost.toFixed(3)} + 256 MB Compute: $${res.computeCost.toFixed(3)}`;
    }
    if (cronSavingsEl && cronSavingsPctEl) {
      if (res.savingsUsd >= 0) {
        cronSavingsEl.textContent = `$${res.savingsUsd.toFixed(2)}`;
        cronSavingsPctEl.textContent = `${res.savingsPct.toFixed(1)}% lower than $${res.saasMonthlyUsd}/mo SaaS`;
      } else {
        cronSavingsEl.textContent = `-$${Math.abs(res.savingsUsd).toFixed(2)}`;
        cronSavingsPctEl.textContent = `${Math.abs(res.savingsPct).toFixed(1)}% above $${res.saasMonthlyUsd}/mo SaaS`;
      }
    }
    if (cronFreeTierEl && cronFreeTierNoteEl) {
      cronFreeTierEl.textContent = res.fitsFreeTier
        ? "Covered by $5 Free Tier"
        : `$${(res.totalCost - 5).toFixed(2)}/mo above $5 Free Tier`;
      cronFreeTierNoteEl.textContent = `Peak RSS: ${res.actor.peakRssMb.toFixed(2)} MB (runs inside 256 MB / 0.25 CU)`;
    }
    if (cronBuilderLink) {
      cronBuilderLink.href = `./quickstart.html?actor=${encodeURIComponent(res.actor.slug)}`;
    }

    cronCadenceBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-schedule") === cronScheduleEl.value);
    });

    lastCronMarkdown = [
      `## Cron & Monthly PPE Cost Plan (${res.actor.slug})`,
      `- Schedule: ${res.sched.label} (\`${res.sched.cronExpr}\`) x ${res.targets} target(s) = ${res.totalRuns.toLocaleString("en-US")} runs/mo`,
      `- Apify 256 MB (0.25 CU) Total: $${res.totalCost.toFixed(2)}/mo (PPE $${res.ppeCost.toFixed(3)} + Compute $${res.computeCost.toFixed(3)})`,
      `- Fixed SaaS Baseline: $${res.saasMonthlyUsd.toFixed(2)}/mo`,
      `- Monthly Savings: $${res.savingsUsd.toFixed(2)}/mo (${res.savingsPct.toFixed(1)}%)`
    ].join("\n");
  }

  cronCadenceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (cronScheduleEl) {
        cronScheduleEl.value = btn.getAttribute("data-schedule") || "daily";
        renderCronPlanner();
      }
    });
  });

  [cronActorEl, cronScheduleEl, cronTargetsEl, cronSaasEl].forEach((node) => {
    if (!node) return;
    node.addEventListener("input", renderCronPlanner);
    node.addEventListener("change", renderCronPlanner);
  });

  if (cronCopyBtn) {
    cronCopyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(lastCronMarkdown);
        const prev = cronCopyBtn.textContent;
        cronCopyBtn.textContent = "Copied";
        setTimeout(() => {
          cronCopyBtn.textContent = prev;
        }, 1500);
      } catch {
        // Clipboard unavailable in non-secure context
      }
    });
  }

  renderCronPlanner();

  // 5-Actor Polling Cadence & Free-Tier Credit Matrix (#ci-cadence-matrix)
  function initCiCadenceMatrix() {
    const matrixBody = el("ci-cadence-matrix-body");
    const targetsSlider = el("cadence-targets");
    const targetsLabel = el("cadence-targets-label");
    const modeSelectEl = el("cadence-mode");
    const summaryNoteEl = el("cadence-summary-note");
    const copyMdBtn = el("cadence-copy-md");
    const targetPresetBtns = document.querySelectorAll(".cadence-target-preset");
    if (!matrixBody || !targetsSlider || !modeSelectEl) return;

    const FREE_TIER_USD = 5.0;
    const CADENCE_KEYS = ["hourly", "every6h", "daily", "weekly"];
    let lastCadenceMarkdown = "";

    function calcCell(actor, cadenceKey, targets, mode) {
      const sched = CRON_SCHEDULES[cadenceKey];
      const totalRuns = sched.runsPerMonth * targets;
      const ppeUnit = mode === "mcp" ? actor.mcpPpeUsd : actor.batchPpeUsd;
      const avgSec = mode === "mcp" ? actor.avgSecMcp : actor.avgSecBatch;
      const computePerRun = RECOMMENDED_CU * (avgSec / 3600) * CU_RATE_USD_PER_HR;
      const totalUsd = totalRuns * (ppeUnit + computePerRun);
      return {
        totalRuns,
        totalUsd,
        fitsFreeTier: totalUsd <= FREE_TIER_USD
      };
    }

    function renderMatrix() {
      const targets = Math.max(1, Math.floor(Number(targetsSlider.value) || 1));
      const mode = modeSelectEl.value === "mcp" ? "mcp" : "batch";

      if (targetsLabel) {
        targetsLabel.textContent = String(targets);
      }
      if (summaryNoteEl) {
        summaryNoteEl.textContent =
          `Showing monthly PPE + 256 MB compute for ${targets} target${targets === 1 ? "" : "s"} per Actor (${mode === "mcp" ? "Standby MCP" : "Batch 256 MB"}). Green cells fit inside the $5.00/mo Apify Free Tier.`;
      }

      targetPresetBtns.forEach((btn) => {
        btn.classList.toggle("active", Number(btn.getAttribute("data-targets")) === targets);
      });

      const rowsHtml = [];
      const mdRows = [
        `## 5-Actor Polling Cadence & Free-Tier Matrix (${targets} target${targets === 1 ? "" : "s"}, ${mode === "mcp" ? "Standby MCP" : "256 MB Batch"})`,
        `| Actor | Hourly (${720 * targets}/mo) | Every 6h (${120 * targets}/mo) | Daily (${30 * targets}/mo) | Weekly (${4 * targets}/mo) |`,
        `|---|---:|---:|---:|---:|`
      ];

      for (const actor of FIVE_ACTORS) {
        const storeUrl = `https://apify.com/thienphucnt/${actor.slug}`;
        const builderUrl = `./quickstart.html?actor=${encodeURIComponent(actor.slug)}`;
        const cellsHtml = [];
        const mdCells = [];

        for (const key of CADENCE_KEYS) {
          const cell = calcCell(actor, key, targets, mode);
          const statusColor = cell.fitsFreeTier ? "var(--green)" : "var(--muted)";
          const statusText = cell.fitsFreeTier
            ? "Free Tier OK"
            : `+$${(cell.totalUsd - FREE_TIER_USD).toFixed(2)} over $5`;

          cellsHtml.push(
            `<td style="padding: 0.75rem;">` +
              `<strong style="color: ${statusColor};">$${cell.totalUsd.toFixed(2)}/mo</strong><br>` +
              `<span class="result-sub">${statusText}</span>` +
            `</td>`
          );
          mdCells.push(`$${cell.totalUsd.toFixed(2)} (${cell.fitsFreeTier ? "Free Tier" : "Paid"})`);
        }

        rowsHtml.push(
          `<tr style="border-bottom: 1px solid var(--border);">` +
            `<td style="padding: 0.75rem;"><code>${actor.slug}</code><br><span class="result-sub">Peak RSS: ${actor.peakRssMb.toFixed(2)} MB</span></td>` +
            cellsHtml.join("") +
            `<td style="padding: 0.75rem; white-space: nowrap;">` +
              `<a class="btn btn-primary" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem; margin-right: 0.4rem;" href="${storeUrl}" target="_blank" rel="noopener noreferrer">Run</a>` +
              `<a class="btn btn-ghost" style="padding: 0.35rem 0.65rem; font-size: 0.8125rem;" href="${builderUrl}">Builder</a>` +
            `</td>` +
          `</tr>`
        );

        mdRows.push(`| ${actor.slug} | ${mdCells.join(" | ")} |`);
      }

      matrixBody.innerHTML = rowsHtml.join("");
      lastCadenceMarkdown = mdRows.join("\n");
    }

    targetPresetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        targetsSlider.value = btn.getAttribute("data-targets") || "1";
        renderMatrix();
      });
    });

    [targetsSlider, modeSelectEl].forEach((node) => {
      node.addEventListener("input", renderMatrix);
      node.addEventListener("change", renderMatrix);
    });

    if (copyMdBtn) {
      copyMdBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(lastCadenceMarkdown);
          const prev = copyMdBtn.textContent;
          copyMdBtn.textContent = "Copied";
          setTimeout(() => {
            copyMdBtn.textContent = prev;
          }, 1500);
        } catch {
          // Clipboard unavailable in non-secure context
        }
      });
    }

    renderMatrix();
  }

  initCiCadenceMatrix();

  // SaaS Pricing Notion Sync & Regulatory Archive CI Generator (#pricing-notion-reg-archive-ci)
  const PRICING_NOTION_REG_ARCHIVE_CI_PRESETS = {
    "pricing-linear": {
      mode: "pricing-notion",
      target: "linear.app",
      secondary: "https://linear.app/pricing",
      tertiary: "https://linear.app/changelog",
      commitMode: "changes-only",
      snapshotPath: "snapshots/regulatory-feed-snapshot.json",
      note: "Polls Linear pricing + changelog daily at 256 MB ($0.017/run) and creates a Notion database row only when diff.hasChanged is true."
    },
    "pricing-stripe": {
      mode: "pricing-notion",
      target: "stripe.com",
      secondary: "https://stripe.com/pricing",
      tertiary: "https://stripe.com/blog",
      commitMode: "changes-only",
      snapshotPath: "snapshots/regulatory-feed-snapshot.json",
      note: "Polls Stripe pricing + blog daily at 256 MB ($0.017/run) and logs changes into your Notion database via Notion-Version: 2022-06-28."
    },
    "reg-archive": {
      mode: "reg-archive",
      target: "auto",
      secondary: '["0000320193"]',
      tertiary: "",
      commitMode: "changes-only",
      snapshotPath: "snapshots/regulatory-feed-snapshot.json",
      note: "Archives Federal Register and SEC EDGAR filings into your repo weekly or on demand at 256 MB ($0.007/run)."
    }
  };

  function buildPricingNotionRegArchiveCiSnippets(opts) {
    const mode =
      opts && opts.mode === "reg-archive" ? "reg-archive" : "pricing-notion";
    const defaultTarget = mode === "reg-archive" ? "auto" : "linear.app";
    const target =
      (opts && opts.target ? String(opts.target).trim() : "") || defaultTarget;
    const secondary =
      opts && opts.secondary !== undefined ? String(opts.secondary).trim() : "";
    const tertiary =
      opts && opts.tertiary !== undefined ? String(opts.tertiary).trim() : "";
    const commitMode =
      opts && opts.commitMode === "always" ? "always" : "changes-only";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";
    const snapshotPath =
      (opts && opts.snapshotPath ? String(opts.snapshotPath).trim() : "") ||
      "snapshots/regulatory-feed-snapshot.json";

    if (mode === "reg-archive") {
      let ciks = ["0000320193"];
      if (secondary) {
        try {
          const parsed = JSON.parse(secondary);
          if (Array.isArray(parsed) && parsed.length > 0) {
            ciks = parsed.map((c) => String(c).trim()).filter(Boolean);
          }
        } catch {
          ciks = secondary
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }

      const payload = {
        source: target,
        query: tertiary,
        ciks: ciks,
        forms: ["10-K", "10-Q", "8-K"],
        secUserAgent: "ComplianceArchiveBot/1.0 (compliance@example.com)",
        snapshotStoreKey: "github-actions-regulatory-archive",
        computeDiff: true
      };
      const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const curlSnippet =
        'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
        '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
        '  -H "Content-Type: application/json" \\\n' +
        "  -d '" +
        compactPayload +
        "'";

      const ciCommand =
        "gh workflow run regulatory-feed-json-archive-commit.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        target +
        '" \\\n' +
        '  -f query="' +
        tertiary.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f snapshot_path="' +
        snapshotPath +
        '" \\\n' +
        '  -f commit_mode="' +
        commitMode +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-json-archive-commit.yml",
        ciCommand
      };
    }

    const pricingUrl = secondary || `https://${target}/pricing`;
    const changelogUrl = tertiary || `https://${target}/changelog`;
    const payload = {
      targets: [
        {
          domain: target,
          pricingUrl,
          changelogUrl
        }
      ],
      snapshotStoreKey: "saas-pricing-changelog-snapshots",
      computeDiff: true,
      maxEntriesPerChangelog: 20
    };
    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~saas-pricing-changelog-monitor/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    const ciCommand =
      "# Import n8n/saas-pricing-notion-database.json with env vars:\n" +
      "# APIFY_TOKEN, NOTION_TOKEN, NOTION_DATABASE_ID\n" +
      "# Notion API header: Notion-Version: 2022-06-28\n" +
      "gh workflow view regulatory-feed-json-archive-commit.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel: "n8n workflow: saas-pricing-notion-database.json (Notion API 2022-06-28)",
      ciCommand
    };
  }

  function initPricingNotionRegArchiveCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("pnrac-mode");
    const targetEl = el("pnrac-target");
    const secondaryEl = el("pnrac-secondary");
    const tertiaryEl = el("pnrac-tertiary");
    const commitModeEl = el("pnrac-commit-mode");
    const repoEl = el("pnrac-repo");
    const snapshotPathEl = el("pnrac-snapshot-path");
    const summaryEl = el("pnrac-summary");
    const payloadEl = el("pnrac-payload-code");
    const curlEl = el("pnrac-curl-code");
    const ciLabelEl = el("pnrac-ci-label");
    const ciEl = el("pnrac-ci-code");
    const copyPayloadBtn = el("pnrac-copy-payload");
    const copyCurlBtn = el("pnrac-copy-curl");
    const copyCiBtn = el("pnrac-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-pnrac-preset]"));

    if (!modeEl || !targetEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = PRICING_NOTION_REG_ARCHIVE_CI_PRESETS["pricing-linear"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(() => {
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => {
          btn.textContent = prev;
        }, 1500);
      }).catch(() => {
        // Clipboard unavailable in non-secure context
      });
    }

    function render() {
      const result = buildPricingNotionRegArchiveCiSnippets({
        mode: modeEl.value,
        target: targetEl.value,
        secondary: secondaryEl ? secondaryEl.value : "",
        tertiary: tertiaryEl ? tertiaryEl.value : "",
        commitMode: commitModeEl ? commitModeEl.value : "changes-only",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        snapshotPath: snapshotPathEl
          ? snapshotPathEl.value
          : "snapshots/regulatory-feed-snapshot.json"
      });
      payloadEl.textContent = result.payloadJson;
      curlEl.textContent = result.curlSnippet;
      ciEl.textContent = result.ciCommand;
      if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
      if (summaryEl) summaryEl.textContent = activeNote;
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-pnrac-preset") || "pricing-linear";
        const preset = PRICING_NOTION_REG_ARCHIVE_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        targetEl.value = preset.target;
        if (secondaryEl) secondaryEl.value = preset.secondary;
        if (tertiaryEl) tertiaryEl.value = preset.tertiary;
        if (commitModeEl) commitModeEl.value = preset.commitMode;
        if (snapshotPathEl) snapshotPathEl.value = preset.snapshotPath;
        activeNote = preset.note;
        render();
      });
    });

    modeEl.addEventListener("change", () => {
      if (modeEl.value === "reg-archive" && targetEl.value.includes(".")) {
        targetEl.value = "auto";
        if (secondaryEl) secondaryEl.value = '["0000320193"]';
        if (tertiaryEl) tertiaryEl.value = "";
        activeNote = PRICING_NOTION_REG_ARCHIVE_CI_PRESETS["reg-archive"].note;
      } else if (modeEl.value === "pricing-notion" && !targetEl.value.includes(".")) {
        targetEl.value = "linear.app";
        if (secondaryEl) secondaryEl.value = "https://linear.app/pricing";
        if (tertiaryEl) tertiaryEl.value = "https://linear.app/changelog";
        activeNote = PRICING_NOTION_REG_ARCHIVE_CI_PRESETS["pricing-linear"].note;
      }
      render();
    });

    [targetEl, secondaryEl, tertiaryEl, commitModeEl, repoEl, snapshotPathEl].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () => copyText(copyPayloadBtn, payloadEl.textContent || ""));
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () => copyText(copyCurlBtn, curlEl.textContent || ""));
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () => copyText(copyCiBtn, ciEl.textContent || ""));
    }

    render();
  }

  initPricingNotionRegArchiveCi();

  // Regulatory Feed Jira Sync & Compliance Gate CI Generator (#regulatory-jira-compliance-ci)
  const REGULATORY_JIRA_COMPLIANCE_CI_PRESETS = {
    "reg-jira-sec": {
      mode: "reg-jira",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      failOnAlerts: "true",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) and creates a Jira Cloud issue via /rest/api/3/issue only when diff.newAlerts is non-empty."
    },
    "reg-gate-strict": {
      mode: "reg-gate",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      failOnAlerts: "true",
      note: "Runs the GitHub Actions Compliance Gate weekly or on release at 256 MB ($0.007/run) and fails the workflow when new SEC or Federal Register alerts appear."
    },
    "reg-gate-audit": {
      mode: "reg-gate",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB ($0.007/run) and posts a Markdown table to GITHUB_STEP_SUMMARY without failing CI."
    }
  };

  function parseJsonStringArray(raw, fallback) {
    const trimmed = raw !== undefined ? String(raw).trim() : "";
    if (!trimmed) return fallback;
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      const parts = trimmed
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 0) return parts;
    }
    return fallback;
  }

  function buildRegulatoryJiraComplianceCiSnippets(opts) {
    const mode = opts && opts.mode === "reg-gate" ? "reg-gate" : "reg-jira";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const failOnAlerts =
      opts && opts.failOnAlerts === "false" ? "false" : "true";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "reg-gate"
          ? "ComplianceGateBot/1.0 (compliance@example.com)"
          : "ComplianceJiraBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "reg-gate"
          ? "github-actions-regulatory-compliance-gate"
          : "REGULATORY_JIRA_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "reg-gate") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-compliance-gate.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f fail_on_new_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-compliance-gate.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-jira-issue.json with env vars:\n" +
      "# APIFY_TOKEN, JIRA_BASE_URL, JIRA_BASIC_AUTH, JIRA_PROJECT_KEY\n" +
      "# Triggers POST $JIRA_BASE_URL/rest/api/3/issue only when diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-compliance-gate.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-jira-issue.json (Jira Cloud REST API v3)",
      ciCommand
    };
  }

  function initRegulatoryJiraComplianceCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rjcc-mode");
    const sourceEl = el("rjcc-source");
    const ciksEl = el("rjcc-ciks");
    const formsEl = el("rjcc-forms");
    const queryEl = el("rjcc-query");
    const failOnAlertsEl = el("rjcc-fail-on-alerts");
    const repoEl = el("rjcc-repo");
    const summaryEl = el("rjcc-summary");
    const payloadEl = el("rjcc-payload-code");
    const curlEl = el("rjcc-curl-code");
    const ciLabelEl = el("rjcc-ci-label");
    const ciEl = el("rjcc-ci-code");
    const copyPayloadBtn = el("rjcc-copy-payload");
    const copyCurlBtn = el("rjcc-copy-curl");
    const copyCiBtn = el("rjcc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rjcc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_JIRA_COMPLIANCE_CI_PRESETS["reg-jira-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryJiraComplianceCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "true",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
      });
      payloadEl.textContent = result.payloadJson;
      curlEl.textContent = result.curlSnippet;
      ciEl.textContent = result.ciCommand;
      if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
      if (summaryEl) summaryEl.textContent = activeNote;
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rjcc-preset") || "reg-jira-sec";
        const preset = REGULATORY_JIRA_COMPLIANCE_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [modeEl, sourceEl, ciksEl, formsEl, queryEl, failOnAlertsEl, repoEl].forEach(
      (node) => {
        if (!node) return;
        node.addEventListener("input", render);
        node.addEventListener("change", render);
      }
    );

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_PAGERDUTY_CI_PRESETS = {
    "reg-pd-sec": {
      mode: "regulatory-pagerduty",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      severity: "warning",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and triggers a PagerDuty Events API v2 incident (/v2/enqueue) only when diff.newAlerts is non-empty."
    },
    "reg-pd-ci": {
      mode: "regulatory-pagerduty-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      severity: "error",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-pagerduty.yml in GitHub Actions at 256 MB, writes a filing/alert table to $GITHUB_STEP_SUMMARY, triggers optional PagerDuty Events v2, and fails CI if fail_on_alerts=true."
    },
    "reg-pd-fedreg": {
      mode: "regulatory-pagerduty-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "changes-only",
      severity: "info",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and dispatches a low-severity PagerDuty info event when new rules match."
    }
  };

  function buildRegulatoryPagerdutyCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-pagerduty-ci"
        ? "regulatory-pagerduty-ci"
        : "regulatory-pagerduty";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const allowedSeverities = ["critical", "error", "warning", "info"];
    const rawSeverity =
      opts && opts.severity ? String(opts.severity).trim() : "warning";
    const severity = allowedSeverities.includes(rawSeverity)
      ? rawSeverity
      : "warning";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "CompliancePagerDutyBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-pagerduty-ci"
          ? "github-actions-regulatory-pagerduty"
          : "REGULATORY_PAGERDUTY_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-pagerduty-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-pagerduty.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f severity="' +
        severity +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-pagerduty.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-pagerduty.json with env vars:\n" +
      "# APIFY_TOKEN, PAGERDUTY_ROUTING_KEY, PAGERDUTY_SEVERITY=" +
      severity +
      "\n" +
      "# Triggers POST https://events.pagerduty.com/v2/enqueue only when diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-pagerduty.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-pagerduty.json (PagerDuty Events API v2)",
      ciCommand
    };
  }

  function initRegulatoryPagerdutyCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rpdc-mode");
    const sourceEl = el("rpdc-source");
    const ciksEl = el("rpdc-ciks");
    const formsEl = el("rpdc-forms");
    const queryEl = el("rpdc-query");
    const alertModeEl = el("rpdc-alert-mode");
    const severityEl = el("rpdc-severity");
    const failOnAlertsEl = el("rpdc-fail-on-alerts");
    const repoEl = el("rpdc-repo");
    const summaryEl = el("rpdc-summary");
    const payloadEl = el("rpdc-payload-code");
    const curlEl = el("rpdc-curl-code");
    const ciLabelEl = el("rpdc-ci-label");
    const ciEl = el("rpdc-ci-code");
    const copyPayloadBtn = el("rpdc-copy-payload");
    const copyCurlBtn = el("rpdc-copy-curl");
    const copyCiBtn = el("rpdc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rpdc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_PAGERDUTY_CI_PRESETS["reg-pd-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryPagerdutyCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        severity: severityEl ? severityEl.value : "warning",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rpdc-preset") || "reg-pd-sec";
        const preset = REGULATORY_PAGERDUTY_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (severityEl) severityEl.value = preset.severity;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      severityEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_AIRTABLE_CI_PRESETS = {
    "reg-at-sec": {
      mode: "regulatory-airtable",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      tableName: "Regulatory Feed Alerts",
      syncMode: "alerts-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and writes an Airtable REST API v0 record only when diff.hasChanges and diff.newAlerts are non-empty."
    },
    "reg-at-ci": {
      mode: "regulatory-airtable-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      tableName: "Regulatory Feed Alerts",
      syncMode: "alerts-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-airtable.yml in GitHub Actions at 256 MB, writes a compliance alert table to $GITHUB_STEP_SUMMARY, syncs optional Airtable records, and fails CI if fail_on_alerts=true."
    },
    "reg-at-fedreg": {
      mode: "regulatory-airtable-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      tableName: "Federal Register AI Rules",
      syncMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and logs every scheduled run into an Airtable table."
    }
  };

  function buildRegulatoryAirtableCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-airtable-ci"
        ? "regulatory-airtable-ci"
        : "regulatory-airtable";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const tableName =
      (opts && opts.tableName ? String(opts.tableName).trim() : "") ||
      "Regulatory Feed Alerts";
    const syncMode =
      opts && opts.syncMode === "always" ? "always" : "alerts-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceAirtableBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-airtable-ci"
          ? "github-actions-regulatory-airtable"
          : "REGULATORY_AIRTABLE_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-airtable-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-airtable.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f airtable_table_name="' +
        tableName.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f sync_mode="' +
        syncMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-airtable.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-airtable.json with env vars:\n" +
      "# APIFY_TOKEN, AIRTABLE_TOKEN, AIRTABLE_BASE_ID, AIRTABLE_TABLE_NAME=" +
      JSON.stringify(tableName) +
      "\n" +
      "# Creates Airtable REST API v0 record only when diff.hasChanges && diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-airtable.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-airtable.json (Airtable REST API v0)",
      ciCommand
    };
  }

  function initRegulatoryAirtableCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("ratc-mode");
    const sourceEl = el("ratc-source");
    const ciksEl = el("ratc-ciks");
    const formsEl = el("ratc-forms");
    const queryEl = el("ratc-query");
    const tableNameEl = el("ratc-table-name");
    const syncModeEl = el("ratc-sync-mode");
    const failOnAlertsEl = el("ratc-fail-on-alerts");
    const repoEl = el("ratc-repo");
    const summaryEl = el("ratc-summary");
    const payloadEl = el("ratc-payload-code");
    const curlEl = el("ratc-curl-code");
    const ciLabelEl = el("ratc-ci-label");
    const ciEl = el("ratc-ci-code");
    const copyPayloadBtn = el("ratc-copy-payload");
    const copyCurlBtn = el("ratc-copy-curl");
    const copyCiBtn = el("ratc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-ratc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_AIRTABLE_CI_PRESETS["reg-at-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryAirtableCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        tableName: tableNameEl ? tableNameEl.value : "Regulatory Feed Alerts",
        syncMode: syncModeEl ? syncModeEl.value : "alerts-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-ratc-preset") || "reg-at-sec";
        const preset = REGULATORY_AIRTABLE_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (tableNameEl) tableNameEl.value = preset.tableName;
        if (syncModeEl) syncModeEl.value = preset.syncMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      tableNameEl,
      syncModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_DATADOG_CI_PRESETS = {
    "reg-dd-sec": {
      mode: "regulatory-datadog",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      priority: "normal",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and posts a Datadog Events API v1 event only when diff.hasChanges and diff.newAlerts are non-empty."
    },
    "reg-dd-ci": {
      mode: "regulatory-datadog-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      priority: "normal",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-datadog.yml in GitHub Actions at 256 MB, writes a regulatory alert table to $GITHUB_STEP_SUMMARY, posts an optional Datadog event, and fails CI if fail_on_alerts=true."
    },
    "reg-dd-fedreg": {
      mode: "regulatory-datadog-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      priority: "low",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a low-priority Datadog summary event on every scheduled run."
    }
  };

  function buildRegulatoryDatadogCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-datadog-ci"
        ? "regulatory-datadog-ci"
        : "regulatory-datadog";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const priority = opts && opts.priority === "low" ? "low" : "normal";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-datadog-ci"
          ? "ComplianceDatadogBot/1.0 (compliance@example.com)"
          : "RegulatoryDatadogBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-datadog-ci"
          ? "github-actions-regulatory-datadog"
          : "REGULATORY_DATADOG_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-datadog-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-datadog.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f priority="' +
        priority +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-datadog.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-datadog.json with env vars:\n" +
      "# APIFY_TOKEN, DATADOG_API_KEY (sent via DD-API-KEY to https://api.datadoghq.com/api/v1/events)\n" +
      "# Posts Datadog event only when diff.hasChanges && diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-datadog.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-datadog.json (Datadog Events API v1)",
      ciCommand
    };
  }

  function initRegulatoryDatadogCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rddc-mode");
    const sourceEl = el("rddc-source");
    const ciksEl = el("rddc-ciks");
    const formsEl = el("rddc-forms");
    const queryEl = el("rddc-query");
    const alertModeEl = el("rddc-alert-mode");
    const priorityEl = el("rddc-priority");
    const failOnAlertsEl = el("rddc-fail-on-alerts");
    const repoEl = el("rddc-repo");
    const summaryEl = el("rddc-summary");
    const payloadEl = el("rddc-payload-code");
    const curlEl = el("rddc-curl-code");
    const ciLabelEl = el("rddc-ci-label");
    const ciEl = el("rddc-ci-code");
    const copyPayloadBtn = el("rddc-copy-payload");
    const copyCurlBtn = el("rddc-copy-curl");
    const copyCiBtn = el("rddc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rddc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_DATADOG_CI_PRESETS["reg-dd-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryDatadogCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        priority: priorityEl ? priorityEl.value : "normal",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rddc-preset") || "reg-dd-sec";
        const preset = REGULATORY_DATADOG_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (priorityEl) priorityEl.value = preset.priority;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      priorityEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_OPSGENIE_CI_PRESETS = {
    "reg-og-sec": {
      mode: "regulatory-opsgenie",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      priority: "P3",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and creates an Opsgenie Alerts API v2 alert only when diff.hasChanges and diff.newAlerts are non-empty."
    },
    "reg-og-ci": {
      mode: "regulatory-opsgenie-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      priority: "P3",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-opsgenie.yml in GitHub Actions at 256 MB, writes a regulatory alert table to $GITHUB_STEP_SUMMARY, creates an optional Opsgenie alert, and fails CI if fail_on_alerts=true."
    },
    "reg-og-fedreg": {
      mode: "regulatory-opsgenie-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      priority: "P4",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and creates a P4 Opsgenie summary alert on every scheduled run."
    }
  };

  function buildRegulatoryOpsgenieCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-opsgenie-ci"
        ? "regulatory-opsgenie-ci"
        : "regulatory-opsgenie";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const allowedPriorities = ["P1", "P2", "P3", "P4", "P5"];
    const rawPriority =
      opts && opts.priority ? String(opts.priority).trim().toUpperCase() : "P3";
    const priority = allowedPriorities.includes(rawPriority) ? rawPriority : "P3";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-opsgenie-ci"
          ? "ComplianceOpsgenieBot/1.0 (compliance@example.com)"
          : "ComplianceOpsgenieBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-opsgenie-ci"
          ? "github-actions-regulatory-opsgenie"
          : "REGULATORY_OPSGENIE_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-opsgenie-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-opsgenie.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f priority="' +
        priority +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-opsgenie.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-opsgenie.json with env vars:\n" +
      "# APIFY_TOKEN, OPSGENIE_API_KEY (sent via Authorization: GenieKey to https://api.opsgenie.com/v2/alerts)\n" +
      "# Creates Opsgenie alert only when diff.hasChanges && diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-opsgenie.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-opsgenie.json (Opsgenie Alerts API v2)",
      ciCommand
    };
  }

  function initRegulatoryOpsgenieCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rogc-mode");
    const sourceEl = el("rogc-source");
    const ciksEl = el("rogc-ciks");
    const formsEl = el("rogc-forms");
    const queryEl = el("rogc-query");
    const alertModeEl = el("rogc-alert-mode");
    const priorityEl = el("rogc-priority");
    const failOnAlertsEl = el("rogc-fail-on-alerts");
    const repoEl = el("rogc-repo");
    const summaryEl = el("rogc-summary");
    const payloadEl = el("rogc-payload-code");
    const curlEl = el("rogc-curl-code");
    const ciLabelEl = el("rogc-ci-label");
    const ciEl = el("rogc-ci-code");
    const copyPayloadBtn = el("rogc-copy-payload");
    const copyCurlBtn = el("rogc-copy-curl");
    const copyCiBtn = el("rogc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rogc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_OPSGENIE_CI_PRESETS["reg-og-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryOpsgenieCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        priority: priorityEl ? priorityEl.value : "P3",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rogc-preset") || "reg-og-sec";
        const preset = REGULATORY_OPSGENIE_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (priorityEl) priorityEl.value = preset.priority;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      priorityEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_GRAFANA_CI_PRESETS = {
    "reg-gf-sec": {
      mode: "regulatory-grafana",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      annotationMode: "changes-only",
      failOnChanges: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and posts a Grafana /api/annotations marker only when diff.hasChanges or diff.newAlerts is non-empty."
    },
    "reg-gf-ci": {
      mode: "regulatory-grafana-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      annotationMode: "changes-only",
      failOnChanges: "true",
      note: "Runs regulatory-feed-grafana.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Grafana annotation, and fails the CI gate when new alerts appear."
    },
    "reg-gf-fedreg": {
      mode: "regulatory-grafana-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      annotationMode: "always",
      failOnChanges: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Grafana summary annotation on every scheduled run."
    }
  };

  function buildRegulatoryGrafanaCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-grafana-ci"
        ? "regulatory-grafana-ci"
        : "regulatory-grafana";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const annotationMode =
      opts && opts.annotationMode === "always" ? "always" : "changes-only";
    const failOnChanges =
      opts && opts.failOnChanges === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceGrafanaBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-grafana-ci"
          ? "github-actions-regulatory-grafana"
          : "REGULATORY_GRAFANA_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-grafana-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-grafana.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f annotation_mode="' +
        annotationMode +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-grafana.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-grafana.json with env vars:\n" +
      "# APIFY_TOKEN, GRAFANA_URL, GRAFANA_API_TOKEN (sent via Authorization: Bearer to /api/annotations), optional GRAFANA_DASHBOARD_UID\n" +
      "# Creates Grafana annotation only when diff.hasChanges || diff.newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-grafana.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-grafana.json (Grafana /api/annotations)",
      ciCommand
    };
  }

  function initRegulatoryGrafanaCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rgc-mode");
    const sourceEl = el("rgc-source");
    const ciksEl = el("rgc-ciks");
    const formsEl = el("rgc-forms");
    const queryEl = el("rgc-query");
    const annotationModeEl = el("rgc-annotation-mode");
    const failOnChangesEl = el("rgc-fail-on-changes");
    const repoEl = el("rgc-repo");
    const summaryEl = el("rgc-summary");
    const payloadEl = el("rgc-payload-code");
    const curlEl = el("rgc-curl-code");
    const ciLabelEl = el("rgc-ci-label");
    const ciEl = el("rgc-ci-code");
    const copyPayloadBtn = el("rgc-copy-payload");
    const copyCurlBtn = el("rgc-copy-curl");
    const copyCiBtn = el("rgc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rgc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_GRAFANA_CI_PRESETS["reg-gf-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryGrafanaCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        annotationMode: annotationModeEl ? annotationModeEl.value : "changes-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rgc-preset") || "reg-gf-sec";
        const preset = REGULATORY_GRAFANA_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (annotationModeEl) annotationModeEl.value = preset.annotationMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      annotationModeEl,
      failOnChangesEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_GCHAT_CI_PRESETS = {
    "reg-gc-sec": {
      mode: "regulatory-gchat",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnNewAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register daily at 256 MB ($0.007/run) in n8n and posts a Google Chat Incoming Webhook message only when newAlerts, hasChanges, hasChanged, or alertCount > 0 triggers."
    },
    "reg-gc-ci": {
      mode: "regulatory-gchat-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnNewAlerts: "true",
      note: "Runs regulatory-feed-gchat.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Google Chat webhook alert, and fails the CI gate when new alerts appear."
    },
    "reg-gc-fedreg": {
      mode: "regulatory-gchat-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnNewAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Google Chat summary message on every scheduled run."
    }
  };

  function buildRegulatoryGchatCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-gchat-ci"
        ? "regulatory-gchat-ci"
        : "regulatory-gchat";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnNewAlerts =
      opts && opts.failOnNewAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceDigestBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-gchat-ci"
          ? "github-actions-regulatory-gchat"
          : "REGULATORY_GCHAT_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-gchat-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-gchat.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_new_alerts="' +
        failOnNewAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-gchat.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-gchat.json with env vars:\n" +
      "# APIFY_TOKEN, GOOGLE_CHAT_WEBHOOK_URL (Google Chat Incoming Webhook URL)\n" +
      "# Posts to Google Chat when newAlerts, hasChanges, hasChanged, or alertCount > 0\n" +
      "gh workflow view regulatory-feed-gchat.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-gchat.json (Google Chat Incoming Webhook)",
      ciCommand
    };
  }

  function initRegulatoryGchatCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rgcc-mode");
    const sourceEl = el("rgcc-source");
    const ciksEl = el("rgcc-ciks");
    const formsEl = el("rgcc-forms");
    const queryEl = el("rgcc-query");
    const alertModeEl = el("rgcc-alert-mode");
    const failOnNewAlertsEl = el("rgcc-fail-on-new-alerts");
    const repoEl = el("rgcc-repo");
    const summaryEl = el("rgcc-summary");
    const payloadEl = el("rgcc-payload-code");
    const curlEl = el("rgcc-curl-code");
    const ciLabelEl = el("rgcc-ci-label");
    const ciEl = el("rgcc-ci-code");
    const copyPayloadBtn = el("rgcc-copy-payload");
    const copyCurlBtn = el("rgcc-copy-curl");
    const copyCiBtn = el("rgcc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rgcc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_GCHAT_CI_PRESETS["reg-gc-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryGchatCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnNewAlerts: failOnNewAlertsEl ? failOnNewAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rgcc-preset") || "reg-gc-sec";
        const preset = REGULATORY_GCHAT_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnNewAlertsEl) failOnNewAlertsEl.value = preset.failOnNewAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnNewAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_TELEGRAM_CI_PRESETS = {
    "reg-tg-sec": {
      mode: "regulatory-telegram",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and posts a Telegram Bot sendMessage alert only when hasChanged, hasChanges, newAlerts, or alerts is non-empty."
    },
    "reg-tg-ci": {
      mode: "regulatory-telegram-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-telegram.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Telegram Bot sendMessage alert, and fails the CI gate when new alerts appear."
    },
    "reg-tg-fedreg": {
      mode: "regulatory-telegram-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Telegram Bot summary alert on every scheduled run."
    }
  };

  function buildRegulatoryTelegramCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-telegram-ci"
        ? "regulatory-telegram-ci"
        : "regulatory-telegram";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceDigestBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-telegram-ci"
          ? "github-actions-regulatory-telegram"
          : "REGULATORY_TELEGRAM_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-telegram-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-telegram.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-telegram.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-telegram.json with env vars:\n" +
      "# APIFY_TOKEN, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID\n" +
      "# Posts to https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/sendMessage only when hasChanged || hasChanges || newAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-telegram.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-telegram.json (Telegram Bot sendMessage)",
      ciCommand
    };
  }

  function initRegulatoryTelegramCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rtgc-mode");
    const sourceEl = el("rtgc-source");
    const ciksEl = el("rtgc-ciks");
    const formsEl = el("rtgc-forms");
    const queryEl = el("rtgc-query");
    const alertModeEl = el("rtgc-alert-mode");
    const failOnAlertsEl = el("rtgc-fail-on-alerts");
    const repoEl = el("rtgc-repo");
    const summaryEl = el("rtgc-summary");
    const payloadEl = el("rtgc-payload-code");
    const curlEl = el("rtgc-curl-code");
    const ciLabelEl = el("rtgc-ci-label");
    const ciEl = el("rtgc-ci-code");
    const copyPayloadBtn = el("rtgc-copy-payload");
    const copyCurlBtn = el("rtgc-copy-curl");
    const copyCiBtn = el("rtgc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rtgc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_TELEGRAM_CI_PRESETS["reg-tg-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryTelegramCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rtgc-preset") || "reg-tg-sec";
        const preset = REGULATORY_TELEGRAM_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_RESEND_CI_PRESETS = {
    "reg-resend-sec": {
      mode: "regulatory-resend",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnChanges: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and sends a Resend email via POST https://api.resend.com/emails only when diff.hasChanges, diff.newAlerts, or alerts is non-empty."
    },
    "reg-resend-ci": {
      mode: "regulatory-resend-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnChanges: "true",
      note: "Runs regulatory-feed-resend.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, sends an optional Resend email alert, and fails the CI gate when new alerts appear."
    },
    "reg-resend-fedreg": {
      mode: "regulatory-resend-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnChanges: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and sends a Resend summary email on every scheduled run."
    }
  };

  function buildRegulatoryResendCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-resend-ci"
        ? "regulatory-resend-ci"
        : "regulatory-resend";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnChanges =
      opts && opts.failOnChanges === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceDigestBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-resend-ci"
          ? "github-actions-regulatory-resend"
          : "REGULATORY_RESEND_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-resend-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-resend.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-resend.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-resend.json with env vars:\n" +
      "# APIFY_TOKEN, RESEND_API_KEY, RESEND_TO_EMAIL (optional: RESEND_FROM_EMAIL)\n" +
      "# Posts to https://api.resend.com/emails only when diff.hasChanges || diff.newAlerts.length > 0 || alerts.length > 0\n" +
      "gh workflow view regulatory-feed-resend.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-resend.json (Resend POST /emails)",
      ciCommand
    };
  }

  function initRegulatoryResendCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rrc-mode");
    const sourceEl = el("rrc-source");
    const ciksEl = el("rrc-ciks");
    const formsEl = el("rrc-forms");
    const queryEl = el("rrc-query");
    const alertModeEl = el("rrc-alert-mode");
    const failOnChangesEl = el("rrc-fail-on-changes");
    const repoEl = el("rrc-repo");
    const summaryEl = el("rrc-summary");
    const payloadEl = el("rrc-payload-code");
    const curlEl = el("rrc-curl-code");
    const ciLabelEl = el("rrc-ci-label");
    const ciEl = el("rrc-ci-code");
    const copyPayloadBtn = el("rrc-copy-payload");
    const copyCurlBtn = el("rrc-copy-curl");
    const copyCiBtn = el("rrc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rrc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_RESEND_CI_PRESETS["reg-resend-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryResendCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rrc-preset") || "reg-resend-sec";
        const preset = REGULATORY_RESEND_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnChangesEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  const REGULATORY_NTFY_CI_PRESETS = {
    "reg-ntfy-sec": {
      mode: "regulatory-ntfy",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and sends an ntfy.sh push notification only when diff.newAlerts or diff.updatedAlerts is non-empty."
    },
    "reg-ntfy-ci": {
      mode: "regulatory-ntfy-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-ntfy.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, sends an optional ntfy.sh push alert, and fails the CI gate when new alerts appear."
    },
    "reg-ntfy-fedreg": {
      mode: "regulatory-ntfy-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and sends an ntfy.sh summary push on every scheduled run."
    }
  };

  function buildRegulatoryNtfyCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-ntfy-ci"
        ? "regulatory-ntfy-ci"
        : "regulatory-ntfy";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-ntfy-ci"
          ? "ComplianceDigestBot/1.0 (compliance@example.com)"
          : "RegulatoryNtfyBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-ntfy-ci"
          ? "github-actions-regulatory-ntfy"
          : "regulatory-feed-ntfy-snapshots"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-ntfy-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-ntfy.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-ntfy.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-ntfy.json with env vars:\n" +
      "# APIFY_TOKEN, NTFY_TOPIC (optional: NTFY_BASE_URL, defaults to https://ntfy.sh)\n" +
      "# Posts to ntfy.sh only when diff.newAlerts.length > 0 || diff.updatedAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-ntfy.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-ntfy.json (ntfy.sh POST)",
      ciCommand
    };
  }

  function initRegulatoryNtfyCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rnc-mode");
    const sourceEl = el("rnc-source");
    const ciksEl = el("rnc-ciks");
    const formsEl = el("rnc-forms");
    const queryEl = el("rnc-query");
    const alertModeEl = el("rnc-alert-mode");
    const failOnAlertsEl = el("rnc-fail-on-alerts");
    const repoEl = el("rnc-repo");
    const summaryEl = el("rnc-summary");
    const payloadEl = el("rnc-payload-code");
    const curlEl = el("rnc-curl-code");
    const ciLabelEl = el("rnc-ci-label");
    const ciEl = el("rnc-ci-code");
    const copyPayloadBtn = el("rnc-copy-payload");
    const copyCurlBtn = el("rnc-copy-curl");
    const copyCiBtn = el("rnc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rnc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_NTFY_CI_PRESETS["reg-ntfy-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryNtfyCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rnc-preset") || "reg-ntfy-sec";
        const preset = REGULATORY_NTFY_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryJiraComplianceCi();
  initRegulatoryPagerdutyCi();
  initRegulatoryAirtableCi();
  initRegulatoryDatadogCi();
  initRegulatoryOpsgenieCi();
  initRegulatoryGrafanaCi();
  initRegulatoryGchatCi();
  initRegulatoryTelegramCi();
  initRegulatoryResendCi();
  initRegulatoryNtfyCi();

  const REGULATORY_MATTERMOST_CI_PRESETS = {
    "reg-mm-sec": {
      mode: "regulatory-mattermost",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and posts a Mattermost incoming webhook alert only when diff.newAlerts or diff.updatedAlerts is non-empty."
    },
    "reg-mm-ci": {
      mode: "regulatory-mattermost-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-mattermost.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Mattermost webhook alert, and fails the CI gate when new alerts appear."
    },
    "reg-mm-fedreg": {
      mode: "regulatory-mattermost-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Mattermost summary on every scheduled run."
    }
  };

  function buildRegulatoryMattermostCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-mattermost-ci"
        ? "regulatory-mattermost-ci"
        : "regulatory-mattermost";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-mattermost-ci"
          ? "ComplianceDigestBot/1.0 (compliance@example.com)"
          : "RegulatoryMattermostBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-mattermost-ci"
          ? "github-actions-regulatory-mattermost"
          : "regulatory-feed-mattermost-snapshots"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-mattermost-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-mattermost.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-mattermost.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-mattermost.json with env vars:\n" +
      "# APIFY_TOKEN, MATTERMOST_WEBHOOK_URL\n" +
      "# Posts to Mattermost only when diff.newAlerts.length > 0 || diff.updatedAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-mattermost.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-mattermost.json (Mattermost Webhook)",
      ciCommand
    };
  }

  function initRegulatoryMattermostCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rmm-mode");
    const sourceEl = el("rmm-source");
    const ciksEl = el("rmm-ciks");
    const formsEl = el("rmm-forms");
    const queryEl = el("rmm-query");
    const alertModeEl = el("rmm-alert-mode");
    const failOnAlertsEl = el("rmm-fail-on-alerts");
    const repoEl = el("rmm-repo");
    const summaryEl = el("rmm-summary");
    const payloadEl = el("rmm-payload-code");
    const curlEl = el("rmm-curl-code");
    const ciLabelEl = el("rmm-ci-label");
    const ciEl = el("rmm-ci-code");
    const copyPayloadBtn = el("rmm-copy-payload");
    const copyCurlBtn = el("rmm-copy-curl");
    const copyCiBtn = el("rmm-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rmm-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_MATTERMOST_CI_PRESETS["reg-mm-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryMattermostCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rmm-preset") || "reg-mm-sec";
        const preset = REGULATORY_MATTERMOST_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryMattermostCi();

  const REGULATORY_ZULIP_CI_PRESETS = {
    "reg-zulip-sec": {
      mode: "regulatory-zulip",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and posts a Zulip incoming webhook alert only when diff.newAlerts or diff.updatedAlerts is non-empty."
    },
    "reg-zulip-ci": {
      mode: "regulatory-zulip-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-zulip.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Zulip webhook alert, and fails the CI gate when new alerts appear."
    },
    "reg-zulip-fedreg": {
      mode: "regulatory-zulip-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Zulip summary on every scheduled run."
    }
  };

  function buildRegulatoryZulipCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-zulip-ci"
        ? "regulatory-zulip-ci"
        : "regulatory-zulip";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-zulip-ci"
          ? "ComplianceDigestBot/1.0 (compliance@example.com)"
          : "RegulatoryZulipBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-zulip-ci"
          ? "github-actions-regulatory-zulip"
          : "regulatory-feed-zulip-snapshots"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-zulip-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-zulip.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-zulip.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-zulip.json with env vars:\n" +
      "# APIFY_TOKEN, ZULIP_WEBHOOK_URL\n" +
      "# Posts to Zulip only when diff.newAlerts.length > 0 || diff.updatedAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-zulip.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-zulip.json (Zulip Webhook)",
      ciCommand
    };
  }

  function initRegulatoryZulipCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rzc-mode");
    const sourceEl = el("rzc-source");
    const ciksEl = el("rzc-ciks");
    const formsEl = el("rzc-forms");
    const queryEl = el("rzc-query");
    const alertModeEl = el("rzc-alert-mode");
    const failOnAlertsEl = el("rzc-fail-on-alerts");
    const repoEl = el("rzc-repo");
    const summaryEl = el("rzc-summary");
    const payloadEl = el("rzc-payload-code");
    const curlEl = el("rzc-curl-code");
    const ciLabelEl = el("rzc-ci-label");
    const ciEl = el("rzc-ci-code");
    const copyPayloadBtn = el("rzc-copy-payload");
    const copyCurlBtn = el("rzc-copy-curl");
    const copyCiBtn = el("rzc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rzc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_ZULIP_CI_PRESETS["reg-zulip-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryZulipCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rzc-preset") || "reg-zulip-sec";
        const preset = REGULATORY_ZULIP_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryZulipCi();

  const REGULATORY_ROCKETCHAT_CI_PRESETS = {
    "reg-rocketchat-sec": {
      mode: "regulatory-rocketchat",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and posts a Rocket.Chat incoming webhook alert only when diff.newAlerts or diff.updatedAlerts is non-empty."
    },
    "reg-rocketchat-ci": {
      mode: "regulatory-rocketchat-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-rocketchat.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Rocket.Chat webhook alert, and fails the CI gate when new alerts appear."
    },
    "reg-rocketchat-fedreg": {
      mode: "regulatory-rocketchat-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Rocket.Chat summary on every scheduled run."
    }
  };

  function buildRegulatoryRocketchatCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-rocketchat-ci"
        ? "regulatory-rocketchat-ci"
        : "regulatory-rocketchat";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-rocketchat-ci"
          ? "ComplianceDigestBot/1.0 (compliance@example.com)"
          : "RegulatoryRocketchatBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-rocketchat-ci"
          ? "github-actions-regulatory-rocketchat"
          : "regulatory-feed-rocketchat-snapshots"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-rocketchat-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-rocketchat.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-rocketchat.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-rocketchat.json with env vars:\n" +
      "# APIFY_TOKEN, ROCKETCHAT_WEBHOOK_URL\n" +
      "# Posts to Rocket.Chat only when diff.newAlerts.length > 0 || diff.updatedAlerts.length > 0\n" +
      "gh workflow view regulatory-feed-rocketchat.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-rocketchat.json (Rocket.Chat Webhook)",
      ciCommand
    };
  }

  function initRegulatoryRocketchatCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rrc-mode");
    const sourceEl = el("rrc-source");
    const ciksEl = el("rrc-ciks");
    const formsEl = el("rrc-forms");
    const queryEl = el("rrc-query");
    const alertModeEl = el("rrc-alert-mode");
    const failOnAlertsEl = el("rrc-fail-on-alerts");
    const repoEl = el("rrc-repo");
    const summaryEl = el("rrc-summary");
    const payloadEl = el("rrc-payload-code");
    const curlEl = el("rrc-curl-code");
    const ciLabelEl = el("rrc-ci-label");
    const ciEl = el("rrc-ci-code");
    const copyPayloadBtn = el("rrc-copy-payload");
    const copyCurlBtn = el("rrc-copy-curl");
    const copyCiBtn = el("rrc-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rrc-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_ROCKETCHAT_CI_PRESETS["reg-rocketchat-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryRocketchatCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rrc-preset") || "reg-rocketchat-sec";
        const preset = REGULATORY_ROCKETCHAT_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryRocketchatCi();

  const REGULATORY_GITLAB_ISSUE_CI_PRESETS = {
    "reg-gitlab-sec": {
      mode: "regulatory-gitlab-issue",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and opens a GitLab Issue via REST API v4 only when diff.hasChanges, diff.newAlerts, or alertsCount is non-zero."
    },
    "reg-gitlab-ci": {
      mode: "regulatory-gitlab-issue-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-gitlab-issue.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, opens an optional GitLab Issue via API v4, and fails the CI gate when new alerts appear."
    },
    "reg-gitlab-fedreg": {
      mode: "regulatory-gitlab-issue-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and opens a GitLab Issue summary on every scheduled run."
    }
  };

  function buildRegulatoryGitlabIssueCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-gitlab-issue-ci"
        ? "regulatory-gitlab-issue-ci"
        : "regulatory-gitlab-issue";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent:
        mode === "regulatory-gitlab-issue-ci"
          ? "ComplianceDigestBot/1.0 (compliance@example.com)"
          : "RegulatoryGitlabBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-gitlab-issue-ci"
          ? "github-actions-regulatory-gitlab-issue"
          : "regulatory-feed-gitlab-issue-snapshots"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-gitlab-issue-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-gitlab-issue.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-gitlab-issue.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-gitlab-issue.json with env vars:\n" +
      "# APIFY_TOKEN, GITLAB_PROJECT_ID, GITLAB_TOKEN\n" +
      "# Creates a GitLab Issue via REST API v4 (PRIVATE-TOKEN header) only on new regulatory alerts\n" +
      "gh workflow view regulatory-feed-gitlab-issue.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-gitlab-issue.json (GitLab Issues API v4)",
      ciCommand
    };
  }

  function initRegulatoryGitlabIssueCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("rgi-mode");
    const sourceEl = el("rgi-source");
    const ciksEl = el("rgi-ciks");
    const formsEl = el("rgi-forms");
    const queryEl = el("rgi-query");
    const alertModeEl = el("rgi-alert-mode");
    const failOnAlertsEl = el("rgi-fail-on-alerts");
    const repoEl = el("rgi-repo");
    const summaryEl = el("rgi-summary");
    const payloadEl = el("rgi-payload-code");
    const curlEl = el("rgi-curl-code");
    const ciLabelEl = el("rgi-ci-label");
    const ciEl = el("rgi-ci-code");
    const copyPayloadBtn = el("rgi-copy-payload");
    const copyCurlBtn = el("rgi-copy-curl");
    const copyCiBtn = el("rgi-copy-ci");
    const presetBtns = Array.from(document.querySelectorAll("[data-rgi-preset]"));

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_GITLAB_ISSUE_CI_PRESETS["reg-gitlab-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryGitlabIssueCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-rgi-preset") || "reg-gitlab-sec";
        const preset = REGULATORY_GITLAB_ISSUE_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryGitlabIssueCi();

  const REGULATORY_MATRIX_ALERT_CI_PRESETS = {
    "reg-matrix-sec": {
      mode: "regulatory-matrix-n8n",
      source: "auto",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "false",
      note: "Polls SEC EDGAR + Federal Register at 256 MB ($0.007/run) in n8n and posts a Matrix Client-Server API v3 room message only when diff.hasChanges, diff.newAlerts, or alertsCount is non-zero."
    },
    "reg-matrix-ci": {
      mode: "regulatory-matrix-ci",
      source: "auto",
      ciks: '["0000320193", "0000789019"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "",
      alertMode: "changes-only",
      failOnAlerts: "true",
      note: "Runs regulatory-feed-matrix.yml in GitHub Actions at 256 MB, writes a Federal Register + SEC EDGAR table to $GITHUB_STEP_SUMMARY, posts an optional Matrix room message, and fails the CI gate when new alerts appear."
    },
    "reg-matrix-fedreg": {
      mode: "regulatory-matrix-ci",
      source: "federal-register",
      ciks: '["0000320193"]',
      forms: '["10-K", "10-Q", "8-K"]',
      query: "artificial intelligence",
      alertMode: "always",
      failOnAlerts: "false",
      note: "Monitors Federal Register notices for a specific topic query at 256 MB and posts a Matrix room summary on every scheduled run."
    }
  };

  function buildRegulatoryMatrixAlertCiSnippets(opts) {
    const mode =
      opts && opts.mode === "regulatory-matrix-ci"
        ? "regulatory-matrix-ci"
        : "regulatory-matrix-n8n";
    const allowedSources = ["auto", "federal-register", "sec-edgar"];
    const rawSource = opts && opts.source ? String(opts.source).trim() : "auto";
    const source = allowedSources.includes(rawSource) ? rawSource : "auto";
    const ciks = parseJsonStringArray(opts && opts.ciks, ["0000320193"]);
    const forms = parseJsonStringArray(opts && opts.forms, ["10-K", "10-Q", "8-K"]);
    const query = opts && opts.query ? String(opts.query).trim() : "";
    const alertMode =
      opts && opts.alertMode === "always" ? "always" : "changes-only";
    const failOnAlerts =
      opts && opts.failOnAlerts === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";

    const payload = {
      source,
      agencies: ["securities-and-exchange-commission"],
      ciks,
      forms,
      secUserAgent: "ComplianceDigestBot/1.0 (compliance@example.com)",
      maxItems: 20,
      snapshotKey:
        mode === "regulatory-matrix-ci"
          ? "github-actions-regulatory-matrix"
          : "REGULATORY_MATRIX_SNAPSHOTS"
    };
    if (query) {
      payload.query = query;
    }

    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~regulatory-feed-structurer/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    if (mode === "regulatory-matrix-ci") {
      const ciksFlag = JSON.stringify(ciks).replace(/"/g, '\\"');
      const formsFlag = JSON.stringify(forms).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run regulatory-feed-matrix.yml \\\n" +
        '  --repo "' +
        repo +
        '" \\\n' +
        '  -f source="' +
        source +
        '" \\\n' +
        '  -f query="' +
        query.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f ciks_json="' +
        ciksFlag +
        '" \\\n' +
        '  -f forms_json="' +
        formsFlag +
        '" \\\n' +
        '  -f alert_mode="' +
        alertMode +
        '" \\\n' +
        '  -f fail_on_alerts="' +
        failOnAlerts +
        '"';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet,
        ciLabel: "gh workflow run regulatory-feed-matrix.yml",
        ciCommand
      };
    }

    const ciCommand =
      "# Import n8n/regulatory-feed-matrix.json with env vars:\n" +
      "# APIFY_TOKEN, MATRIX_HOMESERVER_URL, MATRIX_ROOM_ID, MATRIX_ACCESS_TOKEN\n" +
      "# Posts to Matrix Client-Server API v3 (Authorization: Bearer) only on new regulatory alerts\n" +
      "gh workflow view regulatory-feed-matrix.yml --repo " +
      JSON.stringify(repo);

    return {
      payloadJson: JSON.stringify(payload, null, 2),
      curlSnippet,
      ciLabel:
        "n8n workflow: regulatory-feed-matrix.json (Matrix Client-Server API v3)",
      ciCommand
    };
  }

  function initRegulatoryMatrixAlertCi() {
    if (typeof document === "undefined") return;
    const modeEl = el("reg-matrix-mode");
    const sourceEl = el("reg-matrix-source");
    const ciksEl = el("reg-matrix-ciks");
    const formsEl = el("reg-matrix-forms");
    const queryEl = el("reg-matrix-query");
    const alertModeEl = el("reg-matrix-alert-mode");
    const failOnAlertsEl = el("reg-matrix-fail-on-alerts");
    const repoEl = el("reg-matrix-repo");
    const summaryEl = el("reg-matrix-summary");
    const payloadEl = el("reg-matrix-payload-code");
    const curlEl = el("reg-matrix-curl-code");
    const ciLabelEl = el("reg-matrix-ci-label");
    const ciEl = el("reg-matrix-ci-code");
    const copyPayloadBtn = el("reg-matrix-copy-payload");
    const copyCurlBtn = el("reg-matrix-copy-curl");
    const copyCiBtn = el("reg-matrix-copy-ci");
    const presetBtns = Array.from(
      document.querySelectorAll("[data-reg-matrix-preset]")
    );

    if (!modeEl || !sourceEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = REGULATORY_MATRIX_ALERT_CI_PRESETS["reg-matrix-sec"].note;

    function copyText(btn, text) {
      if (!btn || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        })
        .catch(() => {
          // Clipboard unavailable in non-secure context
        });
    }

    function render() {
      const result = buildRegulatoryMatrixAlertCiSnippets({
        mode: modeEl.value,
        source: sourceEl.value,
        ciks: ciksEl ? ciksEl.value : '["0000320193"]',
        forms: formsEl ? formsEl.value : '["10-K", "10-Q", "8-K"]',
        query: queryEl ? queryEl.value : "",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities"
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

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-reg-matrix-preset") || "reg-matrix-sec";
        const preset = REGULATORY_MATRIX_ALERT_CI_PRESETS[key];
        if (!preset) return;
        presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
        modeEl.value = preset.mode;
        sourceEl.value = preset.source;
        if (ciksEl) ciksEl.value = preset.ciks;
        if (formsEl) formsEl.value = preset.forms;
        if (queryEl) queryEl.value = preset.query;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        activeNote = preset.note;
        render();
      });
    });

    [
      modeEl,
      sourceEl,
      ciksEl,
      formsEl,
      queryEl,
      alertModeEl,
      failOnAlertsEl,
      repoEl
    ].forEach((node) => {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener("click", () =>
        copyText(copyPayloadBtn, payloadEl.textContent || "")
      );
    }
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener("click", () =>
        copyText(copyCurlBtn, curlEl.textContent || "")
      );
    }
    if (copyCiBtn) {
      copyCiBtn.addEventListener("click", () =>
        copyText(copyCiBtn, ciEl.textContent || "")
      );
    }

    render();
  }

  initRegulatoryMatrixAlertCi();
})();
