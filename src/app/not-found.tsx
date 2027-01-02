import Link from 'next/link';

import { SiteHeader } from '@/components/site-header';

export default function NotFound() {
  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="subpage">
        <h1>Page not found</h1>
        <p>It may have moved, or it described an older FlintTrade.</p>
        <Link className="button primary" href="/docs">
          Open docs
        </Link>
      </section>
    </main>
  );
}
