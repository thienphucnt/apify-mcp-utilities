/**
 * Apify -> Google Sheets Sync (Zero-Secret Apps Script)
 *
 * Syncs public Shopify catalog/tech-stack data and B2B SaaS pricing/changelog
 * data directly into Google Sheets using Apify synchronous dataset endpoints.
 *
 * Setup:
 * 1. Open Extensions -> Apps Script in your Google Sheet.
 * 2. Paste this file and save.
 * 3. Go to Project Settings -> Script Properties -> Add script property:
 *    - Property: APIFY_TOKEN
 *    - Value: your Apify API token (never hardcode tokens in code)
 * 4. Reload the spreadsheet and use the "Apify Sync" menu, or add a daily
 *    time-driven trigger for syncShopifyCatalogToSheet / syncSaasPricingToSheet.
 */

const APIFY_BASE_URL = "https://api.apify.com/v2";
const SHOPIFY_ACTOR_ID = "thienphucnt~shopify-catalog-techstack-mcp";
const SAAS_ACTOR_ID = "thienphucnt~saas-pricing-changelog-monitor";

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Apify Sync")
    .addItem("Sync Shopify Catalog & Tech Stack", "syncShopifyCatalogToSheet")
    .addItem("Sync SaaS Pricing & Changelogs", "syncSaasPricingToSheet")
    .addToUi();
}

function getApifyToken_() {
  const token = PropertiesService.getScriptProperties().getProperty("APIFY_TOKEN");
  if (!token || !token.trim()) {
    throw new Error(
      "Missing APIFY_TOKEN in Script Properties (Project Settings -> Script Properties).",
    );
  }
  return token.trim();
}

function runApifyActorSync_(actorId, inputPayload) {
  const token = getApifyToken_();
  const url = `${APIFY_BASE_URL}/acts/${actorId}/run-sync-get-dataset-items`;
  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    payload: JSON.stringify(inputPayload),
    muteHttpExceptions: true,
  });

  const status = response.getResponseCode();
  const bodyText = response.getContentText();
  if (status < 200 || status >= 300) {
    throw new Error(`Apify API error (${status}): ${bodyText.slice(0, 400)}`);
  }
  return JSON.parse(bodyText);
}

function writeTableToSheet_(sheetName, headers, rows) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  sheet.clearContents();
  const values = [headers, ...rows];
  sheet.getRange(1, 1, values.length, headers.length).setValues(values);
  sheet.setFrozenRows(1);
}

function syncShopifyCatalogToSheet() {
  const storeUrls = [
    "https://allbirds.com",
  ];

  const items = runApifyActorSync_(SHOPIFY_ACTOR_ID, {
    storeUrls,
    maxProductsPerStore: 100,
    includeTechStack: true,
    includeCollections: true,
  });

  const summaries = items.filter((item) => item.recordType === "store-summary");
  const products = items.filter((item) => item.recordType === "product");
  const syncedAt = new Date().toISOString();

  const summaryHeaders = [
    "syncedAt",
    "storeUrl",
    "storeName",
    "currency",
    "country",
    "productsExtracted",
    "collectionsCount",
    "inStockCount",
    "discountedCount",
    "avgPrice",
    "avgDiscountPercent",
    "themeName",
    "detectedApps",
  ];
  const summaryRows = summaries.map((s) => [
    syncedAt,
    s.storeUrl || "",
    s.storeName || "",
    s.currency || "",
    s.country || "",
    s.productsExtracted ?? 0,
    s.collectionsCount ?? "",
    s.inStockCount ?? 0,
    s.discountedCount ?? 0,
    s.avgPrice ?? "",
    s.avgDiscountPercent ?? 0,
    s.themeName || "",
    Array.isArray(s.detectedApps) ? s.detectedApps.join(", ") : "",
  ]);
  writeTableToSheet_("Shopify Summaries", summaryHeaders, summaryRows);

  const productHeaders = [
    "syncedAt",
    "storeUrl",
    "productId",
    "title",
    "vendor",
    "productType",
    "minPrice",
    "maxPrice",
    "compareAtMaxPrice",
    "discountPercent",
    "inStock",
    "url",
  ];
  const productRows = products.map((p) => [
    syncedAt,
    p.storeUrl || "",
    p.productId ?? "",
    p.title || "",
    p.vendor || "",
    p.productType || "",
    p.minPrice ?? "",
    p.maxPrice ?? "",
    p.compareAtMaxPrice ?? "",
    p.discountPercent ?? 0,
    Boolean(p.inStock),
    p.url || "",
  ]);
  writeTableToSheet_("Shopify Products", productHeaders, productRows);
}

function syncSaasPricingToSheet() {
  const targets = [
    {
      domain: "linear.app",
      pricingUrl: "https://linear.app/pricing",
      changelogUrl: "https://linear.app/changelog",
    },
  ];

  const items = runApifyActorSync_(SAAS_ACTOR_ID, {
    targets,
    computeDiff: true,
    maxEntriesPerChangelog: 20,
  });

  const syncedAt = new Date().toISOString();

  const tierHeaders = [
    "syncedAt",
    "domain",
    "planName",
    "monthlyPrice",
    "annualPrice",
    "currency",
    "billingUnit",
    "isPopular",
    "ctaText",
    "hasChanged",
  ];
  const tierRows = [];
  const changelogRows = [];

  for (const item of items) {
    const domain = item.domain || "";
    const hasChanged = Boolean(item.diff && item.diff.hasChanged);
    const tiers = Array.isArray(item.pricingTiers) ? item.pricingTiers : [];
    for (const tier of tiers) {
      tierRows.push([
        syncedAt,
        domain,
        tier.planName || "",
        tier.monthlyPrice ?? "",
        tier.annualPrice ?? "",
        tier.currency || "",
        tier.billingUnit || "",
        Boolean(tier.isPopular),
        tier.ctaText || "",
        hasChanged,
      ]);
    }

    const entries = Array.isArray(item.changelogEntries)
      ? item.changelogEntries
      : [];
    for (const entry of entries) {
      changelogRows.push([
        syncedAt,
        domain,
        entry.title || "",
        entry.publishedAt || "",
        entry.url || "",
        Array.isArray(entry.tags) ? entry.tags.join(", ") : "",
        hasChanged,
      ]);
    }
  }

  writeTableToSheet_("SaaS Pricing Tiers", tierHeaders, tierRows);
  writeTableToSheet_(
    "SaaS Changelog",
    ["syncedAt", "domain", "title", "publishedAt", "url", "tags", "hasChanged"],
    changelogRows,
  );
}
