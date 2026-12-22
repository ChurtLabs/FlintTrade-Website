import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const packageJsonPath = path.resolve(process.cwd(), 'package.json');

describe('site production build script', () => {
  it('uses the webpack builder while the Fumadocs/Turbopack production build hangs', () => {
    const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.build).toContain('--webpack');
  });

  it('finishes the static export after Next has written it', () => {
    const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as { scripts?: Record<string, string> };
    const config = readFileSync(path.resolve(process.cwd(), 'next.config.mjs'), 'utf8');

    expect(config).toContain("output: 'export'");
    expect(pkg.scripts?.build).toMatch(/next build .*&& tsx scripts\/finish-static-site\.mts$/);
  });

  it('declares an explicit portable turbopack.root at the site repository root', () => {
    const configSource = readFileSync(
      path.resolve(process.cwd(), 'next.config.mjs'),
      'utf8'
    );
    expect(configSource).toContain("turbopack: {");
    expect(configSource).toContain("root: repoRoot");
    expect(configSource).toContain("const repoRoot = dirname(fileURLToPath(import.meta.url));");
  });
});
