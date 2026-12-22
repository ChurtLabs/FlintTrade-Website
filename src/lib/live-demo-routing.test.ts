import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

function readSiteFile(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

// The /demo and /explore redirects and the demo's headers are covered in
// scripts/finish-static-site.test.mts, its deep links in src/worker/index.test.ts.
describe('site sandbox demo routing', () => {
  it('opens the generated terminal app directly instead of embedding it in an iframe', () => {
    const homePage = readSiteFile('src/app/page.tsx');
    const siteHeader = readSiteFile('src/components/site-header.tsx');

    expect(homePage).toContain('href="/demo-app/welcome"');
    expect(homePage).toContain('target="_blank"');
    expect(homePage).not.toContain('<iframe');
    expect(siteHeader).toContain("href: '/demo-app/welcome'");
    expect(siteHeader).toContain("target={item.newWindow ? '_blank' : undefined}");
  });
});
