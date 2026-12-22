import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { flinttradeRoot } from '../../scripts/flinttrade-source.mjs';
import { parseSiteUrl, siteUrl, siteUrlFromFlintToml } from '../../scripts/site-url.mjs';

import { SITE_ORIGIN, hostedMcpUrl } from './site-origin';

describe('site address', () => {
  it('comes from [project] site_url in flint.toml', () => {
    const toml = '[other]\nsite_url = "https://wrong.example"\n[project]\nname = "x"\nsite_url = "https://right.example"\n';
    expect(siteUrlFromFlintToml(toml)).toBe('https://right.example');
    expect(() => siteUrlFromFlintToml('[project]\nname = "x"\n')).toThrow('no [project] site_url');
    expect(siteUrl(undefined, {})).toBe(
      siteUrlFromFlintToml(readFileSync(path.join(flinttradeRoot, 'flint.toml'), 'utf8')),
    );
  });

  it('can be overridden for one build', () => {
    expect(siteUrl(undefined, { FLINTTRADE_SITE_URL: 'https://next.example/' })).toBe('https://next.example');
  });

  it.each(['http://site.example', 'https://site.example/docs', 'https://a@site.example', 'https://site.example?x=1', 'site'])(
    'refuses %s',
    (raw) => {
      expect(() => parseSiteUrl(raw)).toThrow();
    },
  );

  it('is what the generated pages print', () => {
    expect(SITE_ORIGIN).toBe(siteUrl());
    expect(hostedMcpUrl()).toBe(`${SITE_ORIGIN}/api/mcp`);
    expect(hostedMcpUrl('https://site.example/')).toBe('https://site.example/api/mcp');
  });

  it('is not spelled out anywhere else in the pages', () => {
    for (const file of ['src/app/page.tsx', 'src/app/layout.tsx', 'src/app/download/page.tsx', 'src/app/mcp/page.tsx', 'src/lib/web-install-commands.ts']) {
      const source = readFileSync(path.resolve(process.cwd(), file), 'utf8');
      expect(source, file).toContain('SITE_ORIGIN');
      expect(source, file).not.toMatch(/flinttrade\.(vercel\.app|[a-z0-9-]+\.workers\.dev)/);
    }
  });
});
