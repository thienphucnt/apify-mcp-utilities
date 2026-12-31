"""Connect Apify Standby Streamable HTTP MCP servers to CrewAI.

Prerequisites:
    pip install crewai crewai-tools
    export APIFY_TOKEN="your_apify_token"
    export OPENAI_API_KEY="your_openai_key"

Run:
    python examples/crewai-mcp.py
"""

import os
import sys

from crewai import Agent, Crew, Task
from crewai_tools import MCPServerAdapter


def main() -> None:
    apify_token = os.environ.get("APIFY_TOKEN")
    if not apify_token:
        print("Missing APIFY_TOKEN environment variable.", file=sys.stderr)
        sys.exit(1)

    auth_headers = {"Authorization": f"Bearer {apify_token}"}

    server_params = [
        {
            "url": "https://thienphucnt--shopify-catalog-techstack-mcp.apify.actor/mcp",
            "transport": "streamable-http",
            "headers": auth_headers,
        },
        {
            "url": "https://thienphucnt--regulatory-feed-structurer.apify.actor/mcp",
            "transport": "streamable-http",
            "headers": auth_headers,
        },
    ]

    with MCPServerAdapter(server_params) as mcp_tools:
        analyst = Agent(
            role="Public Market & Compliance Analyst",
            goal="Inspect public Shopify storefronts and official Federal Register updates.",
            backstory="Uses structured remote MCP tools instead of brittle browser scrapers.",
            tools=mcp_tools,
            verbose=True,
        )

        task = Task(
            description=(
                "1. Call detect_shopify_stack on https://www.allbirds.com to list public storefront apps.\n"
                "2. Call fetch_federal_register with agency='securities-and-exchange-commission' "
                "and limit=3 to summarize recent public notices.\n"
                "Return a short bulleted report."
            ),
            expected_output="A concise bulleted summary of storefront tech stack and recent SEC notices.",
            agent=analyst,
        )

        crew = Crew(agents=[analyst], tasks=[task], verbose=True)
        result = crew.kickoff()
        print(result)


if __name__ == "__main__":
    main()
