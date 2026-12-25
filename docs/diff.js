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
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPlayground);
}
