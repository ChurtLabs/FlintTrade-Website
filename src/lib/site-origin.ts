/**
 * The site's public address, for metadata and copy-paste snippets (MCP URL,
 * install commands).
 *
 * It has one home: `[project] site_url` in FlintTrade's flint.toml, which
 * scripts/apply-site-url.py there changes everywhere at once. The content
 * generator copies it into src/generated/site.json. FLINTTRADE_SITE_URL
 * overrides it for one build, to try a new address before it is switched.
 */
import site from '@/generated/site.json';

export const SITE_ORIGIN: string = site.origin;

export function hostedMcpUrl(origin: string = SITE_ORIGIN): string {
  return `${origin.replace(/\/$/, '')}/api/mcp`;
}
