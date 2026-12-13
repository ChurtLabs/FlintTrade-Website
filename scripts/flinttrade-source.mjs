/**
 * Where the site finds the FlintTrade source it is built from.
 *
 * The site lives in its own repository. Its docs, brand copy, repository
 * identity and terminal demo come from a checkout of ChurtLabs/FlintTrade that
 * scripts/fetch-flinttrade.sh places at .flinttrade/ (FLINTTRADE_REF picks the
 * ref). FLINTTRADE_REPO_ROOT points everything at another checkout instead.
 *
 * The content generator, the demo build and the tests all import this module,
 * so the location is decided in one place.
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath rather than URL.pathname, which yields "/C:/…" on Windows.
export const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const flinttradeRoot = process.env.FLINTTRADE_REPO_ROOT
  ? path.resolve(process.env.FLINTTRADE_REPO_ROOT)
  : path.join(siteRoot, '.flinttrade');

const COMMIT_PATTERN = /^[0-9a-f]{40}$/;

/**
 * The full commit SHA checked out at `root`, or null when it is not a git
 * checkout. Links into FlintTrade and the install-script redirects are pinned
 * to this commit, so the site never points at a newer tree than it was built
 * from.
 */
export function flinttradeCommit(root = flinttradeRoot) {
  try {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return COMMIT_PATTERN.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

/**
 * The ref that generated links into FlintTrade point at: an explicit
 * FLINTTRADE_SITE_SOURCE_SHA, else the checkout's commit, else FLINTTRADE_REF,
 * else main. VERCEL_GIT_COMMIT_SHA is deliberately not used: it names a commit
 * in the site's own repository, not in FlintTrade.
 */
export function flinttradeLinkRef(root = flinttradeRoot, environment = process.env) {
  return (
    environment.FLINTTRADE_SITE_SOURCE_SHA ||
    flinttradeCommit(root) ||
    environment.FLINTTRADE_REF ||
    'main'
  );
}
