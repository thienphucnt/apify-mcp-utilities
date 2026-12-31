/**
 * Connect Apify Standby Streamable HTTP MCP servers to the Vercel AI SDK.
 *
 * Prerequisites:
 *   npm install ai @ai-sdk/mcp @ai-sdk/openai @modelcontextprotocol/sdk
 *   export APIFY_TOKEN="your_apify_token"
 *   export OPENAI_API_KEY="your_openai_key"
 *
 * Run:
 *   node examples/vercel-ai-sdk.mjs
 */

import { generateText } from 'ai';
import { experimental_createMCPClient as createMCPClient } from '@ai-sdk/mcp';
import { openai } from '@ai-sdk/openai';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const apifyToken = process.env.APIFY_TOKEN;
if (!apifyToken) {
  console.error('Missing APIFY_TOKEN environment variable.');
  process.exit(1);
}

function makeHttpTransport(endpointUrl) {
  return new StreamableHTTPClientTransport(new URL(endpointUrl), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${apifyToken}`,
      },
    },
  });
}

async function main() {
  const statusClient = await createMCPClient({
    transport: makeHttpTransport(
      'https://thienphucnt--status-page-sla-monitor.apify.actor/mcp',
    ),
  });

  const openapiClient = await createMCPClient({
    transport: makeHttpTransport(
      'https://thienphucnt--openapi-docs-diff-mcp.apify.actor/mcp',
    ),
  });

  try {
    const statusTools = await statusClient.tools();
    const openapiTools = await openapiClient.tools();

    const result = await generateText({
      model: openai('gpt-4o-mini'),
      tools: {
        ...statusTools,
        ...openapiTools,
      },
      maxSteps: 4,
      prompt: [
        '1. Use check_status_page on https://www.githubstatus.com/api/v2/summary.json to check current GitHub health.',
        '2. Use summarize_openapi_spec on https://petstore3.swagger.io/api/v3/openapi.json to list the available API tags.',
        'Return a concise summary of both.',
      ].join('\n'),
    });

    console.log(result.text);
  } finally {
    await Promise.all([statusClient.close(), openapiClient.close()]);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
