#!/usr/bin/env node
/**
 * Zero-dependency Node.js 20+ CSV exporter for:
 * - thienphucnt~shopify-catalog-techstack-mcp
 * - thienphucnt~saas-pricing-changelog-monitor
 *
 * Usage:
 *   APIFY_TOKEN=... node export-csv.mjs --actor shopify --url https://allbirds.com --out shopify.csv
 *   APIFY_TOKEN=... node export-csv.mjs --actor saas --url https://linear.app/pricing --out saas.csv
 *   node export-csv.mjs --actor shopify --offline
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const APIFY_BASE_URL = "https://api.apify.com/v2";

const ACTOR_IDS = {
  shopify: "thienphucnt~shopify-catalog-techstack-mcp",
  saas: "thienphucnt~saas-pricing-changelog-monitor",
};

const OFFLINE_FIXTURES = {
  shopify: [
    {
      recordType: "store-summary",
      storeUrl: "https://allbirds.com",
      storeName: "Allbirds",
      currency: "USD",
      country: "US",
      productsExtracted: 2,
      collectionsCount: 12,
      inStockCount: 2,
      discountedCount: 1,
      avgPrice: 109,
      avgDiscountPercent: 10,
      themeName: "Dawn",
      detectedApps: ["Klaviyo", "Recharge"],
    },
    {
      recordType: "product",
      storeUrl: "https://allbirds.com",
      productId: 1001,
      title: "Wool Runner",
      vendor: "Allbirds",
      productType: "Shoes",
      minPrice: 98,
      maxPrice: 98,
      compareAtMaxPrice: 110,
      discountPercent: 11,
      inStock: true,
      url: "https://allbirds.com/products/wool-runner",
    },
  ],
  saas: [
    {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
      diff: { hasChanged: false },
      pricingTiers: [
        {
          planName: "Free",
          monthlyPrice: 0,
          annualPrice: 0,
          currency: "USD",
          billingUnit: "user/month",
          isPopular: false,
          ctaText: "Get started",
        },
        {
          planName: "Basic",
          monthlyPrice: 10,
          annualPrice: 8,
          currency: "USD",
          billingUnit: "user/month",
          isPopular: true,
          ctaText: "Start trial",
        },
      ],
      changelogEntries: [
        {
          title: "GitHub Enterprise integration updates",
          publishedAt: "2026-12-15",
          url: "https://linear.app/changelog",
        },
      ],
    },
  ],
};

export function escapeCsvCell(value) {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export function flattenShopifyItems(items) {
  const headers = [
    "recordType",
    "storeUrl",
    "storeNameOrTitle",
    "vendorOrTheme",
    "currency",
    "minPriceOrAvgPrice",
    "maxPrice",
    "discountPercent",
    "inStockOrCount",
    "appsOrUrl",
  ];

  const rows = items.map((item) => {
    if (item.recordType === "store-summary") {
      return [
        "store-summary",
        item.storeUrl ?? "",
        item.storeName ?? "",
        item.themeName ?? "",
        item.currency ?? "",
        item.avgPrice ?? "",
        item.maxCatalogPrice ?? "",
        item.avgDiscountPercent ?? 0,
        item.productsExtracted ?? 0,
        Array.isArray(item.detectedApps) ? item.detectedApps.join("; ") : "",
      ];
    }
    return [
      item.recordType ?? "product",
      item.storeUrl ?? "",
      item.title ?? "",
      item.vendor ?? "",
      "",
      item.minPrice ?? "",
      item.maxPrice ?? "",
      item.discountPercent ?? 0,
      item.inStock ?? "",
      item.url ?? "",
    ];
  });

  return { headers, rows };
}

export function flattenSaasItems(items) {
  const headers = [
    "domain",
    "planName",
    "monthlyPrice",
    "annualPrice",
    "currency",
    "billingUnit",
    "isPopular",
    "ctaText",
    "hasChanged",
    "latestChangelogTitle",
  ];

  const rows = [];
  for (const item of items) {
    const domain = item.domain ?? "";
    const hasChanged = Boolean(item.diff && item.diff.hasChanged);
    const latestChangelogTitle =
      Array.isArray(item.changelogEntries) && item.changelogEntries.length > 0
        ? (item.changelogEntries[0].title ?? "")
        : "";
    const tiers = Array.isArray(item.pricingTiers) ? item.pricingTiers : [];
    for (const tier of tiers) {
      rows.push([
        domain,
        tier.planName ?? "",
        tier.monthlyPrice ?? "",
        tier.annualPrice ?? "",
        tier.currency ?? "",
        tier.billingUnit ?? "",
        Boolean(tier.isPopular),
        tier.ctaText ?? "",
        hasChanged,
        latestChangelogTitle,
      ]);
    }
  }

  return { headers, rows };
}

function parseArgs(argv) {
  const args = {
    actor: "shopify",
    url: "",
    inputPath: "",
    outPath: "",
    offline: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--actor" && argv[i + 1]) {
      args.actor = argv[i + 1].toLowerCase();
      i += 1;
    } else if (flag === "--url" && argv[i + 1]) {
      args.url = argv[i + 1];
      i += 1;
    } else if (flag === "--input" && argv[i + 1]) {
      args.inputPath = argv[i + 1];
      i += 1;
    } else if (flag === "--out" && argv[i + 1]) {
      args.outPath = argv[i + 1];
      i += 1;
    } else if (flag === "--offline") {
      args.offline = true;
    }
  }
  return args;
}

function buildPayload(actor, url, inputPath) {
  if (inputPath) {
    return JSON.parse(fs.readFileSync(path.resolve(inputPath), "utf8"));
  }
  if (actor === "shopify") {
    return {
      storeUrls: [url || "https://allbirds.com"],
      maxProductsPerStore: 100,
      includeTechStack: true,
      includeCollections: true,
    };
  }
  const pricingUrl = url || "https://linear.app/pricing";
  const domain = new URL(pricingUrl).hostname.replace(/^www\./i, "");
  return {
    targets: [{ domain, pricingUrl }],
    computeDiff: true,
    maxEntriesPerChangelog: 20,
  };
}

async function fetchDatasetItems(actor, payload, token) {
  if (!token) {
    throw new Error("APIFY_TOKEN environment variable is required (or pass --offline).");
  }
  const actorId = ACTOR_IDS[actor];
  const url = `${APIFY_BASE_URL}/acts/${actorId}/run-sync-get-dataset-items`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify run failed (${res.status}): ${text}`);
  }
  return res.json();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!ACTOR_IDS[args.actor]) {
    throw new Error(`Unsupported --actor "${args.actor}". Use "shopify" or "saas".`);
  }

  const items = args.offline
    ? OFFLINE_FIXTURES[args.actor]
    : await fetchDatasetItems(
        args.actor,
        buildPayload(args.actor, args.url, args.inputPath),
        process.env.APIFY_TOKEN,
      );

  const table =
    args.actor === "shopify"
      ? flattenShopifyItems(items)
      : flattenSaasItems(items);
  const csv = toCsv(table.headers, table.rows);

  if (args.outPath) {
    fs.writeFileSync(path.resolve(args.outPath), csv, "utf8");
    console.log(`Wrote ${table.rows.length} rows to ${args.outPath}`);
  } else {
    process.stdout.write(csv);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
