/**
 * Read the site's public address: FLINTTRADE_SITE_URL when set, else
 * `[project] site_url` in FlintTrade's flint.toml.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { flinttradeRoot } from './flinttrade-source.mjs';

/** A bare https origin, so a typo cannot leak into the printed commands. */
export function parseSiteUrl(raw, label = 'site URL') {
  let url;
  try {
    url = new URL(String(raw).trim());
  } catch {
    throw new Error(`${label} is not a URL: ${raw}`);
  }
  const bare = url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password;
  if (url.protocol !== 'https:' || !bare) {
    throw new Error(`${label} must be a bare https origin such as https://example.dev, got ${raw}`);
  }
  return url.origin;
}

export function siteUrlFromFlintToml(text) {
  let table = '';
  for (const line of text.split(/\r?\n/)) {
    const header = line.match(/^\s*\[([^\]]+)\]/);
    if (header) table = header[1].trim();
    const value = table === 'project' ? line.match(/^\s*site_url\s*=\s*"([^"]*)"/) : null;
    if (value) return parseSiteUrl(value[1], 'flint.toml [project] site_url');
  }
  throw new Error('flint.toml has no [project] site_url');
}

export function siteUrl(root = flinttradeRoot, environment = process.env) {
  const override = environment.FLINTTRADE_SITE_URL?.trim();
  if (override) return parseSiteUrl(override, 'FLINTTRADE_SITE_URL');
  return siteUrlFromFlintToml(readFileSync(path.join(root, 'flint.toml'), 'utf8'));
}
