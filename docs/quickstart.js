(function () {
  "use strict";

  const ACTORS = [
    {
      slug: "shopify-catalog-techstack-mcp",
      name: "Shopify Catalog & Tech-Stack MCP",
      mcpEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
      healthEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/health",
      storeInputUrl: "https://apify.com/thienphucnt/shopify-catalog-techstack-mcp/input",
      demoTaskUrl:
        "https://apify.com/thienphucnt/shopify-catalog-techstack-mcp/examples/demo-allbirds-shopify-catalog",
      defaultTarget: "https://allbirds.com",
      defaultLimit: 10,
      presetPayload: {
        storeUrls: ["https://allbirds.com"],
        maxProductsPerStore: 10,
        includeTechStack: true,
        includeCollections: true,
        requestDelayMs: 250,
      },
      buildInput: function (target, limit) {
        return {
          storeUrls: [target || "https://allbirds.com"],
          maxProductsPerStore: Number(limit) || 10,
          includeTechStack: true,
          includeCollections: true,
        };
      },
      tools: [
        {
          name: "get_shopify_catalog",
          args: { storeUrl: "https://allbirds.com", maxProducts: 10 },
        },
        {
          name: "detect_shopify_stack",
          args: { storeUrl: "https://allbirds.com" },
        },
        {
          name: "compare_shopify_catalog_summary",
          args: { storeUrls: ["https://allbirds.com", "https://gymshark.com"] },
        },
      ],
      sampleOutput: {
        recordType: "product",
        storeDomain: "allbirds.com",
        handle: "merino-runner",
        title: "Men's Wool Runners",
        vendor: "Allbirds",
        productType: "Shoes",
        currency: "USD",
        variantsCount: 2,
        minPrice: 98,
        maxPrice: 110,
        compareAtMaxPrice: 120,
        discountPercent: 18.33,
        inStock: true,
        url: "https://allbirds.com/products/merino-runner",
      },
      outputFields: [
        { field: "recordType", type: "string", description: "Either 'product' or 'store-summary' (includes themeName and detectedApps)." },
        { field: "storeDomain", type: "string", description: "Normalized public Shopify storefront hostname." },
        { field: "minPrice / maxPrice", type: "number", description: "Lowest and highest variant prices in store currency." },
        { field: "discountPercent", type: "number", description: "Computed percentage discount from compareAtMaxPrice." },
        { field: "inStock", type: "boolean", description: "True if at least one public variant is available." },
      ],
      ppeEvents: [
        { event: "store-scanned", priceUsd: "$0.0050", description: "Scan a public Shopify store metadata, collections summary, and tech stack." },
        { event: "product-extracted", priceUsd: "$0.0005", description: "Extract and normalize one public product record with pricing analytics." },
        { event: "mcp-tool-call", priceUsd: "$0.0020", description: "Execute a Standby Streamable HTTP MCP tool call." },
      ],
    },
    {
      slug: "saas-pricing-changelog-monitor",
      name: "B2B SaaS Pricing & Changelog Monitor",
      mcpEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
      healthEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/health",
      storeInputUrl: "https://apify.com/thienphucnt/saas-pricing-changelog-monitor/input",
      demoTaskUrl:
        "https://apify.com/thienphucnt/saas-pricing-changelog-monitor/examples/demo-linear-pricing-changelog",
      defaultTarget: "https://linear.app/pricing",
      defaultLimit: 20,
      presetPayload: {
        targets: [
          {
            domain: "linear.app",
            pricingUrl: "https://linear.app/pricing",
            changelogUrl: "https://linear.app/changelog",
          },
        ],
        snapshotStoreKey: "saas-pricing-changelog-snapshots",
        computeDiff: true,
        maxEntriesPerChangelog: 10,
        requestDelayMs: 300,
        requestTimeoutMs: 15000,
      },
      buildInput: function (target, limit) {
        const cleanUrl = target || "https://linear.app/pricing";
        let domain = "linear.app";
        try {
          domain = new URL(cleanUrl).hostname;
        } catch (_err) {
          domain = "linear.app";
        }
        return {
          targets: [
            {
              domain: domain,
              pricingUrl: cleanUrl,
              changelogUrl: "https://" + domain + "/changelog",
            },
          ],
          computeDiff: true,
          maxEntriesPerChangelog: Number(limit) || 20,
        };
      },
      tools: [
        {
          name: "extract_saas_pricing",
          args: { pricingUrl: "https://linear.app/pricing" },
        },
        {
          name: "extract_saas_changelog",
          args: { changelogUrl: "https://linear.app/changelog", maxEntries: 10 },
        },
        {
          name: "diff_saas_snapshot",
          args: { domain: "linear.app", pricingUrl: "https://linear.app/pricing" },
        },
      ],
      sampleOutput: {
        domain: "acmecloud.example",
        checkedAt: "2026-12-21T01:10:00.000Z",
        pricingUrl: "https://acmecloud.example/pricing",
        pricingTiers: [
          {
            planName: "Pro",
            monthlyPrice: 16,
            annualPrice: null,
            currency: "USD",
            billingUnit: "seat",
            isPopular: true,
            features: ["Unlimited workflows", "SSO and audit logs"],
          },
        ],
        changelogEntries: [
          {
            title: "Introducing Automated Pricing Alerts",
            publishedAt: "Mon, 15 Dec 2026 10:00:00 GMT",
            url: "https://acmecloud.example/changelog/pricing-alerts",
            tags: ["Feature", "API"],
          },
        ],
        diff: {
          hasChanged: true,
          baselineFound: true,
          addedTiers: ["Scale"],
          priceChanges: [{ planName: "Pro", previousValue: 16, currentValue: 20 }],
        },
      },
      outputFields: [
        { field: "domain", type: "string", description: "Target SaaS company domain." },
        { field: "pricingTiers[]", type: "array", description: "Normalized planName, monthlyPrice, annualPrice, currency, billingUnit, and features." },
        { field: "changelogEntries[]", type: "array", description: "Parsed HTML or RSS/Atom changelog entries with title, publishedAt, url, and tags." },
        { field: "diff", type: "object", description: "Semantic JSON diff against Key-Value Store baseline (addedTiers, priceChanges)." },
      ],
      ppeEvents: [
        { event: "pricing-page-checked", priceUsd: "$0.0100", description: "Extract and normalize structured pricing tiers from one public URL." },
        { event: "changelog-feed-checked", priceUsd: "$0.0050", description: "Parse and normalize a public changelog HTML page or RSS/Atom feed." },
        { event: "snapshot-diff-computed", priceUsd: "$0.0020", description: "Compute a semantic JSON diff against a stored baseline snapshot." },
        { event: "mcp-tool-call", priceUsd: "$0.0030", description: "Execute one Standby Streamable HTTP MCP tool call." },
      ],
    },
    {
      slug: "openapi-docs-diff-mcp",
      name: "OpenAPI Docs & Breaking-Change Diff MCP",
      mcpEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
      healthEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/health",
      storeInputUrl: "https://apify.com/thienphucnt/openapi-docs-diff-mcp/input",
      demoTaskUrl:
        "https://apify.com/thienphucnt/openapi-docs-diff-mcp/examples/demo-petstore-openapi-summary",
      defaultTarget: "https://petstore3.swagger.io/api/v3/openapi.json",
      defaultLimit: 20,
      presetPayload: {
        specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
        includeSchemas: true,
        maxEndpoints: 100,
        timeoutMs: 15000,
      },
      buildInput: function (target, limit) {
        return {
          specUrl: target || "https://petstore3.swagger.io/api/v3/openapi.json",
          includeSchemas: false,
          maxEndpoints: Number(limit) || 20,
        };
      },
      tools: [
        {
          name: "summarize_openapi_spec",
          args: {
            specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
            maxEndpoints: 20,
          },
        },
        {
          name: "diff_openapi_specs",
          args: {
            baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
            specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
          },
        },
        {
          name: "discover_openapi_url",
          args: { baseUrl: "https://petstore3.swagger.io" },
        },
      ],
      sampleOutput: {
        source: "https://petstore3.swagger.io/api/v3/openapi.json",
        spec: {
          specVersion: "3.0.2",
          title: "Swagger Petstore - OpenAPI 3.0",
          version: "1.0.19",
          totalEndpoints: 19,
          truncated: false,
          snapshotHash: "a1b2c3d4",
        },
        diff: {
          hasBreakingChanges: false,
          breakingCount: 0,
          nonBreakingCount: 2,
        },
        billing: {
          counts: { "spec-parsed": 1 },
          totalEvents: 1,
          totalEstimatedUsd: 0.005,
          limitReached: false,
        },
      },
      outputFields: [
        { field: "source", type: "string", description: "Public OpenAPI 2.0/3.0/3.1 JSON or YAML URL." },
        { field: "spec", type: "object", description: "Compact summary with specVersion, title, totalEndpoints, and snapshotHash." },
        { field: "diff", type: "object|null", description: "Classified breaking vs. non-breaking API changes when a baseline is supplied." },
        { field: "billing", type: "object", description: "Recorded Pay-Per-Event counts and totalEstimatedUsd." },
      ],
      ppeEvents: [
        { event: "spec-parsed", priceUsd: "$0.0050", description: "Fetch, validate, and summarize one public OpenAPI JSON or YAML spec." },
        { event: "spec-diffed", priceUsd: "$0.0100", description: "Compare two OpenAPI specs and classify breaking vs. non-breaking changes." },
        { event: "mcp-tool-call", priceUsd: "$0.0020", description: "Execute one Standby Streamable HTTP MCP tool call." },
      ],
    },
    {
      slug: "status-page-sla-monitor",
      name: "Vendor Status Page & SLA Monitor",
      mcpEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
      healthEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/health",
      storeInputUrl: "https://apify.com/thienphucnt/status-page-sla-monitor/input",
      demoTaskUrl:
        "https://apify.com/thienphucnt/status-page-sla-monitor/examples/demo-github-status-sla-monitor",
      defaultTarget: "https://www.githubstatus.com/api/v2/summary.json",
      defaultLimit: 20,
      presetPayload: {
        statusUrls: ["https://www.githubstatus.com/api/v2/summary.json"],
        snapshotStoreKey: "STATUS_SNAPSHOTS",
        includeResolved: false,
        maxIncidents: 10,
        computeDiff: true,
        requestTimeoutMs: 15000,
        requestDelayMs: 250,
      },
      buildInput: function (target, limit) {
        return {
          statusUrls: [target || "https://www.githubstatus.com/api/v2/summary.json"],
          includeResolved: false,
          maxIncidents: Number(limit) || 20,
          computeDiff: true,
        };
      },
      tools: [
        {
          name: "check_status_page",
          args: { statusUrl: "https://www.githubstatus.com/api/v2/summary.json" },
        },
        {
          name: "diff_status_snapshot",
          args: { statusUrl: "https://www.githubstatus.com/api/v2/summary.json" },
        },
        {
          name: "list_status_incidents",
          args: {
            statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
            includeResolved: false,
          },
        },
      ],
      sampleOutput: {
        vendor: "GitHub",
        statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
        overallStatus: "operational",
        componentsDegraded: 0,
        activeIncidents: [],
        diff: {
          hasChanges: false,
          newIncidents: [],
          updatedIncidents: [],
          resolvedIncidents: [],
          componentChanges: [],
        },
      },
      outputFields: [
        { field: "vendor", type: "string", description: "Vendor name parsed from Statuspage.io, Instatus, or RSS/Atom feed." },
        { field: "overallStatus", type: "string", description: "Normalized status indicator (operational, degraded, partial_outage, major_outage)." },
        { field: "componentsDegraded", type: "number", description: "Count of non-operational components." },
        { field: "activeIncidents[]", type: "array", description: "Normalized open incidents with impact, status, and timestamps." },
        { field: "diff", type: "object", description: "New, updated, and resolved incidents vs. STATUS_SNAPSHOTS baseline." },
      ],
      ppeEvents: [
        { event: "status-page-checked", priceUsd: "$0.0040", description: "Fetch and normalize one public Statuspage.io, Instatus, or RSS/Atom feed." },
        { event: "status-diff-computed", priceUsd: "$0.0080", description: "Compute incident and component diff against a stored baseline snapshot." },
        { event: "mcp-tool-call", priceUsd: "$0.0020", description: "Execute one Standby Streamable HTTP MCP tool call." },
      ],
    },
    {
      slug: "regulatory-feed-structurer",
      name: "Regulatory Feed Structurer (SEC & Federal Register)",
      mcpEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
      healthEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/health",
      storeInputUrl: "https://apify.com/thienphucnt/regulatory-feed-structurer/input",
      demoTaskUrl:
        "https://apify.com/thienphucnt/regulatory-feed-structurer/examples/demo-federal-register-sec-edgar",
      defaultTarget: "0000320193",
      defaultLimit: 5,
      presetPayload: {
        source: "auto",
        query: "artificial intelligence",
        ciks: ["0000320193"],
        forms: ["10-K", "10-Q", "8-K"],
        secUserAgent: "YourCompanyComplianceBot/1.0 (compliance@example.com)",
        maxItems: 10,
        snapshotKey: "REGULATORY_ALERT_SNAPSHOTS",
        requestTimeoutMs: 15000,
        secRequestDelayMs: 150,
      },
      buildInput: function (target, limit) {
        return {
          source: "auto",
          ciks: [target || "0000320193"],
          forms: ["10-K", "10-Q", "8-K"],
          maxItems: Number(limit) || 5,
        };
      },
      tools: [
        {
          name: "fetch_federal_register",
          args: { query: "artificial intelligence", maxItems: 5 },
        },
        {
          name: "fetch_sec_filings",
          args: { ciks: ["0000320193"], forms: ["10-K", "10-Q", "8-K"], maxItems: 5 },
        },
        {
          name: "diff_regulatory_feed",
          args: { source: "sec_edgar", ciks: ["0000320193"], maxItems: 5 },
        },
      ],
      sampleOutput: {
        source: "federal_register",
        agency: "SEC",
        alerts: [
          {
            documentNumber: "2026-14820",
            type: "Proposed Rule",
            title: "Cybersecurity Risk Management",
            publishedAt: "2026-12-18",
            url: "https://www.federalregister.gov/d/2026-14820",
          },
        ],
        diff: {
          hasChanges: true,
          newAlerts: [{ documentNumber: "2026-14820" }],
        },
      },
      outputFields: [
        { field: "source", type: "string", description: "Either 'federal_register' or 'sec_edgar'." },
        { field: "agency", type: "string", description: "Issuing agency slug or SEC entity name." },
        { field: "alerts[]", type: "array", description: "Normalized RegulatoryAlert items (documentNumber/accessionNumber, type/form, publishedAt, url)." },
        { field: "diff", type: "object", description: "Newly published alerts compared to REGULATORY_ALERT_SNAPSHOTS baseline." },
      ],
      ppeEvents: [
        { event: "feed-fetched", priceUsd: "$0.0050", description: "Fetch and normalize one Federal Register or SEC EDGAR feed." },
        { event: "alerts-diffed", priceUsd: "$0.0100", description: "Compute compliance alert diff against baseline." },
        { event: "mcp-tool-call", priceUsd: "$0.0020", description: "Execute a Standby MCP tool call." },
      ],
    },
  ];

  function getActor(slug) {
    return ACTORS.find(function (a) { return a.slug === slug; }) || ACTORS[0];
  }

  function buildCursorDeepLink(actor) {
    const configObj = {
      url: actor.mcpEndpoint,
      headers: {
        Authorization: "Bearer <APIFY_TOKEN>",
      },
    };
    const b64 = typeof btoa === "function" ? btoa(JSON.stringify(configObj)) : "";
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

  function wireCopyButtons() {
    const buttons = document.querySelectorAll(".btn-copy[data-copy-target]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-copy-target");
        const el = document.getElementById(targetId);
        if (!el || !navigator.clipboard) return;
        navigator.clipboard.writeText(el.textContent || "").then(function () {
          const orig = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(function () {
            btn.textContent = orig;
          }, 1500);
        });
      });
    });
  }

  function initRunBuilder() {
    const actorSelect = document.getElementById("qb-actor");
    const targetInput = document.getElementById("qb-target");
    const limitInput = document.getElementById("qb-limit");
    const memorySelect = document.getElementById("qb-memory");
    const storeLink = document.getElementById("qb-store-link");
    const demoLink = document.getElementById("qb-demo-link");
    const resetBtn = document.getElementById("qb-reset");
    const inputJsonEl = document.getElementById("qb-input-json");
    const curlCmdEl = document.getElementById("qb-curl-cmd");
    const shareLink = document.getElementById("qb-share-link");

    if (!actorSelect) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const paramActor = params.get("actor");
    const paramMem = params.get("memory");
    if (paramActor && ACTORS.some(function (a) { return a.slug === paramActor; })) {
      actorSelect.value = paramActor;
    }
    if (paramMem && ["256", "512", "1024"].includes(paramMem)) {
      memorySelect.value = paramMem;
    }

    function loadDefaults() {
      const actor = getActor(actorSelect.value);
      targetInput.value = actor.defaultTarget;
      limitInput.value = String(actor.defaultLimit);
    }

    function updateOutputs() {
      const actor = getActor(actorSelect.value);
      const memory = memorySelect.value || "256";
      const payload = actor.buildInput(targetInput.value.trim(), limitInput.value);
      const compactJson = JSON.stringify(payload);
      inputJsonEl.textContent = JSON.stringify(payload, null, 2);

      const endpoint =
        "https://api.apify.com/v2/acts/thienphucnt~" +
        actor.slug +
        "/run-sync-get-dataset-items?memory=" +
        memory;
      curlCmdEl.textContent =
        'curl -sS -X POST "' +
        endpoint +
        '" \\\n  -H "Authorization: Bearer $APIFY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d \'' +
        compactJson +
        "'";

      storeLink.href = actor.storeInputUrl;
      demoLink.href = actor.demoTaskUrl;
      const presetQuery = "?actor=" + encodeURIComponent(actor.slug) + "&memory=" + encodeURIComponent(memory);
      shareLink.href = "./quickstart.html" + presetQuery;
      shareLink.textContent = "quickstart.html" + presetQuery;
    }

    loadDefaults();
    updateOutputs();

    const presetBar = document.getElementById("quickstart-preset-bar");
    const presetMeta = document.getElementById("quickstart-preset-meta");
    const presetRunLink = document.getElementById("quickstart-preset-run-link");
    const presetDemoLink = document.getElementById("quickstart-preset-demo-link");
    const presetCopyCurl = document.getElementById("quickstart-preset-copy-curl");
    const presetButtons = Array.from(document.querySelectorAll("[data-quickstart-preset]"));

    function syncPresetBar(slug) {
      const actor = getActor(slug);
      presetButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-quickstart-preset") === actor.slug);
      });
      if (presetMeta) {
        const primaryEvent = actor.ppeEvents && actor.ppeEvents[0] ? actor.ppeEvents[0] : null;
        const mcpEvent = actor.ppeEvents ? actor.ppeEvents.find(function (e) { return e.event === "mcp-tool-call"; }) : null;
        const ppeSummary = primaryEvent
          ? primaryEvent.event + ": " + primaryEvent.priceUsd + (mcpEvent ? " | mcp-tool-call: " + mcpEvent.priceUsd : "")
          : "Pay-Per-Event";
        presetMeta.textContent = "";
        const s1 = document.createElement("span");
        const b1 = document.createElement("strong");
        b1.textContent = actor.name + ": ";
        s1.appendChild(b1);
        s1.appendChild(document.createTextNode("Default target " + actor.defaultTarget));
        const s2 = document.createElement("span");
        const b2 = document.createElement("strong");
        b2.textContent = "PPE: ";
        s2.appendChild(b2);
        s2.appendChild(document.createTextNode(ppeSummary + " | Container: 256 MB (0.25 CU)"));
        presetMeta.appendChild(s1);
        presetMeta.appendChild(s2);
      }
      if (presetRunLink) {
        presetRunLink.href = "https://apify.com/thienphucnt/" + actor.slug + "?memory=256";
      }
      if (presetDemoLink) {
        presetDemoLink.href = actor.demoTaskUrl;
      }
    }

    if (presetBar) {
      syncPresetBar(actorSelect.value);
      presetButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          const slug = btn.getAttribute("data-quickstart-preset");
          if (!slug) return;
          actorSelect.value = slug;
          memorySelect.value = "256";
          loadDefaults();
          updateOutputs();
          syncPresetBar(slug);
        });
      });
      if (presetCopyCurl) {
        presetCopyCurl.addEventListener("click", function () {
          if (!curlCmdEl || !navigator.clipboard) return;
          navigator.clipboard.writeText(curlCmdEl.textContent || "").then(function () {
            const orig = presetCopyCurl.textContent;
            presetCopyCurl.textContent = "Copied";
            setTimeout(function () {
              presetCopyCurl.textContent = orig;
            }, 1500);
          });
        });
      }
    }

    actorSelect.addEventListener("change", function () {
      loadDefaults();
      updateOutputs();
      syncPresetBar(actorSelect.value);
    });
    targetInput.addEventListener("input", updateOutputs);
    limitInput.addEventListener("input", updateOutputs);
    memorySelect.addEventListener("change", updateOutputs);
    resetBtn.addEventListener("click", function () {
      loadDefaults();
      memorySelect.value = "256";
      updateOutputs();
      syncPresetBar(actorSelect.value);
    });
  }

  function initMcpTester() {
    const actorSelect = document.getElementById("mcp-actor");
    const toolSelect = document.getElementById("mcp-tool");
    const endpointInput = document.getElementById("mcp-endpoint");
    const cursorLink = document.getElementById("mcp-cursor-link");
    const vscodeLink = document.getElementById("mcp-vscode-link");
    const callCurlEl = document.getElementById("mcp-call-curl");
    const healthBtn = document.getElementById("mcp-health-btn");
    const probeBtn = document.getElementById("mcp-probe-btn");
    const tokenInput = document.getElementById("mcp-token");
    const probeOut = document.getElementById("mcp-probe-output");

    if (!actorSelect) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    function populateTools() {
      const actor = getActor(actorSelect.value);
      toolSelect.innerHTML = actor.tools.map(function (t) {
        return '<option value="' + t.name + '">' + t.name + "</option>";
      }).join("");
    }

    function updateMcpView() {
      const actor = getActor(actorSelect.value);
      const tool =
        actor.tools.find(function (t) { return t.name === toolSelect.value; }) ||
        actor.tools[0];
      endpointInput.value = actor.mcpEndpoint;
      cursorLink.href = buildCursorDeepLink(actor);
      vscodeLink.href = buildVsCodeDeepLink(actor);

      const rpcBody = JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: tool.name,
          arguments: tool.args,
        },
      });
      callCurlEl.textContent =
        'curl -sS -X POST "' +
        actor.mcpEndpoint +
        '" \\\n  -H "Authorization: Bearer $APIFY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -H "Accept: application/json, text/event-stream" \\\n  -d \'' +
        rpcBody +
        "'";
    }

    populateTools();
    updateMcpView();

    actorSelect.addEventListener("change", function () {
      populateTools();
      updateMcpView();
    });
    toolSelect.addEventListener("change", updateMcpView);

    healthBtn.addEventListener("click", async function () {
      const actor = getActor(actorSelect.value);
      probeOut.textContent = "Fetching " + actor.healthEndpoint + " ...";
      try {
        const res = await fetch(actor.healthEndpoint);
        const text = await res.text();
        probeOut.textContent = "HTTP " + res.status + "\n" + text;
      } catch (err) {
        probeOut.textContent = "Fetch blocked or failed: " + String(err);
      }
    });

    probeBtn.addEventListener("click", async function () {
      const actor = getActor(actorSelect.value);
      const token = (tokenInput.value || "").trim();
      if (!token) {
        probeOut.textContent = "Enter an Apify token in memory to probe tools/list, or use Ping /health.";
        return;
      }
      probeOut.textContent = "Probing tools/list on " + actor.mcpEndpoint + " ...";
      try {
        const res = await fetch(actor.mcpEndpoint, {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
        });
        const text = await res.text();
        probeOut.textContent = "HTTP " + res.status + "\n" + text;
      } catch (err) {
        probeOut.textContent = "Fetch blocked or failed: " + String(err);
      }
    });
  }

  function generateWebhookSecret() {
    const bytes = new Uint8Array(24);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    let hex = "";
    for (let i = 0; i < bytes.length; i += 1) {
      hex += bytes[i].toString(16).padStart(2, "0");
    }
    return "whsec_" + hex;
  }

  function buildCustomizedN8nWorkflow(options) {
    const opts = options || {};
    const actor = getActor(opts.slug);
    const target = typeof opts.target === "string" && opts.target.trim() ? opts.target.trim() : actor.defaultTarget;
    const intervalHours = Math.max(1, Number(opts.intervalHours) || 24);
    const channel = ["slack", "discord", "teams", "none"].includes(opts.channel) ? opts.channel : "slack";
    const includeWebhookSecret = Boolean(opts.includeWebhookSecret);

    const payload = actor.buildInput(target, actor.defaultLimit);
    const apifyUrl =
      "https://api.apify.com/v2/acts/thienphucnt~" +
      actor.slug +
      "/run-sync-get-dataset-items?memory=256";

    const triggerName = "Scheduled Trigger";
    const apifyNodeName = "Run Apify Actor (256 MB)";
    const webhookNodeName =
      channel === "slack"
        ? "Post Alert to Slack"
        : channel === "discord"
          ? "Post Alert to Discord"
          : "Post Alert to MS Teams";

    const nodes = [
      {
        id: "sticky-overview-1",
        name: "Workflow Overview",
        type: "n8n-nodes-base.stickyNote",
        typeVersion: 1,
        position: [180, 60],
        parameters: {
          width: 480,
          height: 160,
          content:
            "## " +
            actor.name +
            "\n- Auth: `Authorization: Bearer {{ $env.APIFY_TOKEN }}`\n- Memory: pinned to `memory=256` (0.25 CU)\n- Store: https://apify.com/thienphucnt/" +
            actor.slug,
        },
      },
      {
        id: "schedule-trigger-1",
        name: triggerName,
        type: "n8n-nodes-base.scheduleTrigger",
        typeVersion: 1.2,
        position: [220, 300],
        parameters: {
          rule: {
            interval: [
              {
                field: "hours",
                hoursInterval: intervalHours,
              },
            ],
          },
        },
      },
      {
        id: "apify-run-1",
        name: apifyNodeName,
        type: "n8n-nodes-base.httpRequest",
        typeVersion: 4.2,
        position: [480, 300],
        parameters: {
          method: "POST",
          url: apifyUrl,
          sendHeaders: true,
          headerParameters: {
            parameters: [
              {
                name: "Authorization",
                value: "={{ 'Bearer ' + $env.APIFY_TOKEN }}",
              },
            ],
          },
          sendBody: true,
          specifyBody: "json",
          jsonBody: JSON.stringify(payload, null, 2),
          options: {
            timeout: 120000,
          },
        },
      },
    ];

    const connections = {};
    connections[triggerName] = {
      main: [[{ node: apifyNodeName, type: "main", index: 0 }]],
    };

    if (channel !== "none") {
      const envVar =
        channel === "slack"
          ? "$env.SLACK_WEBHOOK_URL"
          : channel === "discord"
            ? "$env.DISCORD_WEBHOOK_URL"
            : "$env.TEAMS_WEBHOOK_URL";
      const bodyExpr =
        channel === "discord"
          ? "={{ JSON.stringify({ content: '" + actor.slug + " update: ' + JSON.stringify($json).slice(0, 1500) }) }}"
          : "={{ JSON.stringify({ text: '" + actor.slug + " update: ' + JSON.stringify($json).slice(0, 1500) }) }}";

      const webhookParams = {
        method: "POST",
        url: "={{ " + envVar + " }}",
        sendBody: true,
        specifyBody: "json",
        jsonBody: bodyExpr,
      };

      if (includeWebhookSecret) {
        webhookParams.sendHeaders = true;
        webhookParams.headerParameters = {
          parameters: [
            {
              name: "X-Webhook-Secret",
              value: "={{ $env.N8N_WEBHOOK_SECRET }}",
            },
          ],
        };
      }

      nodes.push({
        id: "alert-webhook-1",
        name: webhookNodeName,
        type: "n8n-nodes-base.httpRequest",
        typeVersion: 4.2,
        position: [760, 300],
        parameters: webhookParams,
      });

      connections[apifyNodeName] = {
        main: [[{ node: webhookNodeName, type: "main", index: 0 }]],
      };
    }

    return {
      name: actor.name + " (256 MB)",
      active: false,
      settings: {
        executionOrder: "v1",
      },
      nodes: nodes,
      connections: connections,
      pinData: {},
      meta: {
        templateCredsSetupCompleted: false,
      },
    };
  }

  function initN8nCustomizer() {
    const actorSelect = document.getElementById("n8n-actor");
    const targetInput = document.getElementById("n8n-target");
    const intervalSelect = document.getElementById("n8n-interval");
    const channelSelect = document.getElementById("n8n-channel");
    const secretInput = document.getElementById("n8n-secret");
    const genSecretBtn = document.getElementById("n8n-gen-secret");
    const clearSecretBtn = document.getElementById("n8n-clear-secret");
    const downloadBtn = document.getElementById("n8n-download-btn");
    const outputEl = document.getElementById("n8n-json-output");

    if (!actorSelect || !outputEl) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    function loadN8nDefaultTarget() {
      const actor = getActor(actorSelect.value);
      targetInput.value = actor.defaultTarget;
    }

    function updateN8nOutput() {
      const workflow = buildCustomizedN8nWorkflow({
        slug: actorSelect.value,
        target: targetInput.value,
        intervalHours: intervalSelect.value,
        channel: channelSelect.value,
        includeWebhookSecret: Boolean(secretInput.value.trim()),
      });
      outputEl.textContent = JSON.stringify(workflow, null, 2);
    }

    loadN8nDefaultTarget();
    updateN8nOutput();

    actorSelect.addEventListener("change", function () {
      loadN8nDefaultTarget();
      updateN8nOutput();
    });
    targetInput.addEventListener("input", updateN8nOutput);
    intervalSelect.addEventListener("change", updateN8nOutput);
    channelSelect.addEventListener("change", updateN8nOutput);

    if (genSecretBtn) {
      genSecretBtn.addEventListener("click", function () {
        secretInput.value = generateWebhookSecret();
        updateN8nOutput();
      });
    }

    if (clearSecretBtn) {
      clearSecretBtn.addEventListener("click", function () {
        secretInput.value = "";
        updateN8nOutput();
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        const actor = getActor(actorSelect.value);
        const blob = new Blob([outputEl.textContent || "{}"], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = actor.slug + "-n8n-workflow.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }
  }

  function buildPresetSnippets(slug) {
    const actor = getActor(slug);
    const payload = actor.presetPayload;
    const prettyJson = JSON.stringify(payload, null, 2);
    const compactJson = JSON.stringify(payload);
    const endpoint =
      "https://api.apify.com/v2/acts/thienphucnt~" +
      actor.slug +
      "/run-sync-get-dataset-items?memory=256";

    const curlSnippet =
      'curl -sS -X POST "' +
      endpoint +
      '" \\\n  -H "Authorization: Bearer <APIFY_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d \'' +
      compactJson +
      "'";

    const nodeSnippet =
      'const token = process.env.APIFY_TOKEN || "<APIFY_TOKEN>";\n' +
      'const res = await fetch("' +
      endpoint +
      '", {\n' +
      '  method: "POST",\n' +
      "  headers: {\n" +
      '    "Authorization": `Bearer ${token}`,\n' +
      '    "Content-Type": "application/json",\n' +
      "  },\n" +
      "  body: JSON.stringify(" +
      prettyJson +
      "),\n" +
      "});\n" +
      "if (!res.ok) throw new Error(`HTTP ${res.status}`);\n" +
      "const items = await res.json();\n" +
      "console.log(items);";

    return {
      actor: actor,
      payloadJson: prettyJson,
      curlSnippet: curlSnippet,
      nodeSnippet: nodeSnippet,
      githubUrl:
        "https://github.com/thienphucnt/apify-mcp-utilities/blob/main/payloads/" +
        actor.slug +
        ".json",
      storeUrl: "https://apify.com/thienphucnt/" + actor.slug,
    };
  }

  function initPayloadPresetSelector() {
    const actorSelect = document.getElementById("preset-actor");
    const jsonOutput = document.getElementById("preset-json-output");
    const curlOutput = document.getElementById("preset-curl-output");
    const nodeOutput = document.getElementById("preset-node-output");
    const githubLink = document.getElementById("preset-github-link");
    const storeLink = document.getElementById("preset-store-link");

    if (!actorSelect || !jsonOutput || !curlOutput || !nodeOutput) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const paramActor = params.get("actor");
    if (paramActor && ACTORS.some(function (a) { return a.slug === paramActor; })) {
      actorSelect.value = paramActor;
    }

    function updatePresetView() {
      const result = buildPresetSnippets(actorSelect.value);
      jsonOutput.textContent = result.payloadJson;
      curlOutput.textContent = result.curlSnippet;
      nodeOutput.textContent = result.nodeSnippet;
      if (githubLink) githubLink.href = result.githubUrl;
      if (storeLink) storeLink.href = result.storeUrl;
    }

    updatePresetView();
    actorSelect.addEventListener("change", updatePresetView);
  }

  function buildSchemaInspectorData(slug) {
    const actor = getActor(slug);
    return {
      actor: actor,
      sampleJson: JSON.stringify(actor.sampleOutput, null, 2),
      outputFields: actor.outputFields || [],
      ppeEvents: actor.ppeEvents || [],
      storeUrl: "https://apify.com/thienphucnt/" + actor.slug,
      demoTaskUrl: actor.demoTaskUrl,
    };
  }

  function renderTableRows(tbody, rows) {
    while (tbody.firstChild) {
      tbody.removeChild(tbody.firstChild);
    }
    rows.forEach(function (cols) {
      const tr = document.createElement("tr");
      cols.forEach(function (val, idx) {
        const td = document.createElement("td");
        if (idx === 0) {
          const code = document.createElement("code");
          code.textContent = val;
          td.appendChild(code);
        } else {
          td.textContent = val;
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function initSchemaInspector() {
    const actorSelect = document.getElementById("si-actor");
    const sampleJsonEl = document.getElementById("si-sample-json");
    const fieldsBody = document.getElementById("si-fields-body");
    const ppeBody = document.getElementById("si-ppe-body");
    const storeLink = document.getElementById("si-store-link");
    const demoLink = document.getElementById("si-demo-link");

    if (!actorSelect || !sampleJsonEl || !fieldsBody || !ppeBody) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const paramActor = params.get("actor");
    if (paramActor && ACTORS.some(function (a) { return a.slug === paramActor; })) {
      actorSelect.value = paramActor;
    }

    function updateInspector() {
      const data = buildSchemaInspectorData(actorSelect.value);
      sampleJsonEl.textContent = data.sampleJson;
      renderTableRows(
        fieldsBody,
        data.outputFields.map(function (f) {
          return [f.field, f.type, f.description];
        })
      );
      renderTableRows(
        ppeBody,
        data.ppeEvents.map(function (p) {
          return [p.event, p.priceUsd, p.description];
        })
      );
      if (storeLink) storeLink.href = data.storeUrl;
      if (demoLink) demoLink.href = data.demoTaskUrl;
    }

    updateInspector();
    actorSelect.addEventListener("change", updateInspector);
  }

  if (typeof window !== "undefined") {
    window.__apifyQuickstart = {
      buildCustomizedN8nWorkflow: buildCustomizedN8nWorkflow,
      generateWebhookSecret: generateWebhookSecret,
      buildPresetSnippets: buildPresetSnippets,
      buildSchemaInspectorData: buildSchemaInspectorData,
    };
  }

  wireCopyButtons();
  initRunBuilder();
  initMcpTester();
  initN8nCustomizer();
  initPayloadPresetSelector();
  initSchemaInspector();
})();
