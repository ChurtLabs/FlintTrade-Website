/** Where the FlintTrade checkout is that the site is built from. */

import { execFileSync } from 'node:child_process';
import path from 'node:path';

export const siteRoot = path.resolve(import.meta.dirname, '..');
export const flinttradeRoot = path.join(siteRoot, '.flinttrade');

/** The checkout's commit. Links into FlintTrade point at it, so they match the text around them. */
export function flinttradeCommit() {
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: flinttradeRoot, encoding: 'utf8' }).trim();
}
