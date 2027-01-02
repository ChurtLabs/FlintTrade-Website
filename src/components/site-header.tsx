import Link from 'next/link';

import { GithubIcon } from '@/components/github-icon';
import { LogoIcon } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { REPO_URL } from '@/lib/site';

const navItems = [
  { href: '/docs/guide', label: 'Guide' },
  { href: '/docs/learn', label: 'Learn' },
  { href: '/docs/guide/brokers', label: 'Brokers' },
  { href: '/download', label: 'Download' },
  { href: '/docs', label: 'Docs' },
  { href: '/contribute', label: 'Contribute' },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand-link" aria-label="FlintTrade home">
        <LogoIcon size={24} />
        <span>FlintTrade</span>
      </Link>
      <nav className="main-nav" aria-label="Primary navigation">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="header-tools">
        <ThemeToggle />
        <Link
          className="github-link"
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open FlintTrade on GitHub"
        >
          <GithubIcon aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
