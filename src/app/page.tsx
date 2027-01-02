import { ArrowRight, TerminalSquare } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { GuideTable, guideTables } from '@/components/guide-table';
import { HeroCinematic } from '@/components/hero-cinematic';
import { LogoIcon } from '@/components/logo';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SLOGAN, TAGLINE, WORDMARK } from '@/lib/site';

const highlights = [
  'Works with a broker account you already have',
  'Your keys and your data stay on your computer',
  'Practice with pretend money first',
  'Free and open source',
];

const pictures = [
  {
    file: 'desk-scalper.png',
    width: 1440,
    height: 900,
    title: 'Trade',
    lead: 'Charts, option chain, depth and your positions on one screen.',
    copy: 'Start from a ready layout for scalping, volatility or a plain chart, then move things where you want them. Practice fills your orders with pretend money at live prices.',
    alt: 'A call, its future and a put on three charts, with Buy and Sell under each option and one open Practice position',
  },
  {
    file: 'desk-ready-strategies.png',
    width: 1180,
    height: 780,
    title: 'Test',
    lead: 'See what an idea would have done, after costs.',
    copy: 'Write a strategy, copy one of 56 known rules, or bring a script from another platform, then test it on past prices. None of the 56 passed all our checks, and we don’t recommend any.',
    alt: 'The list of ready strategies, with the line that none of the 56 passed its checks',
  },
  {
    file: 'desk-replay.png',
    width: 1440,
    height: 900,
    title: 'Practise on a past day',
    lead: 'Replay a day minute by minute, without seeing what comes next.',
    copy: 'Buy and sell in it with market, limit and stop orders. Its money is its own, and nothing goes to a broker.',
    alt: 'A past day playing minute by minute, with its own order boxes and profit and loss beside the chart',
  },
];

const safety = [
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

const developers = [
  { href: '/docs/architecture', label: 'Architecture', copy: 'The Rust crates, what each one owns, and how an order travels through them.' },
  { href: '/docs/api', label: 'API', copy: 'The local HTTP and WebSocket addresses the app answers, for your own tools.' },
  { href: '/contribute', label: 'Contribute', copy: 'Build it, test it and send a change. Corrections to lessons and broker guides count too.' },
];

// Eight debris particles; offsets and delays are nth-child rules in globals.css.
const debris = Array.from({ length: 8 }, (_, index) => index);

export default function HomePage() {
  return (
    <main className="site-shell">
      <div className="site-cinematic-backdrop" aria-hidden="true">
        <HeroCinematic />
      </div>
      <SiteHeader />

      <section className="section hero">
        <div className="hero-copy">
          <div className="hero-logo-stage" aria-hidden="true">
            <span className="site-hero-fireball" />
            <span className="site-impact-blast" />
            <span className="site-shock-ring" />
            <span className="site-shock-ring site-shock-ring-secondary" />
            {debris.map((index) => (
              <span className="site-impact-debris" key={index} />
            ))}
            <div className="hero-logo-mark hero-logo-reveal">
              <LogoIcon size={86} />
            </div>
          </div>
          <h1 aria-label={WORDMARK}>
            {[...WORDMARK].map((letter, index) => (
              <span aria-hidden="true" className="hero-title-char" key={index}>
                {letter}
              </span>
            ))}
          </h1>
          <p className="sr-only">{`${SLOGAN.join('. ')}.`}</p>
          <div className="hero-slogan" aria-hidden="true">
            {SLOGAN.map((word, index) => (
              <span key={word}>
                {word}
                {index < SLOGAN.length - 1 && <span className="slogan-dot">.</span>}
              </span>
            ))}
          </div>
          <p>{TAGLINE}</p>
          <p className="hero-disclaimer">
            It is still being built. Nothing has been released, and Live trading is locked for everyone.
          </p>
          <div className="hero-feature-grid">
            {highlights.map((item) => (
              <div key={item}>{item}</div>
            ))}
          </div>
          <div className="hero-actions">
            <Link className="button primary" href="/download">
              Try it from source <TerminalSquare aria-hidden="true" size={17} />
            </Link>
            <a className="button secondary" href="#works-today">
              What works today
            </a>
          </div>
        </div>
      </section>

      {pictures.map((picture) => (
        <section className="section product-section" key={picture.file}>
          <header className="product-heading">
            <h2>{picture.title}</h2>
            <p className="product-lead">{picture.lead}</p>
            <p>{picture.copy}</p>
          </header>
          <figure className="product-figure">
            <Image
              src={`/flinttrade/screenshots/${picture.file}`}
              alt={picture.alt}
              width={picture.width}
              height={picture.height}
              sizes="(max-width: 768px) 100vw, 1180px"
            />
          </figure>
        </section>
      ))}
      <p className="picture-note">
        We took these pictures with a pretend broker. The prices and the account are made up; the strategy results come
        from real past prices.
      </p>

      <section className="section" aria-labelledby="works-today">
        <div className="section-heading">
          <h2 id="works-today">What works today.</h2>
        </div>
        <GuideTable table="status" label="What works in FlintTrade today" />
        <div className="section-actions">
          <Link className="button secondary" href="/docs/guide">
            Read the guide <ArrowRight aria-hidden="true" size={17} />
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
            <Link className="link-card" href={lesson.url} key={lesson.url}>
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

      <section className="section" aria-labelledby="brokers">
        <div className="section-heading">
          <h2 id="brokers">Brokers.</h2>
          <p>In alphabetical order, not a recommendation. No connection has been tried with a real account yet.</p>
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

      <CardSection id="safety" title="Before you rely on it." cards={safety} />
      <CardSection id="developers" title="Built in the open." cards={developers} />

      <SiteFooter />
    </main>
  );
}

function CardSection({ id, title, cards }: { id: string; title: string; cards: typeof safety }) {
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-heading">
        <h2 id={id}>{title}</h2>
      </div>
      <div className="feature-grid">
        {cards.map((card) => (
          <Link className="link-card" href={card.href} key={card.href}>
            <h3>{card.label}</h3>
            <p>{card.copy}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
