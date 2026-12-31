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

  function buildSecretSetupSnippets(options) {
    const opts = options || {};
    const actor = getActor(opts.slug);
    const platform = ["github-actions", "n8n", "standby-mcp"].includes(opts.platform)
      ? opts.platform
      : "github-actions";
    const channel = ["slack", "discord", "teams", "none"].includes(opts.channel)
      ? opts.channel
      : "slack";
    const secretVal =
      typeof opts.webhookSecret === "string" && opts.webhookSecret.trim()
        ? opts.webhookSecret.trim()
        : "<APIFY_WEBHOOK_SECRET>";

    const channelEnvMap = {
      slack: "SLACK_WEBHOOK_URL",
      discord: "DISCORD_WEBHOOK_URL",
      teams: "TEAMS_WEBHOOK_URL",
    };
    const webhookEnvVar = channelEnvMap[channel] || "";

    let cliSnippet = "";
    let headerSnippet = "";

    if (platform === "github-actions") {
      const lines = [
        "# 1. Authenticate GitHub CLI once: gh auth login",
        "# 2. Store repository secrets (never commit tokens to .github/workflows/)",
        'gh secret set APIFY_TOKEN --body "<APIFY_TOKEN>"',
        'gh secret set APIFY_WEBHOOK_SECRET --body "' + secretVal + '"',
      ];
      if (webhookEnvVar) {
        lines.push('gh secret set ' + webhookEnvVar + ' --body "<' + webhookEnvVar + '>"');
      }
      cliSnippet = lines.join("\n");

      headerSnippet =
        "# GitHub Actions step snippet (256 MB batch run + webhook secret header)\n" +
        'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~' +
        actor.slug +
        '/run-sync-get-dataset-items?memory=256" \\\n' +
        '  -H "Authorization: Bearer ${{ secrets.APIFY_TOKEN }}" \\\n' +
        '  -H "Content-Type: application/json" \\\n' +
        "  -d '" +
        JSON.stringify(actor.presetPayload) +
        "'\n\n" +
        "# Inbound Apify webhook verification header:\n" +
        "# X-Apify-Webhook-Secret: ${{ secrets.APIFY_WEBHOOK_SECRET }}";
    } else if (platform === "n8n") {
      const envLines = [
        "# Add to n8n environment variables (Docker / .env / n8n Cloud Variables)",
        "APIFY_TOKEN=<APIFY_TOKEN>",
        "APIFY_WEBHOOK_SECRET=" + secretVal,
      ];
      if (webhookEnvVar) {
        envLines.push(webhookEnvVar + "=<" + webhookEnvVar + ">");
      }
      cliSnippet = envLines.join("\n");

      headerSnippet =
        "// n8n HTTP Request Node Header Auth (no token in URL query string)\n" +
        "{\n" +
        '  "url": "https://api.apify.com/v2/acts/thienphucnt~' +
        actor.slug +
        '/run-sync-get-dataset-items?memory=256",\n' +
        '  "headers": {\n' +
        '    "Authorization": "={{ \'Bearer \' + $env.APIFY_TOKEN }}",\n' +
        '    "X-Apify-Webhook-Secret": "={{ $env.APIFY_WEBHOOK_SECRET }}"\n' +
        "  }\n" +
        "}";
    } else {
      cliSnippet =
        "# Export local shell vars for Standby MCP testing (never commit .env)\n" +
        'export APIFY_TOKEN="<APIFY_TOKEN>"\n' +
        'export APIFY_WEBHOOK_SECRET="' +
        secretVal +
        '"\n\n' +
        "# Verify Standby container health without token:\n" +
        'curl -sS "' +
        actor.healthEndpoint +
        '"';

      headerSnippet =
        "// Standby Streamable HTTP MCP client config (Cursor / Claude / VS Code)\n" +
        JSON.stringify(
          {
            mcpServers: {
              [actor.slug]: {
                url: actor.mcpEndpoint,
                headers: {
                  Authorization: "Bearer <APIFY_TOKEN>",
                  "X-Apify-Webhook-Secret": secretVal,
                },
              },
            },
          },
          null,
          2
        );
    }

    return {
      cliSnippet: cliSnippet,
      headerSnippet: headerSnippet,
    };
  }

  function initSecretSetupGuide() {
    const platformSelect = document.getElementById("ssg-platform");
    const actorSelect = document.getElementById("ssg-actor");
    const channelSelect = document.getElementById("ssg-channel");
    const secretInput = document.getElementById("ssg-secret");
    const genSecretBtn = document.getElementById("ssg-gen-secret");
    const clearSecretBtn = document.getElementById("ssg-clear-secret");
    const cliOutput = document.getElementById("ssg-cli-output");
    const headerOutput = document.getElementById("ssg-header-output");

    if (!platformSelect || !actorSelect || !channelSelect || !cliOutput || !headerOutput) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const paramActor = params.get("actor");
    if (paramActor && ACTORS.some(function (a) { return a.slug === paramActor; })) {
      actorSelect.value = paramActor;
    }

    function updateSecretGuide() {
      const result = buildSecretSetupSnippets({
        platform: platformSelect.value,
        slug: actorSelect.value,
        channel: channelSelect.value,
        webhookSecret: secretInput ? secretInput.value : "",
      });
      cliOutput.textContent = result.cliSnippet;
      headerOutput.textContent = result.headerSnippet;
    }

    updateSecretGuide();
    platformSelect.addEventListener("change", updateSecretGuide);
    actorSelect.addEventListener("change", updateSecretGuide);
    channelSelect.addEventListener("change", updateSecretGuide);

    if (genSecretBtn && secretInput) {
      genSecretBtn.addEventListener("click", function () {
        secretInput.value = generateWebhookSecret();
        updateSecretGuide();
      });
    }

    if (clearSecretBtn && secretInput) {
      clearSecretBtn.addEventListener("click", function () {
        secretInput.value = "";
        updateSecretGuide();
      });
    }
  }

  function buildAsyncWebhookSnippets(options) {
    const opts = options || {};
    const actor = getActor(opts.slug);
    const target =
      typeof opts.target === "string" && opts.target.trim()
        ? opts.target.trim()
        : actor.defaultTarget;
    const webhookUrl =
      typeof opts.webhookUrl === "string" && opts.webhookUrl.trim()
        ? opts.webhookUrl.trim()
        : "https://n8n.example.com/webhook/apify-run-complete";
    const secretVal =
      typeof opts.webhookSecret === "string" && opts.webhookSecret.trim()
        ? opts.webhookSecret.trim()
        : "<APIFY_WEBHOOK_SECRET>";

    const payload = actor.buildInput(target, actor.defaultLimit);
    const webhookConfig = [
      {
        eventTypes: ["ACTOR.RUN.SUCCEEDED"],
        requestUrl: webhookUrl,
        headersTemplate: JSON.stringify({
          "x-apify-webhook-secret": secretVal,
        }),
      },
    ];
    const encodedWebhooks = encodeURIComponent(JSON.stringify(webhookConfig));
    const asyncEndpoint =
      "https://api.apify.com/v2/acts/thienphucnt~" +
      actor.slug +
      "/runs?memory=256&webhooks=" +
      encodedWebhooks;

    const curlSnippet =
      'curl -sS -X POST "' +
      asyncEndpoint +
      '" \\\n  -H "Authorization: Bearer $APIFY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d \'' +
      JSON.stringify(payload) +
      "'";

    const webhookJson = JSON.stringify(
      {
        webhooks: webhookConfig,
        sampleDelivery: {
          eventType: "ACTOR.RUN.SUCCEEDED",
          eventData: {
            actorId: "thienphucnt~" + actor.slug,
            actorRunId: "<RUN_ID>",
          },
          resource: {
            status: "SUCCEEDED",
            defaultDatasetId: "abc123XYZ",
          },
          headers: {
            "x-apify-webhook-secret": secretVal,
          },
        },
      },
      null,
      2
    );

    const verifySnippet =
      '// Node.js / Express / n8n webhook receiver guard\n' +
      'const incomingSecret = String(req.headers["x-apify-webhook-secret"] || "");\n' +
      'if (incomingSecret !== (process.env.APIFY_WEBHOOK_SECRET || "' +
      secretVal +
      '")) {\n' +
      '  throw new Error("Unauthorized webhook secret");\n' +
      "}\n" +
      'const datasetId = String(req.body?.resource?.defaultDatasetId || "");\n' +
      'if (!/^[a-zA-Z0-9_-]{8,64}$/.test(datasetId)) {\n' +
      '  throw new Error("Invalid defaultDatasetId");\n' +
      "}\n" +
      'const itemsRes = await fetch(`https://api.apify.com/v2/datasets/${datasetId}/items?format=json`, {\n' +
      '  headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN}` },\n' +
      "});";

    return {
      curlSnippet: curlSnippet,
      webhookJson: webhookJson,
      verifySnippet: verifySnippet,
    };
  }

  function initAsyncWebhookTester() {
    const actorSelect = document.getElementById("awt-actor");
    const targetInput = document.getElementById("awt-target");
    const webhookUrlInput = document.getElementById("awt-webhook-url");
    const secretInput = document.getElementById("awt-secret");
    const genSecretBtn = document.getElementById("awt-gen-secret");
    const clearSecretBtn = document.getElementById("awt-clear-secret");
    const resetBtn = document.getElementById("awt-reset");
    const curlOutput = document.getElementById("awt-curl-output");
    const webhookOutput = document.getElementById("awt-webhook-output");
    const verifyOutput = document.getElementById("awt-verify-output");

    if (!actorSelect || !curlOutput || !webhookOutput || !verifyOutput) return;

    actorSelect.innerHTML = ACTORS.map(function (a) {
      return '<option value="' + a.slug + '">' + a.name + "</option>";
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const paramActor = params.get("actor");
    if (paramActor && ACTORS.some(function (a) { return a.slug === paramActor; })) {
      actorSelect.value = paramActor;
    }

    function loadDefaultTarget() {
      const actor = getActor(actorSelect.value);
      if (targetInput) targetInput.value = actor.defaultTarget;
    }

    function updateAsyncView() {
      const result = buildAsyncWebhookSnippets({
        slug: actorSelect.value,
        target: targetInput ? targetInput.value : "",
        webhookUrl: webhookUrlInput ? webhookUrlInput.value : "",
        webhookSecret: secretInput ? secretInput.value : "",
      });
      curlOutput.textContent = result.curlSnippet;
      webhookOutput.textContent = result.webhookJson;
      verifyOutput.textContent = result.verifySnippet;
    }

    loadDefaultTarget();
    updateAsyncView();

    actorSelect.addEventListener("change", function () {
      loadDefaultTarget();
      updateAsyncView();
    });
    if (targetInput) targetInput.addEventListener("input", updateAsyncView);
    if (webhookUrlInput) webhookUrlInput.addEventListener("input", updateAsyncView);

    if (genSecretBtn && secretInput) {
      genSecretBtn.addEventListener("click", function () {
        secretInput.value = generateWebhookSecret();
        updateAsyncView();
      });
    }

    if (clearSecretBtn && secretInput) {
      clearSecretBtn.addEventListener("click", function () {
        secretInput.value = "";
        updateAsyncView();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        loadDefaultTarget();
        if (webhookUrlInput) {
          webhookUrlInput.value = "https://n8n.example.com/webhook/apify-run-complete";
        }
        if (secretInput) secretInput.value = "";
        updateAsyncView();
      });
    }
  }

  const SHOPIFY_ARCHIVE_CI_PRESETS = {
    "shopify-archive": {
      mode: "shopify-archive",
      target: "https://allbirds.com",
      limit: 25,
      commitMode: "changes-only",
      snapshotPath: "snapshots/shopify-catalog-snapshot.json",
      note: "Archives normalized Shopify catalog and tech-stack JSON when changes are detected ($0.005/store + $0.0005/product at 256 MB).",
    },
    "shopify-discounted": {
      mode: "shopify-archive",
      target: "https://gymshark.com",
      limit: 50,
      commitMode: "discounted-only",
      snapshotPath: "snapshots/gymshark-discounts.json",
      note: "Commits a Shopify catalog snapshot only when discounted products are present in the store feed.",
    },
    "status-sla-issue": {
      mode: "status-sla",
      target: "https://www.githubstatus.com/api/v2/summary.json",
      limit: 20,
      commitMode: "changes-only",
      snapshotPath: "snapshots/shopify-catalog-snapshot.json",
      note: "Checks public vendor status pages every 15 minutes in n8n and opens a GitHub Issue on incident or SLA degradation ($0.005/page + $0.002/diff at 256 MB).",
    },
  };

  function buildShopifyArchiveCiSnippets(opts) {
    const mode = opts && opts.mode === "status-sla" ? "status-sla" : "shopify-archive";
    const defaultTarget =
      mode === "status-sla"
        ? "https://www.githubstatus.com/api/v2/summary.json"
        : "https://allbirds.com";
    const target = (opts && opts.target ? String(opts.target).trim() : "") || defaultTarget;
    const limit = Math.max(1, Math.min(5000, Number(opts && opts.limit) || (mode === "status-sla" ? 20 : 25)));
    const commitMode = (opts && opts.commitMode ? String(opts.commitMode).trim() : "") || "changes-only";
    const repo = (opts && opts.repo ? String(opts.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const snapshotPath =
      (opts && opts.snapshotPath ? String(opts.snapshotPath).trim() : "") ||
      "snapshots/shopify-catalog-snapshot.json";

    if (mode === "status-sla") {
      const payload = {
        statusUrls: [target],
        snapshotStoreKey: "STATUS_SNAPSHOTS",
        includeResolved: false,
        maxIncidents: limit,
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

      const ciCommand =
        "# Import n8n/status-page-sla-github-issue.json with env vars:\n" +
        "# APIFY_TOKEN, GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO\n" +
        "gh issue list --repo " +
        JSON.stringify(repo) +
        ' --label "status-sla" --limit 10';

      return {
        payloadJson: JSON.stringify(payload, null, 2),
        curlSnippet: curlSnippet,
        ciLabel: "n8n workflow: status-page-sla-github-issue.json + gh issue list",
        ciCommand: ciCommand,
      };
    }

    const payload = {
      storeUrls: [target],
      maxProductsPerStore: limit,
      includeTechStack: true,
      includeCollections: true,
    };
    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
    const storeUrlsFlag = JSON.stringify([target]).replace(/"/g, '\\"');
    const curlSnippet =
      'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~shopify-catalog-techstack-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      "  -d '" +
      compactPayload +
      "'";

    const ciCommand =
      "gh workflow run shopify-catalog-json-archive-commit.yml \\\n" +
      '  --repo "' +
      repo +
      '" \\\n' +
      '  -f store_urls_json="' +
      storeUrlsFlag +
      '" \\\n' +
      '  -f max_products_per_store="' +
      String(limit) +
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
      ciLabel: "gh workflow run shopify-catalog-json-archive-commit.yml",
      ciCommand: ciCommand,
    };
  }

  function initShopifyArchiveCi() {
    const modeEl = document.getElementById("saci-mode");
    const targetEl = document.getElementById("saci-target");
    const limitEl = document.getElementById("saci-limit");
    const commitModeEl = document.getElementById("saci-commit-mode");
    const repoEl = document.getElementById("saci-repo");
    const snapshotPathEl = document.getElementById("saci-snapshot-path");
    const summaryEl = document.getElementById("saci-summary");
    const payloadEl = document.getElementById("saci-payload-code");
    const curlEl = document.getElementById("saci-curl-code");
    const ciLabelEl = document.getElementById("saci-ci-label");
    const ciEl = document.getElementById("saci-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-saci-preset]"));

    if (!modeEl || !targetEl || !payloadEl || !curlEl || !ciEl) return;

    let activeNote = SHOPIFY_ARCHIVE_CI_PRESETS["shopify-archive"].note;

    function render() {
      const result = buildShopifyArchiveCiSnippets({
        mode: modeEl.value,
        target: targetEl.value,
        limit: limitEl ? limitEl.value : 25,
        commitMode: commitModeEl ? commitModeEl.value : "changes-only",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        snapshotPath: snapshotPathEl ? snapshotPathEl.value : "snapshots/shopify-catalog-snapshot.json",
      });
      payloadEl.textContent = result.payloadJson;
      curlEl.textContent = result.curlSnippet;
      ciEl.textContent = result.ciCommand;
      if (ciLabelEl) ciLabelEl.textContent = result.ciLabel;
      if (summaryEl) {
        summaryEl.textContent = activeNote;
      }
    }

    for (const btn of presetBtns) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-saci-preset") || "shopify-archive";
        const preset = SHOPIFY_ARCHIVE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        targetEl.value = preset.target;
        if (limitEl) limitEl.value = String(preset.limit);
        if (commitModeEl) commitModeEl.value = preset.commitMode;
        if (snapshotPathEl) snapshotPathEl.value = preset.snapshotPath;
        activeNote = preset.note;
        render();
      });
    }

    modeEl.addEventListener("change", function () {
      if (modeEl.value === "status-sla" && targetEl.value.includes("allbirds.com")) {
        targetEl.value = "https://www.githubstatus.com/api/v2/summary.json";
        if (limitEl) limitEl.value = "20";
        activeNote = SHOPIFY_ARCHIVE_CI_PRESETS["status-sla-issue"].note;
      } else if (modeEl.value === "shopify-archive" && targetEl.value.includes("githubstatus.com")) {
        targetEl.value = "https://allbirds.com";
        if (limitEl) limitEl.value = "25";
        activeNote = SHOPIFY_ARCHIVE_CI_PRESETS["shopify-archive"].note;
      }
      render();
    });

    [targetEl, limitEl, commitModeEl, repoEl, snapshotPathEl].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });

    render();
  }

  const SHOPIFY_NOTION_ISSUE_CI_PRESETS = {
    "notion-allbirds": {
      mode: "shopify-notion",
      storeUrl: "https://allbirds.com",
      maxProducts: 50,
      issueMode: "always",
      issueLabel: "shopify-watch",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans public Shopify storefronts daily in n8n and creates a Notion database row when discounts or installed apps are detected ($0.005/store + $0.0005/product at 256 MB).",
    },
    "notion-gymshark": {
      mode: "shopify-notion",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      issueMode: "discounted-only",
      issueLabel: "shopify-watch",
      includeTechStack: true,
      includeCollections: true,
      note: "Logs Gymshark catalog discounts and app-stack changes to Notion via Authorization: Bearer header auth and Notion API 2022-06-28.",
    },
    "issue-digest": {
      mode: "shopify-issue",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      issueMode: "always",
      issueLabel: "shopify-watch",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs weekly in GitHub Actions at 256 MB, writes a catalog & tech-stack table to $GITHUB_STEP_SUMMARY, and upserts a tracking GitHub issue.",
    },
  };

  function buildShopifyNotionIssueCiSnippets(opts) {
    const mode = opts && opts.mode === "shopify-issue" ? "shopify-issue" : "shopify-notion";
    const storeUrl =
      (opts && opts.storeUrl ? String(opts.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = opts && opts.maxProducts !== undefined ? Number(opts.maxProducts) : 50;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 50;
    const issueMode =
      opts && opts.issueMode === "discounted-only" ? "discounted-only" : "always";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";
    const issueLabel =
      (opts && opts.issueLabel ? String(opts.issueLabel).trim() : "") || "shopify-watch";
    const includeTechStack =
      opts && opts.includeTechStack !== undefined ? Boolean(opts.includeTechStack) : true;
    const includeCollections =
      opts && opts.includeCollections !== undefined ? Boolean(opts.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-issue") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-issue-digest.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
        '" \\\n' +
        '  -f include_tech_stack="' +
        (includeTechStack ? "true" : "false") +
        '" \\\n' +
        '  -f include_collections="' +
        (includeCollections ? "true" : "false") +
        '" \\\n' +
        '  -f issue_mode="' +
        issueMode +
        '" \\\n' +
        '  -f issue_label="' +
        issueLabel.replace(/"/g, '\\"') +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-issue-digest.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-notion-database.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export NOTION_TOKEN="<your-notion-integration-token>"\n' +
      'export NOTION_DATABASE_ID="<your-notion-database-id>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-notion-database.json (Notion API 2022-06-28)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyNotionIssueCi() {
    const modeEl = document.getElementById("snic-mode");
    const storeUrlEl = document.getElementById("snic-store-url");
    const maxProductsEl = document.getElementById("snic-max-products");
    const issueModeEl = document.getElementById("snic-issue-mode");
    const repoEl = document.getElementById("snic-repo");
    const issueLabelEl = document.getElementById("snic-issue-label");
    const includeTechStackEl = document.getElementById("snic-include-tech-stack");
    const includeCollectionsEl = document.getElementById("snic-include-collections");
    const summaryEl = document.getElementById("snic-summary");
    const payloadEl = document.getElementById("snic-payload-code");
    const curlEl = document.getElementById("snic-curl-code");
    const ciLabelEl = document.getElementById("snic-ci-label");
    const ciCodeEl = document.getElementById("snic-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-snic-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_NOTION_ISSUE_CI_PRESETS["notion-allbirds"].note;

    function render() {
      const out = buildShopifyNotionIssueCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 50,
        issueMode: issueModeEl ? issueModeEl.value : "always",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        issueLabel: issueLabelEl ? issueLabelEl.value : "shopify-watch",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-snic-preset") || "notion-allbirds";
        const preset = SHOPIFY_NOTION_ISSUE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (issueModeEl) issueModeEl.value = preset.issueMode;
        if (issueLabelEl) issueLabelEl.value = preset.issueLabel;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      issueModeEl,
      repoEl,
      issueLabelEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  const SHOPIFY_LINEAR_PR_CI_PRESETS = {
    "linear-allbirds": {
      mode: "shopify-linear",
      storeUrl: "https://allbirds.com",
      maxProducts: 50,
      commentMode: "always",
      failOnDiscounts: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans public Shopify storefronts daily in n8n and creates a Linear issue via GraphQL when discounts or installed apps are detected ($0.005/store + $0.0005/product at 256 MB).",
    },
    "linear-gymshark": {
      mode: "shopify-linear",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      commentMode: "discounted-only",
      failOnDiscounts: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Logs Gymshark catalog discounts and app-stack changes to Linear via Authorization: Bearer header auth and Linear GraphQL API.",
    },
    "pr-summary": {
      mode: "shopify-pr",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      commentMode: "always",
      failOnDiscounts: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs in GitHub Actions at 256 MB, writes a catalog & tech-stack table to $GITHUB_STEP_SUMMARY, and upserts a tracking PR comment.",
    },
  };

  function buildShopifyLinearPrCiSnippets(opts) {
    const mode = opts && opts.mode === "shopify-pr" ? "shopify-pr" : "shopify-linear";
    const storeUrl =
      (opts && opts.storeUrl ? String(opts.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = opts && opts.maxProducts !== undefined ? Number(opts.maxProducts) : 50;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 50;
    const commentMode =
      opts && opts.commentMode === "discounted-only" ? "discounted-only" : "always";
    const failOnDiscounts =
      opts && String(opts.failOnDiscounts) === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      opts && opts.includeTechStack !== undefined ? Boolean(opts.includeTechStack) : true;
    const includeCollections =
      opts && opts.includeCollections !== undefined ? Boolean(opts.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-pr") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-pr-summary.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
        '" \\\n' +
        '  -f include_tech_stack="' +
        (includeTechStack ? "true" : "false") +
        '" \\\n' +
        '  -f include_collections="' +
        (includeCollections ? "true" : "false") +
        '" \\\n' +
        '  -f comment_mode="' +
        commentMode +
        '" \\\n' +
        '  -f fail_on_discounts="' +
        failOnDiscounts +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-pr-summary.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-linear-issue.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export LINEAR_API_KEY="<your-linear-api-key>"\n' +
      'export LINEAR_TEAM_ID="<your-linear-team-id>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-linear-issue.json (Linear GraphQL API)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyLinearPrCi() {
    const modeEl = document.getElementById("slpc-mode");
    const storeUrlEl = document.getElementById("slpc-store-url");
    const maxProductsEl = document.getElementById("slpc-max-products");
    const commentModeEl = document.getElementById("slpc-comment-mode");
    const failOnDiscountsEl = document.getElementById("slpc-fail-on-discounts");
    const repoEl = document.getElementById("slpc-repo");
    const includeTechStackEl = document.getElementById("slpc-include-tech-stack");
    const includeCollectionsEl = document.getElementById("slpc-include-collections");
    const summaryEl = document.getElementById("slpc-summary");
    const payloadEl = document.getElementById("slpc-payload-code");
    const curlEl = document.getElementById("slpc-curl-code");
    const ciLabelEl = document.getElementById("slpc-ci-label");
    const ciCodeEl = document.getElementById("slpc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-slpc-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_LINEAR_PR_CI_PRESETS["linear-allbirds"].note;

    function render() {
      const out = buildShopifyLinearPrCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 50,
        commentMode: commentModeEl ? commentModeEl.value : "always",
        failOnDiscounts: failOnDiscountsEl ? failOnDiscountsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-slpc-preset") || "linear-allbirds";
        const preset = SHOPIFY_LINEAR_PR_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (commentModeEl) commentModeEl.value = preset.commentMode;
        if (failOnDiscountsEl) failOnDiscountsEl.value = preset.failOnDiscounts;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      commentModeEl,
      failOnDiscountsEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  const SHOPIFY_JIRA_RELEASE_CI_PRESETS = {
    "jira-allbirds": {
      mode: "shopify-jira",
      storeUrl: "https://allbirds.com",
      maxProducts: 50,
      commitMode: "never",
      failOnDiscounted: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans public Shopify storefronts daily in n8n and creates a Jira Cloud issue via /rest/api/3/issue when discounts or installed apps are detected ($0.005/store + $0.0005/product at 256 MB).",
    },
    "jira-gymshark": {
      mode: "shopify-jira",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      commitMode: "changes-only",
      failOnDiscounted: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Logs Gymshark catalog discounts and app-stack changes to Jira Cloud via Authorization: Bearer header auth and Jira REST API v3.",
    },
    "release-notes": {
      mode: "shopify-release-notes",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      commitMode: "never",
      failOnDiscounted: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs in GitHub Actions at 256 MB, writes a catalog & tech-stack table to $GITHUB_STEP_SUMMARY, and generates shopify-catalog-release-notes.md.",
    },
  };

  function buildShopifyJiraReleaseCiSnippets(opts) {
    const mode =
      opts && opts.mode === "shopify-release-notes"
        ? "shopify-release-notes"
        : "shopify-jira";
    const storeUrl =
      (opts && opts.storeUrl ? String(opts.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = opts && opts.maxProducts !== undefined ? Number(opts.maxProducts) : 50;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 50;
    const commitMode =
      opts && (opts.commitMode === "changes-only" || opts.commitMode === "always")
        ? opts.commitMode
        : "never";
    const failOnDiscounted =
      opts && String(opts.failOnDiscounted) === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      opts && opts.includeTechStack !== undefined ? Boolean(opts.includeTechStack) : true;
    const includeCollections =
      opts && opts.includeCollections !== undefined ? Boolean(opts.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-release-notes") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-release-notes.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
        '" \\\n' +
        '  -f include_tech_stack="' +
        (includeTechStack ? "true" : "false") +
        '" \\\n' +
        '  -f include_collections="' +
        (includeCollections ? "true" : "false") +
        '" \\\n' +
        '  -f commit_mode="' +
        commitMode +
        '" \\\n' +
        '  -f fail_on_discounted="' +
        failOnDiscounted +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-release-notes.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-jira-issue.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export JIRA_BASE_URL="https://your-org.atlassian.net"\n' +
      'export JIRA_BASIC_AUTH="<base64-email-colon-api-token>"\n' +
      'export JIRA_PROJECT_KEY="ECOM"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-jira-issue.json (Jira Cloud REST API v3)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyJiraReleaseCi() {
    const modeEl = document.getElementById("sjrc-mode");
    const storeUrlEl = document.getElementById("sjrc-store-url");
    const maxProductsEl = document.getElementById("sjrc-max-products");
    const commitModeEl = document.getElementById("sjrc-commit-mode");
    const failOnDiscountedEl = document.getElementById("sjrc-fail-on-discounted");
    const repoEl = document.getElementById("sjrc-repo");
    const includeTechStackEl = document.getElementById("sjrc-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sjrc-include-collections");
    const summaryEl = document.getElementById("sjrc-summary");
    const payloadEl = document.getElementById("sjrc-payload-code");
    const curlEl = document.getElementById("sjrc-curl-code");
    const ciLabelEl = document.getElementById("sjrc-ci-label");
    const ciCodeEl = document.getElementById("sjrc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sjrc-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_JIRA_RELEASE_CI_PRESETS["jira-allbirds"].note;

    function render() {
      const out = buildShopifyJiraReleaseCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 50,
        commitMode: commitModeEl ? commitModeEl.value : "never",
        failOnDiscounted: failOnDiscountedEl ? failOnDiscountedEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sjrc-preset") || "jira-allbirds";
        const preset = SHOPIFY_JIRA_RELEASE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (commitModeEl) commitModeEl.value = preset.commitMode;
        if (failOnDiscountedEl) failOnDiscountedEl.value = preset.failOnDiscounted;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      commitModeEl,
      failOnDiscountedEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  const SHOPIFY_PAGERDUTY_CI_PRESETS = {
    "pd-allbirds": {
      mode: "shopify-pagerduty",
      storeUrl: "https://allbirds.com",
      maxProducts: 50,
      alertMode: "changes-only",
      severity: "warning",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans public Shopify storefronts daily in n8n and triggers a PagerDuty Events API v2 incident (/v2/enqueue) when price drops, out-of-stock items, or installed apps are detected ($0.005/store + $0.0005/product at 256 MB).",
    },
    "pd-gymshark": {
      mode: "shopify-pagerduty",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "changes-only",
      severity: "error",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Triggers a PagerDuty Events API v2 error incident when Gymshark catalog discounts, stockouts, or public app-stack signals appear.",
    },
    "pd-ci-gate": {
      mode: "shopify-pagerduty-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      severity: "warning",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs in GitHub Actions at 256 MB, writes a catalog & tech-stack table to $GITHUB_STEP_SUMMARY, triggers optional PagerDuty Events v2, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyPagerdutyCiSnippets(opts) {
    const mode =
      opts && opts.mode === "shopify-pagerduty-ci"
        ? "shopify-pagerduty-ci"
        : "shopify-pagerduty";
    const storeUrl =
      (opts && opts.storeUrl ? String(opts.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = opts && opts.maxProducts !== undefined ? Number(opts.maxProducts) : 50;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 50;
    const alertMode = opts && opts.alertMode === "always" ? "always" : "changes-only";
    const severity =
      opts &&
      (opts.severity === "critical" ||
        opts.severity === "error" ||
        opts.severity === "info")
        ? opts.severity
        : "warning";
    const failOnChanges =
      opts && String(opts.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (opts && opts.repo ? String(opts.repo).trim() : "") ||
      "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      opts && opts.includeTechStack !== undefined ? Boolean(opts.includeTechStack) : true;
    const includeCollections =
      opts && opts.includeCollections !== undefined ? Boolean(opts.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-pagerduty-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-pagerduty.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        '  -f severity="' +
        severity +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-pagerduty.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-pagerduty.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export PAGERDUTY_ROUTING_KEY="<your-pagerduty-events-v2-routing-key>"\n' +
      'export PAGERDUTY_SEVERITY="' +
      severity +
      '"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-pagerduty.json (PagerDuty Events API v2)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyPagerdutyCi() {
    const modeEl = document.getElementById("spdc-mode");
    const storeUrlEl = document.getElementById("spdc-store-url");
    const maxProductsEl = document.getElementById("spdc-max-products");
    const alertModeEl = document.getElementById("spdc-alert-mode");
    const severityEl = document.getElementById("spdc-severity");
    const failOnChangesEl = document.getElementById("spdc-fail-on-changes");
    const repoEl = document.getElementById("spdc-repo");
    const includeTechStackEl = document.getElementById("spdc-include-tech-stack");
    const includeCollectionsEl = document.getElementById("spdc-include-collections");
    const summaryEl = document.getElementById("spdc-summary");
    const payloadEl = document.getElementById("spdc-payload-code");
    const curlEl = document.getElementById("spdc-curl-code");
    const ciLabelEl = document.getElementById("spdc-ci-label");
    const ciCodeEl = document.getElementById("spdc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-spdc-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_PAGERDUTY_CI_PRESETS["pd-allbirds"].note;

    function render() {
      const out = buildShopifyPagerdutyCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 50,
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        severity: severityEl ? severityEl.value : "warning",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-spdc-preset") || "pd-allbirds";
        const preset = SHOPIFY_PAGERDUTY_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (severityEl) severityEl.value = preset.severity;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      severityEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  const SHOPIFY_AIRTABLE_CI_PRESETS = {
    "at-allbirds": {
      mode: "shopify-airtable",
      storeUrl: "https://allbirds.com",
      maxProducts: 50,
      tableName: "Shopify Catalog Signals",
      syncMode: "signals-only",
      failOnAlerts: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and creates an Airtable REST API v0 record only when discounted products or detected public apps appear.",
    },
    "at-gymshark": {
      mode: "shopify-airtable",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      tableName: "Shopify Catalog Signals",
      syncMode: "always",
      failOnAlerts: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and logs every catalog and tech-stack summary record to Airtable.",
    },
    "at-ci-gate": {
      mode: "shopify-airtable-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      tableName: "Shopify Catalog Signals",
      syncMode: "signals-only",
      failOnAlerts: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-airtable.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, syncs optional Airtable records, and fails CI if fail_on_alerts=true.",
    },
  };

  function buildShopifyAirtableCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-airtable-ci" ? "shopify-airtable-ci" : "shopify-airtable";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 50;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 50;
    const tableName =
      (o.tableName ? String(o.tableName).trim() : "") || "Shopify Catalog Signals";
    const syncMode = o.syncMode === "always" ? "always" : "signals-only";
    const failOnAlerts =
      String(o.failOnAlerts) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-airtable-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-airtable.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
        '" \\\n' +
        '  -f include_tech_stack="' +
        (includeTechStack ? "true" : "false") +
        '" \\\n' +
        '  -f include_collections="' +
        (includeCollections ? "true" : "false") +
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
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-airtable.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-airtable.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export AIRTABLE_TOKEN="<your-airtable-pat>"\n' +
      'export AIRTABLE_BASE_ID="<your-airtable-base-id>"\n' +
      'export AIRTABLE_TABLE_NAME="' +
      tableName +
      '"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-airtable.json (Airtable REST API v0)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyAirtableCi() {
    const modeEl = document.getElementById("satc-mode");
    const storeUrlEl = document.getElementById("satc-store-url");
    const maxProductsEl = document.getElementById("satc-max-products");
    const tableNameEl = document.getElementById("satc-table-name");
    const syncModeEl = document.getElementById("satc-sync-mode");
    const failOnAlertsEl = document.getElementById("satc-fail-on-alerts");
    const repoEl = document.getElementById("satc-repo");
    const includeTechStackEl = document.getElementById("satc-include-tech-stack");
    const includeCollectionsEl = document.getElementById("satc-include-collections");
    const summaryEl = document.getElementById("satc-summary");
    const payloadEl = document.getElementById("satc-payload-code");
    const curlEl = document.getElementById("satc-curl-code");
    const ciLabelEl = document.getElementById("satc-ci-label");
    const ciCodeEl = document.getElementById("satc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-satc-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_AIRTABLE_CI_PRESETS["at-allbirds"].note;

    function render() {
      const out = buildShopifyAirtableCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 50,
        tableName: tableNameEl ? tableNameEl.value : "Shopify Catalog Signals",
        syncMode: syncModeEl ? syncModeEl.value : "signals-only",
        failOnAlerts: failOnAlertsEl ? failOnAlertsEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-satc-preset") || "at-allbirds";
        const preset = SHOPIFY_AIRTABLE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (tableNameEl) tableNameEl.value = preset.tableName;
        if (syncModeEl) syncModeEl.value = preset.syncMode;
        if (failOnAlertsEl) failOnAlertsEl.value = preset.failOnAlerts;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      tableNameEl,
      syncModeEl,
      failOnAlertsEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  if (typeof window !== "undefined") {
    window.__apifyQuickstart = {
      buildCustomizedN8nWorkflow: buildCustomizedN8nWorkflow,
      generateWebhookSecret: generateWebhookSecret,
      buildPresetSnippets: buildPresetSnippets,
      buildSchemaInspectorData: buildSchemaInspectorData,
      buildSecretSetupSnippets: buildSecretSetupSnippets,
      buildAsyncWebhookSnippets: buildAsyncWebhookSnippets,
      buildShopifyArchiveCiSnippets: buildShopifyArchiveCiSnippets,
      buildShopifyNotionIssueCiSnippets: buildShopifyNotionIssueCiSnippets,
      buildShopifyLinearPrCiSnippets: buildShopifyLinearPrCiSnippets,
      buildShopifyJiraReleaseCiSnippets: buildShopifyJiraReleaseCiSnippets,
      buildShopifyPagerdutyCiSnippets: buildShopifyPagerdutyCiSnippets,
      buildShopifyAirtableCiSnippets: buildShopifyAirtableCiSnippets,
      buildShopifyDatadogCiSnippets: buildShopifyDatadogCiSnippets,
      buildShopifyOpsgenieCiSnippets: buildShopifyOpsgenieCiSnippets,
      buildShopifyGrafanaCiSnippets: buildShopifyGrafanaCiSnippets,
    };
  }

  const SHOPIFY_DATADOG_CI_PRESETS = {
    "dd-allbirds": {
      mode: "shopify-datadog",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      priority: "normal",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and posts a Datadog Events API v1 event only when discounted products or detected public apps appear.",
    },
    "dd-gymshark": {
      mode: "shopify-datadog",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "always",
      priority: "low",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and posts a low-priority Datadog catalog and tech-stack summary event on every run.",
    },
    "dd-ci-gate": {
      mode: "shopify-datadog-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      priority: "normal",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-datadog.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, posts an optional Datadog event, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyDatadogCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-datadog-ci" ? "shopify-datadog-ci" : "shopify-datadog";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const priority = o.priority === "low" ? "low" : "normal";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-datadog-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-datadog.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        '  -f priority="' +
        priority +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-datadog.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-datadog.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export DATADOG_API_KEY="<your-datadog-api-key>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-datadog.json (Datadog Events API v1)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyDatadogCi() {
    const modeEl = document.getElementById("sdd-mode");
    const storeUrlEl = document.getElementById("sdd-store-url");
    const maxProductsEl = document.getElementById("sdd-max-products");
    const alertModeEl = document.getElementById("sdd-alert-mode");
    const priorityEl = document.getElementById("sdd-priority");
    const failOnChangesEl = document.getElementById("sdd-fail-on-changes");
    const repoEl = document.getElementById("sdd-repo");
    const includeTechStackEl = document.getElementById("sdd-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sdd-include-collections");
    const summaryEl = document.getElementById("sdd-summary");
    const payloadEl = document.getElementById("sdd-payload-code");
    const curlEl = document.getElementById("sdd-curl-code");
    const ciLabelEl = document.getElementById("sdd-ci-label");
    const ciCodeEl = document.getElementById("sdd-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sdd-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_DATADOG_CI_PRESETS["dd-allbirds"].note;

    function render() {
      const out = buildShopifyDatadogCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        priority: priorityEl ? priorityEl.value : "normal",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sdd-preset") || "dd-allbirds";
        const preset = SHOPIFY_DATADOG_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (priorityEl) priorityEl.value = preset.priority;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      priorityEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  wireCopyButtons();
  initRunBuilder();
  initMcpTester();
  initN8nCustomizer();
  initPayloadPresetSelector();
  initSchemaInspector();
  initSecretSetupGuide();
  initAsyncWebhookTester();
  initShopifyArchiveCi();
  initShopifyNotionIssueCi();
  initShopifyLinearPrCi();
  initShopifyJiraReleaseCi();
  initShopifyPagerdutyCi();
  initShopifyAirtableCi();
  initShopifyDatadogCi();

  const SHOPIFY_OPSGENIE_CI_PRESETS = {
    "og-allbirds": {
      mode: "shopify-opsgenie",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      priority: "P3",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and creates an Opsgenie Alerts API v2 alert only when discounted products or detected public apps appear.",
    },
    "og-gymshark": {
      mode: "shopify-opsgenie",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "always",
      priority: "P4",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and creates a P4 Opsgenie catalog and tech-stack summary alert on every run.",
    },
    "og-ci-gate": {
      mode: "shopify-opsgenie-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      priority: "P2",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-opsgenie.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, creates an optional Opsgenie alert, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyOpsgenieCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-opsgenie-ci" ? "shopify-opsgenie-ci" : "shopify-opsgenie";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const allowedPriorities = ["P1", "P2", "P3", "P4", "P5"];
    const priority = allowedPriorities.includes(o.priority) ? o.priority : "P3";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-opsgenie-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-opsgenie.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        '  -f priority="' +
        priority +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-opsgenie.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-opsgenie.json\n" +
      "# 2. Export env vars (Authorization: Bearer / GenieKey header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export OPSGENIE_API_KEY="<your-opsgenie-api-key>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-opsgenie.json (Opsgenie Alerts API v2)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyOpsgenieCi() {
    const modeEl = document.getElementById("sog-mode");
    const storeUrlEl = document.getElementById("sog-store-url");
    const maxProductsEl = document.getElementById("sog-max-products");
    const alertModeEl = document.getElementById("sog-alert-mode");
    const priorityEl = document.getElementById("sog-priority");
    const failOnChangesEl = document.getElementById("sog-fail-on-changes");
    const repoEl = document.getElementById("sog-repo");
    const includeTechStackEl = document.getElementById("sog-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sog-include-collections");
    const summaryEl = document.getElementById("sog-summary");
    const payloadEl = document.getElementById("sog-payload-code");
    const curlEl = document.getElementById("sog-curl-code");
    const ciLabelEl = document.getElementById("sog-ci-label");
    const ciCodeEl = document.getElementById("sog-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sog-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_OPSGENIE_CI_PRESETS["og-allbirds"].note;

    function render() {
      const out = buildShopifyOpsgenieCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        priority: priorityEl ? priorityEl.value : "P3",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sog-preset") || "og-allbirds";
        const preset = SHOPIFY_OPSGENIE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (priorityEl) priorityEl.value = preset.priority;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      priorityEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyOpsgenieCi();

  const SHOPIFY_GRAFANA_CI_PRESETS = {
    "gf-allbirds": {
      mode: "shopify-grafana",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      annotationMode: "changes-only",
      dashboardUid: "",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and posts a Grafana /api/annotations event only when discounted products or detected public apps appear.",
    },
    "gf-gymshark": {
      mode: "shopify-grafana",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      annotationMode: "always",
      dashboardUid: "shopify-catalog-uid",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and posts a Grafana catalog and tech-stack summary annotation on every run.",
    },
    "gf-ci-gate": {
      mode: "shopify-grafana-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      annotationMode: "changes-only",
      dashboardUid: "shopify-catalog-uid",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-grafana.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, posts an optional Grafana annotation, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyGrafanaCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-grafana-ci" ? "shopify-grafana-ci" : "shopify-grafana";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const annotationMode =
      o.annotationMode === "always" ? "always" : "changes-only";
    const dashboardUid = o.dashboardUid ? String(o.dashboardUid).trim() : "";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-grafana-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-grafana.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
        '" \\\n' +
        '  -f include_tech_stack="' +
        (includeTechStack ? "true" : "false") +
        '" \\\n' +
        '  -f include_collections="' +
        (includeCollections ? "true" : "false") +
        '" \\\n' +
        '  -f annotation_mode="' +
        annotationMode +
        '" \\\n' +
        '  -f fail_on_changes="' +
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-grafana.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-grafana.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export GRAFANA_URL="https://grafana.example.com"\n' +
      'export GRAFANA_API_TOKEN="<your-grafana-service-account-token>"\n' +
      (dashboardUid
        ? 'export GRAFANA_DASHBOARD_UID="' + dashboardUid.replace(/"/g, '\\"') + '"\n'
        : '# Optional: export GRAFANA_DASHBOARD_UID="shopify-catalog-uid"\n') +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-grafana.json (Grafana Annotations API)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyGrafanaCi() {
    const modeEl = document.getElementById("sgf-mode");
    const storeUrlEl = document.getElementById("sgf-store-url");
    const maxProductsEl = document.getElementById("sgf-max-products");
    const annotationModeEl = document.getElementById("sgf-annotation-mode");
    const dashboardUidEl = document.getElementById("sgf-dashboard-uid");
    const failOnChangesEl = document.getElementById("sgf-fail-on-changes");
    const repoEl = document.getElementById("sgf-repo");
    const includeTechStackEl = document.getElementById("sgf-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sgf-include-collections");
    const summaryEl = document.getElementById("sgf-summary");
    const payloadEl = document.getElementById("sgf-payload-code");
    const curlEl = document.getElementById("sgf-curl-code");
    const ciLabelEl = document.getElementById("sgf-ci-label");
    const ciCodeEl = document.getElementById("sgf-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sgf-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_GRAFANA_CI_PRESETS["gf-allbirds"].note;

    function render() {
      const out = buildShopifyGrafanaCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        annotationMode: annotationModeEl ? annotationModeEl.value : "changes-only",
        dashboardUid: dashboardUidEl ? dashboardUidEl.value : "",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sgf-preset") || "gf-allbirds";
        const preset = SHOPIFY_GRAFANA_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (annotationModeEl) annotationModeEl.value = preset.annotationMode;
        if (dashboardUidEl) dashboardUidEl.value = preset.dashboardUid;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      annotationModeEl,
      dashboardUidEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyGrafanaCi();

  const SHOPIFY_GCHAT_CI_PRESETS = {
    "gc-allbirds": {
      mode: "shopify-gchat",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "discounted-only",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and posts a Google Chat webhook card when discounted products appear.",
    },
    "gc-gymshark": {
      mode: "shopify-gchat",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "always",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and posts a Google Chat catalog and tech-stack summary on every run.",
    },
    "gc-ci-gate": {
      mode: "shopify-gchat-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-gchat.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, posts an optional Google Chat webhook, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyGchatCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-gchat-ci" ? "shopify-gchat-ci" : "shopify-gchat";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode =
      o.alertMode === "always" || o.alertMode === "changes-only"
        ? o.alertMode
        : "discounted-only";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-gchat-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-gchat.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-gchat.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-gchat.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export GOOGLE_CHAT_WEBHOOK_URL="https://chat.googleapis.com/v1/spaces/..."\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-gchat.json (Google Chat Incoming Webhook)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyGchatCi() {
    const modeEl = document.getElementById("sgc-mode");
    const storeUrlEl = document.getElementById("sgc-store-url");
    const maxProductsEl = document.getElementById("sgc-max-products");
    const alertModeEl = document.getElementById("sgc-alert-mode");
    const failOnChangesEl = document.getElementById("sgc-fail-on-changes");
    const repoEl = document.getElementById("sgc-repo");
    const includeTechStackEl = document.getElementById("sgc-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sgc-include-collections");
    const summaryEl = document.getElementById("sgc-summary");
    const payloadEl = document.getElementById("sgc-payload-code");
    const curlEl = document.getElementById("sgc-curl-code");
    const ciLabelEl = document.getElementById("sgc-ci-label");
    const ciCodeEl = document.getElementById("sgc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sgc-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_GCHAT_CI_PRESETS["gc-allbirds"].note;

    function render() {
      const out = buildShopifyGchatCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sgc-preset") || "gc-allbirds";
        const preset = SHOPIFY_GCHAT_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyGchatCi();

  const SHOPIFY_TELEGRAM_CI_PRESETS = {
    "tg-allbirds": {
      mode: "shopify-telegram",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "discounted-only",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and posts a Telegram Bot sendMessage alert when discounted products appear.",
    },
    "tg-gymshark": {
      mode: "shopify-telegram",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "always",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and posts a Telegram catalog and tech-stack summary on every run.",
    },
    "tg-ci-gate": {
      mode: "shopify-telegram-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-telegram.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, posts an optional Telegram Bot alert, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyTelegramCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-telegram-ci" ? "shopify-telegram-ci" : "shopify-telegram";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode =
      o.alertMode === "always" || o.alertMode === "changes-only"
        ? o.alertMode
        : "discounted-only";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-telegram-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-telegram.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-telegram.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-telegram.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export TELEGRAM_BOT_TOKEN="<your-telegram-bot-token>"\n' +
      'export TELEGRAM_CHAT_ID="<your-telegram-chat-id>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-telegram.json (Telegram Bot API)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyTelegramCi() {
    const modeEl = document.getElementById("sgt-mode");
    const storeUrlEl = document.getElementById("sgt-store-url");
    const maxProductsEl = document.getElementById("sgt-max-products");
    const alertModeEl = document.getElementById("sgt-alert-mode");
    const failOnChangesEl = document.getElementById("sgt-fail-on-changes");
    const repoEl = document.getElementById("sgt-repo");
    const includeTechStackEl = document.getElementById("sgt-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sgt-include-collections");
    const summaryEl = document.getElementById("sgt-summary");
    const payloadEl = document.getElementById("sgt-payload-code");
    const curlEl = document.getElementById("sgt-curl-code");
    const ciLabelEl = document.getElementById("sgt-ci-label");
    const ciCodeEl = document.getElementById("sgt-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sgt-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_TELEGRAM_CI_PRESETS["tg-allbirds"].note;

    function render() {
      const out = buildShopifyTelegramCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sgt-preset") || "tg-allbirds";
        const preset = SHOPIFY_TELEGRAM_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyTelegramCi();

  const SHOPIFY_RESEND_CI_PRESETS = {
    "rs-allbirds": {
      mode: "shopify-resend",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "discounted-only",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Allbirds at 256 MB (0.25 CU) and sends a Resend HTML email alert when discounted products appear.",
    },
    "rs-gymshark": {
      mode: "shopify-resend",
      storeUrl: "https://gymshark.com",
      maxProducts: 100,
      alertMode: "always",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans Gymshark at 256 MB (0.25 CU) and sends a Resend catalog and tech-stack digest email on every run.",
    },
    "rs-ci-gate": {
      mode: "shopify-resend-ci",
      storeUrl: "https://allbirds.com",
      maxProducts: 25,
      alertMode: "changes-only",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-resend.yml in GitHub Actions at 256 MB, writes a catalog table to $GITHUB_STEP_SUMMARY, sends an optional Resend email alert, and fails CI if fail_on_changes=true.",
    },
  };

  function buildShopifyResendCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-resend-ci" ? "shopify-resend-ci" : "shopify-resend";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax = o.maxProducts !== undefined ? Number(o.maxProducts) : 25;
    const maxProducts =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode =
      o.alertMode === "always" || o.alertMode === "changes-only"
        ? o.alertMode
        : "discounted-only";
    const failOnChanges =
      String(o.failOnChanges) === "true" ? "true" : "false";
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const includeTechStack =
      o.includeTechStack !== undefined ? Boolean(o.includeTechStack) : true;
    const includeCollections =
      o.includeCollections !== undefined ? Boolean(o.includeCollections) : true;

    const payload = {
      storeUrls: [storeUrl],
      maxProductsPerStore: maxProducts,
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

    if (mode === "shopify-resend-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-resend.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProducts) +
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
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-resend.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-resend.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export RESEND_API_KEY="<your-resend-api-key>"\n' +
      'export RESEND_TO_EMAIL="alerts@example.com"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProducts) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: shopify-catalog-resend.json (Resend Email API)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyResendCi() {
    const modeEl = document.getElementById("sgr-mode");
    const storeUrlEl = document.getElementById("sgr-store-url");
    const maxProductsEl = document.getElementById("sgr-max-products");
    const alertModeEl = document.getElementById("sgr-alert-mode");
    const failOnChangesEl = document.getElementById("sgr-fail-on-changes");
    const repoEl = document.getElementById("sgr-repo");
    const includeTechStackEl = document.getElementById("sgr-include-tech-stack");
    const includeCollectionsEl = document.getElementById("sgr-include-collections");
    const summaryEl = document.getElementById("sgr-summary");
    const payloadEl = document.getElementById("sgr-payload-code");
    const curlEl = document.getElementById("sgr-curl-code");
    const ciLabelEl = document.getElementById("sgr-ci-label");
    const ciCodeEl = document.getElementById("sgr-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-sgr-preset]"));

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_RESEND_CI_PRESETS["rs-allbirds"].note;

    function render() {
      const out = buildShopifyResendCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProducts: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl ? includeTechStackEl.checked : true,
        includeCollections: includeCollectionsEl ? includeCollectionsEl.checked : true,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-sgr-preset") || "rs-allbirds";
        const preset = SHOPIFY_RESEND_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) maxProductsEl.value = String(preset.maxProducts);
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) includeTechStackEl.checked = Boolean(preset.includeTechStack);
        if (includeCollectionsEl) includeCollectionsEl.checked = Boolean(preset.includeCollections);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyResendCi();

  const SLA_NTFY_CI_PRESETS = {
    "sla-ntfy-github": {
      mode: "sla-ntfy-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-ntfy-snapshots",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnIncidents: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and sends an ntfy.sh push alert when incidents or component statuses change or degrade.",
    },
    "sla-ntfy-cloudflare": {
      mode: "sla-ntfy-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-ntfy-snapshots",
      alertMode: "always",
      maxIncidents: 20,
      includeResolved: true,
      failOnIncidents: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) with resolved incidents included and sends an ntfy.sh summary push on every run.",
    },
    "sla-ntfy-ci": {
      mode: "sla-ntfy-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-ntfy",
      alertMode: "degraded-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnIncidents: true,
      note: "Runs status-page-sla-ntfy.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, sends an optional ntfy.sh push alert, and fails on active incidents.",
    },
  };

  function buildSlaNtfyCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-ntfy-ci" ? "sla-ntfy-ci" : "sla-ntfy-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-ntfy-snapshots";
    const alertMode =
      o.alertMode === "always" || o.alertMode === "degraded-only"
        ? o.alertMode
        : "changes-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnIncidents = Boolean(o.failOnIncidents);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-ntfy-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-ntfy.yml \\\n" +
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
        '  -f fail_on_incidents="' +
        (failOnIncidents ? "true" : "false") +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-ntfy.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-ntfy.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export NTFY_TOPIC="<your-ntfy-topic>"\n' +
      '# Optional: export NTFY_BASE_URL="https://ntfy.sh" and NTFY_TOKEN="<your-ntfy-token>"\n' +
      "# 3. Configure Run Status Page SLA Monitor (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-ntfy.json (ntfy.sh Push)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaNtfyCi() {
    const modeEl = document.getElementById("snc-mode");
    const statusUrlEl = document.getElementById("snc-status-url");
    const snapshotKeyEl = document.getElementById("snc-snapshot-key");
    const repoEl = document.getElementById("snc-repo");
    const alertModeEl = document.getElementById("snc-alert-mode");
    const maxIncidentsEl = document.getElementById("snc-max-incidents");
    const includeResolvedEl = document.getElementById("snc-include-resolved");
    const failIncidentsEl = document.getElementById("snc-fail-incidents");
    const summaryEl = document.getElementById("snc-summary");
    const payloadEl = document.getElementById("snc-payload-code");
    const curlEl = document.getElementById("snc-curl-code");
    const ciLabelEl = document.getElementById("snc-ci-label");
    const ciCodeEl = document.getElementById("snc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-snc-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_NTFY_CI_PRESETS["sla-ntfy-github"].note;

    function render() {
      const out = buildSlaNtfyCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnIncidents: failIncidentsEl ? failIncidentsEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-snc-preset") || "sla-ntfy-github";
        const preset = SLA_NTFY_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failIncidentsEl) failIncidentsEl.checked = Boolean(preset.failOnIncidents);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      alertModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failIncidentsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaNtfyCi();

  const SHOPIFY_MATTERMOST_CI_PRESETS = {
    "mm-allbirds": {
      mode: "shopify-mattermost",
      storeUrl: "https://allbirds.com",
      maxProductsPerStore: 25,
      alertMode: "discounted-only",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans allbirds.com at 256 MB ($0.005/store) and posts a Mattermost incoming webhook alert when discounted products or tech-stack signals appear.",
    },
    "mm-gymshark": {
      mode: "shopify-mattermost",
      storeUrl: "https://www.gymshark.com",
      maxProductsPerStore: 50,
      alertMode: "always",
      failOnChanges: "false",
      includeTechStack: true,
      includeCollections: true,
      note: "Scans gymshark.com (50 products) at 256 MB ($0.005/store) and sends a Mattermost catalog and tech-stack summary on every scheduled run.",
    },
    "mm-ci-gate": {
      mode: "shopify-mattermost-ci",
      storeUrl: "https://allbirds.com",
      maxProductsPerStore: 25,
      alertMode: "changes-only",
      failOnChanges: "true",
      includeTechStack: true,
      includeCollections: true,
      note: "Runs shopify-catalog-mattermost.yml in GitHub Actions at 256 MB ($0.005/store), writes a GITHUB_STEP_SUMMARY table, sends an optional Mattermost alert, and fails on discounted or OOS items.",
    },
  };

  function buildShopifyMattermostCiSnippets(opts) {
    const o = opts || {};
    const mode =
      o.mode === "shopify-mattermost-ci"
        ? "shopify-mattermost-ci"
        : "shopify-mattermost";
    const storeUrl =
      (o.storeUrl ? String(o.storeUrl).trim() : "") || "https://allbirds.com";
    const parsedMax =
      o.maxProductsPerStore !== undefined ? Number(o.maxProductsPerStore) : 25;
    const maxProductsPerStore =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(5000, Math.floor(parsedMax))
        : 25;
    const alertMode =
      o.alertMode === "always" || o.alertMode === "changes-only"
        ? o.alertMode
        : "discounted-only";
    const failOnChanges = String(o.failOnChanges) === "true" ? "true" : "false";
    const includeTechStack = o.includeTechStack !== false;
    const includeCollections = o.includeCollections !== false;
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

    if (mode === "shopify-mattermost-ci") {
      const storeUrlsFlag = JSON.stringify([storeUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run shopify-catalog-mattermost.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f store_urls_json="' +
        storeUrlsFlag +
        '" \\\n' +
        '  -f max_products_per_store="' +
        String(maxProductsPerStore) +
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
        failOnChanges +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run shopify-catalog-mattermost.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/shopify-catalog-mattermost.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export MATTERMOST_WEBHOOK_URL="https://mattermost.example.com/hooks/<hook-id>"\n' +
      "# 3. Configure Scan Public Shopify Store (Apify) node with:\n" +
      "#    storeUrls: " +
      JSON.stringify([storeUrl]) +
      " | maxProductsPerStore: " +
      String(maxProductsPerStore) +
      " | includeTechStack: " +
      String(includeTechStack) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel:
        "n8n workflow: shopify-catalog-mattermost.json (Mattermost Webhook)",
      ciCommand: n8nCommand,
    };
  }

  function initShopifyMattermostCi() {
    const modeEl = document.getElementById("smm-mode");
    const storeUrlEl = document.getElementById("smm-store-url");
    const maxProductsEl = document.getElementById("smm-max-products");
    const alertModeEl = document.getElementById("smm-alert-mode");
    const failOnChangesEl = document.getElementById("smm-fail-on-changes");
    const repoEl = document.getElementById("smm-repo");
    const includeTechStackEl = document.getElementById("smm-include-tech-stack");
    const includeCollectionsEl = document.getElementById(
      "smm-include-collections"
    );
    const summaryEl = document.getElementById("smm-summary");
    const payloadEl = document.getElementById("smm-payload-code");
    const curlEl = document.getElementById("smm-curl-code");
    const ciLabelEl = document.getElementById("smm-ci-label");
    const ciCodeEl = document.getElementById("smm-ci-code");
    const presetBtns = Array.from(
      document.querySelectorAll("[data-smm-preset]")
    );

    if (!modeEl || !storeUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SHOPIFY_MATTERMOST_CI_PRESETS["mm-allbirds"].note;

    function render() {
      const out = buildShopifyMattermostCiSnippets({
        mode: modeEl.value,
        storeUrl: storeUrlEl.value,
        maxProductsPerStore: maxProductsEl ? maxProductsEl.value : 25,
        alertMode: alertModeEl ? alertModeEl.value : "discounted-only",
        failOnChanges: failOnChangesEl ? failOnChangesEl.value : "false",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        includeTechStack: includeTechStackEl
          ? includeTechStackEl.checked
          : true,
        includeCollections: includeCollectionsEl
          ? includeCollectionsEl.checked
          : true,
      });

      payloadEl.textContent = JSON.stringify(out.payload, null, 2);
      curlEl.textContent = out.curlSnippet;
      if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
      ciCodeEl.textContent = out.ciCommand;
      if (summaryEl) {
        summaryEl.textContent =
          activeNote +
          " Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.";
      }
    }

    for (const btn of presetBtns) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-smm-preset") || "mm-allbirds";
        const preset = SHOPIFY_MATTERMOST_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        storeUrlEl.value = preset.storeUrl;
        if (maxProductsEl) {
          maxProductsEl.value = String(preset.maxProductsPerStore);
        }
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (failOnChangesEl) failOnChangesEl.value = preset.failOnChanges;
        if (includeTechStackEl) {
          includeTechStackEl.checked = Boolean(preset.includeTechStack);
        }
        if (includeCollectionsEl) {
          includeCollectionsEl.checked = Boolean(preset.includeCollections);
        }
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      storeUrlEl,
      maxProductsEl,
      alertModeEl,
      failOnChangesEl,
      repoEl,
      includeTechStackEl,
      includeCollectionsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt =
        el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initShopifyMattermostCi();

  const SLA_ZULIP_CI_PRESETS = {
    "sla-zulip-github": {
      mode: "sla-zulip-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-zulip-snapshots",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnIncidents: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and posts a Zulip incoming webhook via ZULIP_WEBHOOK_URL only when incidents or component statuses change or degrade.",
    },
    "sla-zulip-cloudflare": {
      mode: "sla-zulip-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-zulip-snapshots",
      alertMode: "always",
      maxIncidents: 25,
      includeResolved: true,
      failOnIncidents: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) including resolved incidents for MTTR tracking and posts a Zulip summary webhook on every run.",
    },
    "sla-zulip-ci": {
      mode: "sla-zulip-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-zulip",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnIncidents: true,
      note: "Runs status-page-sla-zulip.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Zulip webhook alert, and fails on active incidents.",
    },
  };

  function buildSlaZulipCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-zulip-ci" ? "sla-zulip-ci" : "sla-zulip-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-zulip-snapshots";
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnIncidents = Boolean(o.failOnIncidents);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-zulip-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-zulip.yml \\\n" +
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
        '  -f fail_on_incidents="' +
        (failOnIncidents ? "true" : "false") +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-zulip.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-zulip.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export ZULIP_WEBHOOK_URL="<your-zulip-incoming-webhook-url>"\n' +
      "# 3. Configure Run Status Page SLA Monitor (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-zulip.json (Zulip Webhook)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaZulipCi() {
    const modeEl = document.getElementById("szc-mode");
    const statusUrlEl = document.getElementById("szc-status-url");
    const snapshotKeyEl = document.getElementById("szc-snapshot-key");
    const repoEl = document.getElementById("szc-repo");
    const alertModeEl = document.getElementById("szc-alert-mode");
    const maxIncidentsEl = document.getElementById("szc-max-incidents");
    const includeResolvedEl = document.getElementById("szc-include-resolved");
    const failIncidentsEl = document.getElementById("szc-fail-incidents");
    const summaryEl = document.getElementById("szc-summary");
    const payloadEl = document.getElementById("szc-payload-code");
    const curlEl = document.getElementById("szc-curl-code");
    const ciLabelEl = document.getElementById("szc-ci-label");
    const ciCodeEl = document.getElementById("szc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-szc-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_ZULIP_CI_PRESETS["sla-zulip-github"].note;

    function render() {
      const out = buildSlaZulipCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnIncidents: failIncidentsEl ? failIncidentsEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-szc-preset") || "sla-zulip-github";
        const preset = SLA_ZULIP_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failIncidentsEl) failIncidentsEl.checked = Boolean(preset.failOnIncidents);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      alertModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failIncidentsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaZulipCi();

  const SLA_ROCKETCHAT_CI_PRESETS = {
    "sla-rocketchat-github": {
      mode: "sla-rocketchat-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-rocketchat-snapshots",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnDegraded: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and posts a Rocket.Chat incoming webhook via ROCKETCHAT_WEBHOOK_URL only when incidents or component statuses change or degrade.",
    },
    "sla-rocketchat-cloudflare": {
      mode: "sla-rocketchat-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-rocketchat-snapshots",
      alertMode: "always",
      maxIncidents: 25,
      includeResolved: true,
      failOnDegraded: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) including resolved incidents for MTTR tracking and posts a Rocket.Chat summary webhook on every run.",
    },
    "sla-rocketchat-ci": {
      mode: "sla-rocketchat-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-rocketchat",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnDegraded: true,
      note: "Runs status-page-sla-rocketchat.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Rocket.Chat webhook alert, and fails on degraded components or active incidents.",
    },
  };

  function buildSlaRocketchatCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-rocketchat-ci" ? "sla-rocketchat-ci" : "sla-rocketchat-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-rocketchat-snapshots";
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnDegraded = Boolean(o.failOnDegraded);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-rocketchat-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-rocketchat.yml \\\n" +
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
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-rocketchat.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-rocketchat.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export ROCKETCHAT_WEBHOOK_URL="https://rocketchat.example.com/hooks/<token>"\n' +
      "# 3. Configure Run Status Page SLA Monitor (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-rocketchat.json (Rocket.Chat Webhook)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaRocketchatCi() {
    const modeEl = document.getElementById("slarc-mode");
    const statusUrlEl = document.getElementById("slarc-status-url");
    const snapshotKeyEl = document.getElementById("slarc-snapshot-key");
    const repoEl = document.getElementById("slarc-repo");
    const alertModeEl = document.getElementById("slarc-alert-mode");
    const maxIncidentsEl = document.getElementById("slarc-max-incidents");
    const includeResolvedEl = document.getElementById("slarc-include-resolved");
    const failDegradedEl = document.getElementById("slarc-fail-degraded");
    const summaryEl = document.getElementById("slarc-summary");
    const payloadEl = document.getElementById("slarc-payload-code");
    const curlEl = document.getElementById("slarc-curl-code");
    const ciLabelEl = document.getElementById("slarc-ci-label");
    const ciCodeEl = document.getElementById("slarc-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-slarc-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_ROCKETCHAT_CI_PRESETS["sla-rocketchat-github"].note;

    function render() {
      const out = buildSlaRocketchatCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-slarc-preset") || "sla-rocketchat-github";
        const preset = SLA_ROCKETCHAT_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      alertModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failDegradedEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaRocketchatCi();

  const SLA_GITLAB_ISSUE_CI_PRESETS = {
    "sla-gitlab-issue-github": {
      mode: "sla-gitlab-issue-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-gitlab-issue-snapshots",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnDegraded: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and opens a GitLab Issue via GITLAB_PROJECT_ID and PRIVATE-TOKEN only when incidents or component statuses change or degrade.",
    },
    "sla-gitlab-issue-cloudflare": {
      mode: "sla-gitlab-issue-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-gitlab-issue-snapshots",
      alertMode: "always",
      maxIncidents: 25,
      includeResolved: true,
      failOnDegraded: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) including resolved incidents for MTTR tracking and opens a GitLab Issue summary on every run.",
    },
    "sla-gitlab-issue-ci": {
      mode: "sla-gitlab-issue-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-gitlab-issue",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnDegraded: true,
      note: "Runs status-page-sla-gitlab-issue.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, opens an optional GitLab Issue via GitLab REST API v4, and fails on degraded components or active incidents.",
    },
  };

  function buildSlaGitlabIssueCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-gitlab-issue-ci" ? "sla-gitlab-issue-ci" : "sla-gitlab-issue-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-gitlab-issue-snapshots";
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnDegraded = Boolean(o.failOnDegraded);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-gitlab-issue-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-gitlab-issue.yml \\\n" +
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
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-gitlab-issue.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-gitlab-issue.json\n" +
      "# 2. Export env vars (Authorization: Bearer & PRIVATE-TOKEN header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export GITLAB_PROJECT_ID="<your-gitlab-project-id>"\n' +
      'export GITLAB_TOKEN="<your-gitlab-token>"\n' +
      "# 3. Configure Fetch & Diff Status Page (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-gitlab-issue.json (GitLab Issues API v4)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaGitlabIssueCi() {
    const modeEl = document.getElementById("slagi-mode");
    const statusUrlEl = document.getElementById("slagi-status-url");
    const snapshotKeyEl = document.getElementById("slagi-snapshot-key");
    const repoEl = document.getElementById("slagi-repo");
    const alertModeEl = document.getElementById("slagi-alert-mode");
    const maxIncidentsEl = document.getElementById("slagi-max-incidents");
    const includeResolvedEl = document.getElementById("slagi-include-resolved");
    const failDegradedEl = document.getElementById("slagi-fail-degraded");
    const summaryEl = document.getElementById("slagi-summary");
    const payloadEl = document.getElementById("slagi-payload-code");
    const curlEl = document.getElementById("slagi-curl-code");
    const ciLabelEl = document.getElementById("slagi-ci-label");
    const ciCodeEl = document.getElementById("slagi-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-slagi-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_GITLAB_ISSUE_CI_PRESETS["sla-gitlab-issue-github"].note;

    function render() {
      const out = buildSlaGitlabIssueCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-slagi-preset") || "sla-gitlab-issue-github";
        const preset = SLA_GITLAB_ISSUE_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      alertModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failDegradedEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaGitlabIssueCi();

  const SLA_MATRIX_ALERT_CI_PRESETS = {
    "sla-matrix-github": {
      mode: "sla-matrix-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-matrix-snapshots",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnIncidents: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and posts a Matrix Client-Server API v3 room message via MATRIX_ROOM_ID and Authorization: Bearer MATRIX_ACCESS_TOKEN only when incidents or component statuses change or degrade.",
    },
    "sla-matrix-cloudflare": {
      mode: "sla-matrix-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-matrix-snapshots",
      alertMode: "always",
      maxIncidents: 25,
      includeResolved: true,
      failOnIncidents: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) including resolved incidents for MTTR tracking and posts a Matrix room summary on every run.",
    },
    "sla-matrix-ci": {
      mode: "sla-matrix-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-matrix",
      alertMode: "changes-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnIncidents: true,
      note: "Runs status-page-sla-matrix.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, posts an optional Matrix Client-Server API v3 room message, and fails on active incidents, degraded components, or status changes.",
    },
  };

  function buildSlaMatrixAlertCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-matrix-ci" ? "sla-matrix-ci" : "sla-matrix-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-matrix-snapshots";
    const alertMode = o.alertMode === "always" ? "always" : "changes-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnIncidents = Boolean(o.failOnIncidents);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-matrix-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-matrix.yml \\\n" +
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
        '  -f fail_on_incidents="' +
        (failOnIncidents ? "true" : "false") +
        '"';

      return {
        mode: mode,
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-matrix.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-matrix.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export MATRIX_HOMESERVER_URL="https://matrix.org"\n' +
      'export MATRIX_ROOM_ID="!<room-id>:matrix.org"\n' +
      'export MATRIX_ACCESS_TOKEN="<your-matrix-access-token>"\n' +
      "# 3. Configure Fetch & Diff Status Page (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-matrix.json (Matrix Client-Server API v3)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaMatrixAlertCi() {
    const modeEl = document.getElementById("slamatrix-mode");
    const statusUrlEl = document.getElementById("slamatrix-status-url");
    const snapshotKeyEl = document.getElementById("slamatrix-snapshot-key");
    const repoEl = document.getElementById("slamatrix-repo");
    const alertModeEl = document.getElementById("slamatrix-alert-mode");
    const maxIncidentsEl = document.getElementById("slamatrix-max-incidents");
    const includeResolvedEl = document.getElementById("slamatrix-include-resolved");
    const failIncidentsEl = document.getElementById("slamatrix-fail-incidents");
    const summaryEl = document.getElementById("slamatrix-summary");
    const payloadEl = document.getElementById("slamatrix-payload-code");
    const curlEl = document.getElementById("slamatrix-curl-code");
    const ciLabelEl = document.getElementById("slamatrix-ci-label");
    const ciCodeEl = document.getElementById("slamatrix-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-slamatrix-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_MATRIX_ALERT_CI_PRESETS["sla-matrix-github"].note;

    function render() {
      const out = buildSlaMatrixAlertCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        alertMode: alertModeEl ? alertModeEl.value : "changes-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnIncidents: failIncidentsEl ? failIncidentsEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-slamatrix-preset") || "sla-matrix-github";
        const preset = SLA_MATRIX_ALERT_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (alertModeEl) alertModeEl.value = preset.alertMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failIncidentsEl) failIncidentsEl.checked = Boolean(preset.failOnIncidents);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      alertModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failIncidentsEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaMatrixAlertCi();

  const SLA_SUPABASE_SYNC_CI_PRESETS = {
    "sla-supabase-github": {
      mode: "sla-supabase-n8n",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "status-page-sla-supabase-snapshots",
      supabaseTable: "status_page_sla_events",
      syncMode: "degraded-only",
      maxIncidents: 20,
      includeResolved: false,
      failOnDegraded: false,
      note: "Polls GitHub Status every 15 minutes at 256 MB ($0.005/feed) and inserts a Supabase PostgREST row via SUPABASE_URL/rest/v1/SUPABASE_TABLE with apikey and Authorization: Bearer SUPABASE_SERVICE_ROLE_KEY only when incidents or component statuses change or degrade.",
    },
    "sla-supabase-cloudflare": {
      mode: "sla-supabase-n8n",
      statusUrl: "https://www.cloudflarestatus.com/api/v2/summary.json",
      snapshotStoreKey: "cloudflare-sla-supabase-snapshots",
      supabaseTable: "status_page_sla_events",
      syncMode: "always",
      maxIncidents: 25,
      includeResolved: true,
      failOnDegraded: false,
      note: "Monitors Cloudflare Status at 256 MB ($0.005/feed) including resolved incidents for MTTR tracking and inserts a Supabase PostgREST summary row on every run.",
    },
    "sla-supabase-ci": {
      mode: "sla-supabase-ci",
      statusUrl: "https://www.githubstatus.com/api/v2/summary.json",
      snapshotStoreKey: "github-actions-sla-supabase",
      supabaseTable: "status_page_sla_events",
      syncMode: "degraded-only",
      maxIncidents: 20,
      includeResolved: true,
      failOnDegraded: true,
      note: "Runs status-page-sla-supabase.yml in GitHub Actions at 256 MB ($0.005/feed), writes a GITHUB_STEP_SUMMARY SLA table, inserts an optional Supabase PostgREST row, and fails on degraded components or active incidents.",
    },
  };

  function buildSlaSupabaseSyncCiSnippets(opts) {
    const o = opts || {};
    const mode = o.mode === "sla-supabase-ci" ? "sla-supabase-ci" : "sla-supabase-n8n";
    const statusUrl =
      (o.statusUrl ? String(o.statusUrl).trim() : "") ||
      "https://www.githubstatus.com/api/v2/summary.json";
    const snapshotStoreKey =
      (o.snapshotStoreKey ? String(o.snapshotStoreKey).trim() : "") ||
      "status-page-sla-supabase-snapshots";
    const supabaseTable =
      (o.supabaseTable ? String(o.supabaseTable).trim() : "") ||
      "status_page_sla_events";
    const syncMode = o.syncMode === "always" ? "always" : "degraded-only";
    const includeResolved = Boolean(o.includeResolved);
    const failOnDegraded = Boolean(o.failOnDegraded);
    const repo =
      (o.repo ? String(o.repo).trim() : "") || "thienphucnt/apify-mcp-utilities";
    const parsedMax = o.maxIncidents !== undefined ? Number(o.maxIncidents) : 20;
    const maxIncidents =
      Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(100, Math.floor(parsedMax))
        : 20;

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

    if (mode === "sla-supabase-ci") {
      const statusUrlsFlag = JSON.stringify([statusUrl]).replace(/"/g, '\\"');
      const ciCommand =
        "gh workflow run status-page-sla-supabase.yml \\\n" +
        '  --repo "' +
        repo.replace(/"/g, '\\"') +
        '" \\\n' +
        '  -f status_urls_json="' +
        statusUrlsFlag +
        '" \\\n' +
        '  -f supabase_table="' +
        supabaseTable.replace(/"/g, '\\"') +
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
        payload: payload,
        curlSnippet: curlSnippet,
        ciLabel: "GitHub Actions: gh workflow run status-page-sla-supabase.yml",
        ciCommand: ciCommand,
      };
    }

    const n8nCommand =
      "# 1. Import n8n/status-page-sla-supabase.json\n" +
      "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
      'export APIFY_TOKEN="<your-apify-token>"\n' +
      'export SUPABASE_URL="https://your-project.supabase.co"\n' +
      'export SUPABASE_SERVICE_ROLE_KEY="<your-supabase-service-role-key>"\n' +
      'export SUPABASE_TABLE="' +
      supabaseTable.replace(/"/g, '\\"') +
      '"\n' +
      "# 3. Configure Fetch & Diff Status Page (Apify) node with:\n" +
      "#    statusUrls: " +
      JSON.stringify([statusUrl]) +
      " | snapshotStoreKey: " +
      snapshotStoreKey +
      " | includeResolved: " +
      String(includeResolved) +
      " | memory=256";

    return {
      mode: mode,
      payload: payload,
      curlSnippet: curlSnippet,
      ciLabel: "n8n workflow: status-page-sla-supabase.json (Supabase PostgREST)",
      ciCommand: n8nCommand,
    };
  }

  function initSlaSupabaseSyncCi() {
    const modeEl = document.getElementById("slasupabase-mode");
    const statusUrlEl = document.getElementById("slasupabase-status-url");
    const snapshotKeyEl = document.getElementById("slasupabase-snapshot-key");
    const repoEl = document.getElementById("slasupabase-repo");
    const supabaseTableEl = document.getElementById("slasupabase-supabase-table");
    const syncModeEl = document.getElementById("slasupabase-sync-mode");
    const maxIncidentsEl = document.getElementById("slasupabase-max-incidents");
    const includeResolvedEl = document.getElementById("slasupabase-include-resolved");
    const failDegradedEl = document.getElementById("slasupabase-fail-degraded");
    const summaryEl = document.getElementById("slasupabase-summary");
    const payloadEl = document.getElementById("slasupabase-payload-code");
    const curlEl = document.getElementById("slasupabase-curl-code");
    const ciLabelEl = document.getElementById("slasupabase-ci-label");
    const ciCodeEl = document.getElementById("slasupabase-ci-code");
    const presetBtns = Array.from(document.querySelectorAll("[data-slasupabase-preset]"));

    if (!modeEl || !statusUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

    let activeNote = SLA_SUPABASE_SYNC_CI_PRESETS["sla-supabase-github"].note;

    function render() {
      const out = buildSlaSupabaseSyncCiSnippets({
        mode: modeEl.value,
        statusUrl: statusUrlEl.value,
        snapshotStoreKey: snapshotKeyEl ? snapshotKeyEl.value : "",
        repo: repoEl ? repoEl.value : "thienphucnt/apify-mcp-utilities",
        supabaseTable: supabaseTableEl ? supabaseTableEl.value : "status_page_sla_events",
        syncMode: syncModeEl ? syncModeEl.value : "degraded-only",
        maxIncidents: maxIncidentsEl ? maxIncidentsEl.value : 20,
        includeResolved: includeResolvedEl ? includeResolvedEl.checked : false,
        failOnDegraded: failDegradedEl ? failDegradedEl.checked : false,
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
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-slasupabase-preset") || "sla-supabase-github";
        const preset = SLA_SUPABASE_SYNC_CI_PRESETS[key];
        if (!preset) return;
        for (const b of presetBtns) {
          b.classList.toggle("active", b === btn);
        }
        modeEl.value = preset.mode;
        statusUrlEl.value = preset.statusUrl;
        if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotStoreKey;
        if (supabaseTableEl) supabaseTableEl.value = preset.supabaseTable;
        if (syncModeEl) syncModeEl.value = preset.syncMode;
        if (maxIncidentsEl) maxIncidentsEl.value = String(preset.maxIncidents);
        if (includeResolvedEl) includeResolvedEl.checked = Boolean(preset.includeResolved);
        if (failDegradedEl) failDegradedEl.checked = Boolean(preset.failOnDegraded);
        activeNote = preset.note;
        render();
      });
    }

    [
      modeEl,
      statusUrlEl,
      snapshotKeyEl,
      repoEl,
      supabaseTableEl,
      syncModeEl,
      maxIncidentsEl,
      includeResolvedEl,
      failDegradedEl,
    ].forEach(function (el) {
      if (!el) return;
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, render);
    });

    render();
  }

  initSlaSupabaseSyncCi();
})();
