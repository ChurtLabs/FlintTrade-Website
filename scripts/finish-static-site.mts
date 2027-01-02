/**
 * finish-static-site.mts: turn Next's static export in out/ into what
 * Cloudflare serves. Runs at the end of every build.
 *
 * 1. Give each page a content security policy that allows exactly the inline
 *    scripts that page was built with, by hash. A static page has no request to
 *    make a nonce for.
 * 2. Write _headers and _redirects, which Cloudflare applies to static files.
 * 3. Stop the build when the result would not fit Cloudflare's free plan.
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** https://developers.cloudflare.com/workers/platform/limits/#static-assets (free plan) */
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** https://developers.cloudflare.com/workers/static-assets/redirects/ and .../headers/ */
const MAX_REDIRECTS = 2_000;
const MAX_REDIRECT_LINE = 1_000;
const MAX_HEADER_LINE = 2_000;

/**
 * Sent with every page. Next needs its inline scripts, so this header has to
 * allow inline scripts in general. The hash list that addPagePolicy puts into
 * each page then blocks all but that page's own: a browser enforces both.
 * Reports only work from a header, which is why the rest is not in the page.
 */
export const SITE_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  // fumadocs and radix set layout through inline style attributes, which no
  // hash can cover.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'report-uri /api/csp-report',
].join('; ');

export const HEADERS_FILE = `/*
  Content-Security-Policy: ${SITE_CSP}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=63072000

/_next/static/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
`;

const JAVASCRIPT_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);

/** The CSP hash of every inline script in a page, each once, in page order. */
export function inlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/i.test(attributes)) continue;
    const type = attributes.match(/\stype\s*=\s*["']?([^"'\s>]*)/i)?.[1] ?? '';
    if (!JAVASCRIPT_TYPES.has(type.toLowerCase())) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return [...hashes];
}

/** Put the page's own script policy at the top of <head>, before any script. */
export function addPagePolicy(html: string): string {
  const policy = ["script-src 'self'", ...inlineScriptHashes(html)].join(' ');
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`;
  const start = html.match(/<head\b[^>]*>(?:<meta charset="utf-8"\s*\/?>)?/i);
  if (start?.index === undefined) throw new Error('page has no <head>');
  const at = start.index + start[0].length;
  if (/<script\b/i.test(html.slice(0, at))) throw new Error('page has a script before <head>');
  return html.slice(0, at) + meta + html.slice(at);
}

export type Redirect = readonly [from: string, to: string, status: 302 | 307 | 308];

/**
 * Addresses the site had before. One is left out while a page still answers there.
 * Cloudflare lets a `/*` rule win over an exact address beneath it, so name each address instead.
 */
export const OLD_ADDRESSES: readonly Redirect[] = [
  ['/demo', '/docs/guide', 308],
  ['/explore', '/docs/guide', 308],
  ['/demo-app', '/docs/guide', 308],
  ['/demo-app/*', '/docs/guide', 308],
  ['/faq', '/docs/guide/problems', 308],
  ['/product-modes', '/docs/guide', 308],
  ['/api-reference', '/docs/api', 308],
  ['/docs/mcp', '/mcp', 308],
  ['/docs/faq', '/docs/guide/problems', 308],
  ['/docs/user-guide', '/docs/guide', 308],
  ['/docs/product-modes', '/docs/guide', 308],
  ['/docs/getting-started', '/docs/guide/first-day', 308],
  ['/docs/guide/new-desk', '/docs/guide/tour', 308],
  ['/docs/glossary', '/docs/learn/words', 308],
  ['/docs/desktop', '/download', 308],
  ['/docs/install-desk', '/download', 308],
  ['/docs/rust', '/docs/architecture', 308],
  ['/docs/tech-stack', '/docs/architecture', 308],
  ['/docs/inventory', '/docs/roadmap', 308],
  ['/docs/compatibility', '/docs/guide/brokers', 308],
  ['/docs/setup/static-ip-setup', '/docs/guide/static-ip', 308],
  ['/docs/setup/quickstart', '/docs/guide/first-day', 308],
  ['/docs/setup/backup', '/docs/guide/backup', 308],
  ['/docs/setup/problem-reports', '/docs/guide/problem-reports', 308],
  ['/docs/setup/install-options', '/download', 308],
  ['/docs/setup/linux', '/download', 308],
  ['/docs/setup/macos', '/download', 308],
  ['/docs/setup/windows', '/download', 308],
  ['/docs/setup/upgrade', '/docs/install', 308],
  ['/docs/setup/email', '/docs/guide', 308],
  ['/docs/setup/multi-user', '/docs/guide', 308],
  ['/docs/setup/raspberry-pi', '/download', 308],
  ['/docs/releases/*', '/docs/changelog', 308],
  ['/docs/packages/*', '/docs/architecture', 308],
];

/** @param exists whether the build wrote a page or folder at an address. */
export function neededRedirects(exists: (address: string) => boolean): Redirect[] {
  return OLD_ADDRESSES.filter(([from]) => !exists(from.replace(/\/\*$/, '')));
}

export function redirectsFile(redirects: readonly Redirect[]): string {
  if (redirects.length > MAX_REDIRECTS) throw new Error(`${redirects.length} redirects; the limit is ${MAX_REDIRECTS}`);
  const seen = new Set<string>();
  const lines = redirects.map(([from, to, status]) => {
    const line = `${from} ${to} ${status}`;
    if (/\s/.test(from) || /\s/.test(to)) throw new Error(`redirect with a space: ${line}`);
    if (line.length > MAX_REDIRECT_LINE) throw new Error(`redirect too long: ${line}`);
    if (seen.has(from)) throw new Error(`two redirects for ${from}`);
    seen.add(from);
    return line;
  });
  for (const [wide] of redirects.filter(([from]) => from.endsWith('/*'))) {
    const hidden = [...seen].find((from) => from !== wide && from.startsWith(wide.slice(0, -1)));
    if (hidden) throw new Error(`${wide} hides the redirect for ${hidden}`);
  }
  return `${lines.join('\n')}\n`;
}

export function listFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
}

export function assertFitsFreePlan(files: readonly { file: string; bytes: number }[]): void {
  if (files.length > MAX_FILES) throw new Error(`${files.length} files; the free plan takes ${MAX_FILES}`);
  const large = files.filter(({ bytes }) => bytes > MAX_FILE_BYTES).map(({ file }) => file);
  if (large.length > 0) throw new Error(`over 25 MiB, the most the free plan takes per file: ${large.join(', ')}`);
}

function main(): void {
  const siteRoot = path.resolve(import.meta.dirname, '..');
  const outDir = path.join(siteRoot, 'out');

  const pages = listFiles(outDir).filter((file) => file.endsWith('.html'));
  for (const page of pages) {
    const file = path.join(outDir, page);
    writeFileSync(file, addPagePolicy(readFileSync(file, 'utf8')));
  }

  const exists = (address: string) => existsSync(path.join(outDir, `${address}.html`)) || existsSync(path.join(outDir, address));
  const needed = neededRedirects(exists);
  const redirects = redirectsFile(needed);
  for (const line of HEADERS_FILE.split('\n')) {
    if (line.length > MAX_HEADER_LINE) throw new Error(`header line too long: ${line.slice(0, 80)}`);
  }
  writeFileSync(path.join(outDir, '_redirects'), redirects);
  writeFileSync(path.join(outDir, '_headers'), HEADERS_FILE);

  const files = listFiles(outDir).map((file) => ({ file, bytes: statSync(path.join(outDir, file)).size }));
  assertFitsFreePlan(files);

  const total = files.reduce((sum, { bytes }) => sum + bytes, 0);
  console.log(
    `[finish-static-site] ${pages.length} pages, ${needed.length} redirects, ` +
      `${files.length} files, ${(total / 1024 / 1024).toFixed(1)} MiB`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
