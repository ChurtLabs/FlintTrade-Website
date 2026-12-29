import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>FlintTrade is open source trading software for India, under AGPL version 3. It gives no advice.</p>
      <div>
        <Link href="/docs/guide/problems">Known problems</Link>
        <Link href="/docs/disclaimer">Disclaimer</Link>
        <Link href="/docs/desktop">Desktop App</Link>
        <Link href="/api-reference">API</Link>
        <Link href="/mcp">MCP</Link>
        <Link href="/contribute">Contribute</Link>
        <a href="/llms.txt">llms.txt</a>
        <a href="https://www.churtlabs.workers.dev">by churtlabs</a>
      </div>
    </footer>
  );
}
