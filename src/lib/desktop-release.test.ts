import { describe, expect, it } from 'vitest';

import { newestDesktopRelease, type GitHubRelease } from './desktop-release';

const ENDINGS = ['win-x64-setup.exe', 'mac-arm64.dmg', 'mac-x64.dmg', 'linux-x64.deb', 'linux-x64.AppImage'];

function release(version: string, published_at: string): GitHubRelease & { assets: { name: string; size: number; browser_download_url: string }[] } {
  const names = [...ENDINGS.map((ending) => `FlintTrade-Desk-${version}-${ending}`), 'SHA256SUMS.txt'];
  return {
    tag_name: `v${version}`,
    published_at,
    assets: names.map((name) => ({
      name,
      size: 1,
      browser_download_url: `https://github.com/churtlabs/FlintTrade/releases/download/v${version}/${name}`,
    })),
  };
}

describe('the release offered on /download', () => {
  it('is the newest complete one', () => {
    const found = newestDesktopRelease([release('0.1.0', '2027-02-01'), release('0.2.0-beta.1', '2027-03-01')]);
    expect(found?.tag).toBe('v0.2.0-beta.1');
    expect(found?.installers.map(({ name }) => name)).toEqual(ENDINGS.map((ending) => `FlintTrade-Desk-0.2.0-beta.1-${ending}`));
  });

  it('is never a draft, or one with a file missing', () => {
    expect(newestDesktopRelease([{ ...release('0.1.0', ''), draft: true }])).toBeNull();
    for (let missing = 0; missing <= ENDINGS.length; missing += 1) {
      const short = release('0.1.0', '');
      short.assets.splice(missing, 1);
      expect(newestDesktopRelease([short])).toBeNull();
    }
  });

  it('never links to another address or another release', () => {
    for (const url of [
      'https://github.com/someone/FlintTrade/releases/download/v0.1.0/FlintTrade-Desk-0.1.0-mac-x64.dmg',
      'https://github.com/churtlabs/FlintTrade/releases/download/v0.0.9/FlintTrade-Desk-0.1.0-mac-x64.dmg',
    ]) {
      const changed = release('0.1.0', '');
      changed.assets[2]!.browser_download_url = url;
      expect(newestDesktopRelease([changed])).toBeNull();
    }
  });
});
