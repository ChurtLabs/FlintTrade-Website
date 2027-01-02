import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  SITE_CSP,
  addPagePolicy,
  assertFitsFreePlan,
  inlineScriptHashes,
  neededRedirects,
  redirectsFile,
} from './finish-static-site.mjs';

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

it('keeps every page out of frames and plugins', () => {
  expect(SITE_CSP).toContain("frame-ancestors 'none'");
  expect(SITE_CSP).toContain("object-src 'none'");
  expect(SITE_CSP).not.toContain('unsafe-eval');
});

describe('redirects', () => {
  it('never hide a page that is still there', () => {
    const from = (exists: (address: string) => boolean) => neededRedirects(exists).map(([address]) => address);
    expect(from(() => false)).toContain('/docs/releases/*');
    expect(from((address) => address === '/docs/releases')).not.toContain('/docs/releases/*');
  });

  it('refuses lines Cloudflare would skip', () => {
    expect(() => redirectsFile([['/a b', '/c', 308]])).toThrow('space');
    expect(() => redirectsFile([['/a', '/b', 308], ['/a', '/c', 308]])).toThrow('two redirects');
    expect(() => redirectsFile([['/a/b', '/c', 308], ['/a/*', '/d', 308]])).toThrow('hides the redirect for /a/b');
  });
});

it('stops a build that the free plan would refuse', () => {
  expect(() => assertFitsFreePlan([{ file: 'a.js', bytes: 25 * 1024 * 1024 }])).not.toThrow();
  expect(() => assertFitsFreePlan([{ file: 'a.js', bytes: 25 * 1024 * 1024 + 1 }])).toThrow('a.js');
  expect(() => assertFitsFreePlan(Array.from({ length: 20_001 }, () => ({ file: 'x', bytes: 1 })))).toThrow('20001 files');
});
