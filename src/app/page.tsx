import { BRAND_MODES_LINE, BRAND_SLOGAN_SENTENCE, BRAND_SLOGAN_WORDS, BRAND_VALUE_LINE, BRAND_WORDMARK, LogoIcon } from '@flinttrade/design-system/brand';
import { ArrowRight, Bot, ExternalLink, ShieldCheck, TerminalSquare } from 'lucide-react';
import Link from 'next/link';

import { HeroCinematic } from '@/components/hero-cinematic';
import { ProductOverview } from '@/components/product-overview';
import SiteScrollWorld from '@/components/site-scroll-world';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { listPackages, terminalWidgetCount } from '@/lib/mcp/capabilities';
import { SITE_ORIGIN, hostedMcpUrl } from '@/lib/site-origin';
import { APP_VERSION_TAG } from '@/lib/version';
import { WEB_INSTALLER_WORKS, sourceInstallCommands, webInstallCommands } from '@/lib/web-install-commands';

const featureCards = [
  {
    icon: TerminalSquare,
    title: 'A self-hosted workflow workspace',
    copy: 'A React terminal and a Python backend, with the trading maths, the journal and the backtest engine already in Rust, in one inspectable workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety before automation',
    copy: 'Practice and Live are session modes. Connected (read) is a broker status.',
  },
  {
    icon: Bot,
    title: 'Documentation for contributors',
    copy: 'Generated docs indexes, llms files, and read-only MCP tools help contributors understand the repo before editing.',
  },
];

const docsCards = [
  {
    href: '/download',
    label: 'Install',
    copy: 'Run FlintTrade from source. No release is out yet, and Electron installers stay withheld until a checksummed one exists.',
  },
  { href: '/docs/user-guide', label: 'User Guide', copy: 'Install, open Practice, and learn the workspace.' },
  { href: '/docs/roadmap', label: 'Roadmap', copy: 'What works today, what is in progress, and what comes next.' },
  { href: '/docs/developer-guide', label: 'Developer Guide', copy: 'Repo map, tests, coding style, widgets, strategies, and PR flow.' },
  { href: '/docs/disclaimer', label: 'Beta Disclaimer', copy: 'Not production ready, no financial advice, and Live-mode risk notes.' },
  { href: '/api-reference', label: 'API Reference', copy: 'FlintTrade terminal endpoints, authentication, and native broker contracts.' },
];

const wordmarkChars = BRAND_WORDMARK.split('');

// Same six-word slogan cascade as the terminal WelcomeRoute, imported from
// the design-system brand copy (the single source of truth). Colours and
// stagger delays live in globals.css (nth-child) — the site CSP blocks
// server-rendered style attributes, so styling must come from stylesheets.
// The nth-child colour rules stay valid because the word order is preserved.
const sloganWords = BRAND_SLOGAN_WORDS;

const welcomeFeatures = [
  'Supported native brokers',
  'Practice and Live, plus Example data',
  'Option chain, Greeks, order flow, and depth',
  'Strategy lab, SIP tracking, and AI context',
] as const;

// Eight debris particles; offsets/delays are nth-child CSS in globals.css.
const impactDebris = Array.from({ length: 8 }, (_, i) => i);

export default function HomePage() {
  const packages = listPackages().slice(0, 8);
  const origin = SITE_ORIGIN;
  const mcpUrl = hostedMcpUrl(origin);
  const WEB_INSTALL_COMMANDS = webInstallCommands(origin);

  return (
    <main id="site-content" className="site-shell">
      <div className="site-cinematic-backdrop" aria-hidden="true">
        <HeroCinematic />
        <SiteScrollWorld />
      </div>
      <SiteHeader />

      <section className="section hero" data-scroll-chapter="0">
        <div className="hero-copy">
          <div className="hero-logo-stage" aria-hidden="true">
            <span className="site-hero-fireball" />
            <span className="site-impact-blast" />
            <span className="site-shock-ring" />
            <span className="site-shock-ring site-shock-ring-secondary" />
            {impactDebris.map((index) => (
              <span className="site-impact-debris" key={index} />
            ))}
            <div className="hero-logo-mark hero-logo-reveal">
              <LogoIcon size={86} aria-hidden="true" />
            </div>
          </div>
          <h1 aria-label={BRAND_WORDMARK}>
            {wordmarkChars.map((char, index) => (
              <span aria-hidden="true" className="hero-title-char" key={`${char}-${index}`}>
                {char}
              </span>
            ))}
          </h1>
          <p className="sr-only">{BRAND_SLOGAN_SENTENCE}</p>
          <div className="hero-slogan" aria-hidden="true">
            {sloganWords.map((word, index) => (
              <span key={word}>
                {word}
                {index < sloganWords.length - 1 && <span className="slogan-dot">.</span>}
              </span>
            ))}
          </div>
          <p>{BRAND_VALUE_LINE}</p>
          <p className="hero-disclaimer">
            {APP_VERSION_TAG} is not production ready. It is pre-release software. Trading involves the risk of loss.
          </p>
          <div className="hero-feature-grid">
            {welcomeFeatures.map((item) => (
              <div key={item}>{item}</div>
            ))}
          </div>
          <div className="hero-actions">
            <Link
              className="button primary"
              href="/download"
              aria-label="Open the FlintTrade install page"
            >
              Run it from source <TerminalSquare aria-hidden="true" size={17} />
            </Link>
            <Link
              className="button secondary"
              href="/demo-app/welcome"
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Demo (example data) in a new window"
            >
              Demo (example data) <ExternalLink aria-hidden="true" size={17} />
            </Link>
          </div>
          <p className="hero-electron-note">
            No release is out yet. Electron installer pending.{' '}
            <Link href="/docs/desktop">Desktop guide</Link>
          </p>
        </div>
      </section>

      <section className="install-commands" aria-labelledby="hero-web-install">
        {WEB_INSTALLER_WORKS ? (
          <>
            <p id="hero-web-install">Install the self-hosted web app. Nothing else needs to be installed first.</p>
            {WEB_INSTALL_COMMANDS.map((entry) => (
              <div className="code-panel" key={entry.platform}>
                <header>
                  <span>{entry.platform}</span>
                  <span>terminal</span>
                </header>
                <pre>
                  <code>{entry.command}</code>
                </pre>
              </div>
            ))}
          </>
        ) : (
          <>
            <p id="hero-web-install">
              Run the self-hosted web app from source. It needs git, Python 3.14, Node, uv, pnpm and Rust.
            </p>
            <div className="code-panel">
              <header>
                <span>macOS, Linux and Windows</span>
                <span>terminal</span>
              </header>
              <pre>
                <code>{sourceInstallCommands.join('\n')}</code>
              </pre>
            </div>
          </>
        )}
      </section>

      <ProductOverview />

      <section className="section" aria-labelledby="native-desk">
        <div className="section-heading">
          <h2 id="native-desk">A native desk is being built.</h2>
          <p>
            FlintTrade is moving to one native Rust app. Its desk is in development, runs from source only, and is
            not released. The views above are today&rsquo;s browser terminal, which it will replace.
          </p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <h3>Practice and Live only</h3>
            <p>The native desk needs a connected broker for both. It has no example data, and Live stays locked.</p>
          </article>
          <article className="feature-card">
            <h3>One order gate</h3>
            <p>The safety rules are being rebuilt in Rust and checked beside today&rsquo;s before they take over.</p>
          </article>
          <article className="feature-card">
            <h3>Later</h3>
            <p>Installers, a web client and phone apps come after the desk. None is available yet.</p>
          </article>
        </div>
      </section>

      <section className="section">
        <div className="metric-rail" aria-label="Project facts">
          <div className="metric-wide metric-full-md">
            <strong>Gateway</strong>
            <span>Broker connections use the native gateway. Adapters stay evidence-gated behind credential, ACL, and SDK checks. The terminal connects Dhan and Kotak Neo, for reading only.</span>
          </div>
          <div className="metric-wide metric-full-md">
            <strong>Modes</strong>
            <span>{BRAND_MODES_LINE}</span>
          </div>
          <div>
            <strong>{listPackages().length}</strong>
            <span>Package surfaces across Python, React, shared UI, Rust/PyO3, and the Electron desktop shell.</span>
          </div>
          <div>
            <strong>{terminalWidgetCount()}</strong>
            <span>Terminal widgets described by the public contributor documentation.</span>
          </div>
          <div className="metric-full-md">
            <strong>AGPL</strong>
            <span>AGPL-3.0: if you share a copy, or run a modified copy as a network service, make its source available to the people who receive or use it.</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>The site is generated from the repository.</h2>
          <p>
            Root docs, package READMEs, screenshots, and
            contribution commands are generated into the site.
          </p>
        </div>
        <div className="feature-grid">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <article className="feature-card" key={card.title}>
                <Icon aria-hidden="true" />
                <h3>{card.title}</h3>
                <p>{card.copy}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section two-column">
        <div className="section-heading">
          <h2>Docs, API, and contribution pages.</h2>
          <p>
            Start with product usage, move into architecture and endpoint contracts, then use the MCP
            tools to orient local development work.
          </p>
        </div>
        <div className="mcp-steps">
          {docsCards.map((item) => (
            <Link className="mcp-step" href={item.href} key={item.href}>
              <h3>{item.label}</h3>
              <p>{item.copy}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section two-column" data-scroll-chapter="4">
        <div className="code-panel">
          <header>
            <span>Contributor MCP</span>
            <span>read-only</span>
          </header>
          <pre>{`{
  "mcpServers": {
    "flinttrade-docs": {
      "url": "${mcpUrl}"
    },
    "flinttrade-local": {
      "command": "npm",
      "args": ["run", "mcp:stdio"],
      "cwd": "/path/to/FlintTrade-Website"
    }
  }
}`}</pre>
        </div>
        <div className="section-heading">
          <h2>MCP for development, not trading.</h2>
          <p>
            The site exposes docs search, package maps, path explanations, test recommendations, and
            contribution prompts. Broker credentials, account state, funds, order IDs, and order placement
            stay outside this MCP surface.
          </p>
          <Link className="button secondary" href="/mcp">
            MCP setup <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>

      <section className="section" data-scroll-chapter="5">
        <div className="section-heading">
          <h2>Package index.</h2>
          <p>
            Each package README becomes a docs page and MCP resource, so agent-assisted development starts
            from the same public source a human contributor reads.
          </p>
        </div>
        <div className="package-list">
          {packages.map((pkg) => (
            <Link className="package-row" href={pkg.url} key={pkg.name}>
              <strong>{pkg.name}</strong>
              <span>{pkg.description}</span>
            </Link>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
