import { Download } from 'lucide-react';
import Link from 'next/link';

import { CodePanel } from '@/components/code-panel';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { fetchReleases, megabytes, newestDesktopRelease, type DesktopRelease } from '@/lib/desktop-release';
import { RELEASES_URL, REPO_URL } from '@/lib/site';

export const metadata = {
  title: 'Download',
  description: 'Download FlintTrade for Windows, macOS and Linux, or build it from source.',
};

const CHECKS = `# Linux
sha256sum --check --ignore-missing SHA256SUMS.txt
# macOS
shasum -a 256 --check --ignore-missing SHA256SUMS.txt
# Windows PowerShell: compare the result with the file's line in SHA256SUMS.txt
Get-FileHash .\\FlintTrade-Desk-*-setup.exe -Algorithm SHA256`;

const SOURCE = `git clone ${REPO_URL}.git
cd FlintTrade/apps/desk
cargo run --release`;

function Installers({ release }: { release: DesktopRelease }) {
  return (
    <section>
      <h2>FlintTrade {release.tag.slice(1)}</h2>
      <div className="feature-grid">
        {release.installers.map(({ system, name, size, url }) => (
          <article className="feature-card" key={name}>
            <h3>{system}</h3>
            <p>{megabytes(size)}</p>
            <a className="button primary" href={url}>
              Download <Download aria-hidden="true" size={17} />
            </a>
          </article>
        ))}
      </div>
      <h2>Check the file first</h2>
      <p>
        The installers are not signed, so Windows and macOS warn you once. The checksum tells you the file is the one
        we built. Save <a href={release.checksums}>SHA256SUMS.txt</a> beside the installer and run:
      </p>
      <CodePanel title="Terminal" code={CHECKS} />
    </section>
  );
}

export default async function DownloadPage() {
  const releases = await fetchReleases();
  const release = newestDesktopRelease(releases ?? []);

  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="subpage">
        <h1>Get FlintTrade.</h1>
        <p>
          Practice with pretend money works, and Live trading is locked for everyone. See{' '}
          <Link href="/docs/guide">what works today</Link> and the{' '}
          <Link href="/docs/guide/problems">known problems</Link> first.
        </p>

        {release ? (
          <Installers release={release} />
        ) : (
          <section>
            <h2>{releases ? 'No release yet' : 'We couldn’t check for a release'}</h2>
            <p>
              {releases
                ? 'There will be installers for Windows, macOS and Linux. Until the first release, you can build FlintTrade yourself.'
                : 'GitHub did not answer when this page was made.'}{' '}
              <a href={RELEASES_URL}>Releases on GitHub</a>
            </p>
          </section>
        )}

        <section>
          <h2>Build it from source</h2>
          <p>
            This is for people used to developer tools. Install <a href="https://git-scm.com">Git</a> and{' '}
            <a href="https://rustup.rs">Rust</a> first. The first build fetches the right Rust version by itself and
            takes a long time.
          </p>
          <CodePanel title="Terminal" code={SOURCE}>
            Linux also needs a few window libraries.{' '}
            <a href={`${REPO_URL}/blob/main/apps/desk/README.md`}>The desk&rsquo;s page</a> lists them.
          </CodePanel>
        </section>

        <p className="hero-disclaimer">
          FlintTrade gives no advice, and trading can lose you real money. Read the{' '}
          <Link href="/docs/disclaimer">disclaimer</Link>.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
