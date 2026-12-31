import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function checkHygiene(text, filename) {
  const secretRegex = new RegExp(
    [
      ['apify', 'api', ''].join('_'),
      ['AI', 'za'].join(''),
      ['gh', 'p_'].join(''),
    ].join('|'),
    'i',
  );
  assert(!secretRegex.test(text), `Secret identifier found in ${filename}`);
  assert(!/\?token=|\&token=/i.test(text), `Query-string token auth forbidden in ${filename}`);
  assert(!/\t/.test(text), `Tab indentation invalid in YAML ${filename}`);
}

const secretFile = path.join(dir, 'secret-example.yaml');
const secretText = fs.readFileSync(secretFile, 'utf8');
checkHygiene(secretText, 'secret-example.yaml');
assert(/apiVersion:\s*v1\b/.test(secretText), 'secret-example.yaml missing apiVersion: v1');
assert(/kind:\s*Secret\b/.test(secretText), 'secret-example.yaml missing kind: Secret');
assert(/APIFY_TOKEN:/.test(secretText), 'secret-example.yaml missing APIFY_TOKEN');

const cronjobs = [
  {
    file: 'cronjob-status-sla.yaml',
    slug: 'status-page-sla-monitor',
    schedule: '*/15 * * * *',
  },
  {
    file: 'cronjob-saas-pricing.yaml',
    slug: 'saas-pricing-changelog-monitor',
    schedule: '0 9 * * *',
  },
  {
    file: 'cronjob-regulatory-feed.yaml',
    slug: 'regulatory-feed-structurer',
    schedule: '0 12 * * 1-5',
  },
];

for (const job of cronjobs) {
  const fullPath = path.join(dir, job.file);
  assert(fs.existsSync(fullPath), `Missing ${job.file}`);
  const text = fs.readFileSync(fullPath, 'utf8');
  checkHygiene(text, job.file);

  assert(/apiVersion:\s*batch\/v1\b/.test(text), `${job.file}: missing apiVersion: batch/v1`);
  assert(/kind:\s*CronJob\b/.test(text), `${job.file}: missing kind: CronJob`);
  assert(text.includes(`schedule: "${job.schedule}"`), `${job.file}: missing expected schedule ${job.schedule}`);
  assert(/concurrencyPolicy:\s*Forbid\b/.test(text), `${job.file}: missing concurrencyPolicy: Forbid`);
  assert(/automountServiceAccountToken:\s*false\b/.test(text), `${job.file}: missing automountServiceAccountToken: false`);
  assert(/runAsNonRoot:\s*true\b/.test(text), `${job.file}: missing runAsNonRoot: true`);
  assert(/readOnlyRootFilesystem:\s*true\b/.test(text), `${job.file}: missing readOnlyRootFilesystem: true`);
  assert(/allowPrivilegeEscalation:\s*false\b/.test(text), `${job.file}: missing allowPrivilegeEscalation: false`);
  assert(/type:\s*RuntimeDefault\b/.test(text), `${job.file}: missing seccompProfile RuntimeDefault`);
  assert(/drop:\s*\n\s*-\s*ALL\b/.test(text), `${job.file}: missing capabilities drop ALL`);
  assert(/secretRef:\s*\n\s*name:\s*apify-mcp-utilities-secret\b/.test(text), `${job.file}: missing envFrom secretRef`);
  assert(text.includes(`thienphucnt~${job.slug}`), `${job.file}: missing actor slug ${job.slug}`);
  assert(text.includes('memory=256'), `${job.file}: missing memory=256 pin`);
  assert(text.includes('Authorization: Bearer ${APIFY_TOKEN}'), `${job.file}: missing Authorization: Bearer header`);

  const jsonMatch = text.match(/-d '(\{.*\})'/);
  assert(jsonMatch, `${job.file}: missing inline JSON payload`);
  JSON.parse(jsonMatch[1]);
}

console.log(`K8S_CRONJOBS_OK ${cronjobs.length}`);
