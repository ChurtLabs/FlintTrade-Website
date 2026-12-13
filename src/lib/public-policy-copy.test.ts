import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Carried over from FlintTrade's tests/test_public_repo_policy_surface.py when
// the site moved out of that repository: the site's half of the public copy
// policy is checked here, against the site's own sources.

function read(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), 'utf8');
}

/** Product-line wordings that copy.ts replaced. None may come back. */
const OLD_BRAND_VARIANTS = [
  'built with Python, React, TypeScript, and Rust',
  'with native backend',
  'manual orders, automation, and AI-assisted workflows',
  'Practice mode and example data work without a broker',
  'Practice mode works without a broker',
  'for local research, simulated',
  'the open-source self-hosted trading software monorepo',
  "Practice and Live use a connected broker's market data.",
  'Practice fills at a live price or the last stored close.',
  "Practice fills at a connected broker's live price during market hours.",
  'Practice fills at the live price from a connected broker.',
  'use Explore and Practice modes',
];

describe('public site copy policy', () => {
  it('labels the hosted demo as exploration, not live', () => {
    const combined = ['src/app/page.tsx', 'src/app/demo/page.tsx', 'src/components/site-header.tsx']
      .map(read)
      .join('\n');

    expect(combined).not.toContain('Live ' + 'Demo');
    expect(combined).not.toContain('live ' + 'demo');
    expect(combined).not.toContain('Sandbox Demo');
    expect(combined).toContain('Demo (example data)');
    expect(combined).toContain('Install the web app');
    expect(combined).not.toContain('Start exploring — no install needed');
  });

  it('keeps the trading-software identity and reads the product line from copy.ts', () => {
    const home = read('src/app/page.tsx');
    const layout = read('src/app/layout.tsx');

    for (const text of [home, layout]) {
      expect(text).not.toContain('market workflow workspace');
      expect(text).not.toContain('market workflow software');
    }
    expect(home).toContain('{BRAND_VALUE_LINE}');
    expect(layout).toContain('description: BRAND_VALUE_LINE');

    const generator = read('scripts/generate-content.mjs');
    expect(generator).toContain('packages/core/design-system/src/brand/copy.ts');
    expect(generator).toContain('BRAND_VALUE_LINE');

    for (const [name, text] of [
      ['src/app/page.tsx', home],
      ['src/app/layout.tsx', layout],
      ['scripts/generate-content.mjs', generator],
    ]) {
      for (const variant of OLD_BRAND_VARIANTS) {
        expect(text.includes(variant), `${name} contains "${variant}"`).toBe(false);
      }
    }
  });
});
