import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  DEMO_CSP,
  HEADERS_FILE,
  SITE_CSP,
  addPagePolicy,
  assertFitsFreePlan,
  inlineScriptHashes,
  redirectsFile,
  siteRedirects,
} from './finish-static-site.mts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const hash = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

describe('page script policy', () => {
  const page =
    '<!DOCTYPE html><html><head><meta charSet="utf-8"/><link rel="preload" as="script" href="/a.js"/>' +
    '<script src="/a.js" async=""></script></head><body><script>one()</script><script id="x">two("é")</script>' +
    '<script>one()</script><script type="application/ld+json">{}</script></body></html>';

  it('allows exactly the inline scripts of the page', () => {
    expect(inlineScriptHashes(page)).toEqual([hash('one()'), hash('two("é")')]);
  });

  it('stands before every script and allows nothing else inline', () => {
    const result = addPagePolicy(page);
    const policy = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${hash('one()')} ${hash('two("é")')}"/>`;
    expect(result).toContain(`<head><meta charSet="utf-8"/>${policy}<link`);
    expect(policy).not.toContain('unsafe');
    expect(result.replace(policy, '')).toBe(page);
  });

  it('refuses a page it cannot protect', () => {
    expect(() => addPagePolicy('<p>no head</p>')).toThrow('no <head>');
    expect(() => addPagePolicy('<script>early()</script><head></head>')).toThrow('before <head>');
  });
});

describe('headers', () => {
  it('keeps every page and the demo out of frames, and the demo free of inline scripts', () => {
    for (const csp of [SITE_CSP, DEMO_CSP]) {
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).not.toContain('unsafe-eval');
      expect(csp).not.toContain('vercel');
    }
    expect(DEMO_CSP).toContain("script-src 'self';");
    expect(SITE_CSP).toContain('report-uri /api/csp-report');
  });

  it('replaces the site policy for the demo instead of adding to it', () => {
    expect(HEADERS_FILE).toMatch(/\/demo-app\/\*\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: /);
  });
});

describe('redirects', () => {
  const lines = redirectsFile(siteRedirects(SHA, { 'scripts/install/': 'https://github.com/x/tree/main/scripts/install' })).split('\n');

  it('serves the install scripts from the exact FlintTrade commit', () => {
    for (const name of ['install', 'web-install', 'uninstall']) {
      for (const type of ['sh', 'ps1']) {
        expect(lines.filter((line) => line.startsWith(`/${name}.${type} `))).toEqual([
          expect.stringMatching(new RegExp(`/${SHA}/scripts/install/flinttrade-${name}\\.${type} 302$`)),
        ]);
      }
    }
    expect(() => siteRedirects('main', {})).toThrow('commit');
  });

  it('keeps the short addresses the site had', () => {
    expect(lines).toContain('/demo /demo-app/welcome 308');
    expect(lines).toContain('/explore /demo-app/welcome 308');
    expect(lines).toContain('/faq /docs/faq 308');
    expect(lines).toContain('/docs/getting-started /docs/setup/quickstart 308');
    expect(lines).toContain('/product-modes /docs/product-modes 200');
  });

  it('sends a docs address that names a repository file to GitHub', () => {
    expect(lines).toContain('/docs/scripts/install https://github.com/x/tree/main/scripts/install 307');
  });

  it('refuses lines Cloudflare would skip', () => {
    expect(() => redirectsFile([['/a b', '/c', 308]])).toThrow('space');
    expect(() => redirectsFile([['/a', '/b', 308], ['/a', '/c', 308]])).toThrow('two redirects');
  });
});

it('stops a build that the free plan would refuse', () => {
  expect(() => assertFitsFreePlan([{ file: 'a.js', bytes: 25 * 1024 * 1024 }])).not.toThrow();
  expect(() => assertFitsFreePlan([{ file: 'a.js', bytes: 25 * 1024 * 1024 + 1 }])).toThrow('a.js');
  expect(() => assertFitsFreePlan(Array.from({ length: 20_001 }, () => ({ file: 'x', bytes: 1 })))).toThrow('20001 files');
});
