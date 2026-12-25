#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_MANIFESTS_DIR = path.resolve(__dirname, "../../mcp-manifests");

/**
 * Full parameter definitions aligned with each Actor's src/mcp.ts Zod schemas.
 * Used to enrich distribution/mcp-manifests/*.json (which list tool names,
 * descriptions, and requiredArgs) into provider-ready function-calling schemas.
 */
const TOOL_PARAMETER_SCHEMAS = {
  get_shopify_catalog: {
    properties: {
      storeUrl: {
        type: "string",
        description: "Public Shopify storefront URL (e.g. https://allbirds.com).",
      },
      maxProducts: {
        type: "integer",
        description: "Maximum products to extract (1-1000, default 100).",
        default: 100,
      },
      includeTechStack: {
        type: "boolean",
        description: "Detect public Shopify theme and apps/pixels from homepage HTML.",
        default: true,
      },
      includeCollections: {
        type: "boolean",
        description: "Count public collections from /collections.json.",
        default: true,
      },
    },
    required: ["storeUrl"],
  },
  detect_shopify_stack: {
    properties: {
      storeUrl: {
        type: "string",
        description: "Public Shopify storefront URL (e.g. https://allbirds.com).",
      },
    },
    required: ["storeUrl"],
  },
  compare_shopify_catalog_summary: {
    properties: {
      storeUrls: {
        type: "array",
        items: { type: "string" },
        minItems: 2,
        maxItems: 5,
        description: "2 to 5 public Shopify store URLs to compare.",
      },
      maxProductsPerStore: {
        type: "integer",
        description: "Max products sampled per store (1-500, default 100).",
        default: 100,
      },
    },
    required: ["storeUrls"],
  },
  extract_saas_pricing: {
    properties: {
      url: {
        type: "string",
        description: "Public http/https URL of the SaaS pricing page.",
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
    },
    required: ["url"],
  },
  extract_saas_changelog: {
    properties: {
      url: {
        type: "string",
        description: "Public http/https URL of the SaaS changelog page or RSS/Atom feed.",
      },
      maxEntries: {
        type: "integer",
        description: "Maximum changelog entries to return (default 20).",
        default: 20,
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
    },
    required: ["url"],
  },
  diff_saas_snapshot: {
    properties: {
      domain: {
        type: "string",
        description: "Target SaaS domain name (e.g. linear.app).",
      },
      previousSnapshot: {
        type: ["object", "null"],
        description: "Prior extracted snapshot object, or null for an initial baseline.",
      },
      currentPricingTiers: {
        type: "array",
        items: { type: "object" },
        description: "Optional current normalized pricing tiers.",
      },
      currentChangelogEntries: {
        type: "array",
        items: { type: "object" },
        description: "Optional current normalized changelog entries.",
      },
      pricingUrl: {
        type: ["string", "null"],
        description: "Optional pricing page URL.",
      },
      changelogUrl: {
        type: ["string", "null"],
        description: "Optional changelog URL.",
      },
      rssUrl: {
        type: ["string", "null"],
        description: "Optional RSS/Atom feed URL.",
      },
    },
    required: ["domain", "previousSnapshot"],
  },
  summarize_openapi_spec: {
    properties: {
      specUrl: {
        type: "string",
        description: "Public HTTP/HTTPS URL to an OpenAPI JSON or YAML spec.",
      },
      specContent: {
        type: "string",
        description: "Optional raw OpenAPI JSON or YAML content string.",
      },
      includeSchemas: {
        type: "boolean",
        description: "Include compact component/definition schema summaries.",
        default: false,
      },
      maxEndpoints: {
        type: "integer",
        description: "Maximum endpoints to return (1..2000).",
        default: 200,
      },
      timeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds.",
        default: 15000,
      },
    },
    required: [],
  },
  diff_openapi_specs: {
    properties: {
      specUrl: {
        type: "string",
        description: "Current public OpenAPI spec URL.",
      },
      specContent: {
        type: "string",
        description: "Optional raw current OpenAPI JSON/YAML content.",
      },
      baselineSpecUrl: {
        type: "string",
        description: "Baseline public OpenAPI spec URL.",
      },
      baselineSpecContent: {
        type: "string",
        description: "Optional raw baseline OpenAPI JSON/YAML content.",
      },
      includeSchemas: {
        type: "boolean",
        description: "Include compact component/definition schema summaries.",
        default: false,
      },
      maxEndpoints: {
        type: "integer",
        description: "Maximum endpoints to return (1..2000).",
        default: 200,
      },
      timeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds.",
        default: 15000,
      },
    },
    required: [],
  },
  discover_openapi_url: {
    properties: {
      baseUrl: {
        type: "string",
        description: "Base HTTP/HTTPS URL of the API or developer docs domain.",
      },
      timeoutMs: {
        type: "integer",
        description: "Per-probe timeout in milliseconds.",
        default: 8000,
      },
    },
    required: ["baseUrl"],
  },
  check_status_page: {
    properties: {
      url: {
        type: "string",
        description:
          "Public http/https URL of the status endpoint (e.g., https://www.githubstatus.com/api/v2/summary.json or RSS feed).",
      },
      includeResolved: {
        type: "boolean",
        description: "Include resolved incidents (default false).",
        default: false,
      },
      maxIncidents: {
        type: "integer",
        description: "Maximum incidents to return (default 20).",
        default: 20,
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
    },
    required: ["url"],
  },
  diff_status_snapshot: {
    properties: {
      sourceUrl: {
        type: "string",
        description: "Status endpoint URL for the snapshots.",
      },
      previousSnapshot: {
        type: ["object", "null"],
        description: "Prior status snapshot object, or null for an initial baseline.",
      },
      currentSnapshot: {
        type: "object",
        description: "Current normalized status snapshot object.",
      },
    },
    required: ["sourceUrl", "previousSnapshot", "currentSnapshot"],
  },
  summarize_vendor_sla: {
    properties: {
      statusUrls: {
        type: "array",
        items: { type: "string" },
        description: "List of public vendor status URLs to aggregate.",
      },
      includeResolved: {
        type: "boolean",
        description: "Include resolved incidents (default false).",
        default: false,
      },
      maxIncidents: {
        type: "integer",
        description: "Maximum incidents to return per vendor (default 10).",
        default: 10,
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
    },
    required: ["statusUrls"],
  },
  fetch_federal_register: {
    properties: {
      query: {
        type: "string",
        description: "Optional keyword query for Federal Register documents.",
      },
      agencies: {
        type: "array",
        items: { type: "string" },
        description: "Optional Federal Register agency slugs.",
        default: [],
      },
      documentTypes: {
        type: "array",
        items: { type: "string" },
        description: "Optional document types (RULE, PRORULE, NOTICE, PRESDOCU).",
        default: [],
      },
      maxItems: {
        type: "integer",
        description: "Maximum normalized alerts to return (default 20).",
        default: 20,
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
      baseUrl: {
        type: "string",
        description: "Federal Register API documents endpoint.",
        default: "https://www.federalregister.gov/api/v1/documents.json",
      },
    },
    required: [],
  },
  fetch_sec_submissions: {
    properties: {
      cik: {
        type: "string",
        description: "Public company CIK (e.g., '0000320193' or '320193').",
      },
      forms: {
        type: "array",
        items: { type: "string" },
        description: "Optional SEC form types to include.",
        default: ["10-K", "10-Q", "8-K"],
      },
      secUserAgent: {
        type: "string",
        description: "Descriptive User-Agent following SEC fair-access policy.",
      },
      maxItems: {
        type: "integer",
        description: "Maximum normalized filings to return (default 20).",
        default: 20,
      },
      requestTimeoutMs: {
        type: "integer",
        description: "HTTP fetch timeout in milliseconds (default 15000).",
        default: 15000,
      },
      baseUrl: {
        type: "string",
        description: "SEC EDGAR submissions base URL.",
        default: "https://data.sec.gov/submissions",
      },
    },
    required: ["cik"],
  },
  diff_regulatory_alerts: {
    properties: {
      target: {
        type: "string",
        description: "Target identifier (e.g. CIK or agency feed key).",
      },
      previousAlerts: {
        type: ["array", "null"],
        items: { type: "object" },
        description: "Prior normalized alert array, or null for an initial baseline.",
      },
      currentAlerts: {
        type: "array",
        items: { type: "object" },
        description: "Current normalized alert array.",
      },
    },
    required: ["target", "previousAlerts", "currentAlerts"],
  },
};

const FALLBACK_MANIFESTS = [
  {
    slug: "openapi-docs-diff-mcp",
    mcpEndpoint: "https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp",
    pricing: { mcpToolCallUsd: 0.002 },
    tools: [
      {
        name: "summarize_openapi_spec",
        description:
          "Fetch and parse a public OpenAPI 2.0/3.0/3.1 JSON or YAML specification into a token-efficient structured endpoint, auth, and parameter summary.",
        requiredArgs: [],
      },
      {
        name: "diff_openapi_specs",
        description:
          "Compare a baseline and current public OpenAPI 2.0/3.0/3.1 JSON or YAML specification and classify breaking vs. non-breaking API changes.",
        requiredArgs: [],
      },
      {
        name: "discover_openapi_url",
        description:
          "Probe common public OpenAPI/Swagger endpoints (/openapi.json, /openapi.yaml, /swagger.json, /v3/api-docs, etc.) on a base API or docs domain.",
        requiredArgs: ["baseUrl"],
      },
    ],
  },
  {
    slug: "regulatory-feed-structurer",
    mcpEndpoint: "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
    pricing: { mcpToolCallUsd: 0.002 },
    tools: [
      {
        name: "fetch_federal_register",
        description:
          "Query and normalize public Federal Register documents (rules, proposed rules, notices) by agency slug, document type, or keyword.",
        requiredArgs: [],
      },
      {
        name: "fetch_sec_submissions",
        description:
          "Fetch and normalize recent SEC EDGAR public company filings (10-K, 10-Q, 8-K, etc.) for a CIK with compliant User-Agent header.",
        requiredArgs: ["cik"],
      },
      {
        name: "diff_regulatory_alerts",
        description:
          "Compare current normalized regulatory alerts against a prior baseline to surface only newly published rules or SEC filings.",
        requiredArgs: ["target", "previousAlerts", "currentAlerts"],
      },
    ],
  },
  {
    slug: "saas-pricing-changelog-monitor",
    mcpEndpoint: "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
    pricing: { mcpToolCallUsd: 0.003 },
    tools: [
      {
        name: "extract_saas_pricing",
        description:
          "Extract and normalize structured B2B SaaS pricing tiers (plan name, monthly/annual price, currency, billing unit, features) from a public pricing URL.",
        requiredArgs: ["url"],
      },
      {
        name: "extract_saas_changelog",
        description:
          "Extract normalized release notes and changelog entries from a public SaaS changelog HTML page or RSS/Atom feed.",
        requiredArgs: ["url"],
      },
      {
        name: "diff_saas_snapshot",
        description:
          "Compute a deterministic semantic diff (added/removed tiers, price changes, new changelog entries) between a prior snapshot and current extraction.",
        requiredArgs: ["domain", "previousSnapshot"],
      },
    ],
  },
  {
    slug: "shopify-catalog-techstack-mcp",
    mcpEndpoint: "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
    pricing: { mcpToolCallUsd: 0.002 },
    tools: [
      {
        name: "get_shopify_catalog",
        description:
          "Extract normalized public Shopify products, pricing/discount analytics, and optional app/pixel tech stack for a public storefront URL.",
        requiredArgs: ["storeUrl"],
      },
      {
        name: "detect_shopify_stack",
        description:
          "Fingerprint a public Shopify store's theme and installed public apps/pixels (Klaviyo, Yotpo, Judge.me, Recharge, Gorgias, GA4, Meta Pixel, etc.).",
        requiredArgs: ["storeUrl"],
      },
      {
        name: "compare_shopify_catalog_summary",
        description:
          "Compare catalog size, average price, discount share, and public tech stack across 2 to 5 public Shopify stores.",
        requiredArgs: ["storeUrls"],
      },
    ],
  },
  {
    slug: "status-page-sla-monitor",
    mcpEndpoint: "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
    pricing: { mcpToolCallUsd: 0.002 },
    tools: [
      {
        name: "check_status_page",
        description:
          "Fetch and normalize a public Statuspage.io / Atlassian, Instatus, or RSS/Atom status URL into structured component health and active incidents.",
        requiredArgs: ["url"],
      },
      {
        name: "diff_status_snapshot",
        description:
          "Compare a current vendor status snapshot against a prior baseline to surface new, updated, and resolved incidents plus component status changes.",
        requiredArgs: ["sourceUrl", "previousSnapshot", "currentSnapshot"],
      },
      {
        name: "summarize_vendor_sla",
        description:
          "Aggregate overall health, degraded components, and active incidents across multiple public vendor status URLs in one call.",
        requiredArgs: ["statusUrls"],
      },
    ],
  },
];

function loadManifests(manifestsDir) {
  if (!fs.existsSync(manifestsDir)) {
    return FALLBACK_MANIFESTS;
  }
  const files = fs
    .readdirSync(manifestsDir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  if (files.length === 0) {
    throw new Error(`No manifest JSON files found in ${manifestsDir}`);
  }
  return files.map((file) =>
    JSON.parse(fs.readFileSync(path.join(manifestsDir, file), "utf8")),
  );
}

function toGeminiSchema(prop) {
  const out = {};
  if (Array.isArray(prop.type)) {
    const nonNull = prop.type.find((t) => t !== "null") ?? "string";
    out.type = nonNull.toUpperCase();
    if (prop.type.includes("null")) {
      out.nullable = true;
    }
  } else if (typeof prop.type === "string") {
    out.type = prop.type.toUpperCase();
  }
  if (prop.description) {
    out.description = prop.description;
  }
  if (prop.items) {
    out.items = toGeminiSchema(prop.items);
  }
  return out;
}

function buildProviderSchemas(manifests) {
  const toolEndpoints = {};
  const openaiTools = [];
  const anthropicTools = [];
  const geminiDeclarations = [];

  for (const manifest of manifests) {
    for (const tool of manifest.tools) {
      const schemaDef = TOOL_PARAMETER_SCHEMAS[tool.name];
      if (!schemaDef) {
        throw new Error(`Missing parameter schema definition for tool: ${tool.name}`);
      }
      const requiredManifest = tool.requiredArgs ?? [];
      if (JSON.stringify(requiredManifest) !== JSON.stringify(schemaDef.required)) {
        throw new Error(
          `Required args mismatch for ${tool.name}: manifest=${JSON.stringify(requiredManifest)} vs schema=${JSON.stringify(schemaDef.required)}`,
        );
      }

      toolEndpoints[tool.name] = {
        actorSlug: manifest.slug,
        mcpEndpoint: manifest.mcpEndpoint,
        ppeEventName: "mcp-tool-call",
        mcpToolCallUsd: manifest.pricing?.mcpToolCallUsd ?? 0.002,
      };

      const jsonSchemaParams = {
        type: "object",
        properties: schemaDef.properties,
        required: schemaDef.required,
      };

      openaiTools.push({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: jsonSchemaParams,
        },
      });

      anthropicTools.push({
        name: tool.name,
        description: tool.description,
        input_schema: jsonSchemaParams,
      });

      const geminiProperties = {};
      for (const [key, val] of Object.entries(schemaDef.properties)) {
        geminiProperties[key] = toGeminiSchema(val);
      }

      geminiDeclarations.push({
        name: tool.name,
        description: tool.description,
        parameters: {
          type: "OBJECT",
          properties: geminiProperties,
          required: schemaDef.required,
        },
      });
    }
  }

  return {
    openai: {
      schemaVersion: "1.0",
      provider: "openai",
      authHeader: "Authorization: Bearer <APIFY_TOKEN>",
      rateLimits: { perMinute: 10, perSession: 50 },
      tools: openaiTools,
      toolEndpoints,
    },
    anthropic: {
      schemaVersion: "1.0",
      provider: "anthropic",
      authHeader: "Authorization: Bearer <APIFY_TOKEN>",
      rateLimits: { perMinute: 10, perSession: 50 },
      tools: anthropicTools,
      toolEndpoints,
    },
    gemini: {
      schemaVersion: "1.0",
      provider: "gemini",
      authHeader: "Authorization: Bearer <APIFY_TOKEN>",
      rateLimits: { perMinute: 10, perSession: 50 },
      tools: [{ functionDeclarations: geminiDeclarations }],
      toolEndpoints,
    },
  };
}

function assertValidGenerated(schemas) {
  if (schemas.openai.tools.length !== 15) {
    throw new Error(`Expected 15 OpenAI tools, got ${schemas.openai.tools.length}`);
  }
  if (schemas.anthropic.tools.length !== 15) {
    throw new Error(`Expected 15 Anthropic tools, got ${schemas.anthropic.tools.length}`);
  }
  const geminiDecls = schemas.gemini.tools[0]?.functionDeclarations ?? [];
  if (geminiDecls.length !== 15) {
    throw new Error(`Expected 15 Gemini declarations, got ${geminiDecls.length}`);
  }
  for (const decl of geminiDecls) {
    for (const [propName, prop] of Object.entries(decl.parameters.properties)) {
      if (typeof prop.type !== "string" || prop.type !== prop.type.toUpperCase()) {
        throw new Error(`Gemini property ${decl.name}.${propName} must have uppercase string type`);
      }
      if ("default" in prop || "additionalProperties" in prop) {
        throw new Error(`Gemini property ${decl.name}.${propName} contains unsupported key`);
      }
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const verifyMode = args.includes("--verify");
  const manifestsDirIdx = args.indexOf("--manifests-dir");
  const manifestsDir =
    manifestsDirIdx !== -1 && args[manifestsDirIdx + 1]
      ? path.resolve(args[manifestsDirIdx + 1])
      : DEFAULT_MANIFESTS_DIR;

  const manifests = loadManifests(manifestsDir);
  const schemas = buildProviderSchemas(manifests);
  assertValidGenerated(schemas);

  const outputs = [
    ["openai-tools.json", schemas.openai],
    ["anthropic-tools.json", schemas.anthropic],
    ["gemini-tools.json", schemas.gemini],
  ];

  if (verifyMode) {
    for (const [filename, expected] of outputs) {
      const targetPath = path.join(__dirname, filename);
      if (!fs.existsSync(targetPath)) {
        throw new Error(`Missing generated schema file: ${targetPath}`);
      }
      const actualRaw = fs.readFileSync(targetPath, "utf8");
      const actual = JSON.parse(actualRaw);
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(
          `${filename} is out of date. Run: node mcp-tool-schemas/export_schemas.mjs`,
        );
      }
    }
    console.log(
      `MCP_TOOL_SCHEMAS_OK manifests=${manifests.length} tools=${schemas.openai.tools.length} providers=openai,anthropic,gemini`,
    );
    return;
  }

  for (const [filename, data] of outputs) {
    const targetPath = path.join(__dirname, filename);
    fs.writeFileSync(targetPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    console.log(`Wrote ${filename} (${Object.keys(data.toolEndpoints).length} tools)`);
  }
}

main();
