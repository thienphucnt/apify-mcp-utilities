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
})();
