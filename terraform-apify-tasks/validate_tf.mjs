#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const requiredFiles = ['main.tf', 'variables.tf', 'outputs.tf', 'README.md'];

for (const file of requiredFiles) {
  const fullPath = path.join(__dirname, file);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

function checkBalancedDelimiters(content, filename) {
  // Strip # line comments and double-quoted strings before counting braces.
  const stripped = content
    .replace(/#[^\n]*/g, '')
    .replace(/"(?:\\.|[^"\\])*"/g, '""');

  const pairs = { '{': '}', '[': ']', '(': ')' };
  const closing = new Set(Object.values(pairs));
  const stack = [];

  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (pairs[ch]) {
      stack.push(pairs[ch]);
    } else if (closing.has(ch)) {
      const expected = stack.pop();
      if (expected !== ch) {
        throw new Error(`Unbalanced delimiter '${ch}' in ${filename} at index ${i}`);
      }
    }
  }

  if (stack.length > 0) {
    throw new Error(`Unclosed delimiter(s) ${stack.join(',')} in ${filename}`);
  }
}

const tfFiles = ['main.tf', 'variables.tf', 'outputs.tf'];
const contents = {};

for (const file of tfFiles) {
  const text = fs.readFileSync(path.join(__dirname, file), 'utf8');
  contents[file] = text;
  checkBalancedDelimiters(text, file);
}

const mainTf = contents['main.tf'];
const varsTf = contents['variables.tf'];
const outputsTf = contents['outputs.tf'];
const readme = fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8');

// Verify core Terraform blocks and security invariants.
if (!mainTf.includes('required_version = ">= 1.5.0"')) {
  throw new Error('main.tf must declare required_version >= 1.5.0');
}
for (const res of ['apify_task', 'apify_schedule', 'apify_webhook']) {
  if (!mainTf.includes(`resource "terraform_data" "${res}"`)) {
    throw new Error(`main.tf missing terraform_data resource ${res}`);
  }
}
if (!mainTf.includes('Authorization: Bearer $APIFY_TOKEN')) {
  throw new Error('main.tf must use Authorization: Bearer $APIFY_TOKEN header auth');
}
if (/\?token=/.test(mainTf)) {
  throw new Error('main.tf must not pass tokens in query strings');
}

if (!/variable "apify_token"[\s\S]*?sensitive\s*=\s*true/.test(varsTf)) {
  throw new Error('variables.tf must mark apify_token as sensitive = true');
}
if (!/variable "memory_mbytes"[\s\S]*?default\s*=\s*256/.test(varsTf)) {
  throw new Error('variables.tf must default memory_mbytes to 256');
}

for (const out of ['actor_id', 'mcp_endpoint', 'task_config_preview', 'task_payload_json']) {
  if (!outputsTf.includes(`output "${out}"`)) {
    throw new Error(`outputs.tf missing output "${out}"`);
  }
}

const secretRegex = new RegExp(
  [
    ['apify', 'api', ''].join('_'),
    ['AI', 'za'].join(''),
    ['gh', 'p_'].join(''),
  ].join('|'),
  'i',
);

for (const [name, text] of Object.entries({ ...contents, 'README.md': readme })) {
  if (secretRegex.test(text)) {
    throw new Error(`Secret pattern found in ${name}`);
  }
  if (text.includes('\u2014')) {
    throw new Error(`Em-dash found in ${name}`);
  }
}

console.log('TERRAFORM_MODULE_OK', tfFiles.length);
