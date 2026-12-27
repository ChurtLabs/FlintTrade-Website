import { docsAndPackages, docsIndex, packageIndex } from './data';
import type { DocEntry, PackageEntry, SearchResult, TestRecommendation } from './types';

const TRADING_TOOL_BLOCKLIST = [
  'place_order',
  'order',
  'trade',
  'positionbook',
  'fund',
  'broker',
  'credential',
  'api_key',
];

export const DOCS_MCP_TOOL_NAMES = [
  'search_docs',
  'get_doc',
  'list_packages',
  'explain_repo_path',
  'recommend_tests',
  'make_contribution_plan',
] as const;

export const DOCS_MCP_PROMPT_NAMES = [
  'plan_contribution',
  'add_terminal_widget',
  'add_python_feature',
  'update_docs_for_change',
] as const;

export function assertDocsMcpSafety(): void {
  const names = [...DOCS_MCP_TOOL_NAMES, ...DOCS_MCP_PROMPT_NAMES].map((name) => name.toLowerCase());
  const unsafe = names.filter((name) => TRADING_TOOL_BLOCKLIST.some((blocked) => name.includes(blocked)));

  if (unsafe.length > 0) {
    throw new Error(`Docs MCP contains trading-oriented names: ${unsafe.join(', ')}`);
  }
}

/**
 * The website is its own repository. Its paths are written with this prefix
 * (for example FlintTrade-Website/src/app/mcp/page.tsx) so they never read as
 * FlintTrade paths.
 */
export const SITE_REPOSITORY = 'FlintTrade-Website';
export const SITE_REPOSITORY_URL = 'https://github.com/ChurtLabs/FlintTrade-Website';

const SITE_TYPECHECK_COMMAND = 'sh scripts/site-pnpm.sh run typecheck';
const SITE_BUILD_COMMAND = 'sh scripts/site-build.sh';

/** The website's own checks, as its CI runs them, from the root of a clone. */
const SITE_CHECK_COMMANDS = [
  'sh scripts/site-install.sh',
  SITE_TYPECHECK_COMMAND,
  'sh scripts/site-pnpm.sh run test',
  SITE_BUILD_COMMAND,
] as const;

function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9./_-]+/g, ' ').trim();
}

function tokens(value: string): string[] {
  return normalise(value).split(/\s+/).filter(Boolean);
}

function entryArea(entry: DocEntry | PackageEntry): string {
  return 'area' in entry ? entry.area : 'Packages';
}

function packageRoot(entry: PackageEntry): string {
  return entry.sourcePath.replace(/\/README\.md$/, '');
}

function findPackageForPath(cleanPath: string): PackageEntry | undefined {
  return packageIndex
    .filter((entry) => cleanPath === packageRoot(entry) || cleanPath.startsWith(`${packageRoot(entry)}/`))
    .sort((a, b) => packageRoot(b).length - packageRoot(a).length)[0];
}

function snippet(content: string, queryTokens: string[]): string[] {
  const matches: string[] = [];
  for (const raw of content.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const lower = normalise(line);
    if (!queryTokens.some((token) => lower.includes(token))) continue;
    matches.push(line.slice(0, 220));
    if (matches.length === 3) break;
  }
  return matches;
}

/**
 * Every document's text, ready to search. Built once when the module loads:
 * the free Cloudflare plan gives a request 10 ms of processor time, and
 * normalising all documents alone takes longer than that.
 */
const searchable = docsAndPackages.map((entry) => ({
  entry,
  area: normalise(entryArea(entry)),
  title: normalise(entry.title),
  description: normalise(entry.description),
  headings: normalise(entry.headings.map((heading) => heading.title).join(' ')),
  source: normalise(entry.sourcePath),
  content: normalise(entry.content),
}));

export function searchDocs(query: string, area?: string): SearchResult[] {
  const queryTokens = tokens(query);
  const areaFilter = area ? normalise(area) : '';

  if (queryTokens.length === 0) return [];

  return searchable
    .filter(({ area: entryAreaText }) => !areaFilter || entryAreaText.includes(areaFilter))
    .map(({ entry, title, description, headings, source, content }) => {
      const score = queryTokens.reduce((total, token) => {
        let next = total;
        if (title.includes(token)) next += 12;
        if (description.includes(token)) next += 7;
        if (headings.includes(token)) next += 5;
        if (source.includes(token)) next += 4;
        if (content.includes(token)) next += 1;
        return next;
      }, 0);

      return { entry, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, 8)
    .map(({ entry, score }) => ({
      slug: entry.slug,
      title: entry.title,
      description: entry.description,
      area: entryArea(entry),
      sourcePath: entry.sourcePath,
      url: entry.url,
      score,
      highlights: snippet(entry.content, queryTokens),
    }));
}

export function getDoc(slug: string): DocEntry | PackageEntry | undefined {
  const normalised = slug.replace(/^\/?docs\//, '').replace(/^\/+/, '').replace(/\/+$/, '') || 'index';
  return docsAndPackages.find((entry) => entry.slug === normalised);
}

export function listPackages(): PackageEntry[] {
  return packageIndex;
}

/** Terminal widgets in the catalogue, as FlintTrade's architecture page states it. */
export function terminalWidgetCount(): number {
  const architecture = docsIndex.docs.find((doc) => doc.sourcePath === 'docs/ARCHITECTURE.md');
  const count = architecture?.content.match(/workspace from (\d+) widgets/)?.[1];
  if (!count) throw new Error('docs/ARCHITECTURE.md no longer states the widget count');
  return Number(count);
}

export function explainRepoPath(repoPath: string): string {
  const cleanPath = repoPath.replace(/^\.?\//, '');

  // packages/apps/site is where the website lived inside FlintTrade before it
  // moved to its own repository; old links and notes still name it, and an
  // older FlintTrade checkout still carries its README.
  if (
    cleanPath === SITE_REPOSITORY ||
    cleanPath.startsWith(`${SITE_REPOSITORY}/`) ||
    cleanPath === 'packages/apps/site' ||
    cleanPath.startsWith('packages/apps/site/')
  ) {
    return [
      `${SITE_REPOSITORY} is the public Next.js + Fumadocs website and docs/contribution MCP app. It lives in its own repository, ${SITE_REPOSITORY_URL}, and builds from a FlintTrade checkout. Run these checks from the root of a ${SITE_REPOSITORY} clone, one command per line:`,
      ...SITE_CHECK_COMMANDS,
    ].join('\n');
  }

  if (cleanPath === 'apps/desk' || cleanPath.startsWith('apps/desk/')) {
    return `${cleanPath} belongs to the native Rust desk, which is in development and not released. It has its own Cargo workspace and lock. Start with apps/desk/README.md, and run cargo test inside apps/desk.`;
  }

  if (/^(crates|xtask)(\/|$)/.test(cleanPath) || cleanPath === 'Cargo.toml' || cleanPath === 'Cargo.lock') {
    return `${cleanPath} belongs to the Rust workspace that FlintTrade is moving to. docs/RUST.md lists each crate and its rules. Check a change with cargo xtask check.`;
  }

  const pkg = findPackageForPath(cleanPath);
  if (pkg) {
    return `${cleanPath} belongs to the ${pkg.title} package. ${pkg.description} Source overview: ${pkg.sourcePath}.`;
  }

  if (cleanPath.startsWith('docs/')) {
    return 'docs/ is the canonical documentation source for the public site, llms files, and docs MCP index. Update it alongside behaviour changes.';
  }

  if (cleanPath.startsWith('.github/')) {
    return '.github/ contains public repository governance, issue templates, PR templates, and workflow definitions.';
  }

  if (cleanPath === 'Makefile' || cleanPath.startsWith('infra/') || cleanPath.startsWith('scripts/')) {
    return `${cleanPath} is operational repo infrastructure. Prefer existing python scripts/ft.py targets and repository scripts over one-off commands.`;
  }

  return `${cleanPath} is not in a known FlintTrade package boundary. Start with docs/DEVELOPER_GUIDE.md and README.md for orientation.`;
}

export function recommendTests(changedPaths: string[]): TestRecommendation {
  const paths = changedPaths.map((value) => value.replace(/^\.?\//, ''));
  const commands = new Set<string>();
  const reasons = new Set<string>();

  for (const changedPath of paths) {
    if (changedPath.startsWith(`${SITE_REPOSITORY}/`) || changedPath.startsWith('packages/apps/site/')) {
      reasons.add(`Public website, generated docs, or docs MCP changed; run its checks in a ${SITE_REPOSITORY} clone.`);
      for (const command of SITE_CHECK_COMMANDS) commands.add(command);
    } else if (changedPath.startsWith('packages/apps/terminal/')) {
      reasons.add('React terminal code or tests changed.');
      commands.add('pnpm --filter @flinttrade/terminal typecheck');
      commands.add('pnpm --filter @flinttrade/terminal exec vitest run');
      commands.add('pnpm --filter @flinttrade/terminal build');
    } else if (changedPath.startsWith('packages/apps/desktop/')) {
      reasons.add('Electron desktop shell code or tests changed.');
      commands.add('pnpm --filter @flinttrade/desktop typecheck');
      commands.add('pnpm --filter @flinttrade/desktop test');
    } else if (changedPath.startsWith('packages/core/design-system/')) {
      reasons.add('Shared design-system package changed.');
      commands.add('pnpm --filter @flinttrade/terminal typecheck');
      reasons.add(`The website reads the design system too; check it from a ${SITE_REPOSITORY} clone with .flinttrade linked to this checkout.`);
      commands.add(SITE_TYPECHECK_COMMAND);
    } else if (changedPath.startsWith('apps/desk/')) {
      reasons.add('Native desk changed; run its checks inside apps/desk, which has its own Cargo workspace.');
      commands.add('cargo test --locked');
      commands.add('cargo clippy --locked --all-targets -- -D warnings');
    } else if (/^(crates|xtask)\//.test(changedPath)) {
      reasons.add('Rust workspace changed.');
      commands.add('cargo xtask check');
    } else if (changedPath.startsWith('packages/core/ticks/')) {
      reasons.add('The Python package around the Rust tick engine changed; rebuild it, then test both sides.');
      commands.add('uv sync');
      commands.add('cargo test -p flinttrade-backtest');
      commands.add('python scripts/ft.py test-fast packages/core/ticks/tests/ -v');
    } else if (changedPath.startsWith('packages/core/native/')) {
      reasons.add('The Python package around the Rust core changed; rebuild it, then test both sides.');
      commands.add('uv sync');
      commands.add('cargo test -p flinttrade-core');
      commands.add('python scripts/ft.py test-fast packages/core/native/tests/ -v');
    } else if (changedPath.startsWith('packages/')) {
      const changedPackage = findPackageForPath(changedPath);
      const packagePath = changedPackage ? packageRoot(changedPackage) : changedPath.split('/').slice(0, 3).join('/');
      reasons.add(`Python package ${packagePath.replace(/^packages\//, '')} changed.`);
      commands.add(`python scripts/ft.py test-fast ${packagePath}/tests/ -v`);
      commands.add('python scripts/ft.py lint');
    } else if (changedPath.startsWith('docs/') || changedPath.endsWith('.md')) {
      reasons.add(`Documentation changed and should be reflected in the public site; build it from a ${SITE_REPOSITORY} clone with .flinttrade linked to this checkout.`);
      commands.add(SITE_BUILD_COMMAND);
    } else if (changedPath.startsWith('.github/')) {
      reasons.add('GitHub workflow or repository template changed.');
      commands.add('git diff --check');
    }
  }

  if (commands.size === 0) {
    reasons.add('General repository change.');
    commands.add('python scripts/ft.py check --full');
  }

  return {
    reason: [...reasons].join(' '),
    commands: [...commands],
  };
}

export function makeContributionPlan(goal: string): string {
  const results = searchDocs(goal);
  const recommended = recommendTests(results.map((result) => result.sourcePath));
  const docs = results.slice(0, 4).map((result) => `- ${result.title}: ${result.sourcePath}`).join('\n');
  const tests = recommended.commands.map((command) => `- ${command}`).join('\n');

  return [
    `Goal: ${goal}`,
    '',
    '1. Read the closest docs and package notes:',
    docs || '- docs/DEVELOPER_GUIDE.md',
    '',
    '2. Make the smallest code or documentation change that satisfies the goal.',
    '3. Update docs in the same change when public behaviour, setup, API, or contribution flow changes.',
    '4. Run focused checks before broad checks:',
    tests,
    '',
    '5. Open a conventional-commit PR with screenshots for UI changes and a short test list.',
  ].join('\n');
}
