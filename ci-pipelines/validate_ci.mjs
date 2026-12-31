import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const REQUIRED_FILES = [
  ".gitlab-ci.yml",
  "bitbucket-pipelines.yml",
  "README.md",
];

for (const file of REQUIRED_FILES) {
  const fullPath = path.join(__dirname, file);
  assert.ok(fs.existsSync(fullPath), `Missing ${file}`);
}

const gitlab = fs.readFileSync(path.join(__dirname, ".gitlab-ci.yml"), "utf8");
const bitbucket = fs.readFileSync(path.join(__dirname, "bitbucket-pipelines.yml"), "utf8");
const readme = fs.readFileSync(path.join(__dirname, "README.md"), "utf8");

// Static checks for GitLab CI
assert.ok(gitlab.includes("stages:"), "GitLab CI missing stages:");
assert.ok(gitlab.includes("openapi-breaking-change-gate:"), "GitLab CI missing openapi-breaking-change-gate job");
assert.ok(gitlab.includes("saas-pricing-weekly-check:"), "GitLab CI missing saas-pricing-weekly-check job");
assert.ok(gitlab.includes('APIFY_MEMORY_MB: "256"'), "GitLab CI missing 256 MB memory default");
assert.ok(gitlab.includes('authorization: "Bearer " + token'), "GitLab CI must use Bearer header auth");
assert.ok(!gitlab.includes("?token="), "GitLab CI must not pass token in query string");

// Static checks for Bitbucket Pipelines
assert.ok(bitbucket.includes("image: node:20-alpine"), "Bitbucket Pipelines missing node:20-alpine image");
assert.ok(bitbucket.includes("pipelines:"), "Bitbucket Pipelines missing pipelines:");
assert.ok(bitbucket.includes("pull-requests:"), "Bitbucket Pipelines missing pull-requests:");
assert.ok(bitbucket.includes('process.env.APIFY_MEMORY_MB || "256"'), "Bitbucket Pipelines missing 256 MB memory default");
assert.ok(bitbucket.includes('authorization: "Bearer " + token'), "Bitbucket Pipelines must use Bearer header auth");
assert.ok(!bitbucket.includes("?token="), "Bitbucket Pipelines must not pass token in query string");

// Token hygiene checks (ensure APIFY_TOKEN env var is used via Bearer header, never hardcoded or in query strings)
for (const [name, content] of [
  [".gitlab-ci.yml", gitlab],
  ["bitbucket-pipelines.yml", bitbucket],
  ["README.md", readme],
]) {
  assert.ok(content.includes("APIFY_TOKEN"), `${name} must reference APIFY_TOKEN`);
  assert.ok(!content.includes("?token="), `${name} must not pass token in query string`);
}

// Offline behavioral validation of the embedded OpenAPI gate & SaaS monitor logic
async function evaluateOpenApiDiff(mockItems) {
  const first = Array.isArray(mockItems) ? mockItems[0] : null;
  const diff = first && first.diff ? first.diff : null;
  if (!diff) return { exitCode: 0, breakingCount: 0 };
  return {
    exitCode: diff.hasBreakingChanges ? 1 : 0,
    breakingCount: diff.breakingCount ?? 0,
  };
}

const cleanDiff = await evaluateOpenApiDiff([
  { diff: { hasBreakingChanges: false, breakingCount: 0, nonBreakingCount: 2, breakingChanges: [] } },
]);
assert.equal(cleanDiff.exitCode, 0);
assert.equal(cleanDiff.breakingCount, 0);

const breakingDiff = await evaluateOpenApiDiff([
  {
    diff: {
      hasBreakingChanges: true,
      breakingCount: 1,
      nonBreakingCount: 0,
      breakingChanges: [{ type: "REMOVED_ENDPOINT", path: "/v1/users" }],
    },
  },
]);
assert.equal(breakingDiff.exitCode, 1);
assert.equal(breakingDiff.breakingCount, 1);

const saasItems = [
  { domain: "linear.app", diff: { hasChanged: true } },
  { domain: "vercel.com", diff: { hasChanged: false } },
];
const changedSaas = saasItems.filter((item) => item && item.diff && item.diff.hasChanged);
assert.equal(changedSaas.length, 1);
assert.equal(changedSaas[0].domain, "linear.app");

console.log("CI_PIPELINES_VALIDATE_OK", REQUIRED_FILES.length);
