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

  let lastResult = null;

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
    } catch (err) {
      lastResult = null;
      statStatus.textContent = "ERROR";
      statStatus.style.color = "#f87171";
      if (prPreviewEl) {
        prPreviewEl.textContent = "Fix spec JSON errors and re-run comparison to generate PR comment Markdown.";
      }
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

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPlayground);
}
