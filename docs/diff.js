/* OpenAPI 3.0/3.1 & Swagger 2.0 client-side breaking-change diff playground */

const HTTP_METHODS = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "head",
  "trace",
];

const SAMPLE_BASELINE = {
  openapi: "3.0.3",
  info: {
    title: "Orders API",
    version: "1.0.0",
  },
  paths: {
    "/v1/orders": {
      get: {
        summary: "List orders",
        parameters: [
          {
            name: "status",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer" },
          },
        ],
        responses: {
          "200": { description: "OK" },
        },
      },
      post: {
        summary: "Create order",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/OrderInput" },
            },
          },
        },
        responses: {
          "201": { description: "Created" },
        },
      },
    },
    "/v1/orders/{orderId}": {
      get: {
        summary: "Get order by ID",
        parameters: [
          {
            name: "orderId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "OK" },
        },
      },
      delete: {
        summary: "Cancel order",
        parameters: [
          {
            name: "orderId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "204": { description: "Deleted" },
        },
      },
    },
  },
  components: {
    schemas: {
      OrderInput: {
        type: "object",
        required: ["sku"],
        properties: {
          sku: { type: "string" },
          quantity: { type: "integer" },
        },
      },
      LegacyReceipt: {
        type: "object",
        properties: {
          id: { type: "string" },
        },
      },
    },
  },
};

const SAMPLE_CURRENT = {
  openapi: "3.1.0",
  info: {
    title: "Orders API",
    version: "1.1.0",
  },
  paths: {
    "/v1/orders": {
      get: {
        summary: "List orders",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "cursor",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "OK" },
          "429": { description: "Rate limited" },
        },
      },
      post: {
        summary: "Create order",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/OrderInput" },
            },
          },
        },
        responses: {
          "201": { description: "Created" },
        },
      },
    },
    "/v1/orders/{orderId}": {
      get: {
        summary: "Get order by ID",
        deprecated: true,
        parameters: [
          {
            name: "orderId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "OK" },
        },
      },
    },
    "/v1/orders/{orderId}/refund": {
      post: {
        summary: "Refund order",
        parameters: [
          {
            name: "orderId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "202": { description: "Accepted" },
        },
      },
    },
  },
  components: {
    schemas: {
      OrderInput: {
        type: "object",
        required: ["sku", "currency"],
        properties: {
          sku: { type: "string" },
          currency: { type: "string" },
          quantity: { type: "integer" },
        },
      },
      RefundResponse: {
        type: "object",
        properties: {
          refundId: { type: "string" },
        },
      },
    },
  },
};

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function resolveLocalRef(root, ref, visited = new Set()) {
  if (visited.has(ref) || visited.size > 16 || typeof ref !== "string" || !ref.startsWith("#/")) {
    return undefined;
  }
  visited.add(ref);
  const parts = ref
    .slice(2)
    .split("/")
    .map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = root;
  for (const part of parts) {
    if (!isPlainObject(current) || !(part in current)) {
      return undefined;
    }
    current = current[part];
  }
  if (isPlainObject(current) && typeof current.$ref === "string") {
    return resolveLocalRef(root, current.$ref, visited) ?? current;
  }
  return current;
}

function derefObject(root, raw) {
  if (!isPlainObject(raw)) return undefined;
  if (typeof raw.$ref === "string") {
    const resolved = resolveLocalRef(root, raw.$ref);
    return isPlainObject(resolved) ? resolved : raw;
  }
  return raw;
}

function extractSchemaType(root, rawSchema) {
  const schema = derefObject(root, rawSchema);
  if (!schema) return "unknown";
  if (typeof schema.type === "string") {
    if (schema.type === "array" && isPlainObject(schema.items)) {
      return `array<${extractSchemaType(root, schema.items)}>`;
    }
    return schema.type;
  }
  if (Array.isArray(schema.type)) {
    const types = schema.type.filter((t) => typeof t === "string");
    if (types.length > 0) return types.join("|");
  }
  if (Array.isArray(schema.oneOf)) return "oneOf";
  if (Array.isArray(schema.anyOf)) return "anyOf";
  if (Array.isArray(schema.allOf)) return "allOf";
  if (isPlainObject(schema.properties)) return "object";
  return "unknown";
}

function extractSecurityNames(rawSecurity) {
  if (!Array.isArray(rawSecurity)) return [];
  const names = [];
  for (const item of rawSecurity) {
    if (isPlainObject(item)) {
      for (const key of Object.keys(item)) {
        if (!names.includes(key)) names.push(key);
      }
    }
  }
  return names.sort();
}

function normalizeOpenApiSpec(rawText, label) {
  let doc;
  try {
    doc = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`${label} is not valid JSON: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!isPlainObject(doc)) {
    throw new Error(`${label} must be a JSON object.`);
  }

  const isOpenApi3 = typeof doc.openapi === "string";
  const isSwagger2 = typeof doc.swagger === "string";
  if (!isOpenApi3 && !isSwagger2) {
    throw new Error(`${label} is missing an "openapi" (3.0/3.1) or "swagger" (2.0) version field.`);
  }

  const info = isPlainObject(doc.info) ? doc.info : {};
  const title = asString(info.title) ?? "Untitled API";
  const version = asString(info.version) ?? "0.0.0";
  const pathsObj = isPlainObject(doc.paths) ? doc.paths : {};
  const globalSecurity = extractSecurityNames(doc.security);

  const endpoints = [];
  for (const pathKey of Object.keys(pathsObj).sort()) {
    const pathItem = derefObject(doc, pathsObj[pathKey]);
    if (!pathItem) continue;

    const pathLevelParams = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];

    for (const method of HTTP_METHODS) {
      const op = derefObject(doc, pathItem[method]);
      if (!op) continue;

      const opParams = Array.isArray(op.parameters) ? op.parameters : [];
      const mergedParams = new Map();
      for (const rawParam of [...pathLevelParams, ...opParams]) {
        const param = derefObject(doc, rawParam);
        if (!param) continue;
        const name = asString(param.name);
        const paramIn = asString(param.in);
        if (!name || !paramIn) continue;
        const required = paramIn === "path" ? true : Boolean(param.required);
        const type = param.schema
          ? extractSchemaType(doc, param.schema)
          : asString(param.type) ?? "unknown";
        mergedParams.set(`${paramIn}:${name}`, { name, in: paramIn, required, type });
      }

      const requiredParams = [];
      const optionalParams = [];
      for (const param of mergedParams.values()) {
        if (param.required) requiredParams.push(param);
        else optionalParams.push(param);
      }

      let requestBodyRequired = false;
      if (isSwagger2) {
        for (const p of mergedParams.values()) {
          if (p.in === "body" && p.required) {
            requestBodyRequired = true;
          }
        }
      } else if (op.requestBody !== undefined) {
        const reqBody = derefObject(doc, op.requestBody);
        if (reqBody) {
          requestBodyRequired = Boolean(reqBody.required);
        }
      }

      const responseCodes = isPlainObject(op.responses)
        ? Object.keys(op.responses).sort()
        : [];

      const security =
        op.security !== undefined
          ? extractSecurityNames(op.security)
          : globalSecurity;

      endpoints.push({
        method: method.toUpperCase(),
        path: pathKey,
        deprecated: Boolean(op.deprecated),
        requiredParams,
        optionalParams,
        requestBodyRequired,
        responseCodes,
        security,
      });
    }
  }

  const rawSchemas = isSwagger2
    ? (isPlainObject(doc.definitions) ? doc.definitions : {})
    : (isPlainObject(doc.components) && isPlainObject(doc.components.schemas)
        ? doc.components.schemas
        : {});

  const schemas = [];
  for (const name of Object.keys(rawSchemas).sort()) {
    const schema = derefObject(doc, rawSchemas[name]);
    if (!schema) continue;
    const requiredFields = Array.isArray(schema.required)
      ? schema.required.filter((item) => typeof item === "string").sort()
      : [];
    schemas.push({
      name,
      type: extractSchemaType(doc, schema),
      requiredFields,
    });
  }

  return {
    title,
    version,
    endpoints,
    schemas,
  };
}

function diffOpenApiSpecs(baseline, current) {
  const breakingChanges = [];
  const nonBreakingChanges = [];

  if (baseline.version !== current.version) {
    nonBreakingChanges.push({
      type: "VERSION_BUMPED",
      detail: `API version changed from ${baseline.version} to ${current.version}`,
    });
  }

  const baselineMap = new Map();
  for (const ep of baseline.endpoints) {
    baselineMap.set(`${ep.method} ${ep.path}`, ep);
  }

  const currentMap = new Map();
  for (const ep of current.endpoints) {
    currentMap.set(`${ep.method} ${ep.path}`, ep);
  }

  for (const [key, baseEp] of baselineMap.entries()) {
    if (!currentMap.has(key)) {
      breakingChanges.push({
        type: "ENDPOINT_REMOVED",
        method: baseEp.method,
        path: baseEp.path,
        detail: `Removed endpoint ${key}`,
      });
    }
  }

  for (const [key, currEp] of currentMap.entries()) {
    const baseEp = baselineMap.get(key);
    if (!baseEp) {
      nonBreakingChanges.push({
        type: "ENDPOINT_ADDED",
        method: currEp.method,
        path: currEp.path,
        detail: `Added endpoint ${key}`,
      });
      continue;
    }

    if (!baseEp.deprecated && currEp.deprecated) {
      nonBreakingChanges.push({
        type: "ENDPOINT_DEPRECATED",
        method: currEp.method,
        path: currEp.path,
        detail: `Endpoint ${key} marked deprecated`,
      });
    }

    const baseParams = new Map();
    for (const p of [...baseEp.requiredParams, ...baseEp.optionalParams]) {
      baseParams.set(`${p.in}:${p.name}`, p);
    }

    const currParams = new Map();
    for (const p of [...currEp.requiredParams, ...currEp.optionalParams]) {
      currParams.set(`${p.in}:${p.name}`, p);
    }

    for (const [paramKey, currParam] of currParams.entries()) {
      const baseParam = baseParams.get(paramKey);
      if (!baseParam) {
        if (currParam.required) {
          breakingChanges.push({
            type: "REQUIRED_PARAM_ADDED",
            method: currEp.method,
            path: currEp.path,
            detail: `Added required ${currParam.in} parameter '${currParam.name}' (${currParam.type})`,
          });
        } else {
          nonBreakingChanges.push({
            type: "OPTIONAL_PARAM_ADDED",
            method: currEp.method,
            path: currEp.path,
            detail: `Added optional ${currParam.in} parameter '${currParam.name}' (${currParam.type})`,
          });
        }
        continue;
      }

      if (!baseParam.required && currParam.required) {
        breakingChanges.push({
          type: "PARAM_BECAME_REQUIRED",
          method: currEp.method,
          path: currEp.path,
          detail: `Parameter '${currParam.name}' (${currParam.in}) became required`,
        });
      }

      if (baseParam.type !== currParam.type) {
        breakingChanges.push({
          type: "PARAM_TYPE_CHANGED",
          method: currEp.method,
          path: currEp.path,
          detail: `Parameter '${currParam.name}' (${currParam.in}) type changed from '${baseParam.type}' to '${currParam.type}'`,
        });
      }
    }

    if (!baseEp.requestBodyRequired && currEp.requestBodyRequired) {
      breakingChanges.push({
        type: "REQUEST_BODY_BECAME_REQUIRED",
        method: currEp.method,
        path: currEp.path,
        detail: `Request body became required on ${key}`,
      });
    }

    const baseCodes = new Set(baseEp.responseCodes);
    const currCodes = new Set(currEp.responseCodes);
    for (const code of baseCodes) {
      if (!currCodes.has(code) && code.startsWith("2")) {
        breakingChanges.push({
          type: "RESPONSE_CODE_REMOVED",
          method: currEp.method,
          path: currEp.path,
          detail: `Removed success response code ${code} on ${key}`,
        });
      }
    }
    for (const code of currCodes) {
      if (!baseCodes.has(code)) {
        nonBreakingChanges.push({
          type: "RESPONSE_CODE_ADDED",
          method: currEp.method,
          path: currEp.path,
          detail: `Added response code ${code} on ${key}`,
        });
      }
    }

    const baseSec = baseEp.security.join(",");
    const currSec = currEp.security.join(",");
    if (baseSec !== currSec && currEp.security.length > 0) {
      breakingChanges.push({
        type: "SECURITY_CHANGED",
        method: currEp.method,
        path: currEp.path,
        detail: `Security requirements changed from [${baseSec || "none"}] to [${currSec}] on ${key}`,
      });
    }
  }

  const baseSchemas = new Map(baseline.schemas.map((s) => [s.name, s]));
  const currSchemas = new Map(current.schemas.map((s) => [s.name, s]));

  for (const [name] of baseSchemas) {
    if (!currSchemas.has(name)) {
      breakingChanges.push({
        type: "SCHEMA_REMOVED",
        detail: `Removed component schema '${name}'`,
      });
    }
  }

  for (const [name, currSchema] of currSchemas) {
    const baseSchema = baseSchemas.get(name);
    if (!baseSchema) {
      nonBreakingChanges.push({
        type: "SCHEMA_ADDED",
        detail: `Added component schema '${name}'`,
      });
      continue;
    }

    if (baseSchema.type !== currSchema.type) {
      breakingChanges.push({
        type: "SCHEMA_TYPE_CHANGED",
        detail: `Schema '${name}' type changed from '${baseSchema.type}' to '${currSchema.type}'`,
      });
    }

    const baseReq = new Set(baseSchema.requiredFields);
    for (const field of currSchema.requiredFields) {
      if (!baseReq.has(field)) {
        breakingChanges.push({
          type: "SCHEMA_REQUIRED_FIELD_ADDED",
          detail: `Added required field '${field}' to schema '${name}'`,
        });
      }
    }
  }

  return {
    baselineTitle: baseline.title,
    baselineVersion: baseline.version,
    currentTitle: current.title,
    currentVersion: current.version,
    baselineEndpointCount: baseline.endpoints.length,
    currentEndpointCount: current.endpoints.length,
    hasBreakingChanges: breakingChanges.length > 0,
    breakingChanges,
    nonBreakingChanges,
  };
}

function formatMarkdownReport(result) {
  const lines = [
    `## OpenAPI Diff Report: ${result.currentTitle} (${result.baselineVersion} -> ${result.currentVersion})`,
    "",
    `- Gate Status: ${result.hasBreakingChanges ? "BREAKING" : "PASS"}`,
    `- Endpoints: ${result.baselineEndpointCount} baseline / ${result.currentEndpointCount} current`,
    `- Breaking Changes: ${result.breakingChanges.length}`,
    `- Non-Breaking Changes: ${result.nonBreakingChanges.length}`,
    "",
    "### Breaking Changes",
  ];
  if (result.breakingChanges.length === 0) {
    lines.push("- None");
  } else {
    for (const c of result.breakingChanges) {
      const target = c.method && c.path ? `\`${c.method} ${c.path}\` ` : "";
      lines.push(`- **[${c.type}]** ${target}${c.detail}`);
    }
  }
  lines.push("", "### Non-Breaking Changes");
  if (result.nonBreakingChanges.length === 0) {
    lines.push("- None");
  } else {
    for (const c of result.nonBreakingChanges) {
      const target = c.method && c.path ? `\`${c.method} ${c.path}\` ` : "";
      lines.push(`- **[${c.type}]** ${target}${c.detail}`);
    }
  }
  return lines.join("\n");
}

function formatPrCommentMarkdown(result) {
  const status = result.hasBreakingChanges ? "BREAKING" : "PASS";
  const lines = [
    "<!-- openapi-docs-diff-mcp -->",
    `### OpenAPI Breaking-Change Check: ${status}`,
    "",
    `| Metric | Value |`,
    `| --- | --- |`,
    `| API | ${result.currentTitle} (${result.baselineVersion} -> ${result.currentVersion}) |`,
    `| Endpoints | ${result.baselineEndpointCount} -> ${result.currentEndpointCount} |`,
    `| Breaking Changes | ${result.breakingChanges.length} |`,
    `| Non-Breaking Changes | ${result.nonBreakingChanges.length} |`,
    "",
    "#### Breaking Changes",
  ];
  if (result.breakingChanges.length === 0) {
    lines.push("- None");
  } else {
    for (const c of result.breakingChanges) {
      const target = c.method && c.path ? `\`${c.method} ${c.path}\` ` : "";
      lines.push(`- **[${c.type}]** ${target}${c.detail}`);
    }
  }
  lines.push("", "<details>", `<summary>Non-Breaking Changes (${result.nonBreakingChanges.length})</summary>`, "");
  if (result.nonBreakingChanges.length === 0) {
    lines.push("- None");
  } else {
    for (const c of result.nonBreakingChanges) {
      const target = c.method && c.path ? `\`${c.method} ${c.path}\` ` : "";
      lines.push(`- **[${c.type}]** ${target}${c.detail}`);
    }
  }
  lines.push(
    "",
    "</details>",
    "",
    "Generated with [openapi-docs-diff-mcp](https://apify.com/thienphucnt/openapi-docs-diff-mcp).",
  );
  return lines.join("\n");
}

function renderChangeList(listEl, changes, emptyText, isBreaking) {
  listEl.innerHTML = "";
  if (changes.length === 0) {
    const li = document.createElement("li");
    li.className = "change-empty";
    li.textContent = emptyText;
    listEl.appendChild(li);
    return;
  }

  for (const change of changes) {
    const li = document.createElement("li");
    li.className = `change-item ${isBreaking ? "change-breaking" : "change-safe"}`;

    const badge = document.createElement("code");
    badge.className = "change-type";
    badge.textContent = change.type;

    const text = document.createElement("span");
    text.className = "change-detail";
    const prefix = change.method && change.path ? `${change.method} ${change.path}: ` : "";
    text.textContent = `${prefix}${change.detail}`;

    li.appendChild(badge);
    li.appendChild(text);
    listEl.appendChild(li);
  }
}

function initPlayground() {
  const baselineEl = document.getElementById("spec-baseline");
  const currentEl = document.getElementById("spec-current");
  const errorEl = document.getElementById("diff-error");
  const statStatus = document.getElementById("stat-status");
  const statBreaking = document.getElementById("stat-breaking");
  const statNonBreaking = document.getElementById("stat-nonbreaking");
  const statEndpoints = document.getElementById("stat-endpoints");
  const badgeBreaking = document.getElementById("badge-breaking");
  const badgeNonBreaking = document.getElementById("badge-nonbreaking");
  const listBreaking = document.getElementById("list-breaking");
  const listNonBreaking = document.getElementById("list-nonbreaking");
  const prPreviewEl = document.getElementById("pr-comment-preview");
  const automateBridgeEl = document.getElementById("diff-automate-bridge");
  const automateSummaryEl = document.getElementById("diff-automate-summary");
  const automateGhaEl = document.getElementById("diff-automate-gha");
  const automateScheduleEl = document.getElementById("diff-automate-schedule");

  let lastResult = null;
  const alertPreview = initDiffAlertPreview();

  function slugifyKey(raw) {
    const cleaned = String(raw || "api-spec")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || "api-spec";
  }

  function extractServerSpecUrl(spec, fallbackUrl) {
    const servers = Array.isArray(spec && spec.servers) ? spec.servers : [];
    for (const srv of servers) {
      const url = srv && typeof srv.url === "string" ? srv.url.trim() : "";
      if (/^https?:\/\//i.test(url)) {
        return url.replace(/\/+$/, "") + "/openapi.json";
      }
    }
    return fallbackUrl;
  }

  function matchPresetForInputs(baseText, currText) {
    if (typeof OPENAPI_DIFF_PRESETS === "undefined" || !Array.isArray(OPENAPI_DIFF_PRESETS)) {
      return null;
    }
    try {
      const bObj = JSON.parse(baseText);
      const cObj = JSON.parse(currText);
      const bTitle = bObj && bObj.info && bObj.info.title;
      const cVer = cObj && cObj.info && cObj.info.version;
      return (
        OPENAPI_DIFF_PRESETS.find(
          (p) =>
            p.baseline &&
            p.baseline.info &&
            p.baseline.info.title === bTitle &&
            p.current &&
            p.current.info &&
            p.current.info.version === cVer
        ) || null
      );
    } catch {
      return null;
    }
  }

  function updateAutomateBridge(baseSpec, currSpec, result, baseText, currText) {
    if (!automateBridgeEl || !automateGhaEl || !automateScheduleEl) return;
    const matchedPreset = matchPresetForInputs(baseText, currText);
    const title = (currSpec && currSpec.info && currSpec.info.title) || (baseSpec && baseSpec.info && baseSpec.info.title) || "OpenAPI Spec";
    const snapshotKey = slugifyKey(title) + "-openapi";
    const defaultHeadUrl = matchedPreset ? matchedPreset.headSpecUrl : "https://api.example.com/openapi.json";
    const defaultBaseUrl = matchedPreset ? matchedPreset.baseSpecUrl : "https://api.example.com/v1/openapi.json";
    const headSpecUrl = extractServerSpecUrl(currSpec, defaultHeadUrl);
    const baseSpecUrl = extractServerSpecUrl(baseSpec, defaultBaseUrl);

    if (automateSummaryEl) {
      const statusNote = result.hasBreakingChanges
        ? `${result.breakingChanges.length} breaking change(s) found in ${title}.`
        : `No breaking changes in ${title}.`;
      automateSummaryEl.textContent = `${statusNote} Run this check on every PR with openapi-diff-action@v1 or daily with an Apify Schedule (memory=256).`;
    }

    automateGhaEl.textContent = [
      "name: OpenAPI Breaking Change Check",
      "on:",
      "  pull_request:",
      "    paths:",
      "      - '**/openapi*.json'",
      "      - '**/openapi*.yaml'",
      "permissions:",
      "  contents: read",
      "  pull-requests: write",
      "jobs:",
      "  openapi-diff:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - uses: thienphucnt/openapi-diff-action@v1",
      "        with:",
      "          apify_token: ${{ secrets.APIFY_TOKEN }}",
      `          spec_url: "${headSpecUrl}"`,
      `          baseline_url: "${baseSpecUrl}"`,
      `          snapshot_key: "${snapshotKey}"`,
      "          fail_on_breaking: 'true'",
      "          memory: '256'",
    ].join("\n");

    const schedulePayload = {
      actorId: "thienphucnt/openapi-docs-diff-mcp",
      memoryMbytes: 256,
      cronExpression: "0 9 * * *",
      input: {
        mode: "diff",
        baseSpecUrl,
        headSpecUrl,
        snapshotKey,
        failOnBreaking: true,
      },
    };
    automateScheduleEl.textContent = JSON.stringify(schedulePayload, null, 2);
    automateBridgeEl.hidden = false;
  }

  function hideAutomateBridge() {
    if (automateBridgeEl) {
      automateBridgeEl.hidden = true;
    }
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearError() {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  function runCompare() {
    clearError();
    const baseText = baselineEl.value.trim();
    const currText = currentEl.value.trim();

    if (!baseText || !currText) {
      showError("Paste both a baseline OpenAPI JSON spec and a current OpenAPI JSON spec.");
      return;
    }

    try {
      const baseSpec = normalizeOpenApiSpec(baseText, "Baseline spec");
      const currSpec = normalizeOpenApiSpec(currText, "Current spec");
      const result = diffOpenApiSpecs(baseSpec, currSpec);
      lastResult = result;

      statStatus.textContent = result.hasBreakingChanges ? "BREAKING" : "PASS";
      statStatus.style.color = result.hasBreakingChanges ? "#f87171" : "var(--green)";
      statBreaking.textContent = String(result.breakingChanges.length);
      statNonBreaking.textContent = String(result.nonBreakingChanges.length);
      statEndpoints.textContent = `${result.baselineEndpointCount} / ${result.currentEndpointCount}`;
      badgeBreaking.textContent = String(result.breakingChanges.length);
      badgeNonBreaking.textContent = String(result.nonBreakingChanges.length);

      renderChangeList(
        listBreaking,
        result.breakingChanges,
        "No breaking changes detected.",
        true,
      );
      renderChangeList(
        listNonBreaking,
        result.nonBreakingChanges,
        "No non-breaking changes detected.",
        false,
      );
      if (prPreviewEl) {
        prPreviewEl.textContent = formatPrCommentMarkdown(result);
      }
      updateAutomateBridge(baseSpec, currSpec, result, baseText, currText);
      alertPreview.update(result);
    } catch (err) {
      lastResult = null;
      statStatus.textContent = "ERROR";
      statStatus.style.color = "#f87171";
      if (prPreviewEl) {
        prPreviewEl.textContent = "Fix spec JSON errors and re-run comparison to generate PR comment Markdown.";
      }
      hideAutomateBridge();
      alertPreview.update(null);
      showError(err instanceof Error ? err.message : String(err));
    }
  }

  function loadSample() {
    baselineEl.value = JSON.stringify(SAMPLE_BASELINE, null, 2);
    currentEl.value = JSON.stringify(SAMPLE_CURRENT, null, 2);
    runCompare();
  }

  document.getElementById("btn-compare").addEventListener("click", runCompare);
  document.getElementById("btn-sample").addEventListener("click", loadSample);
  document.getElementById("btn-swap").addEventListener("click", () => {
    const tmp = baselineEl.value;
    baselineEl.value = currentEl.value;
    currentEl.value = tmp;
    runCompare();
  });
  document.getElementById("btn-clear").addEventListener("click", () => {
    baselineEl.value = "";
    currentEl.value = "";
    lastResult = null;
    clearError();
    statStatus.textContent = "READY";
    statStatus.style.color = "var(--text)";
    statBreaking.textContent = "0";
    statNonBreaking.textContent = "0";
    statEndpoints.textContent = "0 / 0";
    badgeBreaking.textContent = "0";
    badgeNonBreaking.textContent = "0";
    renderChangeList(listBreaking, [], "Run a comparison to inspect breaking changes.", true);
    renderChangeList(listNonBreaking, [], "Run a comparison to inspect non-breaking changes.", false);
    if (prPreviewEl) {
      prPreviewEl.textContent = "Run a comparison to generate a GitHub PR comment preview.";
    }
    hideAutomateBridge();
    alertPreview.update(null);
  });

  async function copyWithFeedback(button, text) {
    const original = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => {
      button.textContent = original;
    }, 1500);
  }

  const copyPrBtn = document.getElementById("btn-copy-pr");
  if (copyPrBtn) {
    copyPrBtn.addEventListener("click", (event) => {
      if (!lastResult) {
        showError("Run a valid comparison before copying the PR comment.");
        return;
      }
      copyWithFeedback(event.currentTarget, formatPrCommentMarkdown(lastResult));
    });
  }

  document.getElementById("btn-copy-md").addEventListener("click", (event) => {
    if (!lastResult) {
      showError("Run a valid comparison before copying the Markdown report.");
      return;
    }
    copyWithFeedback(event.currentTarget, formatMarkdownReport(lastResult));
  });

  document.getElementById("btn-copy-json").addEventListener("click", (event) => {
    if (!lastResult) {
      showError("Run a valid comparison before copying the JSON report.");
      return;
    }
    copyWithFeedback(event.currentTarget, JSON.stringify(lastResult, null, 2));
  });

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-copy-target");
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) {
        copyWithFeedback(btn, target.textContent || "");
      }
    });
  });

  loadSample();
  initOpenApiPresetBar(baselineEl, currentEl, runCompare);
  initRuleMatrix(baselineEl, currentEl, runCompare);
  initMultiEnvDiffCi();
  initOpenapiNotionArchiveCi();
  initOpenapiLinearPrCi();
  initOpenapiJiraSarifCi();
  initOpenapiPagerdutyCi();
  initOpenapiAirtableCi();
  initOpenapiDatadogCi();
  initOpenapiOpsgenieCi();
  initOpenapiGrafanaCi();
  initOpenApiGchatCi();
  initOpenapiTelegramCi();
  initOpenapiResendCi();
  initOpenApiNtfyCi();
  initOpenApiMattermostCi();
  initOpenApiZulipCi();
  initOpenapiRocketchatCi();
  initOpenapiGitlabIssueCi();
  initOpenapiMatrixAlertCi();
  initOpenapiSupabaseSyncCi();
}

const OPENAPI_DIFF_PRESETS = [
  {
    id: "orders-breaking",
    label: "Orders API (Breaking v1.0 -> v1.1)",
    summary: "Removed DELETE endpoint, new required query param, and type change (integer -> string).",
    ppeCost: "$0.01/diff ($0.005/parse, $0.002/MCP call)",
    baseSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    headSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baseline: SAMPLE_BASELINE,
    current: SAMPLE_CURRENT,
  },
  {
    id: "auth-breaking",
    label: "Auth Security Tightening (Breaking)",
    summary: "Adds mandatory bearerAuth security scheme and removes unauthenticated fallback on /v1/invoices.",
    ppeCost: "$0.01/diff ($0.005/parse, $0.002/MCP call)",
    baseSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    headSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Billing API", version: "1.0.0" },
      paths: {
        "/v1/invoices": {
          get: {
            summary: "List invoices",
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.1.0",
      info: { title: "Billing API", version: "1.1.0" },
      paths: {
        "/v1/invoices": {
          get: {
            summary: "List invoices",
            security: [{ bearerAuth: [] }],
            responses: {
              "200": { description: "OK" },
              "401": { description: "Unauthorized" },
            },
          },
        },
      },
    },
  },
  {
    id: "additive-safe",
    label: "Additive Pagination (Non-Breaking)",
    summary: "Adds optional cursor query param and 429 response without breaking existing SDK callers.",
    ppeCost: "$0.01/diff ($0.005/parse, $0.002/MCP call)",
    baseSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    headSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Catalog API", version: "1.0.0" },
      paths: {
        "/v1/items": {
          get: {
            summary: "List items",
            parameters: [
              { name: "limit", in: "query", required: false, schema: { type: "integer" } },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.1.0",
      info: { title: "Catalog API", version: "1.1.0" },
      paths: {
        "/v1/items": {
          get: {
            summary: "List items",
            parameters: [
              { name: "limit", in: "query", required: false, schema: { type: "integer" } },
              { name: "cursor", in: "query", required: false, schema: { type: "string" } },
            ],
            responses: {
              "200": { description: "OK" },
              "429": { description: "Rate limited" },
            },
          },
        },
      },
    },
  },
];

function initOpenApiPresetBar(baselineEl, currentEl, runCompare) {
  const barEl = document.getElementById("openapi-preset-bar");
  const metaEl = document.getElementById("openapi-preset-meta");
  const copyCurlBtn = document.getElementById("openapi-preset-copy-curl");
  const presetBtns = Array.from(document.querySelectorAll("[data-openapi-preset]"));

  if (!barEl || presetBtns.length === 0) {
    return;
  }

  let activePreset = OPENAPI_DIFF_PRESETS[0];

  function buildCurlCommand(preset) {
    const payload = JSON.stringify({
      mode: "diff",
      baseSpecUrl: preset.baseSpecUrl,
      headSpecUrl: preset.headSpecUrl,
    });
    return (
      `curl -s -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/runs?memory=256" ` +
      `-H "Authorization: Bearer $APIFY_TOKEN" ` +
      `-H "Content-Type: application/json" ` +
      `-d '${payload}'`
    );
  }

  function updateMeta(preset) {
    if (!metaEl) return;
    metaEl.innerHTML =
      `<span><strong>${preset.label}:</strong> ${preset.summary}</span>` +
      `<span>PPE: <strong>${preset.ppeCost}</strong> | Container: <strong>256 MB (0.25 CU)</strong> | Peak RSS: 124.56 MB</span>`;
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-openapi-preset");
      const preset = OPENAPI_DIFF_PRESETS.find((item) => item.id === id);
      if (!preset) return;
      activePreset = preset;
      presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
      baselineEl.value = JSON.stringify(preset.baseline, null, 2);
      currentEl.value = JSON.stringify(preset.current, null, 2);
      updateMeta(preset);
      runCompare();
    });
  });

  if (copyCurlBtn) {
    copyCurlBtn.addEventListener("click", () => {
      copyWithFeedback(copyCurlBtn, buildCurlCommand(activePreset));
    });
  }

  updateMeta(activePreset);
}

const RULE_MATRIX = [
  {
    id: "removedEndpoint",
    eventType: "ENDPOINT_REMOVED",
    severity: "breaking",
    title: "Removed HTTP Endpoint",
    description:
      "An existing HTTP method + path present in the baseline spec was deleted in the current spec. Existing clients calling this route will receive 404 or 405 errors.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders/{orderId}": {
          delete: {
            summary: "Cancel order",
            responses: { "204": { description: "Deleted" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {},
    },
  },
  {
    id: "addedRequiredParam",
    eventType: "REQUIRED_PARAM_ADDED",
    severity: "breaking",
    title: "Added Required Parameter",
    description:
      "A new required query, header, or path parameter was added to an existing endpoint. Clients that do not send the new parameter will fail request validation.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "tenantId",
                in: "query",
                required: true,
                schema: { type: "string" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
  {
    id: "paramBecameRequired",
    eventType: "PARAM_BECAME_REQUIRED",
    severity: "breaking",
    title: "Optional Parameter Became Required",
    description:
      "A previously optional parameter changed from required: false to required: true. Callers omitting the parameter will now receive 400 Bad Request.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "status",
                in: "query",
                required: false,
                schema: { type: "string" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "status",
                in: "query",
                required: true,
                schema: { type: "string" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
  {
    id: "paramTypeChanged",
    eventType: "PARAM_TYPE_CHANGED",
    severity: "breaking",
    title: "Parameter Type Changed",
    description:
      "A parameter's schema type changed (for example, integer to string). Strongly typed SDKs and API gateways may reject or misparse payloads.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "limit",
                in: "query",
                required: false,
                schema: { type: "integer" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "limit",
                in: "query",
                required: false,
                schema: { type: "string" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
  {
    id: "requestBodyBecameRequired",
    eventType: "REQUEST_BODY_BECAME_REQUIRED",
    severity: "breaking",
    title: "Request Body Became Required",
    description:
      "An endpoint requestBody changed from optional to required: true. Empty-body POST/PUT calls will fail validation.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          post: {
            requestBody: { required: false },
            responses: { "201": { description: "Created" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          post: {
            requestBody: { required: true },
            responses: { "201": { description: "Created" } },
          },
        },
      },
    },
  },
  {
    id: "removedSuccessResponse",
    eventType: "RESPONSE_CODE_REMOVED",
    severity: "breaking",
    title: "Removed 2xx Success Response",
    description:
      "A 2xx success status code present in the baseline spec was removed. Generated client deserializers and contract tests expecting that status will break.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            responses: {
              "200": { description: "OK" },
              "206": { description: "Partial Content" },
            },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            responses: {
              "200": { description: "OK" },
            },
          },
        },
      },
    },
  },
  {
    id: "securityChanged",
    eventType: "SECURITY_CHANGED",
    severity: "breaking",
    title: "Security Scheme Changed",
    description:
      "An endpoint added or changed its required authentication scheme (for example, adding bearerAuth). Unauthenticated or legacy-token callers will receive 401/403.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            security: [{ bearerAuth: [] }],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
  {
    id: "schemaRequiredFieldAdded",
    eventType: "SCHEMA_REQUIRED_FIELD_ADDED",
    severity: "breaking",
    title: "Added Required Schema Field",
    description:
      "A component schema added a new entry to its required array. Existing request payloads omitting this field will fail schema validation.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {},
      components: {
        schemas: {
          OrderInput: {
            type: "object",
            required: ["sku"],
            properties: { sku: { type: "string" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {},
      components: {
        schemas: {
          OrderInput: {
            type: "object",
            required: ["sku", "currency"],
            properties: {
              sku: { type: "string" },
              currency: { type: "string" },
            },
          },
        },
      },
    },
  },
  {
    id: "addedEndpoint",
    eventType: "ENDPOINT_ADDED",
    severity: "non-breaking",
    title: "Added New Endpoint",
    description:
      "A new HTTP method + path was added without altering existing routes. Additive endpoints are backward compatible for existing clients.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {},
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders/{orderId}/refund": {
          post: {
            summary: "Refund order",
            responses: { "202": { description: "Accepted" } },
          },
        },
      },
    },
  },
  {
    id: "addedOptionalParam",
    eventType: "OPTIONAL_PARAM_ADDED",
    severity: "non-breaking",
    title: "Added Optional Parameter",
    description:
      "A new optional parameter (required: false) was added to an existing operation. Existing callers continue working without changes.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders": {
          get: {
            parameters: [
              {
                name: "cursor",
                in: "query",
                required: false,
                schema: { type: "string" },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
  {
    id: "deprecatedEndpoint",
    eventType: "ENDPOINT_DEPRECATED",
    severity: "non-breaking",
    title: "Marked Endpoint Deprecated",
    description:
      "An existing operation set deprecated: true. Callers still succeed, while SDKs and docs warn consumers to migrate.",
    baseline: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.0.0" },
      paths: {
        "/v1/orders/{orderId}": {
          get: {
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
    current: {
      openapi: "3.0.3",
      info: { title: "Orders API", version: "1.1.0" },
      paths: {
        "/v1/orders/{orderId}": {
          get: {
            deprecated: true,
            responses: { "200": { description: "OK" } },
          },
        },
      },
    },
  },
];

function initRuleMatrix(baselineEl, currentEl, runCompare) {
  const listEl = document.getElementById("rm-rule-list");
  const searchEl = document.getElementById("rm-search");
  const countAllEl = document.getElementById("rm-count-all");
  const countBreakingEl = document.getElementById("rm-count-breaking");
  const countSafeEl = document.getElementById("rm-count-safe");
  const visibleCountEl = document.getElementById("rm-visible-count");
  const detailTitleEl = document.getElementById("rm-detail-title");
  const detailIdEl = document.getElementById("rm-detail-id");
  const detailCodeEl = document.getElementById("rm-detail-code");
  const detailBadgeEl = document.getElementById("rm-detail-badge");
  const detailDescEl = document.getElementById("rm-detail-desc");
  const beforeCodeEl = document.getElementById("rm-before-code");
  const afterCodeEl = document.getElementById("rm-after-code");
  const prPreviewEl = document.getElementById("rm-pr-preview");
  const loadBtn = document.getElementById("rm-load-playground");
  const severityButtons = Array.from(document.querySelectorAll("[data-rm-severity]"));

  if (!listEl || !searchEl || !detailTitleEl) {
    return;
  }

  let activeSeverity = "all";
  let selectedRuleId = RULE_MATRIX[0].id;

  const breakingTotal = RULE_MATRIX.filter((r) => r.severity === "breaking").length;
  const safeTotal = RULE_MATRIX.filter((r) => r.severity === "non-breaking").length;
  if (countAllEl) countAllEl.textContent = String(RULE_MATRIX.length);
  if (countBreakingEl) countBreakingEl.textContent = String(breakingTotal);
  if (countSafeEl) countSafeEl.textContent = String(safeTotal);

  function renderDetail(rule) {
    if (!rule) return;
    selectedRuleId = rule.id;
    detailTitleEl.textContent = rule.title;
    if (detailIdEl) detailIdEl.textContent = rule.id;
    if (detailCodeEl) detailCodeEl.textContent = rule.eventType;
    if (detailDescEl) detailDescEl.textContent = rule.description;
    if (detailBadgeEl) {
      const isBreaking = rule.severity === "breaking";
      detailBadgeEl.textContent = isBreaking ? "BREAKING" : "NON-BREAKING";
      detailBadgeEl.className = `diff-badge ${isBreaking ? "diff-badge-breaking" : "diff-badge-safe"}`;
    }
    if (beforeCodeEl) beforeCodeEl.textContent = JSON.stringify(rule.baseline, null, 2);
    if (afterCodeEl) afterCodeEl.textContent = JSON.stringify(rule.current, null, 2);

    try {
      const baseSpec = normalizeOpenApiSpec(JSON.stringify(rule.baseline), "Rule baseline");
      const currSpec = normalizeOpenApiSpec(JSON.stringify(rule.current), "Rule current");
      const diff = diffOpenApiSpecs(baseSpec, currSpec);
      if (prPreviewEl) prPreviewEl.textContent = formatPrCommentMarkdown(diff);
    } catch (err) {
      if (prPreviewEl) {
        prPreviewEl.textContent = err instanceof Error ? err.message : String(err);
      }
    }
  }

  function renderRuleList() {
    const q = searchEl.value.trim().toLowerCase();
    const filtered = RULE_MATRIX.filter((rule) => {
      if (activeSeverity !== "all" && rule.severity !== activeSeverity) {
        return false;
      }
      if (!q) return true;
      return (
        rule.id.toLowerCase().includes(q) ||
        rule.eventType.toLowerCase().includes(q) ||
        rule.title.toLowerCase().includes(q) ||
        rule.description.toLowerCase().includes(q)
      );
    });

    if (visibleCountEl) {
      visibleCountEl.textContent = `${filtered.length} shown`;
      visibleCountEl.className = `diff-badge ${filtered.length > 0 ? "diff-badge-safe" : "diff-badge-breaking"}`;
    }

    listEl.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "change-empty";
      empty.textContent = "No rules match the current filter.";
      listEl.appendChild(empty);
      return;
    }

    if (!filtered.some((r) => r.id === selectedRuleId)) {
      selectedRuleId = filtered[0].id;
    }

    for (const rule of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isBreaking = rule.severity === "breaking";
      const isSelected = rule.id === selectedRuleId;
      btn.className = `change-item ${isBreaking ? "change-breaking" : "change-safe"}`;
      btn.style.width = "100%";
      btn.style.textAlign = "left";
      btn.style.cursor = "pointer";
      btn.style.display = "flex";
      btn.style.justifyContent = "space-between";
      btn.style.alignItems = "center";
      btn.style.gap = "0.5rem";
      if (isSelected) {
        btn.style.outline = "2px solid var(--accent)";
      }
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", isSelected ? "true" : "false");

      const left = document.createElement("span");
      left.style.display = "flex";
      left.style.flexDirection = "column";
      left.style.gap = "0.2rem";

      const code = document.createElement("code");
      code.className = "change-type";
      code.textContent = `${rule.id} (${rule.eventType})`;

      const title = document.createElement("span");
      title.className = "change-detail";
      title.textContent = rule.title;

      left.appendChild(code);
      left.appendChild(title);

      const pill = document.createElement("span");
      pill.className = `diff-badge ${isBreaking ? "diff-badge-breaking" : "diff-badge-safe"}`;
      pill.textContent = isBreaking ? "BREAKING" : "SAFE";

      btn.appendChild(left);
      btn.appendChild(pill);
      btn.addEventListener("click", () => {
        renderDetail(rule);
        renderRuleList();
      });
      listEl.appendChild(btn);
    }

    const activeRule = filtered.find((r) => r.id === selectedRuleId) || filtered[0];
    renderDetail(activeRule);
  }

  for (const btn of severityButtons) {
    btn.addEventListener("click", () => {
      activeSeverity = btn.getAttribute("data-rm-severity") || "all";
      for (const b of severityButtons) {
        b.classList.toggle("active", b === btn);
      }
      renderRuleList();
    });
  }

  searchEl.addEventListener("input", renderRuleList);

  if (loadBtn) {
    loadBtn.addEventListener("click", () => {
      const rule = RULE_MATRIX.find((r) => r.id === selectedRuleId) || RULE_MATRIX[0];
      baselineEl.value = JSON.stringify(rule.baseline, null, 2);
      currentEl.value = JSON.stringify(rule.current, null, 2);
      runCompare();
      const playgroundEl = document.getElementById("playground");
      if (playgroundEl) {
        playgroundEl.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  renderRuleList();
}

function buildDiffAlertPayload(result, channel = "slack") {
  const safeResult = result || {
    currentTitle: "Orders API",
    baselineVersion: "1.0.0",
    currentVersion: "1.1.0",
    baselineEndpointCount: 0,
    currentEndpointCount: 0,
    hasBreakingChanges: false,
    breakingChanges: [],
    nonBreakingChanges: [],
  };

  const statusText = safeResult.hasBreakingChanges ? "BREAKING" : "PASS";
  const topBreaking = safeResult.breakingChanges.slice(0, 5).map((c) => {
    const target = c.method && c.path ? `${c.method} ${c.path}: ` : "";
    return `- [${c.type}] ${target}${c.detail}`;
  });
  const breakingSummary =
    topBreaking.length > 0 ? topBreaking.join("\n") : "No breaking changes detected.";

  if (channel === "discord") {
    return {
      username: "openapi-docs-diff-mcp",
      embeds: [
        {
          title: `OpenAPI Diff: ${safeResult.currentTitle} (${statusText})`,
          description: `Version ${safeResult.baselineVersion} -> ${safeResult.currentVersion} | Breaking: ${safeResult.breakingChanges.length} | Non-Breaking: ${safeResult.nonBreakingChanges.length}`,
          color: safeResult.hasBreakingChanges ? 15548997 : 2278750,
          fields: [
            {
              name: "Endpoints",
              value: `${safeResult.baselineEndpointCount} -> ${safeResult.currentEndpointCount}`,
              inline: true,
            },
            {
              name: "Breaking Changes",
              value: breakingSummary,
              inline: false,
            },
          ],
          footer: {
            text: "Powered by openapi-docs-diff-mcp (256 MB)",
          },
        },
      ],
    };
  }

  if (channel === "teams") {
    return {
      "@type": "MessageCard",
      "@context": "https://schema.org/extensions",
      themeColor: safeResult.hasBreakingChanges ? "EF4444" : "22C55E",
      summary: `OpenAPI Diff ${statusText}: ${safeResult.currentTitle}`,
      title: `OpenAPI Breaking-Change Check: ${statusText}`,
      sections: [
        {
          activityTitle: `${safeResult.currentTitle} (${safeResult.baselineVersion} -> ${safeResult.currentVersion})`,
          facts: [
            {
              name: "Endpoints",
              value: `${safeResult.baselineEndpointCount} -> ${safeResult.currentEndpointCount}`,
            },
            {
              name: "Breaking Changes",
              value: String(safeResult.breakingChanges.length),
            },
            {
              name: "Non-Breaking Changes",
              value: String(safeResult.nonBreakingChanges.length),
            },
          ],
          text: breakingSummary,
        },
      ],
    };
  }

  return {
    text: `OpenAPI Diff ${statusText}: ${safeResult.currentTitle} (${safeResult.baselineVersion} -> ${safeResult.currentVersion})`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `OpenAPI Breaking-Change Check: ${statusText}`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*API:* ${safeResult.currentTitle} (${safeResult.baselineVersion} -> ${safeResult.currentVersion})\n*Endpoints:* ${safeResult.baselineEndpointCount} -> ${safeResult.currentEndpointCount}\n*Breaking:* ${safeResult.breakingChanges.length} | *Non-Breaking:* ${safeResult.nonBreakingChanges.length}`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Breaking Changes:*\n${breakingSummary}`,
        },
      },
    ],
  };
}

function buildDiffWebhookCurl(channel, payload) {
  const envVar =
    channel === "discord"
      ? "DISCORD_WEBHOOK_URL"
      : channel === "teams"
        ? "TEAMS_WEBHOOK_URL"
        : "SLACK_WEBHOOK_URL";
  const compactJson = JSON.stringify(payload).replace(/'/g, "'\\''");
  return (
    `curl -s -X POST "$${envVar}" \\\n` +
    `  -H "Content-Type: application/json" \\\n` +
    `  -d '${compactJson}'`
  );
}

function initDiffAlertPreview() {
  const channelBtns = Array.from(document.querySelectorAll("[data-alert-channel]"));
  const statusBadgeEl = document.getElementById("dap-status-badge");
  const summaryEl = document.getElementById("dap-summary");
  const jsonLabelEl = document.getElementById("dap-json-label");
  const curlLabelEl = document.getElementById("dap-curl-label");
  const jsonCodeEl = document.getElementById("dap-json-code");
  const curlCodeEl = document.getElementById("dap-curl-code");

  let activeChannel = "slack";
  let currentDiffResult = null;

  function render() {
    if (!jsonCodeEl || !curlCodeEl) return;

    const payload = buildDiffAlertPayload(currentDiffResult, activeChannel);
    const hasBreaking = Boolean(currentDiffResult && currentDiffResult.hasBreakingChanges);

    if (statusBadgeEl) {
      statusBadgeEl.textContent = currentDiffResult
        ? hasBreaking
          ? "BREAKING"
          : "PASS"
        : "READY";
      statusBadgeEl.className = `diff-badge ${
        hasBreaking ? "diff-badge-breaking" : "diff-badge-safe"
      }`;
    }

    if (summaryEl) {
      summaryEl.textContent = currentDiffResult
        ? `Previewing ${activeChannel.toUpperCase()} webhook payload for ${currentDiffResult.currentTitle} (${currentDiffResult.breakingChanges.length} breaking, ${currentDiffResult.nonBreakingChanges.length} non-breaking).`
        : "Run a comparison in the playground above to populate live breaking-change alert payloads.";
    }

    if (jsonLabelEl) {
      jsonLabelEl.textContent = `${activeChannel}-webhook-payload.json`;
    }
    if (curlLabelEl) {
      curlLabelEl.textContent = `send-${activeChannel}-alert.sh`;
    }

    jsonCodeEl.textContent = JSON.stringify(payload, null, 2);
    curlCodeEl.textContent = buildDiffWebhookCurl(activeChannel, payload);
  }

  for (const btn of channelBtns) {
    btn.addEventListener("click", () => {
      activeChannel = btn.getAttribute("data-alert-channel") || "slack";
      for (const b of channelBtns) {
        b.classList.toggle("active", b === btn);
      }
      render();
    });
  }

  render();

  return {
    update(result) {
      currentDiffResult = result;
      render();
    },
  };
}

const MULTI_ENV_DIFF_PRESETS = {
  petstore: {
    stagingUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    prodUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    failOnBreaking: true,
    note: "Smoke test comparing Petstore v3 against itself (0 breaking changes expected, $0.01 PPE at 256 MB).",
  },
  "staging-prod": {
    stagingUrl: "https://staging-api.example.com/openapi.json",
    prodUrl: "https://api.example.com/openapi.json",
    failOnBreaking: true,
    note: "Compares staging OpenAPI JSON/YAML against production baseline on every PR or Monday 09:00 UTC schedule.",
  },
  "canary-stable": {
    stagingUrl: "https://canary-api.example.com/v2/openapi.yaml",
    prodUrl: "https://api.example.com/v2/openapi.yaml",
    failOnBreaking: false,
    note: "Non-blocking canary diff audit that posts a Markdown table to $GITHUB_STEP_SUMMARY.",
  },
};

function initMultiEnvDiffCi() {
  const stagingEl = document.getElementById("meci-staging-url");
  const prodEl = document.getElementById("meci-prod-url");
  const repoEl = document.getElementById("meci-repo");
  const failEl = document.getElementById("meci-fail-breaking");
  const summaryEl = document.getElementById("meci-summary");
  const payloadEl = document.getElementById("meci-payload-code");
  const curlEl = document.getElementById("meci-curl-code");
  const ghEl = document.getElementById("meci-gh-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-meci-preset]"));

  if (!stagingEl || !prodEl || !payloadEl || !curlEl || !ghEl) return;

  let activeNote = MULTI_ENV_DIFF_PRESETS.petstore.note;

  function render() {
    const stagingUrl =
      stagingEl.value.trim() || "https://petstore3.swagger.io/api/v3/openapi.json";
    const prodUrl =
      prodEl.value.trim() || "https://petstore3.swagger.io/api/v3/openapi.json";
    const repo = (repoEl && repoEl.value.trim()) || "thienphucnt/apify-mcp-utilities";
    const failOnBreaking = failEl ? Boolean(failEl.checked) : true;

    const payload = {
      specUrl: stagingUrl,
      baselineSpecUrl: prodUrl,
    };
    const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");

    payloadEl.textContent = JSON.stringify(payload, null, 2);
    curlEl.textContent =
      `curl -s -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n` +
      `  -H "Authorization: Bearer $APIFY_TOKEN" \\\n` +
      `  -H "Content-Type: application/json" \\\n` +
      `  -d '${compactPayload}'`;
    ghEl.textContent =
      `gh workflow run openapi-multi-env-diff.yml \\\n` +
      `  --repo "${repo}" \\\n` +
      `  -f staging_spec_url="${stagingUrl}" \\\n` +
      `  -f prod_spec_url="${prodUrl}" \\\n` +
      `  -f fail_on_breaking="${failOnBreaking ? "true" : "false"}"`;

    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Gate: fail_on_breaking=${failOnBreaking ? "true" : "false"}.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-meci-preset") || "petstore";
      const preset = MULTI_ENV_DIFF_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      stagingEl.value = preset.stagingUrl;
      prodEl.value = preset.prodUrl;
      if (failEl) failEl.checked = preset.failOnBreaking;
      activeNote = preset.note;
      render();
    });
  }

  stagingEl.addEventListener("input", render);
  prodEl.addEventListener("input", render);
  if (repoEl) repoEl.addEventListener("input", render);
  if (failEl) failEl.addEventListener("change", render);

  render();
}

const OPENAPI_NOTION_ARCHIVE_CI_PRESETS = {
  "notion-petstore": {
    mode: "openapi-notion",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-petstore-snapshot",
    commitMode: "changes-only",
    snapshotPath: "snapshots/openapi-snapshot.json",
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and creates a Notion database row only when diff.hasBreakingChanges is true.",
  },
  "notion-custom": {
    mode: "openapi-notion",
    specUrl: "https://api.example.com/v1/openapi.json",
    snapshotKey: "prod-api-v1-snapshot",
    commitMode: "changes-only",
    snapshotPath: "snapshots/openapi-snapshot.json",
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and logs breaking changes via Notion-Version: 2022-06-28.",
  },
  "archive-ci": {
    mode: "openapi-archive",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "github-actions-openapi-archive",
    commitMode: "changes-only",
    snapshotPath: "snapshots/openapi-snapshot.json",
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Archives OpenAPI summary and diff snapshots into your Git repo weekly or on demand at 256 MB ($0.01/diff).",
  },
};

function buildOpenapiNotionArchiveCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-archive" ? "openapi-archive" : "openapi-notion";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const defaultSnapshotKey =
    mode === "openapi-archive"
      ? "github-actions-openapi-archive"
      : "openapi-petstore-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const commitMode =
    opts && opts.commitMode === "always" ? "always" : "changes-only";
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const snapshotPath =
    (opts && opts.snapshotPath ? String(opts.snapshotPath).trim() : "") ||
    "snapshots/openapi-snapshot.json";
  const parsedMax = opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-archive") {
    const ciCommand =
      "gh workflow run openapi-json-archive-commit.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f include_schemas="' +
      (includeSchemas ? "true" : "false") +
      '" \\\n' +
      '  -f max_endpoints="' +
      String(maxEndpoints) +
      '" \\\n' +
      '  -f snapshot_path="' +
      snapshotPath.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f commit_mode="' +
      commitMode +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-json-archive-commit.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-notion-database.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export NOTION_TOKEN="<your-notion-integration-token>"\n' +
    'export NOTION_DATABASE_ID="<your-notion-database-id>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-notion-database.json (Notion API 2022-06-28)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiNotionArchiveCi() {
  const modeEl = document.getElementById("onac-mode");
  const specUrlEl = document.getElementById("onac-spec-url");
  const snapshotKeyEl = document.getElementById("onac-snapshot-key");
  const commitModeEl = document.getElementById("onac-commit-mode");
  const repoEl = document.getElementById("onac-repo");
  const snapshotPathEl = document.getElementById("onac-snapshot-path");
  const maxEndpointsEl = document.getElementById("onac-max-endpoints");
  const includeSchemasEl = document.getElementById("onac-include-schemas");
  const summaryEl = document.getElementById("onac-summary");
  const payloadEl = document.getElementById("onac-payload-code");
  const curlEl = document.getElementById("onac-curl-code");
  const ciLabelEl = document.getElementById("onac-ci-label");
  const ciCodeEl = document.getElementById("onac-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-onac-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_NOTION_ARCHIVE_CI_PRESETS["notion-petstore"].note;

  function render() {
    const out = buildOpenapiNotionArchiveCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      commitMode: commitModeEl ? commitModeEl.value : "changes-only",
      repo: repoEl ? repoEl.value : "",
      snapshotPath: snapshotPathEl ? snapshotPathEl.value : "",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-onac-preset") || "notion-petstore";
      const preset = OPENAPI_NOTION_ARCHIVE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (commitModeEl) commitModeEl.value = preset.commitMode;
      if (snapshotPathEl) snapshotPathEl.value = preset.snapshotPath;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    snapshotKeyEl,
    commitModeEl,
    repoEl,
    snapshotPathEl,
    maxEndpointsEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_LINEAR_PR_CI_PRESETS = {
  "linear-petstore": {
    mode: "openapi-linear",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-linear-snapshot",
    commentMode: "always",
    failOnBreaking: false,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and creates a Linear issue via GraphQL only when diff.hasBreakingChanges is true.",
  },
  "linear-custom": {
    mode: "openapi-linear",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-linear-snapshot",
    commentMode: "always",
    failOnBreaking: false,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and routes breaking changes to Linear issueCreate.",
  },
  "pr-summary-ci": {
    mode: "openapi-pr-summary",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-pr-summary-snapshot",
    commentMode: "always",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Summarizes endpoint counts, breaking changes, and non-breaking changes into $GITHUB_STEP_SUMMARY and a PR comment at 256 MB ($0.01/diff).",
  },
};

function buildOpenapiLinearPrCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-pr-summary"
      ? "openapi-pr-summary"
      : "openapi-linear";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-pr-summary"
      ? "openapi-pr-summary-snapshot"
      : "openapi-petstore-linear-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const commentMode =
    opts && opts.commentMode === "changes-only" ? "changes-only" : "always";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-pr-summary") {
    const ciCommand =
      "gh workflow run openapi-changelog-pr-summary.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '" \\\n' +
      '  -f comment_mode="' +
      commentMode +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-changelog-pr-summary.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-linear-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export LINEAR_API_KEY="<your-linear-api-key>"\n' +
    'export LINEAR_TEAM_ID="<your-linear-team-id>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-linear-issue.json (Linear GraphQL API)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiLinearPrCi() {
  const modeEl = document.getElementById("olpc-mode");
  const specUrlEl = document.getElementById("olpc-spec-url");
  const baselineUrlEl = document.getElementById("olpc-baseline-url");
  const snapshotKeyEl = document.getElementById("olpc-snapshot-key");
  const repoEl = document.getElementById("olpc-repo");
  const commentModeEl = document.getElementById("olpc-comment-mode");
  const maxEndpointsEl = document.getElementById("olpc-max-endpoints");
  const failBreakingEl = document.getElementById("olpc-fail-breaking");
  const includeSchemasEl = document.getElementById("olpc-include-schemas");
  const summaryEl = document.getElementById("olpc-summary");
  const payloadEl = document.getElementById("olpc-payload-code");
  const curlEl = document.getElementById("olpc-curl-code");
  const ciLabelEl = document.getElementById("olpc-ci-label");
  const ciCodeEl = document.getElementById("olpc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-olpc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_LINEAR_PR_CI_PRESETS["linear-petstore"].note;

  function render() {
    const out = buildOpenapiLinearPrCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      commentMode: commentModeEl ? commentModeEl.value : "always",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-olpc-preset") || "linear-petstore";
      const preset = OPENAPI_LINEAR_PR_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (commentModeEl) commentModeEl.value = preset.commentMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    commentModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_JIRA_SARIF_CI_PRESETS = {
  "jira-petstore": {
    mode: "openapi-jira",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-jira-snapshot",
    sarifFile: "openapi-diff.sarif",
    failOnBreaking: false,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and creates a Jira Cloud issue via REST API v3 only when diff.hasBreakingChanges is true.",
  },
  "jira-custom": {
    mode: "openapi-jira",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-jira-snapshot",
    sarifFile: "openapi-diff.sarif",
    failOnBreaking: false,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and routes breaking changes to Jira Cloud /rest/api/3/issue.",
  },
  "sarif-ci": {
    mode: "openapi-sarif",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-sarif-snapshot",
    sarifFile: "openapi-diff.sarif",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Generates a SARIF 2.1.0 report at 256 MB ($0.01/diff) and uploads alerts to GitHub Code Scanning via github/codeql-action/upload-sarif@v3.",
  },
};

function buildOpenapiJiraSarifCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-sarif"
      ? "openapi-sarif"
      : "openapi-jira";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-sarif"
      ? "openapi-sarif-snapshot"
      : "openapi-petstore-jira-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const sarifFile =
    (opts && opts.sarifFile ? String(opts.sarifFile).trim() : "") ||
    "openapi-diff.sarif";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-sarif") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-sarif.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f sarif_file="' +
      sarifFile.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-sarif.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-jira-issue.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export JIRA_BASE_URL="https://your-org.atlassian.net"\n' +
    'export JIRA_BASIC_AUTH="<base64-email-colon-api-token>"\n' +
    'export JIRA_PROJECT_KEY="API"\n' +
    'export JIRA_ISSUE_TYPE="Bug"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-jira-issue.json (Jira Cloud REST API v3)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiJiraSarifCi() {
  const modeEl = document.getElementById("ojsc-mode");
  const specUrlEl = document.getElementById("ojsc-spec-url");
  const baselineUrlEl = document.getElementById("ojsc-baseline-url");
  const snapshotKeyEl = document.getElementById("ojsc-snapshot-key");
  const repoEl = document.getElementById("ojsc-repo");
  const sarifFileEl = document.getElementById("ojsc-sarif-file");
  const maxEndpointsEl = document.getElementById("ojsc-max-endpoints");
  const failBreakingEl = document.getElementById("ojsc-fail-breaking");
  const includeSchemasEl = document.getElementById("ojsc-include-schemas");
  const summaryEl = document.getElementById("ojsc-summary");
  const payloadEl = document.getElementById("ojsc-payload-code");
  const curlEl = document.getElementById("ojsc-curl-code");
  const ciLabelEl = document.getElementById("ojsc-ci-label");
  const ciCodeEl = document.getElementById("ojsc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ojsc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_JIRA_SARIF_CI_PRESETS["jira-petstore"].note;

  function render() {
    const out = buildOpenapiJiraSarifCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      sarifFile: sarifFileEl ? sarifFileEl.value : "openapi-diff.sarif",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ojsc-preset") || "jira-petstore";
      const preset = OPENAPI_JIRA_SARIF_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (sarifFileEl) sarifFileEl.value = preset.sarifFile;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    sarifFileEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_PAGERDUTY_CI_PRESETS = {
  "pagerduty-petstore": {
    mode: "openapi-pagerduty-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-pagerduty-snapshot",
    alertMode: "breaking-only",
    severity: "error",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and triggers a PagerDuty Events API v2 incident only when diff.hasBreakingChanges is true.",
  },
  "pagerduty-prod": {
    mode: "openapi-pagerduty-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-pagerduty-snapshot",
    alertMode: "breaking-only",
    severity: "critical",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and triggers a critical PagerDuty incident via events.pagerduty.com/v2/enqueue.",
  },
  "pagerduty-ci": {
    mode: "openapi-pagerduty-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-pagerduty-ci-snapshot",
    alertMode: "breaking-only",
    severity: "error",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-pagerduty.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, triggers PagerDuty if configured, and fails on breaking changes.",
  },
};

function buildOpenapiPagerdutyCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-pagerduty-ci"
      ? "openapi-pagerduty-ci"
      : "openapi-pagerduty-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-pagerduty-ci"
      ? "openapi-pagerduty-ci-snapshot"
      : "openapi-petstore-pagerduty-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const severity =
    opts &&
    (opts.severity === "critical" ||
      opts.severity === "warning" ||
      opts.severity === "info")
      ? opts.severity
      : "error";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-pagerduty-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-pagerduty.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f severity="' +
      severity +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-pagerduty.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-pagerduty.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export PAGERDUTY_ROUTING_KEY="<your-pagerduty-events-v2-routing-key>"\n' +
    'export PAGERDUTY_SEVERITY="' +
    severity +
    '"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-pagerduty.json (PagerDuty Events API v2)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiPagerdutyCi() {
  const modeEl = document.getElementById("opdc-mode");
  const specUrlEl = document.getElementById("opdc-spec-url");
  const baselineUrlEl = document.getElementById("opdc-baseline-url");
  const snapshotKeyEl = document.getElementById("opdc-snapshot-key");
  const repoEl = document.getElementById("opdc-repo");
  const alertModeEl = document.getElementById("opdc-alert-mode");
  const severityEl = document.getElementById("opdc-severity");
  const maxEndpointsEl = document.getElementById("opdc-max-endpoints");
  const failBreakingEl = document.getElementById("opdc-fail-breaking");
  const includeSchemasEl = document.getElementById("opdc-include-schemas");
  const summaryEl = document.getElementById("opdc-summary");
  const payloadEl = document.getElementById("opdc-payload-code");
  const curlEl = document.getElementById("opdc-curl-code");
  const ciLabelEl = document.getElementById("opdc-ci-label");
  const ciCodeEl = document.getElementById("opdc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-opdc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_PAGERDUTY_CI_PRESETS["pagerduty-petstore"].note;

  function render() {
    const out = buildOpenapiPagerdutyCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      severity: severityEl ? severityEl.value : "error",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-opdc-preset") || "pagerduty-petstore";
      const preset = OPENAPI_PAGERDUTY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (severityEl) severityEl.value = preset.severity;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    severityEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_AIRTABLE_CI_PRESETS = {
  "airtable-petstore": {
    mode: "openapi-airtable-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-airtable-snapshot",
    tableName: "OpenAPI Breaking Changes",
    syncMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and creates an Airtable REST API v0 record only when diff.hasBreakingChanges is true.",
  },
  "airtable-prod": {
    mode: "openapi-airtable-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-airtable-snapshot",
    tableName: "API Breaking Change Log",
    syncMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and logs breaking changes to Airtable via api.airtable.com/v0.",
  },
  "airtable-ci": {
    mode: "openapi-airtable-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-airtable-ci-snapshot",
    tableName: "OpenAPI Breaking Changes",
    syncMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-airtable.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, syncs an Airtable record if configured, and fails on breaking changes.",
  },
};

function buildOpenapiAirtableCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-airtable-ci"
      ? "openapi-airtable-ci"
      : "openapi-airtable-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-airtable-ci"
      ? "openapi-airtable-ci-snapshot"
      : "openapi-petstore-airtable-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const tableName =
    (opts && opts.tableName ? String(opts.tableName).trim() : "") ||
    "OpenAPI Breaking Changes";
  const syncMode =
    opts &&
    (opts.syncMode === "changes-only" || opts.syncMode === "always")
      ? opts.syncMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-airtable-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-airtable.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f airtable_table_name="' +
      tableName.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f sync_mode="' +
      syncMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-airtable.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-airtable.json\n" +
    "# 2. Export env vars (Authorization header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export AIRTABLE_TOKEN="<your-airtable-pat>"\n' +
    'export AIRTABLE_BASE_ID="<your-airtable-base-id>"\n' +
    'export AIRTABLE_TABLE_NAME="' +
    tableName.replace(/"/g, '\\"') +
    '"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-airtable.json (Airtable REST API v0)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiAirtableCi() {
  const modeEl = document.getElementById("oac-mode");
  const specUrlEl = document.getElementById("oac-spec-url");
  const baselineUrlEl = document.getElementById("oac-baseline-url");
  const snapshotKeyEl = document.getElementById("oac-snapshot-key");
  const repoEl = document.getElementById("oac-repo");
  const tableNameEl = document.getElementById("oac-table-name");
  const syncModeEl = document.getElementById("oac-sync-mode");
  const maxEndpointsEl = document.getElementById("oac-max-endpoints");
  const failBreakingEl = document.getElementById("oac-fail-breaking");
  const includeSchemasEl = document.getElementById("oac-include-schemas");
  const summaryEl = document.getElementById("oac-summary");
  const payloadEl = document.getElementById("oac-payload-code");
  const curlEl = document.getElementById("oac-curl-code");
  const ciLabelEl = document.getElementById("oac-ci-label");
  const ciCodeEl = document.getElementById("oac-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-oac-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_AIRTABLE_CI_PRESETS["airtable-petstore"].note;

  function render() {
    const out = buildOpenapiAirtableCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      tableName: tableNameEl ? tableNameEl.value : "OpenAPI Breaking Changes",
      syncMode: syncModeEl ? syncModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-oac-preset") || "airtable-petstore";
      const preset = OPENAPI_AIRTABLE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (tableNameEl) tableNameEl.value = preset.tableName;
      if (syncModeEl) syncModeEl.value = preset.syncMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    tableNameEl,
    syncModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_DATADOG_CI_PRESETS = {
  "datadog-petstore": {
    mode: "openapi-datadog-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-datadog-snapshot",
    priority: "normal",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Datadog Events API v1 event only when diff.hasBreakingChanges is true.",
  },
  "datadog-prod": {
    mode: "openapi-datadog-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-datadog-snapshot",
    priority: "normal",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and posts breaking-change events to Datadog via api.datadoghq.com/api/v1/events.",
  },
  "datadog-ci": {
    mode: "openapi-datadog-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-datadog-ci-snapshot",
    priority: "normal",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-datadog.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Datadog event, and fails on breaking changes.",
  },
};

function buildOpenapiDatadogCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-datadog-ci"
      ? "openapi-datadog-ci"
      : "openapi-datadog-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-datadog-ci"
      ? "openapi-datadog-ci-snapshot"
      : "openapi-petstore-datadog-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const priority =
    opts && opts.priority === "low" ? "low" : "normal";
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-datadog-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-datadog.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-datadog.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-datadog.json\n" +
    "# 2. Export env vars (Authorization / DD-API-KEY header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export DATADOG_API_KEY="<your-datadog-api-key>"\n' +
    'export DATADOG_SITE="datadoghq.com"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-datadog.json (Datadog Events API v1)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiDatadogCi() {
  const modeEl = document.getElementById("oddc-mode");
  const specUrlEl = document.getElementById("oddc-spec-url");
  const baselineUrlEl = document.getElementById("oddc-baseline-url");
  const snapshotKeyEl = document.getElementById("oddc-snapshot-key");
  const repoEl = document.getElementById("oddc-repo");
  const priorityEl = document.getElementById("oddc-priority");
  const alertModeEl = document.getElementById("oddc-alert-mode");
  const maxEndpointsEl = document.getElementById("oddc-max-endpoints");
  const failBreakingEl = document.getElementById("oddc-fail-breaking");
  const includeSchemasEl = document.getElementById("oddc-include-schemas");
  const summaryEl = document.getElementById("oddc-summary");
  const payloadEl = document.getElementById("oddc-payload-code");
  const curlEl = document.getElementById("oddc-curl-code");
  const ciLabelEl = document.getElementById("oddc-ci-label");
  const ciCodeEl = document.getElementById("oddc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-oddc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_DATADOG_CI_PRESETS["datadog-petstore"].note;

  function render() {
    const out = buildOpenapiDatadogCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      priority: priorityEl ? priorityEl.value : "normal",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-oddc-preset") || "datadog-petstore";
      const preset = OPENAPI_DATADOG_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (priorityEl) priorityEl.value = preset.priority;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    priorityEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_OPSGENIE_CI_PRESETS = {
  "opsgenie-petstore": {
    mode: "openapi-opsgenie-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-opsgenie-snapshot",
    priority: "P2",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and creates an Opsgenie Alerts API v2 alert only when diff.hasBreakingChanges is true.",
  },
  "opsgenie-prod": {
    mode: "openapi-opsgenie-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-opsgenie-snapshot",
    priority: "P1",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and pages Opsgenie (P1) via api.opsgenie.com/v2/alerts.",
  },
  "opsgenie-ci": {
    mode: "openapi-opsgenie-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-opsgenie-ci-snapshot",
    priority: "P2",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-opsgenie.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, creates an optional Opsgenie alert, and fails on breaking changes.",
  },
};

function buildOpenapiOpsgenieCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-opsgenie-ci"
      ? "openapi-opsgenie-ci"
      : "openapi-opsgenie-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-opsgenie-ci"
      ? "openapi-opsgenie-ci-snapshot"
      : "openapi-petstore-opsgenie-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const rawPriority = opts && opts.priority ? String(opts.priority).trim() : "P2";
  const priority = ["P1", "P2", "P3", "P4", "P5"].includes(rawPriority)
    ? rawPriority
    : "P2";
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-opsgenie-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-opsgenie.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f priority="' +
      priority +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-opsgenie.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-opsgenie.json\n" +
    "# 2. Export env vars (Authorization: Bearer / GenieKey header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export OPSGENIE_API_KEY="<your-opsgenie-api-key>"\n' +
    'export OPSGENIE_PRIORITY="' +
    priority +
    '"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-opsgenie.json (Opsgenie Alerts API v2)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiOpsgenieCi() {
  const modeEl = document.getElementById("oogc-mode");
  const specUrlEl = document.getElementById("oogc-spec-url");
  const baselineUrlEl = document.getElementById("oogc-baseline-url");
  const snapshotKeyEl = document.getElementById("oogc-snapshot-key");
  const repoEl = document.getElementById("oogc-repo");
  const priorityEl = document.getElementById("oogc-priority");
  const alertModeEl = document.getElementById("oogc-alert-mode");
  const maxEndpointsEl = document.getElementById("oogc-max-endpoints");
  const failBreakingEl = document.getElementById("oogc-fail-breaking");
  const includeSchemasEl = document.getElementById("oogc-include-schemas");
  const summaryEl = document.getElementById("oogc-summary");
  const payloadEl = document.getElementById("oogc-payload-code");
  const curlEl = document.getElementById("oogc-curl-code");
  const ciLabelEl = document.getElementById("oogc-ci-label");
  const ciCodeEl = document.getElementById("oogc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-oogc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_OPSGENIE_CI_PRESETS["opsgenie-petstore"].note;

  function render() {
    const out = buildOpenapiOpsgenieCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      priority: priorityEl ? priorityEl.value : "P2",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-oogc-preset") || "opsgenie-petstore";
      const preset = OPENAPI_OPSGENIE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (priorityEl) priorityEl.value = preset.priority;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    priorityEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_GRAFANA_CI_PRESETS = {
  "grafana-petstore": {
    mode: "openapi-grafana-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-grafana-snapshot",
    dashboardUid: "",
    annotationMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Grafana Annotation only when diff.hasBreakingChanges is true.",
  },
  "grafana-prod": {
    mode: "openapi-grafana-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-grafana-snapshot",
    dashboardUid: "api-contracts-uid",
    annotationMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and annotates a target Grafana dashboard via /api/annotations.",
  },
  "grafana-ci": {
    mode: "openapi-grafana-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-grafana-ci-snapshot",
    dashboardUid: "api-contracts-uid",
    annotationMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-grafana.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, creates an optional Grafana annotation, and fails on breaking changes.",
  },
};

function buildOpenapiGrafanaCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-grafana-ci"
      ? "openapi-grafana-ci"
      : "openapi-grafana-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-grafana-ci"
      ? "openapi-grafana-ci-snapshot"
      : "openapi-petstore-grafana-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const dashboardUid =
    opts && opts.dashboardUid ? String(opts.dashboardUid).trim() : "";
  const annotationMode =
    opts &&
    (opts.annotationMode === "changes-only" || opts.annotationMode === "always")
      ? opts.annotationMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-grafana-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-grafana.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : "") +
      '  -f snapshot_key="' +
      snapshotKey.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f annotation_mode="' +
      annotationMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel:
        "GitHub Actions: gh workflow run openapi-breaking-change-grafana.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-grafana.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GRAFANA_URL="<your-grafana-base-url>"\n' +
    'export GRAFANA_API_TOKEN="<your-grafana-service-account-token>"\n' +
    (dashboardUid
      ? 'export GRAFANA_DASHBOARD_UID="' +
        dashboardUid.replace(/"/g, '\\"') +
        '"\n'
      : '# export GRAFANA_DASHBOARD_UID="<optional-dashboard-uid>"\n') +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-grafana.json (Grafana Annotations API)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiGrafanaCi() {
  const modeEl = document.getElementById("ogfc-mode");
  const specUrlEl = document.getElementById("ogfc-spec-url");
  const baselineUrlEl = document.getElementById("ogfc-baseline-url");
  const snapshotKeyEl = document.getElementById("ogfc-snapshot-key");
  const repoEl = document.getElementById("ogfc-repo");
  const dashboardUidEl = document.getElementById("ogfc-dashboard-uid");
  const annotationModeEl = document.getElementById("ogfc-annotation-mode");
  const maxEndpointsEl = document.getElementById("ogfc-max-endpoints");
  const failBreakingEl = document.getElementById("ogfc-fail-breaking");
  const includeSchemasEl = document.getElementById("ogfc-include-schemas");
  const summaryEl = document.getElementById("ogfc-summary");
  const payloadEl = document.getElementById("ogfc-payload-code");
  const curlEl = document.getElementById("ogfc-curl-code");
  const ciLabelEl = document.getElementById("ogfc-ci-label");
  const ciCodeEl = document.getElementById("ogfc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ogfc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_GRAFANA_CI_PRESETS["grafana-petstore"].note;

  function render() {
    const out = buildOpenapiGrafanaCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      dashboardUid: dashboardUidEl ? dashboardUidEl.value : "",
      annotationMode: annotationModeEl ? annotationModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ogfc-preset") || "grafana-petstore";
      const preset = OPENAPI_GRAFANA_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (dashboardUidEl) dashboardUidEl.value = preset.dashboardUid;
      if (annotationModeEl) annotationModeEl.value = preset.annotationMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    dashboardUidEl,
    annotationModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_GCHAT_CI_PRESETS = {
  "gchat-petstore": {
    mode: "openapi-gchat-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-gchat-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Google Chat Incoming Webhook message only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "gchat-prod": {
    mode: "openapi-gchat-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-gchat-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and posts breaking-change summaries to Google Chat via GOOGLE_CHAT_WEBHOOK_URL.",
  },
  "gchat-ci": {
    mode: "openapi-gchat-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-gchat-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-gchat.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Google Chat alert, and fails on breaking changes.",
  },
};

function buildOpenApiGchatCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-gchat-ci"
      ? "openapi-gchat-ci"
      : "openapi-gchat-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-gchat-ci"
      ? "openapi-gchat-ci-snapshot"
      : "openapi-petstore-gchat-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-gchat-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-gchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-gchat.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-gchat.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GOOGLE_CHAT_WEBHOOK_URL="<your-google-chat-incoming-webhook-url>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-gchat.json (Google Chat Webhook)",
    ciCommand: n8nCommand,
  };
}

function initOpenApiGchatCi() {
  const modeEl = document.getElementById("ogc-mode");
  const specUrlEl = document.getElementById("ogc-spec-url");
  const baselineUrlEl = document.getElementById("ogc-baseline-url");
  const snapshotKeyEl = document.getElementById("ogc-snapshot-key");
  const repoEl = document.getElementById("ogc-repo");
  const alertModeEl = document.getElementById("ogc-alert-mode");
  const maxEndpointsEl = document.getElementById("ogc-max-endpoints");
  const failBreakingEl = document.getElementById("ogc-fail-breaking");
  const includeSchemasEl = document.getElementById("ogc-include-schemas");
  const summaryEl = document.getElementById("ogc-summary");
  const payloadEl = document.getElementById("ogc-payload-code");
  const curlEl = document.getElementById("ogc-curl-code");
  const ciLabelEl = document.getElementById("ogc-ci-label");
  const ciCodeEl = document.getElementById("ogc-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ogc-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_GCHAT_CI_PRESETS["gchat-petstore"].note;

  function render() {
    const out = buildOpenApiGchatCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ogc-preset") || "gchat-petstore";
      const preset = OPENAPI_GCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_TELEGRAM_CI_PRESETS = {
  "telegram-petstore": {
    mode: "openapi-telegram-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-telegram-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Telegram Bot sendMessage alert only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "telegram-prod": {
    mode: "openapi-telegram-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-telegram-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and sends breaking-change summaries to Telegram via TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.",
  },
  "telegram-ci": {
    mode: "openapi-telegram-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-telegram-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-telegram.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, sends an optional Telegram Bot alert, and fails on breaking changes.",
  },
};

function buildOpenapiTelegramCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-telegram-ci"
      ? "openapi-telegram-ci"
      : "openapi-telegram-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-telegram-ci"
      ? "openapi-telegram-ci-snapshot"
      : "openapi-petstore-telegram-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-telegram-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-telegram.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-telegram.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-telegram.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export TELEGRAM_BOT_TOKEN="<your-telegram-bot-token>"\n' +
    'export TELEGRAM_CHAT_ID="<your-telegram-chat-id>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-telegram.json (Telegram Bot API)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiTelegramCi() {
  const modeEl = document.getElementById("otg-mode");
  const specUrlEl = document.getElementById("otg-spec-url");
  const baselineUrlEl = document.getElementById("otg-baseline-url");
  const snapshotKeyEl = document.getElementById("otg-snapshot-key");
  const repoEl = document.getElementById("otg-repo");
  const alertModeEl = document.getElementById("otg-alert-mode");
  const maxEndpointsEl = document.getElementById("otg-max-endpoints");
  const failBreakingEl = document.getElementById("otg-fail-breaking");
  const includeSchemasEl = document.getElementById("otg-include-schemas");
  const summaryEl = document.getElementById("otg-summary");
  const payloadEl = document.getElementById("otg-payload-code");
  const curlEl = document.getElementById("otg-curl-code");
  const ciLabelEl = document.getElementById("otg-ci-label");
  const ciCodeEl = document.getElementById("otg-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-otg-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_TELEGRAM_CI_PRESETS["telegram-petstore"].note;

  function render() {
    const out = buildOpenapiTelegramCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-otg-preset") || "telegram-petstore";
      const preset = OPENAPI_TELEGRAM_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_RESEND_CI_PRESETS = {
  "resend-petstore": {
    mode: "openapi-resend-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-resend-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and sends a Resend email alert via POST https://api.resend.com/emails only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "resend-prod": {
    mode: "openapi-resend-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-resend-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and delivers breaking-change email alerts via RESEND_API_KEY and RESEND_TO_EMAIL.",
  },
  "resend-ci": {
    mode: "openapi-resend-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-resend-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-resend.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, sends an optional Resend email alert, and fails on breaking changes.",
  },
};

function buildOpenapiResendCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-resend-ci"
      ? "openapi-resend-ci"
      : "openapi-resend-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-resend-ci"
      ? "openapi-resend-ci-snapshot"
      : "openapi-petstore-resend-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-resend-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-resend.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-resend.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-resend.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export RESEND_API_KEY="<your-resend-api-key>"\n' +
    'export RESEND_TO_EMAIL="<alerts-recipient@example.com>"\n' +
    'export RESEND_FROM_EMAIL="<onboarding@resend.dev>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-resend.json (Resend Email API)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiResendCi() {
  const modeEl = document.getElementById("ors-mode");
  const specUrlEl = document.getElementById("ors-spec-url");
  const baselineUrlEl = document.getElementById("ors-baseline-url");
  const snapshotKeyEl = document.getElementById("ors-snapshot-key");
  const repoEl = document.getElementById("ors-repo");
  const alertModeEl = document.getElementById("ors-alert-mode");
  const maxEndpointsEl = document.getElementById("ors-max-endpoints");
  const failBreakingEl = document.getElementById("ors-fail-breaking");
  const includeSchemasEl = document.getElementById("ors-include-schemas");
  const summaryEl = document.getElementById("ors-summary");
  const payloadEl = document.getElementById("ors-payload-code");
  const curlEl = document.getElementById("ors-curl-code");
  const ciLabelEl = document.getElementById("ors-ci-label");
  const ciCodeEl = document.getElementById("ors-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ors-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_RESEND_CI_PRESETS["resend-petstore"].note;

  function render() {
    const out = buildOpenapiResendCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ors-preset") || "resend-petstore";
      const preset = OPENAPI_RESEND_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_NTFY_CI_PRESETS = {
  "ntfy-petstore": {
    mode: "openapi-ntfy-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-ntfy-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and sends an ntfy.sh push notification via NTFY_TOPIC only when diff.hasBreakingChanges or diff.breakingChanges is non-empty.",
  },
  "ntfy-prod": {
    mode: "openapi-ntfy-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-ntfy-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and pushes breaking-change alerts to your NTFY_BASE_URL/NTFY_TOPIC channel.",
  },
  "ntfy-ci": {
    mode: "openapi-ntfy-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-ntfy-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-ntfy.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, sends an optional ntfy.sh push alert, and fails on breaking changes.",
  },
};

function buildOpenApiNtfyCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-ntfy-ci"
      ? "openapi-ntfy-ci"
      : "openapi-ntfy-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-ntfy-ci"
      ? "openapi-ntfy-ci-snapshot"
      : "openapi-petstore-ntfy-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-ntfy-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-ntfy.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-ntfy.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-ntfy.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export NTFY_BASE_URL="https://ntfy.sh"\n' +
    'export NTFY_TOPIC="<your-ntfy-topic>"\n' +
    'export NTFY_TOKEN="<optional-ntfy-bearer-token>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel: "n8n workflow: openapi-breaking-change-ntfy.json (ntfy.sh Push)",
    ciCommand: n8nCommand,
  };
}

function initOpenApiNtfyCi() {
  const modeEl = document.getElementById("ont-mode");
  const specUrlEl = document.getElementById("ont-spec-url");
  const baselineUrlEl = document.getElementById("ont-baseline-url");
  const snapshotKeyEl = document.getElementById("ont-snapshot-key");
  const repoEl = document.getElementById("ont-repo");
  const alertModeEl = document.getElementById("ont-alert-mode");
  const maxEndpointsEl = document.getElementById("ont-max-endpoints");
  const failBreakingEl = document.getElementById("ont-fail-breaking");
  const includeSchemasEl = document.getElementById("ont-include-schemas");
  const summaryEl = document.getElementById("ont-summary");
  const payloadEl = document.getElementById("ont-payload-code");
  const curlEl = document.getElementById("ont-curl-code");
  const ciLabelEl = document.getElementById("ont-ci-label");
  const ciCodeEl = document.getElementById("ont-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ont-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_NTFY_CI_PRESETS["ntfy-petstore"].note;

  function render() {
    const out = buildOpenApiNtfyCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ont-preset") || "ntfy-petstore";
      const preset = OPENAPI_NTFY_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_MATTERMOST_CI_PRESETS = {
  "mattermost-petstore": {
    mode: "openapi-mattermost-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-mattermost-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Mattermost incoming webhook via MATTERMOST_WEBHOOK_URL only when diff.hasBreakingChanges or diff.breakingChanges is non-empty.",
  },
  "mattermost-prod": {
    mode: "openapi-mattermost-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-mattermost-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and posts breaking-change alerts to your Mattermost channel via MATTERMOST_WEBHOOK_URL.",
  },
  "mattermost-ci": {
    mode: "openapi-mattermost-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-mattermost-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-mattermost.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Mattermost webhook alert, and fails on breaking changes.",
  },
};

function buildOpenApiMattermostCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-mattermost-ci"
      ? "openapi-mattermost-ci"
      : "openapi-mattermost-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-mattermost-ci"
      ? "openapi-mattermost-ci-snapshot"
      : "openapi-petstore-mattermost-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-mattermost-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-mattermost.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-mattermost.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-mattermost.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATTERMOST_WEBHOOK_URL="https://mattermost.example.com/hooks/<hook-id>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-mattermost.json (Mattermost Webhook)",
    ciCommand: n8nCommand,
  };
}

function initOpenApiMattermostCi() {
  const modeEl = document.getElementById("omm-mode");
  const specUrlEl = document.getElementById("omm-spec-url");
  const baselineUrlEl = document.getElementById("omm-baseline-url");
  const snapshotKeyEl = document.getElementById("omm-snapshot-key");
  const repoEl = document.getElementById("omm-repo");
  const alertModeEl = document.getElementById("omm-alert-mode");
  const maxEndpointsEl = document.getElementById("omm-max-endpoints");
  const failBreakingEl = document.getElementById("omm-fail-breaking");
  const includeSchemasEl = document.getElementById("omm-include-schemas");
  const summaryEl = document.getElementById("omm-summary");
  const payloadEl = document.getElementById("omm-payload-code");
  const curlEl = document.getElementById("omm-curl-code");
  const ciLabelEl = document.getElementById("omm-ci-label");
  const ciCodeEl = document.getElementById("omm-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-omm-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_MATTERMOST_CI_PRESETS["mattermost-petstore"].note;

  function render() {
    const out = buildOpenApiMattermostCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-omm-preset") || "mattermost-petstore";
      const preset = OPENAPI_MATTERMOST_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_ZULIP_CI_PRESETS = {
  "zulip-petstore": {
    mode: "openapi-zulip-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-zulip-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Zulip incoming webhook via ZULIP_WEBHOOK_URL only when diff.hasBreakingChanges or diff.breakingChanges is non-empty.",
  },
  "zulip-prod": {
    mode: "openapi-zulip-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-zulip-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and posts breaking-change alerts to your Zulip stream via ZULIP_WEBHOOK_URL.",
  },
  "zulip-ci": {
    mode: "openapi-zulip-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-zulip-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-zulip.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Zulip webhook alert, and fails on breaking changes.",
  },
};

function buildOpenApiZulipCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-zulip-ci"
      ? "openapi-zulip-ci"
      : "openapi-zulip-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-zulip-ci"
      ? "openapi-zulip-ci-snapshot"
      : "openapi-petstore-zulip-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-zulip-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-zulip.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-zulip.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-zulip.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ZULIP_WEBHOOK_URL="https://chat.example.com/api/v1/external/slack_incoming?api_key=<key>&stream=api-alerts"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-zulip.json (Zulip Webhook)",
    ciCommand: n8nCommand,
  };
}

function initOpenApiZulipCi() {
  const modeEl = document.getElementById("omz-mode");
  const specUrlEl = document.getElementById("omz-spec-url");
  const baselineUrlEl = document.getElementById("omz-baseline-url");
  const snapshotKeyEl = document.getElementById("omz-snapshot-key");
  const repoEl = document.getElementById("omz-repo");
  const alertModeEl = document.getElementById("omz-alert-mode");
  const maxEndpointsEl = document.getElementById("omz-max-endpoints");
  const failBreakingEl = document.getElementById("omz-fail-breaking");
  const includeSchemasEl = document.getElementById("omz-include-schemas");
  const summaryEl = document.getElementById("omz-summary");
  const payloadEl = document.getElementById("omz-payload-code");
  const curlEl = document.getElementById("omz-curl-code");
  const ciLabelEl = document.getElementById("omz-ci-label");
  const ciCodeEl = document.getElementById("omz-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-omz-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_ZULIP_CI_PRESETS["zulip-petstore"].note;

  function render() {
    const out = buildOpenApiZulipCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-omz-preset") || "zulip-petstore";
      const preset = OPENAPI_ZULIP_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_ROCKETCHAT_CI_PRESETS = {
  "rocketchat-petstore": {
    mode: "openapi-rocketchat-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-rocketchat-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Rocket.Chat incoming webhook via ROCKETCHAT_WEBHOOK_URL only when diff.hasBreakingChanges or diff.breakingChanges is non-empty.",
  },
  "rocketchat-prod": {
    mode: "openapi-rocketchat-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-rocketchat-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and posts breaking-change alerts to your Rocket.Chat channel via ROCKETCHAT_WEBHOOK_URL.",
  },
  "rocketchat-ci": {
    mode: "openapi-rocketchat-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-rocketchat-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-rocketchat.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Rocket.Chat webhook alert, and fails on breaking changes.",
  },
};

function buildOpenapiRocketchatCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-rocketchat-ci"
      ? "openapi-rocketchat-ci"
      : "openapi-rocketchat-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-rocketchat-ci"
      ? "openapi-rocketchat-ci-snapshot"
      : "openapi-petstore-rocketchat-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-rocketchat-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-rocketchat.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-rocketchat.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-rocketchat.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export ROCKETCHAT_WEBHOOK_URL="https://chat.example.com/hooks/<token-id>/<secret>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-rocketchat.json (Rocket.Chat Webhook)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiRocketchatCi() {
  const modeEl = document.getElementById("omr-mode");
  const specUrlEl = document.getElementById("omr-spec-url");
  const baselineUrlEl = document.getElementById("omr-baseline-url");
  const snapshotKeyEl = document.getElementById("omr-snapshot-key");
  const repoEl = document.getElementById("omr-repo");
  const alertModeEl = document.getElementById("omr-alert-mode");
  const maxEndpointsEl = document.getElementById("omr-max-endpoints");
  const failBreakingEl = document.getElementById("omr-fail-breaking");
  const includeSchemasEl = document.getElementById("omr-include-schemas");
  const summaryEl = document.getElementById("omr-summary");
  const payloadEl = document.getElementById("omr-payload-code");
  const curlEl = document.getElementById("omr-curl-code");
  const ciLabelEl = document.getElementById("omr-ci-label");
  const ciCodeEl = document.getElementById("omr-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-omr-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_ROCKETCHAT_CI_PRESETS["rocketchat-petstore"].note;

  function render() {
    const out = buildOpenapiRocketchatCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-omr-preset") || "rocketchat-petstore";
      const preset = OPENAPI_ROCKETCHAT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_GITLAB_ISSUE_CI_PRESETS = {
  "gitlab-petstore": {
    mode: "openapi-gitlab-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-gitlab-issue-snapshot",
    alertMode: "breaking-only",
    gitlabLabels: "openapi,breaking-change",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and opens a GitLab Issue via GITLAB_PROJECT_ID and PRIVATE-TOKEN: GITLAB_TOKEN only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "gitlab-prod": {
    mode: "openapi-gitlab-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-gitlab-issue-snapshot",
    alertMode: "changes-only",
    gitlabLabels: "openapi,breaking-change,prod-api",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and opens a labeled GitLab Issue via GITLAB_PROJECT_ID and GITLAB_TOKEN when breaking changes appear.",
  },
  "gitlab-ci": {
    mode: "openapi-gitlab-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-gitlab-issue-ci-snapshot",
    alertMode: "breaking-only",
    gitlabLabels: "openapi,breaking-change",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-gitlab-issue.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, creates an optional GitLab Issue, and fails on breaking changes.",
  },
};

function buildOpenapiGitlabIssueCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-gitlab-ci"
      ? "openapi-gitlab-ci"
      : "openapi-gitlab-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-gitlab-ci"
      ? "openapi-gitlab-issue-ci-snapshot"
      : "openapi-petstore-gitlab-issue-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const gitlabLabels =
    (opts && opts.gitlabLabels ? String(opts.gitlabLabels).trim() : "") ||
    "openapi,breaking-change";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-gitlab-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-gitlab-issue.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f gitlab_labels="' +
      gitlabLabels.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-gitlab-issue.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-gitlab-issue.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export GITLAB_PROJECT_ID="<url-encoded-project-id>"\n' +
    'export GITLAB_TOKEN="<your-gitlab-token>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-gitlab-issue.json (GitLab Issue)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiGitlabIssueCi() {
  const modeEl = document.getElementById("omgi-mode");
  const specUrlEl = document.getElementById("omgi-spec-url");
  const baselineUrlEl = document.getElementById("omgi-baseline-url");
  const snapshotKeyEl = document.getElementById("omgi-snapshot-key");
  const repoEl = document.getElementById("omgi-repo");
  const alertModeEl = document.getElementById("omgi-alert-mode");
  const gitlabLabelsEl = document.getElementById("omgi-gitlab-labels");
  const maxEndpointsEl = document.getElementById("omgi-max-endpoints");
  const failBreakingEl = document.getElementById("omgi-fail-breaking");
  const includeSchemasEl = document.getElementById("omgi-include-schemas");
  const summaryEl = document.getElementById("omgi-summary");
  const payloadEl = document.getElementById("omgi-payload-code");
  const curlEl = document.getElementById("omgi-curl-code");
  const ciLabelEl = document.getElementById("omgi-ci-label");
  const ciCodeEl = document.getElementById("omgi-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-omgi-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_GITLAB_ISSUE_CI_PRESETS["gitlab-petstore"].note;

  function render() {
    const out = buildOpenapiGitlabIssueCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      gitlabLabels: gitlabLabelsEl ? gitlabLabelsEl.value : "openapi,breaking-change",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-omgi-preset") || "gitlab-petstore";
      const preset = OPENAPI_GITLAB_ISSUE_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (gitlabLabelsEl) gitlabLabelsEl.value = preset.gitlabLabels;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    gitlabLabelsEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_MATRIX_ALERT_CI_PRESETS = {
  "matrix-petstore": {
    mode: "openapi-matrix-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-matrix-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and posts a Matrix room message via MATRIX_HOMESERVER_URL, MATRIX_ROOM_ID, and Authorization: Bearer MATRIX_ACCESS_TOKEN only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "matrix-prod": {
    mode: "openapi-matrix-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-matrix-snapshot",
    alertMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and notifies a Matrix room via Client-Server API v3 when breaking changes appear.",
  },
  "matrix-ci": {
    mode: "openapi-matrix-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-matrix-ci-snapshot",
    alertMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-matrix.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, posts an optional Matrix room alert, and fails on breaking changes.",
  },
};

function buildOpenapiMatrixAlertCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-matrix-ci"
      ? "openapi-matrix-ci"
      : "openapi-matrix-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-matrix-ci"
      ? "openapi-matrix-ci-snapshot"
      : "openapi-petstore-matrix-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const alertMode =
    opts &&
    (opts.alertMode === "changes-only" || opts.alertMode === "always")
      ? opts.alertMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-matrix-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-matrix.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f alert_mode="' +
      alertMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-matrix.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-matrix.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export MATRIX_HOMESERVER_URL="https://matrix.example.org"\n' +
    'export MATRIX_ROOM_ID="!roomid:example.org"\n' +
    'export MATRIX_ACCESS_TOKEN="<your-matrix-access-token>"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-matrix.json (Matrix Room)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiMatrixAlertCi() {
  const modeEl = document.getElementById("ommx-mode");
  const specUrlEl = document.getElementById("ommx-spec-url");
  const baselineUrlEl = document.getElementById("ommx-baseline-url");
  const snapshotKeyEl = document.getElementById("ommx-snapshot-key");
  const repoEl = document.getElementById("ommx-repo");
  const alertModeEl = document.getElementById("ommx-alert-mode");
  const maxEndpointsEl = document.getElementById("ommx-max-endpoints");
  const failBreakingEl = document.getElementById("ommx-fail-breaking");
  const includeSchemasEl = document.getElementById("ommx-include-schemas");
  const summaryEl = document.getElementById("ommx-summary");
  const payloadEl = document.getElementById("ommx-payload-code");
  const curlEl = document.getElementById("ommx-curl-code");
  const ciLabelEl = document.getElementById("ommx-ci-label");
  const ciCodeEl = document.getElementById("ommx-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-ommx-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_MATRIX_ALERT_CI_PRESETS["matrix-petstore"].note;

  function render() {
    const out = buildOpenapiMatrixAlertCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      alertMode: alertModeEl ? alertModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-ommx-preset") || "matrix-petstore";
      const preset = OPENAPI_MATRIX_ALERT_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (alertModeEl) alertModeEl.value = preset.alertMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    alertModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

const OPENAPI_SUPABASE_SYNC_CI_PRESETS = {
  "supabase-petstore": {
    mode: "openapi-supabase-n8n",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "openapi-petstore-supabase-snapshot",
    supabaseTable: "openapi_breaking_changes",
    syncMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Polls Petstore OpenAPI v3 daily at 256 MB ($0.01/diff) and inserts a Supabase PostgREST row via SUPABASE_URL/rest/v1/SUPABASE_TABLE with apikey and Authorization: Bearer SUPABASE_SERVICE_ROLE_KEY only when diff.hasBreakingChanges or diff.breakingCount > 0.",
  },
  "supabase-prod": {
    mode: "openapi-supabase-n8n",
    specUrl: "https://api.example.com/v1/openapi.json",
    baselineSpecUrl: "",
    snapshotKey: "prod-api-v1-supabase-snapshot",
    supabaseTable: "openapi_breaking_changes",
    syncMode: "changes-only",
    failOnBreaking: true,
    maxEndpoints: 500,
    includeSchemas: true,
    note: "Monitors a production OpenAPI spec with schema summaries at 256 MB ($0.01/diff) and logs breaking-change records into Supabase PostgREST.",
  },
  "supabase-ci": {
    mode: "openapi-supabase-ci",
    specUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    baselineSpecUrl: "https://petstore3.swagger.io/api/v3/openapi.json",
    snapshotKey: "openapi-supabase-ci-snapshot",
    supabaseTable: "openapi_breaking_changes",
    syncMode: "breaking-only",
    failOnBreaking: true,
    maxEndpoints: 200,
    includeSchemas: false,
    note: "Runs openapi-breaking-change-supabase.yml in GitHub Actions at 256 MB ($0.01/diff), writes a GITHUB_STEP_SUMMARY table, inserts an optional Supabase PostgREST row, and fails on breaking changes.",
  },
};

function buildOpenapiSupabaseSyncCiSnippets(opts) {
  const mode =
    opts && opts.mode === "openapi-supabase-ci"
      ? "openapi-supabase-ci"
      : "openapi-supabase-n8n";
  const specUrl =
    (opts && opts.specUrl ? String(opts.specUrl).trim() : "") ||
    "https://petstore3.swagger.io/api/v3/openapi.json";
  const baselineSpecUrl =
    opts && opts.baselineSpecUrl ? String(opts.baselineSpecUrl).trim() : "";
  const defaultSnapshotKey =
    mode === "openapi-supabase-ci"
      ? "openapi-supabase-ci-snapshot"
      : "openapi-petstore-supabase-snapshot";
  const snapshotKey =
    (opts && opts.snapshotKey ? String(opts.snapshotKey).trim() : "") ||
    defaultSnapshotKey;
  const supabaseTable =
    (opts && opts.supabaseTable ? String(opts.supabaseTable).trim() : "") ||
    "openapi_breaking_changes";
  const syncMode =
    opts &&
    (opts.syncMode === "changes-only" || opts.syncMode === "always")
      ? opts.syncMode
      : "breaking-only";
  const failOnBreaking = Boolean(opts && opts.failOnBreaking);
  const repo =
    (opts && opts.repo ? String(opts.repo).trim() : "") ||
    "thienphucnt/apify-mcp-utilities";
  const parsedMax =
    opts && opts.maxEndpoints !== undefined ? Number(opts.maxEndpoints) : 200;
  const maxEndpoints =
    Number.isFinite(parsedMax) && parsedMax > 0 ? Math.floor(parsedMax) : 200;
  const includeSchemas = Boolean(opts && opts.includeSchemas);

  const payload = {
    specUrl,
    ...(baselineSpecUrl ? { baselineSpecUrl } : {}),
    snapshotKey,
    includeSchemas,
    maxEndpoints,
  };
  const compactPayload = JSON.stringify(payload).replace(/'/g, "'\\''");
  const curlSnippet =
    'curl -sS -X POST "https://api.apify.com/v2/acts/thienphucnt~openapi-docs-diff-mcp/run-sync-get-dataset-items?memory=256" \\\n' +
    '  -H "Authorization: Bearer $APIFY_TOKEN" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    "  -d '" +
    compactPayload +
    "'";

  if (mode === "openapi-supabase-ci") {
    const ciCommand =
      "gh workflow run openapi-breaking-change-supabase.yml \\\n" +
      '  --repo "' +
      repo.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f spec_url="' +
      specUrl.replace(/"/g, '\\"') +
      '" \\\n' +
      (baselineSpecUrl
        ? '  -f baseline_spec_url="' +
          baselineSpecUrl.replace(/"/g, '\\"') +
          '" \\\n'
        : '  -f snapshot_key="' +
          snapshotKey.replace(/"/g, '\\"') +
          '" \\\n') +
      '  -f supabase_table="' +
      supabaseTable.replace(/"/g, '\\"') +
      '" \\\n' +
      '  -f sync_mode="' +
      syncMode +
      '" \\\n' +
      '  -f fail_on_breaking="' +
      (failOnBreaking ? "true" : "false") +
      '"';

    return {
      mode,
      payload,
      curlSnippet,
      ciLabel: "gh workflow run openapi-breaking-change-supabase.yml",
      ciCommand,
    };
  }

  const n8nCommand =
    "# 1. Import n8n/openapi-breaking-change-supabase.json\n" +
    "# 2. Export env vars (Authorization: Bearer header auth, zero hardcoded tokens):\n" +
    'export APIFY_TOKEN="<your-apify-token>"\n' +
    'export SUPABASE_URL="https://your-project.supabase.co"\n' +
    'export SUPABASE_SERVICE_ROLE_KEY="<your-supabase-service-role-key>"\n' +
    'export SUPABASE_TABLE="' +
    supabaseTable.replace(/"/g, '\\"') +
    '"\n' +
    "# 3. Configure Diff OpenAPI Spec (Apify) node with:\n" +
    "#    specUrl: " +
    specUrl +
    " | snapshotKey: " +
    snapshotKey +
    " | memory=256";

  return {
    mode,
    payload,
    curlSnippet,
    ciLabel:
      "n8n workflow: openapi-breaking-change-supabase.json (Supabase PostgREST)",
    ciCommand: n8nCommand,
  };
}

function initOpenapiSupabaseSyncCi() {
  const modeEl = document.getElementById("omsb-mode");
  const specUrlEl = document.getElementById("omsb-spec-url");
  const baselineUrlEl = document.getElementById("omsb-baseline-url");
  const snapshotKeyEl = document.getElementById("omsb-snapshot-key");
  const repoEl = document.getElementById("omsb-repo");
  const supabaseTableEl = document.getElementById("omsb-supabase-table");
  const syncModeEl = document.getElementById("omsb-sync-mode");
  const maxEndpointsEl = document.getElementById("omsb-max-endpoints");
  const failBreakingEl = document.getElementById("omsb-fail-breaking");
  const includeSchemasEl = document.getElementById("omsb-include-schemas");
  const summaryEl = document.getElementById("omsb-summary");
  const payloadEl = document.getElementById("omsb-payload-code");
  const curlEl = document.getElementById("omsb-curl-code");
  const ciLabelEl = document.getElementById("omsb-ci-label");
  const ciCodeEl = document.getElementById("omsb-ci-code");
  const presetBtns = Array.from(document.querySelectorAll("[data-omsb-preset]"));

  if (!modeEl || !specUrlEl || !payloadEl || !curlEl || !ciCodeEl) return;

  let activeNote = OPENAPI_SUPABASE_SYNC_CI_PRESETS["supabase-petstore"].note;

  function render() {
    const out = buildOpenapiSupabaseSyncCiSnippets({
      mode: modeEl.value,
      specUrl: specUrlEl.value,
      baselineSpecUrl: baselineUrlEl ? baselineUrlEl.value : "",
      snapshotKey: snapshotKeyEl ? snapshotKeyEl.value : "",
      repo: repoEl ? repoEl.value : "",
      supabaseTable: supabaseTableEl ? supabaseTableEl.value : "openapi_breaking_changes",
      syncMode: syncModeEl ? syncModeEl.value : "breaking-only",
      maxEndpoints: maxEndpointsEl ? maxEndpointsEl.value : 200,
      failOnBreaking: failBreakingEl ? failBreakingEl.checked : false,
      includeSchemas: includeSchemasEl ? includeSchemasEl.checked : false,
    });

    payloadEl.textContent = JSON.stringify(out.payload, null, 2);
    curlEl.textContent = out.curlSnippet;
    if (ciLabelEl) ciLabelEl.textContent = out.ciLabel;
    ciCodeEl.textContent = out.ciCommand;
    if (summaryEl) {
      summaryEl.textContent = `${activeNote} Memory pinned to 256 MB (0.25 CU) with Authorization: Bearer header auth.`;
    }
  }

  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-omsb-preset") || "supabase-petstore";
      const preset = OPENAPI_SUPABASE_SYNC_CI_PRESETS[key];
      if (!preset) return;
      for (const b of presetBtns) {
        b.classList.toggle("active", b === btn);
      }
      modeEl.value = preset.mode;
      specUrlEl.value = preset.specUrl;
      if (baselineUrlEl) baselineUrlEl.value = preset.baselineSpecUrl;
      if (snapshotKeyEl) snapshotKeyEl.value = preset.snapshotKey;
      if (supabaseTableEl) supabaseTableEl.value = preset.supabaseTable;
      if (syncModeEl) syncModeEl.value = preset.syncMode;
      if (maxEndpointsEl) maxEndpointsEl.value = String(preset.maxEndpoints);
      if (failBreakingEl) failBreakingEl.checked = Boolean(preset.failOnBreaking);
      if (includeSchemasEl) includeSchemasEl.checked = Boolean(preset.includeSchemas);
      activeNote = preset.note;
      render();
    });
  }

  for (const el of [
    modeEl,
    specUrlEl,
    baselineUrlEl,
    snapshotKeyEl,
    repoEl,
    supabaseTableEl,
    syncModeEl,
    maxEndpointsEl,
    failBreakingEl,
    includeSchemasEl,
  ]) {
    if (!el) continue;
    const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evt, render);
  }

  render();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPlayground);
}
