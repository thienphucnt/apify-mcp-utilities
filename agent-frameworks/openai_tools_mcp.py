"""Zero-dependency Python 3.10+ OpenAI tool-calling & MCP adapter for Apify Standby MCP servers.

Wires all 5 browserless Apify Actors into OpenAI-compatible function-calling loops
using Streamable HTTP (/mcp), Authorization: Bearer <APIFY_TOKEN>, and client-side
runaway guardrails (10 calls/min, 50 calls/session) matching the server E1-015 limits.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import deque
from typing import Any, Callable

ACTOR_SLUGS: tuple[str, ...] = (
    "shopify-catalog-techstack-mcp",
    "saas-pricing-changelog-monitor",
    "openapi-docs-diff-mcp",
    "status-page-sla-monitor",
    "regulatory-feed-structurer",
)


def get_mcp_url(actor_slug: str) -> str:
    bare = actor_slug.split("~")[-1] if "~" in actor_slug else actor_slug
    if not bare:
        raise ValueError("actor_slug is required.")
    return f"https://thienphucnt--{bare}.apify.actor/mcp"


class McpRateLimitError(RuntimeError):
    """Raised when either the local runaway guard or server -32029 limiter triggers."""

    def __init__(
        self,
        message: str,
        *,
        retry_after_seconds: int | None = None,
        session_limit_reached: bool = False,
    ) -> None:
        super().__init__(message)
        self.retry_after_seconds = retry_after_seconds
        self.session_limit_reached = session_limit_reached


class RunawayCallGuard:
    """Sliding-window client guardrail mirroring E1-015 server limits (10/min, 50/session)."""

    def __init__(
        self,
        *,
        max_per_minute: int = 10,
        max_per_session: int = 50,
        now_fn: Callable[[], float] = time.monotonic,
    ) -> None:
        self.max_per_minute = max_per_minute
        self.max_per_session = max_per_session
        self._now = now_fn
        self._window: deque[float] = deque()
        self._session_calls = 0

    def check_and_record(self) -> None:
        now = self._now()
        if self.max_per_session > 0 and self._session_calls >= self.max_per_session:
            raise McpRateLimitError(
                f"Session tool-call cap reached ({self.max_per_session}/session).",
                session_limit_reached=True,
            )

        if self.max_per_minute > 0:
            cutoff = now - 60.0
            while self._window and self._window[0] <= cutoff:
                self._window.popleft()
            if len(self._window) >= self.max_per_minute:
                retry_after = max(1, int(60.0 - (now - self._window[0])) + 1)
                raise McpRateLimitError(
                    f"Per-minute tool-call cap reached ({self.max_per_minute}/min). Retry in {retry_after}s.",
                    retry_after_seconds=retry_after,
                )
            self._window.append(now)

        self._session_calls += 1


def parse_sse_or_json(raw_text: str, content_type: str = "") -> dict[str, Any]:
    text = raw_text.strip()
    if not text:
        raise RuntimeError("Empty response body from MCP endpoint.")

    is_sse = (
        "text/event-stream" in content_type.lower()
        or text.startswith("event:")
        or text.startswith("data:")
    )
    if not is_sse:
        return json.loads(text)

    frames: list[dict[str, Any]] = []
    for line in text.splitlines():
        trimmed = line.strip()
        if not trimmed.startswith("data:"):
            continue
        payload = trimmed[len("data:") :].strip()
        if not payload or payload == "[DONE]":
            continue
        frames.append(json.loads(payload))

    if not frames:
        raise RuntimeError("No JSON data frames found in SSE response.")
    return frames[-1]


TransportFn = Callable[[str, dict[str, str], bytes, float], tuple[int, dict[str, str], str]]


def _urllib_post(
    url: str, headers: dict[str, str], body: bytes, timeout: float
) -> tuple[int, dict[str, str], str]:
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, resp_headers, resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        resp_headers = {k.lower(): v for k, v in exc.headers.items()} if exc.headers else {}
        return exc.code, resp_headers, exc.read().decode("utf-8", errors="replace")


class OpenAIMcpBridge:
    """Discovers MCP tools and dispatches OpenAI function calls over Streamable HTTP."""

    def __init__(
        self,
        apify_token: str | None = None,
        *,
        guard: RunawayCallGuard | None = None,
        transport: TransportFn | None = None,
        timeout: float = 30.0,
    ) -> None:
        resolved = (
            apify_token if apify_token is not None else os.environ.get("APIFY_TOKEN", "")
        ).strip()
        if not resolved:
            raise ValueError("APIFY_TOKEN is required (pass apify_token or set APIFY_TOKEN).")
        self.apify_token = resolved
        self.guard = guard or RunawayCallGuard()
        self._transport = transport or _urllib_post
        self.timeout = timeout
        self._dispatch: dict[str, tuple[str, str]] = {}

    def _rpc(
        self, actor_slug: str, method: str, params: dict[str, Any], request_id: int
    ) -> dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {self.apify_token}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        }
        body = json.dumps(
            {"jsonrpc": "2.0", "id": request_id, "method": method, "params": params}
        ).encode("utf-8")
        status, resp_headers, raw = self._transport(
            get_mcp_url(actor_slug), headers, body, self.timeout
        )
        if status < 200 or status >= 300:
            raise RuntimeError(f"MCP HTTP {status} from {actor_slug}: {raw}")

        parsed = parse_sse_or_json(raw, resp_headers.get("content-type", ""))
        if parsed.get("error"):
            err = parsed["error"]
            if err.get("code") == -32029:
                data = err.get("data") or {}
                raise McpRateLimitError(
                    f"Server rate limit (-32029): {err.get('message')}",
                    retry_after_seconds=data.get("retryAfterSeconds"),
                    session_limit_reached=bool(data.get("sessionLimitReached", False)),
                )
            raise RuntimeError(f"MCP JSON-RPC error ({err.get('code')}): {err.get('message')}")
        return parsed.get("result", {})

    def discover_openai_tools(
        self, actor_slugs: tuple[str, ...] | list[str] = ACTOR_SLUGS
    ) -> list[dict[str, Any]]:
        """Fetches tools/list from each Actor and formats them as OpenAI function tools."""
        openai_tools: list[dict[str, Any]] = []
        for idx, slug in enumerate(actor_slugs, start=1):
            result = self._rpc(slug, "tools/list", {}, idx)
            for tool in result.get("tools", []):
                fn_name = f"{slug.replace('-', '_')}__{tool['name']}"
                self._dispatch[fn_name] = (slug, tool["name"])
                schema = tool.get("inputSchema") or {"type": "object", "properties": {}}
                openai_tools.append(
                    {
                        "type": "function",
                        "function": {
                            "name": fn_name,
                            "description": tool.get("description", ""),
                            "parameters": schema,
                        },
                    }
                )
        return openai_tools

    def call_openai_tool(
        self, fn_name: str, arguments_json: str | dict[str, Any]
    ) -> dict[str, Any]:
        """Executes a single OpenAI tool call against the mapped Apify /mcp endpoint."""
        if fn_name not in self._dispatch:
            raise KeyError(f"Unknown tool function name: {fn_name}")
        self.guard.check_and_record()
        actor_slug, tool_name = self._dispatch[fn_name]
        args = json.loads(arguments_json) if isinstance(arguments_json, str) else arguments_json
        return self._rpc(
            actor_slug,
            "tools/call",
            {"name": tool_name, "arguments": args or {}},
            request_id=100,
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Bridge Apify Standby MCP tools into OpenAI function-calling schemas."
    )
    parser.add_argument(
        "--actors",
        nargs="+",
        default=list(ACTOR_SLUGS),
        help="One or more Apify Actor slugs to discover tools from.",
    )
    parser.add_argument(
        "--call",
        default="",
        help="Optional registered OpenAI tool name (e.g. status_page_sla_monitor__check_status_page).",
    )
    parser.add_argument("--args", default="{}", help="JSON arguments for --call.")
    args = parser.parse_args(argv)

    bridge = OpenAIMcpBridge()
    tools = bridge.discover_openai_tools(args.actors)
    if args.call:
        result = bridge.call_openai_tool(args.call, args.args)
        print(json.dumps(result, indent=2))
    else:
        print(json.dumps(tools, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001
        print(str(exc), file=sys.stderr)
        raise SystemExit(1)
