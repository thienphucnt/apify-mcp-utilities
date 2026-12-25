"""Zero-dependency Python 3.10+ client for Apify batch runs and Standby Streamable HTTP MCP."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from typing import Any, Callable

ACTOR_SLUGS: tuple[str, ...] = (
    "shopify-catalog-techstack-mcp",
    "saas-pricing-changelog-monitor",
    "openapi-docs-diff-mcp",
    "status-page-sla-monitor",
    "regulatory-feed-structurer",
)

ACTOR_DEFAULTS: dict[str, dict[str, Any]] = {
    "shopify-catalog-techstack-mcp": {
        "storeUrls": ["https://allbirds.com"],
        "maxProductsPerStore": 25,
        "includeTechStack": True,
        "includeCollections": True,
    },
    "saas-pricing-changelog-monitor": {
        "targets": [
            {
                "domain": "linear.app",
                "pricingUrl": "https://linear.app/pricing",
                "changelogUrl": "https://linear.app/changelog",
            }
        ],
        "computeDiff": True,
        "maxEntriesPerChangelog": 20,
    },
    "openapi-docs-diff-mcp": {
        "specUrl": "https://petstore3.swagger.io/api/v3/openapi.json",
        "includeSchemas": False,
        "maxEndpoints": 200,
    },
    "status-page-sla-monitor": {
        "statusUrls": ["https://www.githubstatus.com/api/v2/summary.json"],
        "includeResolved": False,
        "computeDiff": True,
    },
    "regulatory-feed-structurer": {
        "source": "auto",
        "agencies": ["securities-and-exchange-commission"],
        "ciks": ["0000320193"],
        "forms": ["10-K", "10-Q", "8-K"],
        "secUserAgent": "AgiFactoryStarter/0.1 (contact@example.com)",
        "maxItems": 10,
    },
}


class ApifyMcpError(RuntimeError):
    """Raised when an Apify batch run or MCP JSON-RPC call fails."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        rpc_code: int | None = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.rpc_code = rpc_code
        self.details = details


def normalize_actor_slug(actor_slug: str) -> str:
    if not actor_slug:
        raise ValueError("actor_slug is required.")
    return actor_slug if "~" in actor_slug else f"thienphucnt~{actor_slug}"


def bare_actor_slug(actor_slug: str) -> str:
    if not actor_slug:
        raise ValueError("actor_slug is required.")
    return actor_slug.split("~")[-1] if "~" in actor_slug else actor_slug


def get_batch_url(actor_slug: str, base_url: str = "https://api.apify.com/v2") -> str:
    clean_base = base_url.rstrip("/")
    return f"{clean_base}/acts/{normalize_actor_slug(actor_slug)}/run-sync-get-dataset-items"


def get_mcp_url(actor_slug: str) -> str:
    return f"https://thienphucnt--{bare_actor_slug(actor_slug)}.apify.actor/mcp"


def get_health_url(actor_slug: str) -> str:
    return f"https://thienphucnt--{bare_actor_slug(actor_slug)}.apify.actor/health"


def parse_sse_or_json(raw_text: str, content_type: str = "") -> Any:
    text = raw_text.strip()
    if not text:
        raise ApifyMcpError("Empty response body.")

    is_sse = (
        "text/event-stream" in content_type.lower()
        or text.startswith("event:")
        or text.startswith("data:")
    )
    if not is_sse:
        return json.loads(text)

    payloads: list[Any] = []
    for line in text.splitlines():
        trimmed = line.strip()
        if not trimmed.startswith("data:"):
            continue
        data_str = trimmed[len("data:") :].strip()
        if not data_str or data_str == "[DONE]":
            continue
        payloads.append(json.loads(data_str))

    if not payloads:
        raise ApifyMcpError("No JSON data frames found in SSE response.")
    return payloads[-1]


TransportFn = Callable[[str, str, dict[str, str], bytes | None, float], tuple[int, dict[str, str], str]]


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
            raw = resp.read().decode("utf-8")
            return resp.status, resp_headers, raw
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        resp_headers = {k.lower(): v for k, v in exc.headers.items()} if exc.headers else {}
        return exc.code, resp_headers, raw


class ApifyMcpClient:
    """Zero-dependency client for Apify batch REST runs and Standby MCP servers."""

    def __init__(
        self,
        token: str | None = None,
        *,
        base_url: str = "https://api.apify.com/v2",
        timeout: float = 30.0,
        transport: TransportFn | None = None,
    ) -> None:
        resolved = (token if token is not None else os.environ.get("APIFY_TOKEN", "")).strip()
        if not resolved:
            raise ValueError("APIFY_TOKEN is required (pass token or set APIFY_TOKEN env var).")
        self.token = resolved
        self.base_url = base_url
        self.timeout = timeout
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
        self, actor_slug: str, actor_input: dict[str, Any] | None = None
    ) -> list[dict[str, Any]]:
        bare = bare_actor_slug(actor_slug)
        payload = actor_input if actor_input is not None else ACTOR_DEFAULTS.get(bare)
        if payload is None:
            raise ValueError(f"No default input defined for actor_slug: {actor_slug}")

        body = json.dumps(payload).encode("utf-8")
        status, _, raw = self._transport(
            get_batch_url(actor_slug, self.base_url),
            "POST",
            self._auth_headers(),
            body,
            self.timeout,
        )
        if status < 200 or status >= 300:
            raise ApifyMcpError(
                f"Apify batch run failed ({status}): {raw}",
                status_code=status,
                details=raw,
            )
        return json.loads(raw)

    def check_health(self, actor_slug: str) -> dict[str, Any]:
        status, _, raw = self._transport(
            get_health_url(actor_slug),
            "GET",
            {"Accept": "application/json"},
            None,
            self.timeout,
        )
        if status < 200 or status >= 300:
            raise ApifyMcpError(
                f"Health check failed ({status}): {raw}",
                status_code=status,
                details=raw,
            )
        return json.loads(raw)

    def _rpc(
        self, actor_slug: str, method: str, params: dict[str, Any], request_id: int
    ) -> dict[str, Any]:
        body = json.dumps(
            {
                "jsonrpc": "2.0",
                "id": request_id,
                "method": method,
                "params": params,
            }
        ).encode("utf-8")
        status, headers, raw = self._transport(
            get_mcp_url(actor_slug),
            "POST",
            self._auth_headers({"Accept": "application/json, text/event-stream"}),
            body,
            self.timeout,
        )
        if status < 200 or status >= 300:
            raise ApifyMcpError(
                f"MCP request failed ({status}): {raw}",
                status_code=status,
                details=raw,
            )

        parsed = parse_sse_or_json(raw, headers.get("content-type", ""))
        if "error" in parsed and parsed["error"]:
            err = parsed["error"]
            raise ApifyMcpError(
                f"MCP JSON-RPC error ({err.get('code')}): {err.get('message')}",
                status_code=status,
                rpc_code=err.get("code"),
                details=err.get("data", err),
            )
        return parsed.get("result", {})

    def list_tools(self, actor_slug: str, *, request_id: int = 1) -> list[dict[str, Any]]:
        result = self._rpc(actor_slug, "tools/list", {}, request_id)
        return list(result.get("tools", []))

    def call_tool(
        self,
        actor_slug: str,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        request_id: int = 2,
    ) -> dict[str, Any]:
        if not tool_name:
            raise ValueError("tool_name is required.")
        return self._rpc(
            actor_slug,
            "tools/call",
            {"name": tool_name, "arguments": arguments or {}},
            request_id,
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Zero-dependency Python client for Apify batch runs and Standby MCP servers."
    )
    parser.add_argument("--mode", choices=("batch", "mcp", "health"), default="batch")
    parser.add_argument("--actor", default="status-page-sla-monitor")
    parser.add_argument("--tool", default="")
    parser.add_argument("--args", default="{}")
    args = parser.parse_args(argv)

    client = ApifyMcpClient()
    if args.mode == "health":
        print(json.dumps(client.check_health(args.actor), indent=2))
    elif args.mode == "mcp":
        if args.tool:
            parsed_args = json.loads(args.args)
            print(json.dumps(client.call_tool(args.actor, args.tool, parsed_args), indent=2))
        else:
            print(json.dumps(client.list_tools(args.actor), indent=2))
    else:
        print(json.dumps(client.run_actor(args.actor), indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001
        print(str(exc), file=sys.stderr)
        raise SystemExit(1)
