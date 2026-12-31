import { pathToFileURL } from "node:url";

export const ACTOR_DEFAULTS = {
  "shopify-catalog-techstack-mcp": {
    storeUrls: ["https://allbirds.com"],
    maxProductsPerStore: 25,
    includeTechStack: true,
    includeCollections: true,
  },
  "saas-pricing-changelog-monitor": {
    targets: [
      {
        domain: "linear.app",
        pricingUrl: "https://linear.app/pricing",
        changelogUrl: "https://linear.app/changelog",
      },
    ],
    computeDiff: true,
    maxEntriesPerChangelog: 20,
  },
  "openapi-docs-diff-mcp": {
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    includeSchemas: false,
    maxEndpoints: 200,
  },
  "status-page-sla-monitor": {
    statusUrls: ["https://www.githubstatus.com/api/v2/summary.json"],
    includeResolved: false,
    computeDiff: true,
  },
  "regulatory-feed-structurer": {
    source: "auto",
    agencies: ["securities-and-exchange-commission"],
    ciks: ["0000320193"],
    forms: ["10-K", "10-Q", "8-K"],
    secUserAgent: "AgiFactoryQuickstart/0.1 (contact@example.com)",
    maxItems: 10,
  },
};

export function buildApifyRunRequest({
  actorSlug,
  token,
  input,
  baseUrl = "https://api.apify.com/v2",
}) {
  if (!actorSlug || typeof actorSlug !== "string") {
    throw new Error("actorSlug is required.");
  }
  if (!token || typeof token !== "string") {
    throw new Error("APIFY_TOKEN is required.");
  }

  const normalizedSlug = actorSlug.includes("~")
    ? actorSlug
    : `thienphucnt~${actorSlug}`;
  const url = `${baseUrl}/acts/${normalizedSlug}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;
  const payload = input ?? ACTOR_DEFAULTS[actorSlug];
  if (!payload) {
    throw new Error(`No default input defined for actorSlug: ${actorSlug}`);
  }

  return {
    url,
    init: {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  };
}

export function buildMcpHeaders(token) {
  if (!token || typeof token !== "string") {
    throw new Error("APIFY_TOKEN is required.");
  }
  return {
    authorization: `Bearer ${token}`,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
}

export async function runActorSync({
  actorSlug,
  token = process.env.APIFY_TOKEN,
  input,
  fetchFn = fetch,
}) {
  const req = buildApifyRunRequest({ actorSlug, token, input });
  const res = await fetchFn(req.url, req.init);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Apify run failed (${res.status}): ${body}`);
  }
  return res.json();
}

async function main() {
  const actorSlug = process.argv[2] ?? "status-page-sla-monitor";
  const items = await runActorSync({ actorSlug });
  console.log(JSON.stringify(items, null, 2));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
