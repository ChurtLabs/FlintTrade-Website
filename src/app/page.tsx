import { BRAND_SLOGAN_SENTENCE, BRAND_SLOGAN_WORDS, BRAND_VALUE_LINE, BRAND_WORDMARK, LogoIcon } from '@flinttrade/design-system/brand';
import { ArrowRight, ExternalLink, TerminalSquare } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { GuideTable, guideTables } from '@/components/guide-table';
import { HeroCinematic } from '@/components/hero-cinematic';
import { ProductOverview } from '@/components/product-overview';
import SiteScrollWorld from '@/components/site-scroll-world';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { listPackages } from '@/lib/mcp/capabilities';
import { SITE_ORIGIN, hostedMcpUrl } from '@/lib/site-origin';
import { APP_VERSION_TAG } from '@/lib/version';
import { WEB_INSTALLER_WORKS, sourceInstallCommands, webInstallCommands } from '@/lib/web-install-commands';

const safetyCards = [
  {
    href: '/docs/guide/going-live',
    label: 'Live is locked',
    copy: 'Nobody can send a real order yet. Read what must be true before that changes.',
  },
  {
    href: '/docs/guide/problems',
    label: 'Known problems',
    copy: 'What does not work yet, the messages you may see, and what to do about each one.',
  },
  {
    href: '/docs/disclaimer',
    label: 'No advice, and real risk',
    copy: 'FlintTrade gives no tips or recommendations. Trading can lose you real money.',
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
  'Runs on your own computer',
  'Works with a broker account you already have',
  'Practice first. Live is locked for now',
  'Free and open source',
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

      <section className="section" aria-labelledby="works-today">
        <div className="section-heading">
          <h2 id="works-today">What works today.</h2>
          <p>You can look around and learn. FlintTrade is being rewritten, and it isn&rsquo;t ready to trade with.</p>
        </div>
        <GuideTable table="status" label="What works in FlintTrade today" />
        <div className="section-actions">
          <Link className="button secondary" href="/docs/guide/first-day">
            Your first day <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="brokers">
        <div className="section-heading">
          <h2 id="brokers">Brokers.</h2>
          <p>
            In alphabetical order, not a recommendation. No connection has been tried with real money, and FlintTrade
            can&rsquo;t send a Live order at any broker today.
          </p>
        </div>
        <GuideTable table="brokers" label="What each broker needs, costs and offers" />
        <div className="section-actions">
          <Link className="button secondary" href="/docs/guide/brokers">
            Broker guides <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link className="button secondary" href="/docs/guide/static-ip">
            Fixed internet address
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="learn">
        <div className="section-heading">
          <h2 id="learn">Learn before you trade.</h2>
          <p>
            {guideTables.lessons.length} short lessons on Indian markets, from what a share is to what a trade really
            costs. You don&rsquo;t need the app to read them.
          </p>
        </div>
        <div className="feature-grid">
          {guideTables.lessons.slice(0, 6).map((lesson) => (
            <Link className="mcp-step" href={lesson.url} key={lesson.url}>
              <h3>{lesson.title}</h3>
              <p>{lesson.minutes} minutes</p>
            </Link>
          ))}
        </div>
        <div className="section-actions">
          <Link className="button secondary" href="/docs/learn">
            All lessons <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link className="button secondary" href="/docs/learn/words">
            Trading words
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="safety">
        <div className="section-heading">
          <h2 id="safety">Before you rely on it.</h2>
        </div>
        <div className="feature-grid">
          {safetyCards.map((item) => (
            <Link className="mcp-step" href={item.href} key={item.href}>
              <h3>{item.label}</h3>
              <p>{item.copy}</p>
            </Link>
          ))}
        </div>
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
        <figure className="product-figure desk-figure">
          <Image
            src="/product/new-desk.webp"
            alt="The new desk's Scalper in Practice: a call, its future and a put on three charts, with Buy and Sell under each option and one open Practice position beside them"
            width={1440}
            height={900}
            sizes="(max-width: 768px) 100vw, 1180px"
          />
          <figcaption>
            The new desk in Practice, connected to a pretend broker. The prices, the account and the result are made up.
          </figcaption>
        </figure>
        <div className="product-links">
          <Link href="/docs/guide/new-desk">
            More pictures, and what works so far <ArrowRight size={16} aria-hidden="true" />
          </Link>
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

      <section className="section two-column">
        <div className="section-heading">
          <h2>Docs, API, and contribution pages.</h2>
          <p>
            For people who want to read or change the code. FlintTrade is under AGPL version 3: share a copy, or
            run a changed one as a network service, and you must offer its source to the people who use it.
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
