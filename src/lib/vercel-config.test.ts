import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { siteUrl } from '../../scripts/site-url.mjs';

const siteRoot = process.cwd();

function read(relativePath: string): string {
  return readFileSync(resolve(siteRoot, relativePath), 'utf8');
}

describe('the old Vercel address', () => {
  const config = JSON.parse(read('vercel.json')) as {
    redirects: { source: string; destination: string; permanent?: boolean; statusCode?: number }[];
  };

  it('forwards every address to the same page on the current site', () => {
    expect(config.redirects.at(-1)).toEqual({ source: '/(.*)', destination: `${siteUrl()}/$1`, permanent: true });
  });

  it('forwards PowerShell scripts with a 302, which Windows PowerShell 5.1 follows', () => {
    expect(config.redirects[0]).toEqual({
      source: '/(.+\\.ps1)',
      destination: `${siteUrl()}/$1`,
      statusCode: 302,
    });
  });
});

describe('install and build scripts', () => {
  it('run the pinned pnpm against the frozen lockfile', () => {
    const runner = read('scripts/site-pnpm.sh');
    const install = read('scripts/site-install.sh');
    const build = read('scripts/site-build.sh');

    expect(install).toContain('install --frozen-lockfile');
    expect(build).toContain('run build');
    for (const body of [install, build]) {
      // Through site-pnpm.sh, or the machine's own pnpm runs the command, and
      // through an explicit `sh`: the scripts are tracked without the exec bit.
      expect(body).toContain('site-pnpm.sh');
      expect(body).toMatch(/exec\s+sh\s/);
    }

    expect(runner).toContain('packageManager');
    expect(runner).toContain('npx --yes --package "$pin" --');

    const manifest = JSON.parse(read('package.json')) as { packageManager: string };
    const pinned = manifest.packageManager.replace(/^pnpm@/, '').split('+')[0];
    for (const body of [runner, install, build]) {
      // The pin has one home, package.json.
      expect(body).not.toContain(pinned);
      expect(body).not.toMatch(/(^|[;&|]\s*)npm(?:\s|$)/m);
      for (const bypass of ['package-manager-strict', 'COREPACK_ENABLE_STRICT']) {
        expect(body).not.toContain(bypass);
      }
    }
  });
});
