"""Connect Apify Standby Streamable HTTP MCP servers to LangChain.

Prerequisites:
    pip install langchain-mcp-adapters langchain-openai langgraph
    export APIFY_TOKEN="your_apify_token"
    export OPENAI_API_KEY="your_openai_key"

Run:
    python examples/langchain-mcp.py
"""

import asyncio
import os
import sys

from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_openai import ChatOpenAI
from langgraph.prebuilt import create_react_agent


async def main() -> None:
    apify_token = os.environ.get("APIFY_TOKEN")
    if not apify_token:
        print("Missing APIFY_TOKEN environment variable.", file=sys.stderr)
        sys.exit(1)

    auth_headers = {"Authorization": f"Bearer {apify_token}"}

    client = MultiServerMCPClient(
        {
            "status_monitor": {
                "transport": "streamable_http",
                "url": "https://thienphucnt--status-page-sla-monitor.apify.actor/mcp",
                "headers": auth_headers,
            },
            "pricing_monitor": {
                "transport": "streamable_http",
                "url": "https://thienphucnt--saas-pricing-changelog-monitor.apify.actor/mcp",
                "headers": auth_headers,
            },
        }
    )

    tools = await client.get_tools()
    model = ChatOpenAI(model="gpt-4o-mini", temperature=0)
    agent = create_react_agent(model, tools)

    response = await agent.ainvoke(
        {
            "messages": [
                (
                    "user",
                    "Check https://www.githubstatus.com/api/v2/summary.json using check_status_page "
                    "and extract pricing tiers from https://linear.app/pricing using extract_saas_pricing. "
                    "Summarize both in plain text.",
                )
            ]
        }
    )

    print(response["messages"][-1].content)


if __name__ == "__main__":
    asyncio.run(main())
