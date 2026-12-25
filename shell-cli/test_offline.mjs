import http from 'node:http';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const psScript = path.join(__dirname, 'apify-mcp.ps1');
const shScript = path.join(__dirname, 'apify-mcp.sh');

// Static hygiene checks on both scripts
for (const file of [psScript, shScript]) {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(!text.includes('?token='), `${path.basename(file)} must never pass token in query string`);
  assert.ok(text.includes('Authorization: Bearer') || text.includes('Authorization" = "Bearer'), `${path.basename(file)} must use Authorization: Bearer`);
  assert.ok(text.includes('256'), `${path.basename(file)} must default to 256 MB`);
}

let requestsSeen = 0;

const server = http.createServer((req, res) => {
  requestsSeen += 1;
  const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
  assert.equal(reqUrl.searchParams.get('token'), null, 'Token must never be in query string');

  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const bodyText = Buffer.concat(chunks).toString('utf8');

    if (reqUrl.pathname === '/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' });
      res.end(JSON.stringify({ status: 'ok', mode: 'standby-mcp' }));
      return;
    }

    assert.equal(req.headers.authorization, 'Bearer test-token-123', 'Missing Bearer auth header');

    if (reqUrl.pathname === '/mcp' && req.method === 'POST') {
      const rpc = JSON.parse(bodyText);
      if (rpc.method === 'tools/list') {
        res.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result: { tools: [{ name: 'check_status_page' }, { name: 'summarize_vendor_sla' }] },
        }));
        return;
      }
      if (rpc.method === 'tools/call') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'close' });
        res.end(`event: message\ndata: ${JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result: { content: [{ type: 'text', text: JSON.stringify({ tool: rpc.params.name, ok: true }) }] },
        })}\n\n`);
        return;
      }
    }

    if (reqUrl.pathname.startsWith('/v2/acts/thienphucnt~') && reqUrl.pathname.endsWith('/run-sync-get-dataset-items')) {
      assert.equal(reqUrl.searchParams.get('memory'), '256', 'Batch runs must default to memory=256');
      const parsed = JSON.parse(bodyText);
      assert.ok(parsed && typeof parsed === 'object', 'Batch body must be JSON object');
      res.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' });
      res.end(JSON.stringify([{ ok: true, slug: reqUrl.pathname.split('/')[3], memory: 256 }]));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json', Connection: 'close' });
    res.end(JSON.stringify({ error: 'not_found', path: reqUrl.pathname }));
  });
});

function runAsync(cmd, args, env, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Timeout running ${cmd} ${args.join(' ')}`));
    }, timeoutMs);
    child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
    child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ status: code, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const env = {
  ...process.env,
  APIFY_TOKEN: 'test-token-123',
  APIFY_BASE_URL: baseUrl,
  APIFY_MCP_URL: baseUrl,
};

async function runPs(args) {
  const res = await runAsync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript, ...args], env);
  assert.equal(res.status, 0, `PS command failed (${args.join(' ')}): ${res.stderr || res.stdout}`);
  return res.stdout;
}

try {
  const actorsOut = await runPs(['actors']);
  assert.equal(actorsOut.split(/\r?\n/).length, 5, 'Should list all 5 actors');

  const healthOut = JSON.parse(await runPs(['health', 'status']));
  assert.equal(healthOut.status, 'ok');

  const listOut = JSON.parse(await runPs(['tools-list', 'status']));
  assert.equal(listOut.result.tools.length, 2);

  const callOut = JSON.parse(await runPs(['tools-call', 'status', 'check_status_page', '{"url":"https://www.githubstatus.com"}']));
  assert.equal(callOut.result.content[0].type, 'text');

  const batchOut = JSON.parse(await runPs(['batch', 'shopify']));
  assert.equal(batchOut[0].memory, 256);

  // If POSIX sh + curl are available, run health check against apify-mcp.sh
  let shTested = false;
  try {
    const hasSh = await runAsync('sh', ['-c', 'command -v curl >/dev/null 2>&1'], env, 5000);
    if (hasSh.status === 0) {
      const shRes = await runAsync('sh', [shScript, 'health', 'status'], env, 10000);
      assert.equal(shRes.status, 0, `sh health failed: ${shRes.stderr}`);
      shTested = true;
    }
  } catch {
    // sh not available on this host
  }

  console.log(`SHELL_CLI_OFFLINE_OK requests=${requestsSeen} ps=5 sh=${shTested ? 'tested' : 'static_only'}`);
} finally {
  server.closeAllConnections?.();
  server.close();
}
