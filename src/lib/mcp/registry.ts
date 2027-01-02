import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { APP_VERSION } from '../version';
import { docsIndex, explainPath, getDoc, searchDocs } from './docs';

export const serverInfo = { name: 'flinttrade-docs', version: APP_VERSION };

const text = (value: unknown) => ({
  content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});

const page = (slug: string) => {
  const doc = getDoc(slug);
  return doc ? `# ${doc.title}\n\nSource: ${doc.sourcePath}\n\n${doc.content}` : `There is no page called ${slug}.`;
};

/** Read-only, and about the documentation alone: nothing here reaches a broker, an account or an order. */
export function registerDocsMcp(server: McpServer): void {
  server.registerTool(
    'search_docs',
    {
      title: 'Search the FlintTrade docs',
      description: "Find pages in FlintTrade's guide, lessons and developer docs.",
      inputSchema: z.object({ query: z.string().min(1) }),
    },
    async ({ query }) => text(searchDocs(query)),
  );
  server.registerTool(
    'get_doc',
    {
      title: 'Read a page',
      description: 'Read one page by the slug that search_docs returns.',
      inputSchema: z.object({ slug: z.string().min(1) }),
    },
    async ({ slug }) => text(page(slug)),
  );
  server.registerTool(
    'list_crates',
    { title: 'List the Rust crates', description: "Every crate in FlintTrade's repository, its folder and what it does." },
    async () => text(docsIndex.crates),
  );
  server.registerTool(
    'explain_path',
    {
      title: 'Explain a path',
      description: 'Say which part of FlintTrade a repository path belongs to and how to test a change there.',
      inputSchema: z.object({ path: z.string().min(1) }),
    },
    async ({ path }) => text(explainPath(path)),
  );

  server.registerResource(
    'page',
    new ResourceTemplate('flinttrade://docs/{slug}', {
      list: async () => ({
        resources: docsIndex.docs.map(({ slug, title, description }) => ({
          uri: `flinttrade://docs/${encodeURIComponent(slug)}`,
          name: slug,
          title,
          description,
          mimeType: 'text/markdown',
        })),
      }),
    }),
    { title: 'A FlintTrade page', description: 'One page of the docs. Write / in a slug as %2F.', mimeType: 'text/markdown' },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'text/markdown', text: page(decoded(uri.pathname.slice(1))) }],
    }),
  );
}

function decoded(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
