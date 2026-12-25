"""Zero-dependency Python 3.10+ SDK for Apify MCP Utilities (batch REST + Standby MCP)."""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Any, Callable

ACTOR_SLUGS: tuple[str, ...] = (
    "shopify-catalog-techstack-mcp",
    "saas-pricing-changelog-monitor",
    "openapi-docs-diff-mcp",
    "status-page-sla-monitor",
    "regulatory-feed-structurer",
)


@dataclass(frozen=True)
class ActorEndpointInfo:
    slug: str
    api_actor_id: str
    store_url: str
    mcp_url: str
    health_url: str


ACTOR_ENDPOINTS: dict[str, ActorEndpointInfo] = {
    slug: ActorEndpointInfo(
        slug=slug,
        api_actor_id=f"thienphucnt~{slug}",
        store_url=f"https://apify.com/thienphucnt/{slug}",
        mcp_url=f"https://thienphucnt--{slug}.apify.actor/mcp",
        health_url=f"https://thienphucnt--{slug}.apify.actor/health",
    )
    for slug in ACTOR_SLUGS
}


class ApifySdkError(RuntimeError):
    """Raised when an Apify batch run, health check, or MCP JSON-RPC call fails."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        rpc_code: int | None = None,
        retry_after_seconds: int | None = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.rpc_code = rpc_code
        self.retry_after_seconds = retry_after_seconds
        self.details = details


def _is_http_url(value: Any) -> bool:
    if not isinstance(value, str) or not value.strip():
        return False
    parsed = urllib.parse.urlparse(value.strip())
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


def validate_actor_input(slug: str, payload: dict[str, Any]) -> dict[str, Any]:
    """Validate Actor input locally before making network requests."""
    if slug not in ACTOR_ENDPOINTS:
        raise ValueError(f"Unknown actor slug: {slug}")
    if not isinstance(payload, dict):
        raise ValueError("Input payload must be a dict.")

    if slug == "shopify-catalog-techstack-mcp":
        urls = payload.get("storeUrls")
        if not isinstance(urls, list) or not (1 <= len(urls) <= 20):
            raise ValueError("storeUrls must be a list of 1 to 20 URLs.")
        if not all(_is_http_url(u) for u in urls):
            raise ValueError("Every item in storeUrls must be a valid http/https URL.")
    elif slug == "saas-pricing-changelog-monitor":
        targets = payload.get("targets")
        if not isinstance(targets, list) or not (1 <= len(targets) <= 20):
            raise ValueError("targets must be a list of 1 to 20 objects.")
        for t in targets:
            if not isinstance(t, dict) or not isinstance(t.get("domain"), str) or not t["domain"].strip():
                raise ValueError("Each target must include a non-empty domain string.")
    elif slug == "openapi-docs-diff-mcp":
        has_spec = _is_http_url(payload.get("specUrl")) or (
            isinstance(payload.get("specContent"), str) and bool(payload["specContent"].strip())
        )
        if not has_spec:
            raise ValueError("Provide either a valid specUrl or non-empty specContent.")
    elif slug == "status-page-sla-monitor":
        urls = payload.get("statusUrls")
        if not isinstance(urls, list) or not (1 <= len(urls) <= 25):
            raise ValueError("statusUrls must be a list of 1 to 25 URLs.")
        if not all(_is_http_url(u) for u in urls):
            raise ValueError("Every item in statusUrls must be a valid http/https URL.")
    elif slug == "regulatory-feed-structurer":
        source = payload.get("source")
        if source is not None and source not in ("auto", "federal_register", "sec_edgar"):
            raise ValueError("source must be 'auto', 'federal_register', or 'sec_edgar'.")
        max_items = payload.get("maxItems")
        if max_items is not None and (not isinstance(max_items, int) or not (1 <= max_items <= 100)):
            raise ValueError("maxItems must be an integer between 1 and 100.")

    return payload


def parse_sse_or_json(raw_text: str, content_type: str = "") -> dict[str, Any]:
    """Parse either a standard JSON response or a Streamable HTTP SSE frame stream."""
    text = raw_text.strip()
    if not text:
        raise ApifySdkError("Empty response body from MCP server.")

    is_sse = (
        "text/event-stream" in content_type.lower()
        or text.startswith("event:")
        or text.startswith("data:")
    )
    if not is_sse:
        parsed = json.loads(text)
        if not isinstance(parsed, dict):
            raise ApifySdkError("Expected JSON object from MCP server.")
        return parsed

    payloads: list[dict[str, Any]] = []
    for line in text.splitlines():
        trimmed = line.strip()
        if not trimmed.startswith("data:"):
            continue
        data_str = trimmed[len("data:") :].strip()
        if not data_str or data_str == "[DONE]":
            continue
        frame = json.loads(data_str)
        if isinstance(frame, dict):
            payloads.append(frame)

    if not payloads:
        raise ApifySdkError("No JSON data frames found in SSE response.")
    return payloads[-1]


TransportFn = Callable[
    [str, str, dict[str, str], bytes | None, float],
    tuple[int, dict[str, str], str],
]


def _urllib_transport(
    url: str,
    method: str,
    headers: dict[str, str],
    body: bytes | None,
    timeout: float,
) -> tuple[int, dict[str, str], str]:
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, resp_headers, resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        resp_headers = {k.lower(): v for k, v in exc.headers.items()} if exc.headers else {}
        return exc.code, resp_headers, exc.read().decode("utf-8", errors="replace")


class ApifyMcpSdk:
    """Zero-dependency client for all 5 Apify MCP Utilities Actors."""

    def __init__(
        self,
        token: str | None = None,
        *,
        base_url: str = "https://api.apify.com/v2",
        timeout: float = 30.0,
        memory_mb: int = 256,
        transport: TransportFn | None = None,
    ) -> None:
        resolved = (token if token is not None else os.environ.get("APIFY_TOKEN", "")).strip()
        if not resolved:
            raise ValueError("APIFY_TOKEN is required (pass token= or set APIFY_TOKEN).")
        self.token = resolved
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.memory_mb = memory_mb
        self._transport = transport or _urllib_transport

    def _auth_headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
        }
        if extra:
            headers.update(extra)
        return headers

    def run_actor(
        self,
        slug: str,
        payload: dict[str, Any],
        *,
        memory_mb: int | None = None,
    ) -> list[dict[str, Any]]:
        validated = validate_actor_input(slug, payload)
        memory = memory_mb if memory_mb is not None else self.memory_mb
        endpoint = ACTOR_ENDPOINTS[slug]
        url = f"{self.base_url}/acts/{endpoint.api_actor_id}/run-sync-get-dataset-items?memory={memory}"
        body = json.dumps(validated).encode("utf-8")

        status, _, raw_text = self._transport(
            url, "POST", self._auth_headers(), body, self.timeout
        )
        if status < 200 or status >= 300:
            raise ApifySdkError(
                f"Apify batch run failed ({status}): {raw_text}",
                status_code=status,
                details=raw_text,
            )
        parsed = json.loads(raw_text)
        if not isinstance(parsed, list):
            raise ApifySdkError("Expected JSON array from dataset items endpoint.", status_code=status)
        return parsed

    def run_shopify_catalog(self, payload: dict[str, Any], *, memory_mb: int | None = None) -> list[dict[str, Any]]:
        return self.run_actor("shopify-catalog-techstack-mcp", payload, memory_mb=memory_mb)

    def run_saas_pricing(self, payload: dict[str, Any], *, memory_mb: int | None = None) -> list[dict[str, Any]]:
        return self.run_actor("saas-pricing-changelog-monitor", payload, memory_mb=memory_mb)

    def run_openapi_diff(self, payload: dict[str, Any], *, memory_mb: int | None = None) -> list[dict[str, Any]]:
        return self.run_actor("openapi-docs-diff-mcp", payload, memory_mb=memory_mb)

    def run_status_page_sla(self, payload: dict[str, Any], *, memory_mb: int | None = None) -> list[dict[str, Any]]:
        return self.run_actor("status-page-sla-monitor", payload, memory_mb=memory_mb)

    def run_regulatory_feed(self, payload: dict[str, Any], *, memory_mb: int | None = None) -> list[dict[str, Any]]:
        return self.run_actor("regulatory-feed-structurer", payload, memory_mb=memory_mb)

    def check_health(self, slug: str) -> dict[str, Any]:
        if slug not in ACTOR_ENDPOINTS:
            raise ValueError(f"Unknown actor slug: {slug}")
        url = ACTOR_ENDPOINTS[slug].health_url
        status, _, raw_text = self._transport(
            url, "GET", {"Accept": "application/json"}, None, self.timeout
        )
        if status < 200 or status >= 300:
            raise ApifySdkError(
                f"Health check failed ({status}): {raw_text}",
                status_code=status,
                details=raw_text,
            )
        return json.loads(raw_text)

    def _rpc(
        self,
        slug: str,
        method: str,
        params: dict[str, Any],
        rpc_id: int,
    ) -> dict[str, Any]:
        if slug not in ACTOR_ENDPOINTS:
            raise ValueError(f"Unknown actor slug: {slug}")
        url = ACTOR_ENDPOINTS[slug].mcp_url
        body = json.dumps(
            {"jsonrpc": "2.0", "id": rpc_id, "method": method, "params": params}
        ).encode("utf-8")
        headers = self._auth_headers({"Accept": "application/json, text/event-stream"})

        status, resp_headers, raw_text = self._transport(
            url, "POST", headers, body, self.timeout
        )
        if status < 200 or status >= 300:
            raise ApifySdkError(
                f"MCP request failed ({status}): {raw_text}",
                status_code=status,
                details=raw_text,
            )

        parsed = parse_sse_or_json(raw_text, resp_headers.get("content-type", ""))
        rpc_err = parsed.get("error")
        if isinstance(rpc_err, dict):
            data = rpc_err.get("data") if isinstance(rpc_err.get("data"), dict) else {}
            retry_after = data.get("retryAfterSeconds")
            raise ApifySdkError(
                f"MCP JSON-RPC error ({rpc_err.get('code', 'unknown')}): {rpc_err.get('message', 'Unknown error')}",
                status_code=status,
                rpc_code=rpc_err.get("code"),
                retry_after_seconds=retry_after if isinstance(retry_after, int) else None,
                details=data or rpc_err,
            )

        result = parsed.get("result")
        return result if isinstance(result, dict) else {}

    def list_tools(self, slug: str) -> list[dict[str, Any]]:
        result = self._rpc(slug, "tools/list", {}, 1)
        tools = result.get("tools")
        return tools if isinstance(tools, list) else []

    def call_tool(
        self,
        slug: str,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        if not tool_name or not tool_name.strip():
            raise ValueError("tool_name is required.")
        return self._rpc(
            slug,
            "tools/call",
            {"name": tool_name, "arguments": arguments or {}},
            2,
        )


__all__ = [
    "ACTOR_ENDPOINTS",
    "ACTOR_SLUGS",
    "ActorEndpointInfo",
    "ApifyMcpSdk",
    "ApifySdkError",
    "parse_sse_or_json",
    "validate_actor_input",
]
