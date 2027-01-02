import { CodePanel } from '@/components/code-panel';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { MCP_URL } from '@/lib/site';

export const metadata = {
  title: 'Docs for AI assistants',
  description: 'A read-only MCP server with FlintTrade’s guide, lessons and developer docs.',
};

const config = (server: object) => JSON.stringify({ mcpServers: { 'flinttrade-docs': server } }, null, 2);

export default function McpPage() {
  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="subpage">
        <h1>Docs for AI assistants.</h1>
        <p>
          This MCP server lets an assistant search and read FlintTrade&rsquo;s guide, lessons and developer docs, and
          ask which crate a file belongs to. It only reads documentation. It can&rsquo;t see an account or a broker,
          and it can&rsquo;t place an order.
        </p>
        <div className="stack">
          <CodePanel title="Over the internet" code={config({ url: MCP_URL })} />
          <CodePanel
            title="From a clone of the website"
            code={config({ command: 'npm', args: ['run', 'mcp:stdio'], cwd: '/path/to/FlintTrade-Website' })}
          />
        </div>
        <h2>Tools</h2>
        <p>
          <code>search_docs</code>, <code>get_doc</code>, <code>list_crates</code> and <code>explain_path</code>. Every
          page is also a resource at <code>flinttrade://docs/&#123;slug&#125;</code>.
        </p>
        <p>
          For plain text, take <a href="/llms.txt">llms.txt</a>, or <a href="/llms-full.txt">llms-full.txt</a> with
          every page in it.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
