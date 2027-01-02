import { RELEASES_URL } from './site';

/** What GitHub's releases API sends, the parts read here. */
export interface GitHubRelease {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  assets?: { name?: string; size?: number; browser_download_url?: string }[];
}

export interface Installer {
  system: string;
  name: string;
  size: number;
  url: string;
}

export interface DesktopRelease {
  tag: string;
  installers: Installer[];
  checksums: string;
}

/** The names FlintTrade's Desk Installers workflow gives its files. */
const INSTALLERS = [
  ['Windows 10 and 11', 'win-x64-setup.exe'],
  ['macOS, Apple Silicon', 'mac-arm64.dmg'],
  ['macOS, Intel', 'mac-x64.dmg'],
  ['Debian and Ubuntu', 'linux-x64.deb'],
  ['Other Linux', 'linux-x64.AppImage'],
] as const;

const VERSION_TAG = /^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** The newest release that has every installer and its checksums, or null. */
export function newestDesktopRelease(releases: readonly GitHubRelease[]): DesktopRelease | null {
  const complete = releases
    .map((release) => ({ at: release.published_at ?? '', found: readRelease(release) }))
    .filter(({ found }) => found !== null)
    .sort((a, b) => b.at.localeCompare(a.at));
  return complete[0]?.found ?? null;
}

function readRelease({ tag_name: tag = '', draft, assets = [] }: GitHubRelease): DesktopRelease | null {
  if (draft || !VERSION_TAG.test(tag)) return null;
  // Only a file of this very release, at FlintTrade's own address.
  const file = (name: string) =>
    assets.find((asset) => asset.name === name && asset.browser_download_url === `${RELEASES_URL}/download/${tag}/${name}`);

  const installers: Installer[] = [];
  for (const [system, ending] of INSTALLERS) {
    const name = `FlintTrade-Desk-${tag.slice(1)}-${ending}`;
    const asset = file(name);
    if (!asset) return null;
    installers.push({ system, name, size: asset.size ?? 0, url: asset.browser_download_url! });
  }
  const checksums = file('SHA256SUMS.txt')?.browser_download_url;
  return checksums ? { tag, installers, checksums } : null;
}

/**
 * Ask GitHub while the site is built. Null when it did not answer: the page
 * then says so. On CI that stops the build, because the site already online is
 * better than one that cannot tell.
 */
export async function fetchReleases(): Promise<GitHubRelease[] | null> {
  const token = process.env.GITHUB_TOKEN;
  try {
    const response = await fetch(`https://api.github.com/repos/${RELEASES_URL.split('/').slice(3, 5).join('/')}/releases?per_page=20`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'flinttrade-website',
        // Lifts the limit that shared CI addresses run into.
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: 'force-cache',
    });
    if (response.ok) return (await response.json()) as GitHubRelease[];
  } catch {
    // Falls through to the same answer as a refusal.
  }
  if (process.env.CI) throw new Error('GitHub did not answer the release lookup; run the build again');
  return null;
}

export function megabytes(bytes: number): string {
  return `${Math.round(bytes / 1024 / 1024)} MB`;
}
