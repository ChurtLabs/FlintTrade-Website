import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Carried over from FlintTrade's tests/test_restructure_goals.py when the site
// moved out of that repository.

/** Vercel rejects a buildCommand or installCommand longer than this, with no build log. */
const VERCEL_COMMAND_MAX_CHARS = 256;

const siteRoot = process.cwd();

function read(relativePath: string): string {
  return readFileSync(resolve(siteRoot, relativePath), 'utf8');
}

describe('Vercel configuration', () => {
  it('runs the pinned pnpm against the frozen lockfile through short delegating commands', () => {
    const config = JSON.parse(read('vercel.json')) as { installCommand?: string; buildCommand?: string };
    const installCommand = config.installCommand ?? '';
    const buildCommand = config.buildCommand ?? '';

    for (const command of [installCommand, buildCommand]) {
      expect(command.length).toBeLessThanOrEqual(VERCEL_COMMAND_MAX_CHARS);
    }
    expect(installCommand).toContain('vercel-install.sh');
    expect(buildCommand).toContain('vercel-build.sh');

    const runner = read('scripts/vercel-pnpm.sh');
    const install = read('scripts/vercel-install.sh');
    const build = read('scripts/vercel-build.sh');

    expect(install).toContain('install --frozen-lockfile');
    expect(build).toContain('run build');
    for (const body of [install, build]) {
      // Through vercel-pnpm.sh, or Vercel's own pnpm runs the command, and
      // through an explicit `sh`: the scripts are tracked without the exec bit.
      expect(body).toContain('vercel-pnpm.sh');
      expect(body).toMatch(/exec\s+sh\s/);
    }

    expect(runner).toContain('packageManager');
    expect(runner).toContain('npx --yes --package "$pin" --');

    const manifest = JSON.parse(read('package.json')) as { packageManager: string };
    const pinned = manifest.packageManager.replace(/^pnpm@/, '').split('+')[0];
    for (const body of [installCommand, buildCommand, runner, install, build]) {
      // The pin has one home, package.json.
      expect(body).not.toContain(pinned);
      expect(body).not.toMatch(/(^|[;&|]\s*)npm(?:\s|$)/m);
      for (const bypass of ['package-manager-strict', 'COREPACK_ENABLE_STRICT']) {
        expect(body).not.toContain(bypass);
      }
    }
  });
});
