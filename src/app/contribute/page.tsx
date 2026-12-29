import { ArrowRight, CheckCircle2, GitPullRequest, TestTube2 } from 'lucide-react';
import { REPO_URL } from '@flinttrade/design-system/repository';
import Link from 'next/link';

import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const steps = [
  {
    icon: CheckCircle2,
    title: 'Start from the canonical docs',
    copy: 'Read the Developer Guide, Architecture, API reference, and affected package README before editing.',
  },
  {
    icon: TestTube2,
    title: 'Run focused checks first',
    copy: 'Use the crate, package or terminal tests closest to the change before broader checks, and build the website from its own repository for docs changes.',
  },
  {
    icon: GitPullRequest,
    title: 'Open a small PR',
    copy: 'Use Conventional Commits, list tests run, update docs when behaviour changes, and include screenshots for UI work.',
  },
];

export const metadata = {
  title: 'Contribute',
  description: 'Contributor onboarding for the FlintTrade monorepo.',
};

export default function ContributePage() {
  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="subpage">
        <h1>How to contribute.</h1>
        <p>
          FlintTrade is moving from Python services and a React terminal to one native Rust app.
          New features go into the Rust crates and the native desk. The Python, React and Electron
          code takes fixes until its Rust replacement lands. The public docs and MCP tools name
          the package, tests, and context for a change.
        </p>

        <p>
          You don&rsquo;t have to write code. If you trade, read a <Link href="/docs/learn">lesson</Link> or your{' '}
          <Link href="/docs/guide/brokers">broker&rsquo;s guide</Link> and{' '}
          <a href={`${REPO_URL}/issues`}>tell us what is wrong</a>. Reports are public, so leave out keys, account
          numbers and order numbers. Send a security problem{' '}
          <a href={`${REPO_URL}/security/policy`}>in private</a> instead.
        </p>

        <div className="feature-grid">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article className="feature-card" key={step.title}>
                <Icon aria-hidden="true" />
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </article>
            );
          })}
        </div>

        <div className="stack">
          <div className="code-panel">
            <header>
              <span>Useful first commands</span>
              <span>repo root</span>
            </header>
            <pre>{`python scripts/ft.py setup
python scripts/ft.py test
python scripts/ft.py lint`}</pre>
            <p className="code-panel-note">
              The cross-platform runner needs no make and no bash, so these lines behave identically
              in Windows PowerShell, bash and zsh. On POSIX,{' '}
              <span className="font-mono">make setup</span>, <span className="font-mono">make test</span>{' '}
              and <span className="font-mono">make lint</span> are the aliases;{' '}
              <span className="font-mono">make test-fast</span> stops at the first failure.
            </p>
          </div>
          <div className="code-panel">
            <header>
              <span>Rust workspace</span>
              <span>repo root</span>
            </header>
            <pre>{`cargo xtask check
cargo test -p flinttrade-core`}</pre>
            <p className="code-panel-note">
              The first runs formatting, lints, tests, the WebAssembly build and the dependency policy, as
              CI does. The native desk has its own workspace: run{' '}
              <span className="font-mono">cargo test</span> inside{' '}
              <span className="font-mono">apps/desk</span>.
            </p>
          </div>
          <div className="code-panel">
            <header>
              <span>Package checks</span>
              <span>one command per line</span>
            </header>
            <pre>{`cd packages/apps/terminal
npm run typecheck`}</pre>
            <p className="code-panel-note">
              Windows PowerShell has no <span className="font-mono">{'&&'}</span> chaining, so the
              directory change and the command it feeds are listed separately rather than joined.
            </p>
          </div>
          <div className="code-panel">
            <header>
              <span>Website checks</span>
              <span>FlintTrade-Website</span>
            </header>
            <pre>{`git clone https://github.com/churtlabs/FlintTrade-Website.git
cd FlintTrade-Website
sh scripts/site-install.sh
sh scripts/site-build.sh`}</pre>
            <p className="code-panel-note">
              This site lives in its own repository and builds from a FlintTrade checkout. To see a
              docs change before it merges, make <span className="font-mono">.flinttrade</span> a
              symbolic link to your FlintTrade clone first. The scripts need a POSIX shell; on
              Windows, run them from Git Bash or WSL.
            </p>
          </div>
        </div>

        <div className="hero-actions">
          <Link className="button primary" href="/docs/developer-guide">
            Developer guide <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link className="button secondary" href="/mcp">
            Configure MCP
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
