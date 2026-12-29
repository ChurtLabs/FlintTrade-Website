import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  DOCS_MCP_TOOL_NAMES,
  assertDocsMcpSafety,
  explainRepoPath,
  recommendTests,
  searchDocs,
} from './capabilities';
import { docsIndex } from './data';
import guide from '@/generated/guide.json';
import { APP_VERSION, APP_VERSION_TAG } from '../version';

describe('docs index generation', () => {
  it('contains root docs, package READMEs, setup docs, and release docs', () => {
    expect(docsIndex.docs.some((doc) => doc.sourcePath === 'docs/README.md')).toBe(true);
    expect(docsIndex.docs.some((doc) => doc.sourcePath === 'DISCLAIMER.md')).toBe(true);
    expect(docsIndex.docs.some((doc) => doc.sourcePath === 'docs/DESKTOP.md')).toBe(true);
    expect(docsIndex.docs.some((doc) => doc.sourcePath.startsWith('docs/setup/'))).toBe(true);
    expect(docsIndex.docs.some((doc) => doc.sourcePath.startsWith('docs/releases/'))).toBe(true);
    expect(docsIndex.packages.some((pkg) => pkg.sourcePath === 'packages/apps/terminal/README.md')).toBe(true);
  });

  it('includes the central app version in generated docs metadata', () => {
    expect(docsIndex.version).toBe(APP_VERSION);
    expect(docsIndex.versionTag).toBe(APP_VERSION_TAG);
  });

  it('publishes the chart ownership boundary through generated architecture docs', () => {
    const architectureDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/ARCHITECTURE.md');

    expect(architectureDoc?.content).toContain('Chart ownership boundary');
    expect(architectureDoc?.content).toContain('src/lib/lightweightChartRuntime.ts');
    expect(architectureDoc?.content).toContain('Plotly');
    expect(architectureDoc?.content).toContain('createFlintPlotlyTheme');
    expect(architectureDoc?.content).toContain('createFlintChartDrawingRenderPlan');
    expect(architectureDoc?.content).toContain('createFlintChartDrawingRenderPlanDiff');
    expect(architectureDoc?.content).toContain('createFlintChartIndicatorSeriesRenderPlanDiff');
    expect(architectureDoc?.content).toContain('createFlintChartOIProfileBarData');
    expect(architectureDoc?.content).toContain('runtime adapter');
  });

  it('publishes the current terminal widget catalogue count', () => {
    const architectureDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/ARCHITECTURE.md');
    const userGuideDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/USER_GUIDE.md');

    expect(architectureDoc?.content).toContain('71 widgets');
    expect(architectureDoc?.content).toContain('18 trading + 31 analysis + 22 utility');
    expect(userGuideDoc?.content).toContain('The widgets (71)');
    expect(`${architectureDoc?.content ?? ''}\n${userGuideDoc?.content ?? ''}`).not.toContain(`69 ${'widgets'}`);
    expect(`${architectureDoc?.content ?? ''}\n${userGuideDoc?.content ?? ''}`).not.toContain(`29 ${'analysis'}`);
  });

  it('publishes the current INDstocks reset semantics through generated broker docs', () => {
    const userGuideDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/USER_GUIDE.md');
    const compatibilityDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/COMPATIBILITY.md');
    const brokerDocs = `${userGuideDoc?.content ?? ''}\n${compatibilityDoc?.content ?? ''}`;
    const staleIndstocksPhrase = 'INDmoney uses a dashboard-generated ' + '24-hour token';

    expect(userGuideDoc?.content).toContain('daily 06:00 IST dashboard cycle');
    expect(compatibilityDoc?.content).toContain('daily 06:00 IST dashboard cycle');
    expect(brokerDocs).not.toContain(staleIndstocksPhrase);
  });

  it('reads homepage status and brokers from the user guide, and hard-codes no counts', () => {
    const pageSource = readFileSync(resolve(process.cwd(), 'src/app/page.tsx'), 'utf8');

    expect(pageSource).not.toMatch(/<strong>\d+<\/strong>/);
    expect(guide.status.rows.length).toBeGreaterThan(3);
    for (const [broker] of guide.brokers.rows) {
      const slug = broker.href?.replace('/docs/', '');
      expect(docsIndex.docs.some((doc) => doc.slug === slug), broker.text).toBe(true);
    }
    for (const lesson of guide.lessons) {
      expect(lesson.minutes, lesson.title).toBeGreaterThan(0);
      expect(docsIndex.docs.some((doc) => doc.url === lesson.url), lesson.title).toBe(true);
    }
    expect(pageSource).not.toContain('A broker session cannot be started from the terminal today');
    expect(pageSource).toContain('{BRAND_VALUE_LINE}');
    expect(pageSource).not.toContain('Task 9D');
    expect(pageSource).not.toContain('verified native brokers');
  });

  it('keeps the web-app install path and desktop guide reachable from the website', () => {
    const pageSource = readFileSync(resolve(process.cwd(), 'src/app/page.tsx'), 'utf8');
    const headerSource = readFileSync(resolve(process.cwd(), 'src/components/site-header.tsx'), 'utf8');
    const footerSource = readFileSync(resolve(process.cwd(), 'src/components/site-footer.tsx'), 'utf8');
    const downloadSource = readFileSync(resolve(process.cwd(), 'src/app/download/page.tsx'), 'utf8');
    const webInstallSource = readFileSync(resolve(process.cwd(), 'src/lib/web-install-commands.ts'), 'utf8');
    const desktopDoc = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/DESKTOP.md');

    // The download surface distinguishes the source-built web app from the
    // Electron shell and carries Electron commands only for a complete release.
    expect(headerSource).toContain("href: '/download'");
    expect(pageSource).toContain('href="/download"');
    expect(pageSource).toContain('Run it from source');
    expect(pageSource).toContain('sourceInstallCommands');
    expect(downloadSource).toContain('WEB_INSTALL_COMMANDS');
    expect(downloadSource).toContain('webInstallCommands');
    expect(downloadSource).toContain('desktopInstallCommands');
    expect(webInstallSource).toContain('web-install.sh');
    expect(webInstallSource).toContain('web-install.ps1');
    expect(webInstallSource).toContain('install.sh | bash');
    expect(webInstallSource).toContain('install.ps1 | iex');
    expect(pageSource).not.toContain('Download desktop app');
    // The desktop guide stays reachable from the homepage, footer, and docs.
    expect(pageSource).toContain('href="/docs/desktop"');
    expect(footerSource).toContain('href="/docs/desktop"');
    expect(desktopDoc?.content).toContain('exactly four shell installers plus one checksum');
    expect(desktopDoc?.content).toContain('source-built web-app install from Electron-shell installers');
    expect(desktopDoc?.content).toContain('withholds Electron commands and download buttons unless one release');
    expect(desktopDoc?.content).toContain('inspectable source checkout on first launch');
    expect(desktopDoc?.content).not.toContain('desktop release manifest');
  });

  it('hero leads with the source build, one explore-demo secondary, and no desktop-download CTA', () => {
    const pageSource = readFileSync(resolve(process.cwd(), 'src/app/page.tsx'), 'utf8');
    // Extract only the hero-actions block for href/target/MCP assertions
    const heroMatch = pageSource.match(/<div className="hero-actions">[\s\S]*?<\/div>/);
    const heroActions = heroMatch ? heroMatch[0] : pageSource;
    // exactly one primary on the FULL page (global hierarchy guard)
    const primaryMatches = pageSource.match(/className="button primary"/g) || [];
    expect(primaryMatches.length).toBe(1);
    expect(heroActions).toContain('href="/download"');
    expect(heroActions).toContain('Run it from source');
    expect(heroActions).toContain('href="/demo-app/welcome"');
    expect(heroActions).toContain('target="_blank"');
    expect(heroActions).toContain('Demo (example data)');
    expect((heroActions.match(/href="\/download"/g) || []).length).toBe(1);
    expect(heroActions).not.toContain('Download desktop app');
    expect(heroActions).not.toContain('Run the web app');
    expect(heroActions).not.toContain('Check installer status');
    // no retired operating-mode strings in rendered copy (whole page OK)
    expect(pageSource).not.toMatch(/sandbox testing|Sandbox Demo|Demo Mode|paper trading|paper order|demo data/i);
    // MCP absent from hero-actions only
    expect(heroActions).not.toContain('Use the docs MCP');
    expect(heroActions).not.toContain('/mcp');
  });
});

describe('MCP capabilities', () => {
  it('searches contributor and terminal documentation', () => {
    const results = searchDocs('add terminal widget');
    const haystack = results.map((result) => `${result.title} ${result.sourcePath}`).join(' ');

    expect(haystack).toContain('terminal');
    expect(results.length).toBeGreaterThan(0);
  });

  it('recommends terminal checks for terminal source changes', () => {
    const recommendation = recommendTests(['packages/apps/terminal/src/foo.tsx']);

    expect(recommendation.commands).toEqual([
      'pnpm --filter @flinttrade/terminal typecheck',
      'pnpm --filter @flinttrade/terminal exec vitest run',
      'pnpm --filter @flinttrade/terminal build',
    ]);
  });

  it('recommends Electron checks instead of a nonexistent Python suite for desktop changes', () => {
    const recommendation = recommendTests(['packages/apps/desktop/electron/source-updater.ts']);

    expect(recommendation.commands).toEqual([
      'pnpm --filter @flinttrade/desktop typecheck',
      'pnpm --filter @flinttrade/desktop test',
    ]);
    expect(recommendation.reason).toContain('Electron desktop shell');
  });

  it('recommends Rust checks for the workspace, the native desk and the Python bindings', () => {
    expect(recommendTests(['crates/core/src/lib.rs']).commands).toEqual(['cargo xtask check']);
    expect(recommendTests(['apps/desk/desk/src/main.rs']).commands).toEqual([
      'cargo test --locked',
      'cargo clippy --locked --all-targets -- -D warnings',
    ]);
    const ticks = recommendTests(['packages/core/ticks/pyproject.toml']).commands;
    expect(ticks).toContain('cargo test -p flinttrade-backtest');
    expect(ticks.join(' ')).not.toContain('--manifest-path');
    expect(recommendTests(['packages/core/native/pyproject.toml']).commands).toContain('cargo test -p flinttrade-core');
    expect(explainRepoPath('apps/desk/README.md')).toContain('not released');
    expect(explainRepoPath('crates/core/src/lib.rs')).toContain('docs/RUST.md');
  });

  it('recommends nested package checks for Python source changes', () => {
    const recommendation = recommendTests(['packages/services/journal/src/entries.py']);

    expect(recommendation.commands).toEqual([
      'python scripts/ft.py test-fast packages/services/journal/tests/ -v',
      'python scripts/ft.py lint',
    ]);
    expect(recommendation.reason).toContain('services/journal');
  });

  it('sends website paths to the FlintTrade-Website repository and its own checks', () => {
    const recommendation = recommendTests(['FlintTrade-Website/src/app/mcp/page.tsx']);

    expect(recommendation.commands).toEqual([
      'sh scripts/site-install.sh',
      'sh scripts/site-pnpm.sh run typecheck',
      'sh scripts/site-pnpm.sh run test',
      'sh scripts/site-build.sh',
    ]);
    expect(recommendation.reason).toContain('FlintTrade-Website');
    expect(recommendation.commands.join(' ')).not.toContain('@flinttrade/site');

    for (const repoPath of ['FlintTrade-Website/src/app/page.tsx', 'packages/apps/site/src/app/page.tsx']) {
      const explanation = explainRepoPath(repoPath);
      expect(explanation).toContain('https://github.com/churtlabs/FlintTrade-Website');
      expect(explanation).not.toContain('@flinttrade/site');
    }
  });

  it('explains nested package paths from the generated package index', () => {
    expect(explainRepoPath('packages/apps/terminal/src/routes/HomeRoute.tsx')).toContain('Terminal');
  });

  it('does not expose trading or broker tools from the docs MCP', () => {
    assertDocsMcpSafety();
    const names = DOCS_MCP_TOOL_NAMES.join(' ');

    expect(names).not.toMatch(/place_order|trade|broker|fund|credential/i);
  });
});
