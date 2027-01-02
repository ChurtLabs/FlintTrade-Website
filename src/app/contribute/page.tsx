import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { CodePanel } from '@/components/code-panel';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { REPO_URL, SITE_REPO_URL } from '@/lib/site';

export const metadata = {
  title: 'Contribute',
  description: 'How to report a problem, correct a lesson or change the code of FlintTrade.',
};

export default function ContributePage() {
  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="subpage">
        <h1>How to contribute.</h1>

        <h2>If you trade</h2>
        <p>
          You don&rsquo;t have to write code. Read a <Link href="/docs/learn">lesson</Link> or your{' '}
          <Link href="/docs/guide/brokers">broker&rsquo;s guide</Link> and{' '}
          <a href={`${REPO_URL}/issues`}>tell us what is wrong</a>. Reports are public, so leave out keys, account
          numbers and order numbers. Send a security problem{' '}
          <a href={`${REPO_URL}/security/policy`}>in private</a> instead.
        </p>

        <h2>If you write code</h2>
        <p>
          FlintTrade is one native app, written in Rust. Read the{' '}
          <Link href="/docs/developer-guide">developer guide</Link>, keep the change small, and say in the pull
          request how you tested it. FlintTrade is under AGPL version 3: if you share a copy, or run a changed one as
          a network service, you must offer its source to the people who use it.
        </p>
        <div className="stack">
          <CodePanel title="The engine and the rest of the workspace" code={'cargo xtask check\ncargo test -p flinttrade-core'}>
            The first runs formatting, lints, tests and the dependency rules, as GitHub does. The second tests one crate.
          </CodePanel>
          <CodePanel title="The desk, in a workspace of its own" code={'cd apps/desk\ncargo test --locked'} />
          <CodePanel
            title="This website"
            code={`git clone ${SITE_REPO_URL}.git\ncd FlintTrade-Website\nsh scripts/site-install.sh\nsh scripts/site-build.sh`}
          >
            The pages under Guide, Learn and Docs come from FlintTrade&rsquo;s docs folder, so change them there.
          </CodePanel>
        </div>

        <div className="section-actions">
          <a className="button primary" href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}>
            Contribution rules <ArrowRight aria-hidden="true" size={17} />
          </a>
          <Link className="button secondary" href="/mcp">
            Docs for AI assistants
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
