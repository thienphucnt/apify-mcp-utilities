"""Offline unit tests for apify_mcp_utilities (zero network calls, zero secrets)."""

from __future__ import annotations

import json
import os
import sys
import unittest
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))

from apify_mcp_utilities import (
    ACTOR_SLUGS,
    ApifyMcpSdk,
    ApifySdkError,
    parse_sse_or_json,
    validate_actor_input,
)


class ApifyMcpUtilitiesOfflineTests(unittest.TestCase):
    def test_missing_token_raises(self) -> None:
        old = os.environ.pop("APIFY_TOKEN", None)
        try:
            with self.assertRaises(ValueError):
                ApifyMcpSdk()
        finally:
            if old is not None:
                os.environ["APIFY_TOKEN"] = old

    def test_input_validation_rejects_bad_inputs(self) -> None:
        with self.assertRaises(ValueError):
            validate_actor_input("shopify-catalog-techstack-mcp", {"storeUrls": []})
        with self.assertRaises(ValueError):
            validate_actor_input("status-page-sla-monitor", {"statusUrls": ["not-a-url"]})
        with self.assertRaises(ValueError):
            validate_actor_input("openapi-docs-diff-mcp", {})
        with self.assertRaises(ValueError):
            validate_actor_input("regulatory-feed-structurer", {"source": "invalid"})

    def test_batch_run_uses_bearer_auth_and_256mb_memory(self) -> None:
        captured: dict[str, Any] = {}

        def mock_transport(
            url: str, method: str, headers: dict[str, str], body: bytes | None, timeout: float
        ) -> tuple[int, dict[str, str], str]:
            captured["url"] = url
            captured["method"] = method
            captured["headers"] = headers
            captured["body"] = json.loads(body.decode("utf-8")) if body else None
            return 200, {"content-type": "application/json"}, json.dumps([{"endpointCount": 12}])

        sdk = ApifyMcpSdk(token="test-token-placeholder", transport=mock_transport)
        rows = sdk.run_openapi_diff({"specUrl": "https://petstore3.swagger.io/api/v3/openapi.json"})

        self.assertEqual(rows, [{"endpointCount": 12}])
        self.assertEqual(captured["method"], "POST")
        self.assertIn("memory=256", captured["url"])
        self.assertEqual(captured["headers"]["Authorization"], "Bearer test-token-placeholder")

    def test_all_five_actors_registered(self) -> None:
        self.assertEqual(len(ACTOR_SLUGS), 5)

    def test_mcp_list_tools_json_and_call_tool_sse(self) -> None:
        def mock_transport(
            url: str, method: str, headers: dict[str, str], body: bytes | None, timeout: float
        ) -> tuple[int, dict[str, str], str]:
            req = json.loads(body.decode("utf-8")) if body else {}
            if req.get("method") == "tools/list":
                return (
                    200,
                    {"content-type": "application/json"},
                    json.dumps({"jsonrpc": "2.0", "id": 1, "result": {"tools": [{"name": "check_status_page"}]}}),
                )
            sse_body = (
                "event: message\n"
                'data: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"ok"}]}}\n\n'
            )
            return 200, {"content-type": "text/event-stream"}, sse_body

        sdk = ApifyMcpSdk(token="test-token-placeholder", transport=mock_transport)
        tools = sdk.list_tools("status-page-sla-monitor")
        self.assertEqual(tools[0]["name"], "check_status_page")

        result = sdk.call_tool("status-page-sla-monitor", "check_status_page", {"statusUrls": ["https://www.githubstatus.com/api/v2/summary.json"]})
        self.assertEqual(result["content"][0]["text"], "ok")

    def test_rate_limit_32029_surfaces_retry_after(self) -> None:
        def mock_transport(
            url: str, method: str, headers: dict[str, str], body: bytes | None, timeout: float
        ) -> tuple[int, dict[str, str], str]:
            payload = {
                "jsonrpc": "2.0",
                "id": 2,
                "error": {
                    "code": -32029,
                    "message": "Rate limit exceeded",
                    "data": {"retryAfterSeconds": 42},
                },
            }
            return 200, {"content-type": "application/json"}, json.dumps(payload)

        sdk = ApifyMcpSdk(token="test-token-placeholder", transport=mock_transport)
        with self.assertRaises(ApifySdkError) as ctx:
            sdk.call_tool("openapi-docs-diff-mcp", "summarize_openapi_spec", {"specUrl": "https://example.com/spec.json"})

        self.assertEqual(ctx.exception.rpc_code, -32029)
        self.assertEqual(ctx.exception.retry_after_seconds, 42)

    def test_parse_sse_or_json_empty_raises(self) -> None:
        with self.assertRaises(ApifySdkError):
            parse_sse_or_json("   ", "application/json")


if __name__ == "__main__":
    result = unittest.main(verbosity=2, exit=False)
    sys.exit(0 if result.result.wasSuccessful() else 1)
