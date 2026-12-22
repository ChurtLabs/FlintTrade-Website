import { GITHUB_RELEASES_URL, type GitHubRelease } from './desktop-release';

/**
 * FlintTrade's GitHub releases at build time, or null when GitHub could not be
 * asked. A GITHUB_TOKEN in the build environment lifts the anonymous limit that
 * shared CI addresses run into. It is only ever sent to GitHub.
 */
export async function fetchGitHubReleases(caller: string): Promise<GitHubRelease[] | null> {
  const token = process.env.GITHUB_TOKEN;
  try {
    const response = await fetch(GITHUB_RELEASES_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `flinttrade-website/${caller}`,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: 'force-cache',
    });
    if (!response.ok) return null;
    return (await response.json()) as GitHubRelease[];
  } catch {
    return null;
  }
}
