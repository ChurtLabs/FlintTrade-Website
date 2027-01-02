/**
 * check-site.mjs ORIGIN: ask a running copy of the site for every page and
 * every kind of address, and fail on the first set of wrong answers.
 *
 * Reads the list of pages from out/, so run it after a build. CI runs it
 * against `wrangler dev`, and against the live address after a deploy.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { siteRoot } from './flinttrade-source.mjs';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:8787').origin;
const outDir = path.join(siteRoot, 'out');
const problems = [];

async function ask(pathname, init) {
  const response = await fetch(origin + pathname, { redirect: 'manual', ...init });
  return { status: response.status, headers: response.headers, body: await response.text() };
}

function expect(condition, message) {
  if (!condition) problems.push(message);
}

/** out/docs/faq.html is served as /docs/faq. */
const pages = readdirSync(outDir, { recursive: true })
  .map((file) => String(file).split(path.sep).join('/'))
  .filter((file) => file.endsWith('.html') && !/^(_not-found|404)/.test(file))
  .map((file) => `/${file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`);

async function checkPage(page) {
  const { status, headers, body } = await ask(page);
  expect(status === 200, `${page}: ${status}`);
  expect(headers.get('content-type')?.startsWith('text/html'), `${page}: not HTML`);
  expect(headers.get('content-security-policy')?.includes("frame-ancestors 'none'"), `${page}: no policy header`);
  expect(/<meta http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-/.test(body), `${page}: no script hashes`);
}

const queue = [...pages];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let page = queue.shift(); page !== undefined; page = queue.shift()) await checkPage(page);
}));

const redirects = readFileSync(path.join(outDir, '_redirects'), 'utf8').trim().split('\n').map((line) => line.split(' '));
for (const [from, to, code] of redirects) {
  // A rule that ends in * stands for everything below.
  const { status, headers } = await ask(from.replace('*', 'x'));
  expect(status === Number(code), `${from}: ${status}, expected ${code}`);
  expect(headers.get('location') === to, `${from}: goes to ${headers.get('location')}`);
}

const missing = await ask('/no-such-page');
expect(missing.status === 404 && missing.body.includes('Page not found'), `/no-such-page: ${missing.status}`);

const search = await ask('/search-index.json');
expect(search.status === 200 && search.headers.get('content-type')?.includes('json'), `/search-index.json: ${search.status}`);

for (const file of ['/llms.txt', '/llms-full.txt', '/flinttrade/logo.svg']) {
  const { status } = await ask(file);
  expect(status === 200, `${file}: ${status}`);
}

const report = await ask('/api/csp-report', {
  method: 'POST',
  headers: { Origin: 'https://elsewhere.example', 'Content-Type': 'application/csp-report' },
  body: '{"csp-report":{}}',
});
expect(report.status === 403, `/api/csp-report from another site: ${report.status}`);

const call = (method, params) => ask('/api/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
});
const hello = await call('initialize', {
  protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check-site', version: '1' },
});
expect(hello.status === 200 && hello.body.includes('flinttrade-docs'), `/api/mcp initialize: ${hello.status}`);
const found = await call('tools/call', { name: 'search_docs', arguments: { query: 'practice' } });
expect(found.status === 200 && found.body.includes('highlights'), `/api/mcp search_docs: ${found.status}`);

if (problems.length > 0) {
  console.error(`[check-site] ${origin}: ${problems.length} problems\n${problems.map((line) => `  - ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`[check-site] ${origin}: ${pages.length} pages, ${redirects.length} redirects, search and API as expected`);
