/** The facts about FlintTrade that the pages repeat. */
import packageJson from '../../package.json';

export const WORDMARK = 'FlintTrade';
export const SLOGAN = ['Learn', 'Trade', 'Automate', 'Analyse', 'Evolve'] as const;
export const TAGLINE = 'Open source trading software for India that runs on your own computer.';

export const REPO_URL = 'https://github.com/churtlabs/FlintTrade';
export const RELEASES_URL = `${REPO_URL}/releases`;
export const SITE_REPO_URL = packageJson.repository;

/** The site's public address. package.json holds it, where the build and CI read it too. */
export const SITE_ORIGIN = packageJson.homepage;
export const MCP_URL = `${SITE_ORIGIN}/api/mcp`;
