(function () {
  "use strict";

  const ACTORS = [
    {
      slug: "shopify-catalog-techstack-mcp",
      name: "Shopify Catalog & Tech-Stack MCP",
      shortLabel: "Shopify Catalog",
      description:
        "Browserless HTTP + Cheerio extractor for public Shopify catalogs (/products.json, /collections.json, /meta.json), discount analytics, and app/pixel tech-stack fingerprinting.",
      mcpEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
      storeUrl: "https://apify.com/thienphucnt/shopify-catalog-techstack-mcp",
      demoTaskUrl:
        "https://apify.com/thienphucnt/shopify-catalog-techstack-mcp/examples/demo-allbirds-shopify-catalog",
      glamaUrl:
        "https://glama.ai/mcp/connectors/actor.apify.thienphucnt--shopify-catalog-techstack-mcp/shopify-catalog-pricing-and-tech-stack-extractor",
      registryName: "io.github.thienphucnt/shopify-catalog-techstack-mcp",
      mcpCallUsd: 0.002,
      batchUnitUsd: 0.055,
      batchUnitLabel: "1 store + 100 products",
      batchDurationSec: 3.0,
      mcpDurationSec: 1.5,
      peakRssMb: 71.74,
      tools: [
        "get_shopify_catalog",
        "detect_shopify_stack",
        "compare_shopify_catalog_summary",
      ],
      rssMb: "122.80 MB",
      sampleTool: "get_shopify_catalog",
      sampleJson: {
        store: "example-brand.myshopify.com",
        currency: "USD",
        productCount: 42,
        discountedCount: 6,
        priceRange: { min: 28, max: 195, avg: 74.5 },
        detectedApps: ["Klaviyo", "Recharge", "Gorgias", "Judge.me"],
        source: "public_storefront_json",
      },
      sampleInput: {
        storeUrl: "https://www.allbirds.com",
        maxProducts: 20,
      },
      templateLabel: "Google Sheets & CSV Pack",
      templateHref:
        "https://github.com/thienphucnt/apify-mcp-utilities/tree/main/sheets-csv",
    },
    {
      slug: "saas-pricing-changelog-monitor",
      name: "B2B SaaS Pricing & Changelog Monitor",
      shortLabel: "SaaS Pricing",
      description:
        "Extracts normalized B2B SaaS pricing tiers, HTML/RSS/Atom changelogs, and semantic JSON snapshot diffs with zero headless browser overhead.",
      mcpEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
      storeUrl: "https://apify.com/thienphucnt/saas-pricing-changelog-monitor",
      demoTaskUrl:
        "https://apify.com/thienphucnt/saas-pricing-changelog-monitor/examples/demo-linear-pricing-changelog",
      glamaUrl:
        "https://glama.ai/mcp/connectors/actor.apify.thienphucnt--saas-pricing-changelog-monitor/b2b-saa-s-pricing-tiers-and-changelog-diff-monitor",
      registryName: "io.github.thienphucnt/saas-pricing-changelog-monitor",
      mcpCallUsd: 0.003,
      batchUnitUsd: 0.017,
      batchUnitLabel: "1 pricing + 1 changelog + 1 diff",
      batchDurationSec: 2.5,
      mcpDurationSec: 1.5,
      peakRssMb: 122.24,
      tools: [
        "extract_saas_pricing",
        "extract_saas_changelog",
        "diff_saas_snapshot",
      ],
      rssMb: "118.88 MB",
      sampleTool: "diff_saas_snapshot",
      sampleJson: {
        vendor: "ExampleSaaS",
        url: "https://example-saas.com/pricing",
        tiers: [
          { name: "Starter", monthlyUsd: 29, annualUsd: 24 },
          { name: "Team", monthlyUsd: 79, annualUsd: 65 },
        ],
        diff: {
          addedTiers: [],
          priceChanges: [
            { tier: "Team", field: "monthlyUsd", before: 69, after: 79 },
          ],
        },
      },
      sampleInput: {
        mode: "pricing",
        url: "https://linear.app/pricing",
      },
      templateLabel: "Pricing Previewer + n8n",
      templateHref: "./pricing-monitor.html",
    },
    {
      slug: "openapi-docs-diff-mcp",
      name: "OpenAPI Docs & Breaking-Change Diff MCP",
      shortLabel: "OpenAPI Diff",
      description:
        "Token-efficient OpenAPI 2.0/3.0/3.1 JSON & YAML summarizer, endpoint discoverer, and deterministic breaking-change diff detector for CI and agents.",
      mcpEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
      storeUrl: "https://apify.com/thienphucnt/openapi-docs-diff-mcp",
      demoTaskUrl:
        "https://apify.com/thienphucnt/openapi-docs-diff-mcp/examples/demo-petstore-openapi-summary",
      glamaUrl:
        "https://glama.ai/mcp/connectors/actor.apify.thienphucnt--openapi-docs-diff-mcp/open-apiswagger-summarizer-and-breaking-change-diff",
      registryName: "io.github.thienphucnt/openapi-docs-diff-mcp",
      mcpCallUsd: 0.002,
      batchUnitUsd: 0.015,
      batchUnitLabel: "1 spec parse + 1 spec diff",
      batchDurationSec: 2.0,
      mcpDurationSec: 1.0,
      peakRssMb: 124.56,
      tools: [
        "summarize_openapi_spec",
        "diff_openapi_specs",
        "discover_openapi_url",
      ],
      rssMb: "71.87 MB",
      sampleTool: "diff_openapi_specs",
      sampleJson: {
        baseVersion: "2.0.0",
        targetVersion: "2.1.0",
        breakingCount: 1,
        nonBreakingCount: 2,
        changes: [
          {
            severity: "breaking",
            type: "SCHEMA_REQUIRED_FIELD_ADDED",
            path: "POST /v1/orders",
            detail: "Added required field idempotencyKey",
          },
          {
            severity: "non_breaking",
            type: "ENDPOINT_ADDED",
            path: "GET /v1/health",
            detail: "New read-only endpoint",
          },
        ],
      },
      sampleInput: {
        mode: "summarize",
        specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
      },
      templateLabel: "OpenAPI Diff Playground",
      templateHref: "./diff.html",
    },
    {
      slug: "status-page-sla-monitor",
      name: "Vendor Status Page & SLA Monitor",
      shortLabel: "Status & SLA",
      description:
        "Normalizes public Statuspage.io, Atlassian, Instatus, and RSS/Atom vendor status feeds into structured component health, incident timelines, and diffs.",
      mcpEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
      storeUrl: "https://apify.com/thienphucnt/status-page-sla-monitor",
      demoTaskUrl:
        "https://apify.com/thienphucnt/status-page-sla-monitor/examples/demo-github-status-sla-monitor",
      glamaUrl:
        "https://glama.ai/mcp/connectors/actor.apify.thienphucnt--status-page-sla-monitor/status-page-and-sla-incident-monitor",
      registryName: "io.github.thienphucnt/status-page-sla-monitor",
      mcpCallUsd: 0.002,
      batchUnitUsd: 0.012,
      batchUnitLabel: "1 status check + 1 diff",
      batchDurationSec: 1.5,
      mcpDurationSec: 1.0,
      peakRssMb: 126.71,
      tools: [
        "check_status_page",
        "diff_status_snapshot",
        "summarize_vendor_sla",
      ],
      rssMb: "123.56 MB",
      sampleTool: "summarize_vendor_sla",
      sampleJson: {
        vendor: "ExampleCloud",
        overallStatus: "minor_outage",
        componentsDegraded: 1,
        recentIncidents: [
          {
            title: "Elevated API 502 rate in us-east",
            impact: "minor",
            status: "resolved",
            durationMinutes: 18,
          },
        ],
        slaMetrics: {
          incidentCount: 1,
          mttrMinutes: 18,
          maxDurationMinutes: 18,
        },
      },
      sampleInput: {
        statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      },
      templateLabel: "SLA Calculator + n8n",
      templateHref: "./tools.html",
    },
    {
      slug: "regulatory-feed-structurer",
      name: "Regulatory Feed Structurer (SEC & Federal Register)",
      shortLabel: "Regulatory Feed",
      description:
        "Normalizes public Federal Register API documents and SEC EDGAR submissions into structured compliance alerts with compliant User-Agent pacing.",
      mcpEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
      storeUrl: "https://apify.com/thienphucnt/regulatory-feed-structurer",
      demoTaskUrl:
        "https://apify.com/thienphucnt/regulatory-feed-structurer/examples/demo-federal-register-sec-edgar",
      glamaUrl:
        "https://glama.ai/mcp/connectors/actor.apify.thienphucnt--regulatory-feed-structurer/regulatory-feed-structurer-federal-register-and-sec-edgar",
      registryName: "io.github.thienphucnt/regulatory-feed-structurer",
      mcpCallUsd: 0.002,
      batchUnitUsd: 0.015,
      batchUnitLabel: "1 feed fetch + 1 alert diff",
      batchDurationSec: 1.8,
      mcpDurationSec: 1.0,
      peakRssMb: 126.94,
      tools: [
        "fetch_federal_register",
        "fetch_sec_submissions",
        "diff_regulatory_alerts",
      ],
      rssMb: "128.20 MB",
      sampleTool: "fetch_federal_register",
      sampleJson: {
        source: "federal_register",
        agency: "SEC",
        totalMatched: 3,
        alerts: [
          {
            documentNumber: "2026-14820",
            type: "Proposed Rule",
            title: "Cybersecurity Risk Management Disclosures",
            publishedAt: "2026-12-18",
            htmlUrl: "https://www.federalregister.gov/d/2026-14820",
          },
        ],
      },
      sampleInput: {
        source: "federal_register",
        agency: "SEC",
        limit: 5,
      },
      templateLabel: "n8n SEC EDGAR Digest",
      templateHref:
        "https://github.com/thienphucnt/apify-mcp-utilities/blob/main/n8n/sec-edgar-compliance-digest.json",
    },
  ];

  const CLIENTS = [
    { id: "cursor", label: "Cursor", filename: ".cursor/mcp.json" },
    { id: "claude-desktop", label: "Claude Desktop", filename: "claude_desktop_config.json" },
    { id: "windsurf", label: "Windsurf", filename: "~/.codeium/windsurf/mcp_config.json" },
    { id: "vscode", label: "VS Code", filename: ".vscode/mcp.json" },
    { id: "claude-code", label: "Claude Code", filename: "Terminal commands" },
    { id: "cline", label: "Cline", filename: "cline_mcp_settings.json" },
  ];

  let activeClient = "cursor";
  let activeSampleSlug = ACTORS[0].slug;
  const selectedSlugs = new Set(ACTORS.map((a) => a.slug));

  function formatUsd(amount) {
    return "$" + amount.toFixed(2);
  }

  function buildCursorDeepLink(actor) {
    const configObj = {
      url: actor.mcpEndpoint,
      headers: {
        Authorization: "Bearer <APIFY_TOKEN>",
      },
    };
    const b64 =
      typeof btoa === "function"
        ? btoa(JSON.stringify(configObj))
        : "";
    return (
      "cursor://anysphere.cursor-deeplink/mcp/install?name=" +
      encodeURIComponent(actor.slug) +
      "&config=" +
      encodeURIComponent(b64)
    );
  }

  function buildVsCodeDeepLink(actor) {
    const configObj = {
      name: actor.slug,
      type: "http",
      url: actor.mcpEndpoint,
      headers: {
        Authorization: "Bearer <APIFY_TOKEN>",
      },
    };
    return "vscode:mcp/install?" + encodeURIComponent(JSON.stringify(configObj));
  }

  function renderActors() {
    const grid = document.getElementById("actor-grid");
    if (!grid) return;

    grid.innerHTML = ACTORS.map((actor) => {
      const toolsHtml = actor.tools
        .map((tool) => `<span class="tool-chip">${tool}</span>`)
        .join("");
      const cursorHref = buildCursorDeepLink(actor);
      const vscodeHref = buildVsCodeDeepLink(actor);

      return `
        <article class="actor-card" id="install-${actor.slug}">
          <div class="actor-top">
            <h3>${actor.name}</h3>
            <span class="price-pill">$${actor.mcpCallUsd.toFixed(3)}/call</span>
          </div>
          <p class="actor-desc">${actor.description}</p>
          <div class="tool-list">${toolsHtml}</div>
          <p class="actor-meta">
            Registry: <code>${actor.registryName}</code> | RSS: ${actor.rssMb} | Guard: 10/min, 50/session
          </p>
          <div class="actor-links" style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            <a class="btn btn-primary" style="padding:0.4rem 0.7rem;font-size:0.8rem;" href="${cursorHref}">Install in Cursor</a>
            <a class="btn btn-secondary" style="padding:0.4rem 0.7rem;font-size:0.8rem;" href="${vscodeHref}">Install in VS Code</a>
          </div>
          <div class="actor-links">
            <a href="${actor.storeUrl}" target="_blank" rel="noopener noreferrer">Store Page</a>
            <a href="${actor.demoTaskUrl}" target="_blank" rel="noopener noreferrer">Demo Task</a>
            <a href="${actor.glamaUrl}" target="_blank" rel="noopener noreferrer">Glama</a>
          </div>
        </article>
      `;
    }).join("");
  }

  function initCalculator() {
    const actorSelect = document.getElementById("calc-actor");
    const callsInput = document.getElementById("calc-calls");
    const callsLabel = document.getElementById("calc-calls-label");
    const saasInput = document.getElementById("calc-saas");
    const ppeTotalEl = document.getElementById("calc-ppe-total");
    const ppeUnitEl = document.getElementById("calc-ppe-unit");
    const saasTotalEl = document.getElementById("calc-saas-total");
    const savingsEl = document.getElementById("calc-savings");
    const savingsPctEl = document.getElementById("calc-savings-pct");
    const curlEl = document.getElementById("calc-curl");

    if (!actorSelect || !callsInput || !saasInput) return;

    actorSelect.innerHTML = ACTORS.map(
      (a) => `<option value="${a.slug}">${a.name} ($${a.mcpCallUsd.toFixed(3)}/call)</option>`
    ).join("");

    function update() {
      const actor = ACTORS.find((a) => a.slug === actorSelect.value) || ACTORS[0];
      const calls = Math.max(0, Number(callsInput.value) || 0);
      const saasBaseline = Math.max(0, Number(saasInput.value) || 0);
      const ppeTotal = calls * actor.mcpCallUsd;
      const savings = Math.max(0, saasBaseline - ppeTotal);
      const savingsPct = saasBaseline > 0 ? (savings / saasBaseline) * 100 : 0;

      callsLabel.textContent = String(calls);
      ppeTotalEl.textContent = formatUsd(ppeTotal);
      ppeUnitEl.textContent = `$${actor.mcpCallUsd.toFixed(3)} per MCP tool call`;
      saasTotalEl.textContent = formatUsd(saasBaseline);
      savingsEl.textContent = formatUsd(savings);
      savingsPctEl.textContent =
        saasBaseline > 0 ? `${savingsPct.toFixed(1)}% lower monthly cost` : "Set a SaaS baseline above $0";

      curlEl.textContent =
        `curl -sS -X POST "${actor.mcpEndpoint}" \\\n` +
        `  -H "Authorization: Bearer <APIFY_TOKEN>" \\\n` +
        `  -H "Content-Type: application/json" \\\n` +
        `  -H "Accept: application/json, text/event-stream" \\\n` +
        `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`;
    }

    actorSelect.addEventListener("change", update);
    callsInput.addEventListener("input", update);
    saasInput.addEventListener("input", update);
    update();
  }

  function initCostEstimator() {
    const root = document.getElementById("cost-estimator");
    const actorSelect = document.getElementById("ce-actor");
    const modeSelect = document.getElementById("ce-mode");
    const runsInput = document.getElementById("ce-runs");
    const runsLabel = document.getElementById("ce-runs-label");
    const memorySelect = document.getElementById("ce-memory");
    const ppeCostEl = document.getElementById("ce-ppe-cost");
    const ppeDetailEl = document.getElementById("ce-ppe-detail");
    const computeCostEl = document.getElementById("ce-compute-cost");
    const computeDetailEl = document.getElementById("ce-compute-detail");
    const totalCostEl = document.getElementById("ce-total-cost");
    const rssHeadroomEl = document.getElementById("ce-rss-headroom");
    const savingsNoteEl = document.getElementById("ce-savings-note");

    if (!root || !actorSelect || !modeSelect || !runsInput || !memorySelect) return;

    const CU_RATE_USD_PER_HR = 0.4;

    actorSelect.innerHTML = ACTORS.map(
      (a) => `<option value="${a.slug}">${a.name} (Peak RSS ${a.peakRssMb.toFixed(2)} MB)</option>`
    ).join("");

    function update() {
      const actor = ACTORS.find((a) => a.slug === actorSelect.value) || ACTORS[0];
      const mode = modeSelect.value === "mcp" ? "mcp" : "batch";
      const runs = Math.max(0, Number(runsInput.value) || 0);
      const memoryMb = Math.max(256, Number(memorySelect.value) || 256);
      const cu = memoryMb / 1024;

      const unitUsd = mode === "mcp" ? actor.mcpCallUsd : actor.batchUnitUsd;
      const unitLabel = mode === "mcp" ? "1 MCP tool call" : actor.batchUnitLabel;
      const durationSec = mode === "mcp" ? actor.mcpDurationSec : actor.batchDurationSec;

      const ppeTotal = runs * unitUsd;
      const computePerRun = cu * CU_RATE_USD_PER_HR * (durationSec / 3600);
      const computeTotal = runs * computePerRun;
      const total = ppeTotal + computeTotal;

      const computeAt256 = runs * (0.25 * CU_RATE_USD_PER_HR * (durationSec / 3600));
      const computeAt1024 = runs * (1.0 * CU_RATE_USD_PER_HR * (durationSec / 3600));
      const headroomMb = memoryMb - actor.peakRssMb;

      runsLabel.textContent = String(runs);
      ppeCostEl.textContent = formatUsd(ppeTotal);
      ppeDetailEl.textContent = `$${unitUsd.toFixed(4)} per unit (${unitLabel})`;
      computeCostEl.textContent = "$" + computeTotal.toFixed(4);
      computeDetailEl.textContent = `${cu.toFixed(2)} CU x ${durationSec.toFixed(1)}s/run x $0.40/CU-hr`;
      totalCostEl.textContent = formatUsd(total);
      rssHeadroomEl.textContent =
        `Measured Peak RSS: ${actor.peakRssMb.toFixed(2)} MB (${headroomMb.toFixed(2)} MB headroom at ${memoryMb} MB)`;

      if (memoryMb === 256) {
        savingsNoteEl.textContent =
          `At 256 MB, monthly compute is $${computeAt256.toFixed(4)} vs $${computeAt1024.toFixed(4)} at 1024 MB default (4x lower compute cost).`;
      } else {
        savingsNoteEl.textContent =
          `Tip: Switching to 256 MB reduces monthly compute from $${computeTotal.toFixed(4)} to $${computeAt256.toFixed(4)} while keeping ${ (256 - actor.peakRssMb).toFixed(2) } MB RSS headroom.`;
      }
    }

    root.addEventListener("click", (event) => {
      const btn = event.target.closest(".ce-preset");
      if (!btn) return;
      runsInput.value = btn.getAttribute("data-runs") || "100";
      update();
    });

    actorSelect.addEventListener("change", update);
    modeSelect.addEventListener("change", update);
    runsInput.addEventListener("input", update);
    memorySelect.addEventListener("change", update);
    update();
  }

  function buildConfigText(clientId, actors) {
    if (actors.length === 0) {
      return "// Select at least one utility above to generate a config.";
    }

    if (clientId === "claude-code") {
      return actors
        .map(
          (a) =>
            `claude mcp add --transport http ${a.slug} "${a.mcpEndpoint}" \\\n` +
            `  --header "Authorization: Bearer <APIFY_TOKEN>"`
        )
        .join("\n\n");
    }

    if (clientId === "vscode") {
      const servers = {};
      for (const a of actors) {
        servers[a.slug] = {
          type: "http",
          url: a.mcpEndpoint,
          headers: {
            Authorization: "Bearer <APIFY_TOKEN>",
          },
        };
      }
      return JSON.stringify({ servers }, null, 2);
    }

    if (clientId === "windsurf") {
      const mcpServers = {};
      for (const a of actors) {
        mcpServers[a.slug] = {
          serverUrl: a.mcpEndpoint,
          headers: {
            Authorization: "Bearer <APIFY_TOKEN>",
          },
        };
      }
      return JSON.stringify({ mcpServers }, null, 2);
    }

    const mcpServers = {};
    for (const a of actors) {
      mcpServers[a.slug] = {
        url: a.mcpEndpoint,
        headers: {
          Authorization: "Bearer <APIFY_TOKEN>",
        },
      };
    }
    return JSON.stringify({ mcpServers }, null, 2);
  }

  function initConfigGenerator() {
    const tabsEl = document.getElementById("client-tabs");
    const checksEl = document.getElementById("actor-checks");
    const filenameEl = document.getElementById("config-filename");
    const outputEl = document.getElementById("config-output");

    if (!tabsEl || !checksEl || !filenameEl || !outputEl) return;

    function renderOutput() {
      const client = CLIENTS.find((c) => c.id === activeClient) || CLIENTS[0];
      const activeActors = ACTORS.filter((a) => selectedSlugs.has(a.slug));
      filenameEl.textContent = client.filename;
      outputEl.textContent = buildConfigText(client.id, activeActors);
    }

    tabsEl.innerHTML = CLIENTS.map(
      (c) =>
        `<button type="button" class="tab-btn ${c.id === activeClient ? "active" : ""}" data-client="${c.id}">${c.label}</button>`
    ).join("");

    tabsEl.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-client]");
      if (!btn) return;
      activeClient = btn.getAttribute("data-client");
      for (const el of tabsEl.querySelectorAll(".tab-btn")) {
        el.classList.toggle("active", el.getAttribute("data-client") === activeClient);
      }
      renderOutput();
    });

    checksEl.innerHTML = ACTORS.map(
      (a) =>
        `<label class="check-item"><input type="checkbox" value="${a.slug}" checked> ${a.shortLabel}</label>`
    ).join("");

    checksEl.addEventListener("change", (event) => {
      const input = event.target;
      if (!input || input.type !== "checkbox") return;
      if (input.checked) {
        selectedSlugs.add(input.value);
      } else {
        selectedSlugs.delete(input.value);
      }
      renderOutput();
    });

    renderOutput();
  }

  function initSamplePreviews() {
    const tabsEl = document.getElementById("sample-tabs");
    const metaEl = document.getElementById("sample-meta");
    const outputEl = document.getElementById("sample-output");

    if (!tabsEl || !metaEl || !outputEl) return;

    function renderSample() {
      const actor = ACTORS.find((a) => a.slug === activeSampleSlug) || ACTORS[0];
      metaEl.textContent = `${actor.slug} | ${actor.sampleTool}`;
      outputEl.textContent = JSON.stringify(actor.sampleJson, null, 2);
    }

    tabsEl.innerHTML = ACTORS.map(
      (a) =>
        `<button type="button" class="tab-btn ${a.slug === activeSampleSlug ? "active" : ""}" data-sample-slug="${a.slug}">${a.shortLabel}</button>`
    ).join("");

    tabsEl.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-sample-slug]");
      if (!btn) return;
      activeSampleSlug = btn.getAttribute("data-sample-slug");
      for (const el of tabsEl.querySelectorAll(".tab-btn")) {
        el.classList.toggle("active", el.getAttribute("data-sample-slug") === activeSampleSlug);
      }
      renderSample();
    });

    renderSample();
  }

  function initCopyButtons() {
    document.addEventListener("click", async (event) => {
      const btn = event.target.closest("[data-copy-target]");
      if (!btn) return;
      const targetId = btn.getAttribute("data-copy-target");
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(targetEl.textContent || "");
        btn.textContent = "Copied";
      } catch (_err) {
        btn.textContent = "Select & Copy";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1400);
    });
  }

  function initConsoleLauncher() {
    const actorSelect = document.getElementById("launcher-actor");
    const metaEl = document.getElementById("launcher-meta");
    const consoleBtn = document.getElementById("launcher-console-btn");
    const demoBtn = document.getElementById("launcher-demo-btn");
    const templateBtn = document.getElementById("launcher-template-btn");
    const curlEl = document.getElementById("launcher-curl");

    if (!actorSelect || !metaEl || !consoleBtn || !demoBtn || !templateBtn || !curlEl) return;

    actorSelect.innerHTML = ACTORS.map(
      (a) => `<option value="${a.slug}">${a.name} (RSS ${a.rssMb})</option>`
    ).join("");

    function update() {
      const actor = ACTORS.find((a) => a.slug === actorSelect.value) || ACTORS[0];
      const consoleUrl = `https://console.apify.com/actors/thienphucnt~${actor.slug}?memory=256`;
      const isExternalTemplate = actor.templateHref && actor.templateHref.startsWith("http");

      metaEl.textContent =
        `Measured RSS: ${actor.rssMb} (${(256 - actor.peakRssMb).toFixed(1)} MB headroom at 256 MB). ` +
        `Batch: $${actor.batchUnitUsd.toFixed(3)} (${actor.batchUnitLabel}) | MCP: $${actor.mcpCallUsd.toFixed(3)}/call.`;

      consoleBtn.href = consoleUrl;
      demoBtn.href = actor.demoTaskUrl;
      templateBtn.href = actor.templateHref || "./quickstart.html";
      templateBtn.textContent = actor.templateLabel || "Open Template";
      if (isExternalTemplate) {
        templateBtn.target = "_blank";
        templateBtn.rel = "noopener noreferrer";
      } else {
        templateBtn.removeAttribute("target");
        templateBtn.removeAttribute("rel");
      }

      const payloadJson = JSON.stringify(actor.sampleInput || {});
      curlEl.textContent =
        `curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~${actor.slug}/runs?memory=256&waitForFinish=60" \\\n` +
        `  -H "Authorization: Bearer <APIFY_TOKEN>" \\\n` +
        `  -H "Content-Type: application/json" \\\n` +
        `  -d '${payloadJson}'`;
    }

    actorSelect.addEventListener("change", update);
    update();
  }

  const TEMPLATES = [
    {
      id: "openapi-breaking-change-alert",
      title: "OpenAPI Breaking-Change Slack Alert",
      platform: "n8n",
      actor: "openapi-docs-diff-mcp",
      channel: "Slack",
      path: "n8n/openapi-breaking-change-alert.json",
      summary: "Polls OpenAPI diff output and posts Slack Block Kit alerts when breaking endpoint or schema changes appear.",
    },
    {
      id: "openapi-breaking-change-discord-alert",
      title: "OpenAPI Breaking-Change Discord Alert",
      platform: "n8n",
      actor: "openapi-docs-diff-mcp",
      channel: "Discord",
      path: "n8n/openapi-breaking-change-discord-alert.json",
      summary: "Sends Discord webhook embeds listing breaking API changes detected by openapi-docs-diff-mcp.",
    },
    {
      id: "regulatory-feed-slack-alert",
      title: "Regulatory Feed Slack Alert",
      platform: "n8n",
      actor: "regulatory-feed-structurer",
      channel: "Slack",
      path: "n8n/regulatory-feed-slack-alert.json",
      summary: "Posts Federal Register and SEC EDGAR rule updates to Slack via Block Kit when new filings or notices arrive.",
    },
    {
      id: "saas-pricing-discord-alert",
      title: "SaaS Pricing Discord Alert",
      platform: "n8n",
      actor: "saas-pricing-changelog-monitor",
      channel: "Discord",
      path: "n8n/saas-pricing-discord-alert.json",
      summary: "Detects competitor pricing tier or changelog changes and posts a Discord embed summary.",
    },
    {
      id: "saas-pricing-slack-alert",
      title: "SaaS Pricing Slack Alert",
      platform: "n8n",
      actor: "saas-pricing-changelog-monitor",
      channel: "Slack",
      path: "n8n/saas-pricing-slack-alert.json",
      summary: "Monitors public SaaS pricing pages and sends Slack alerts on plan additions, removals, or price shifts.",
    },
    {
      id: "sec-edgar-async-webhook-digest",
      title: "SEC EDGAR Async Webhook Digest",
      platform: "n8n",
      actor: "regulatory-feed-structurer",
      channel: "Webhook",
      path: "n8n/sec-edgar-async-webhook-digest.json",
      summary: "Triggers an async Apify run with webhook secret verification and forwards normalized SEC EDGAR filings.",
    },
    {
      id: "sec-edgar-compliance-digest",
      title: "SEC EDGAR Compliance Slack Digest",
      platform: "n8n",
      actor: "regulatory-feed-structurer",
      channel: "Slack",
      path: "n8n/sec-edgar-compliance-digest.json",
      summary: "Scheduled compliance digest summarizing new SEC EDGAR submissions into a Slack channel.",
    },
    {
      id: "shopify-catalog-discord-alert",
      title: "Shopify Catalog Discord Alert",
      platform: "n8n",
      actor: "shopify-catalog-techstack-mcp",
      channel: "Discord",
      path: "n8n/shopify-catalog-discord-alert.json",
      summary: "Tracks public Shopify storefront catalog changes and sends Discord embeds on new or discounted products.",
    },
    {
      id: "shopify-catalog-price-drop-alert",
      title: "Shopify Catalog Price-Drop Slack Alert",
      platform: "n8n",
      actor: "shopify-catalog-techstack-mcp",
      channel: "Slack",
      path: "n8n/shopify-catalog-price-drop-alert.json",
      summary: "Watches competitor Shopify /products.json feeds and alerts Slack when product prices drop.",
    },
    {
      id: "status-page-sla-discord-alert",
      title: "Status Page SLA Discord Alert",
      platform: "n8n",
      actor: "status-page-sla-monitor",
      channel: "Discord",
      path: "n8n/status-page-sla-discord-alert.json",
      summary: "Posts Discord embeds with indicator, active incidents, and changed fields from vendor status pages.",
    },
    {
      id: "status-page-sla-incident-alert",
      title: "Status Page SLA Incident Slack Alert",
      platform: "n8n",
      actor: "status-page-sla-monitor",
      channel: "Slack",
      path: "n8n/status-page-sla-incident-alert.json",
      summary: "Polls Statuspage.io, Instatus, or RSS feeds and alerts Slack when vendor incidents open or escalate.",
    },
    {
      id: "status-page-teams-alert",
      title: "Status Page MS Teams Alert",
      platform: "n8n",
      actor: "status-page-sla-monitor",
      channel: "MS Teams",
      path: "n8n/status-page-teams-alert.json",
      summary: "Sends Microsoft Teams Adaptive Card notifications on vendor status page degradations.",
    },
    {
      id: "openapi-breaking-change-check",
      title: "OpenAPI Breaking-Change CI Gate",
      platform: "github-actions",
      actor: "openapi-docs-diff-mcp",
      channel: "GitHub Step Summary",
      path: "github-actions/openapi-breaking-change-check.yml",
      summary: "Fails PR checks on breaking OpenAPI 2.0/3.0/3.1 changes and writes a diff table to $GITHUB_STEP_SUMMARY.",
    },
    {
      id: "openapi-matrix-diff-check",
      title: "OpenAPI Multi-Spec Matrix Diff",
      platform: "github-actions",
      actor: "openapi-docs-diff-mcp",
      channel: "GitHub Step Summary",
      path: "github-actions/openapi-matrix-diff-check.yml",
      summary: "Runs parallel matrix diff checks across multiple OpenAPI specs in one repository.",
    },
    {
      id: "openapi-pr-comment-diff",
      title: "OpenAPI PR Comment Diff",
      platform: "github-actions",
      actor: "openapi-docs-diff-mcp",
      channel: "GitHub PR Comment",
      path: "github-actions/openapi-pr-comment-diff.yml",
      summary: "Posts a sticky Markdown breaking-change summary directly on pull requests.",
    },
    {
      id: "openapi-release-notes",
      title: "OpenAPI Release Notes Generator",
      platform: "github-actions",
      actor: "openapi-docs-diff-mcp",
      channel: "GitHub Release",
      path: "github-actions/openapi-release-notes.yml",
      summary: "Generates Markdown API release notes from OpenAPI diffs into $GITHUB_STEP_SUMMARY and release bodies.",
    },
    {
      id: "regulatory-feed-weekly-digest",
      title: "Regulatory Feed Weekly Digest Action",
      platform: "github-actions",
      actor: "regulatory-feed-structurer",
      channel: "GitHub Step Summary",
      path: "github-actions/regulatory-feed-weekly-digest.yml",
      summary: "Weekly scheduled GitHub Action summarizing Federal Register and SEC EDGAR updates.",
    },
    {
      id: "saas-pricing-issue-digest",
      title: "SaaS Pricing GitHub Issue Digest",
      platform: "github-actions",
      actor: "saas-pricing-changelog-monitor",
      channel: "GitHub Issue",
      path: "github-actions/saas-pricing-issue-digest.yml",
      summary: "Opens or updates a GitHub Issue whenever tracked competitor SaaS pricing tiers change.",
    },
    {
      id: "saas-pricing-weekly-digest",
      title: "SaaS Pricing Weekly Digest Action",
      platform: "github-actions",
      actor: "saas-pricing-changelog-monitor",
      channel: "GitHub Step Summary",
      path: "github-actions/saas-pricing-weekly-digest.yml",
      summary: "Scheduled workflow writing weekly competitor pricing and changelog diffs to $GITHUB_STEP_SUMMARY.",
    },
    {
      id: "shopify-catalog-weekly-digest",
      title: "Shopify Catalog Weekly Digest Action",
      platform: "github-actions",
      actor: "shopify-catalog-techstack-mcp",
      channel: "GitHub Step Summary",
      path: "github-actions/shopify-catalog-weekly-digest.yml",
      summary: "Weekly Shopify catalog summary and top discounted products written to $GITHUB_STEP_SUMMARY.",
    },
    {
      id: "status-page-sla-weekly-digest",
      title: "Status Page SLA Weekly Digest Action",
      platform: "github-actions",
      actor: "status-page-sla-monitor",
      channel: "GitHub Step Summary",
      path: "github-actions/status-page-sla-weekly-digest.yml",
      summary: "Weekly vendor SLA and incident count rollup written to $GITHUB_STEP_SUMMARY.",
    },
  ];

  function initTemplateFinder() {
    const platformTabsEl = document.getElementById("tf-platform-tabs");
    const actorSelectEl = document.getElementById("tf-actor");
    const channelSelectEl = document.getElementById("tf-channel");
    const countEl = document.getElementById("tf-count");
    const gridEl = document.getElementById("tf-grid");

    if (!platformTabsEl || !actorSelectEl || !channelSelectEl || !countEl || !gridEl) return;

    let activePlatform = "all";

    for (const a of ACTORS) {
      const opt = document.createElement("option");
      opt.value = a.slug;
      opt.textContent = a.shortLabel + " (" + a.slug + ")";
      actorSelectEl.appendChild(opt);
    }

    const channels = Array.from(new Set(TEMPLATES.map((t) => t.channel))).sort();
    for (const ch of channels) {
      const opt = document.createElement("option");
      opt.value = ch;
      opt.textContent = ch;
      channelSelectEl.appendChild(opt);
    }

    function renderTemplates() {
      const actorFilter = actorSelectEl.value;
      const channelFilter = channelSelectEl.value;

      const filtered = TEMPLATES.filter((t) => {
        if (activePlatform !== "all" && t.platform !== activePlatform) return false;
        if (actorFilter !== "all" && t.actor !== actorFilter) return false;
        if (channelFilter !== "all" && t.channel !== channelFilter) return false;
        return true;
      });

      countEl.textContent = `Showing ${filtered.length} of ${TEMPLATES.length} templates`;

      if (filtered.length === 0) {
        gridEl.innerHTML =
          '<p class="calc-note">No templates match this filter combination. Reset one of the filters above.</p>';
        return;
      }

      gridEl.innerHTML = filtered
        .map((t) => {
          const rawUrl = `https://raw.githubusercontent.com/thienphucnt/apify-mcp-utilities/main/${t.path}`;
          const blobUrl = `https://github.com/thienphucnt/apify-mcp-utilities/blob/main/${t.path}`;
          const consoleUrl = `https://console.apify.com/actors/thienphucnt~${t.actor}?memory=256`;
          const platformLabel = t.platform === "n8n" ? "n8n" : "GitHub Actions";

          return `
            <article class="actor-card">
              <div class="actor-top">
                <h3>${t.title}</h3>
                <span class="price-pill">${platformLabel} | ${t.channel}</span>
              </div>
              <p class="actor-desc">${t.summary}</p>
              <div class="tool-list">
                <span class="tool-chip">${t.actor}</span>
                <span class="tool-chip">memory=256</span>
              </div>
              <div class="actor-links">
                <button type="button" class="btn-copy tf-copy-raw" data-raw-url="${rawUrl}">Copy Raw URL</button>
                <a href="${blobUrl}" target="_blank" rel="noopener noreferrer">View Source</a>
                <a href="${consoleUrl}" target="_blank" rel="noopener noreferrer">Run on Apify (256 MB)</a>
              </div>
            </article>
          `;
        })
        .join("");
    }

    platformTabsEl.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-tf-platform]");
      if (!btn) return;
      activePlatform = btn.getAttribute("data-tf-platform") || "all";
      for (const el of platformTabsEl.querySelectorAll(".tab-btn")) {
        el.classList.toggle("active", el.getAttribute("data-tf-platform") === activePlatform);
      }
      renderTemplates();
    });

    actorSelectEl.addEventListener("change", renderTemplates);
    channelSelectEl.addEventListener("change", renderTemplates);

    gridEl.addEventListener("click", async (event) => {
      const btn = event.target.closest(".tf-copy-raw");
      if (!btn) return;
      const url = btn.getAttribute("data-raw-url") || "";
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = "Copied";
      } catch (_err) {
        btn.textContent = "Select & Copy";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1400);
    });

    renderTemplates();
  }

  if (typeof document !== "undefined") {
    renderActors();
    initConsoleLauncher();
    initSamplePreviews();
    initCalculator();
    initCostEstimator();
    initConfigGenerator();
    initCopyButtons();
    initTemplateFinder();
  }
})();
