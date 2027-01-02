import { describe, expect, it, vi } from 'vitest';

import worker from './index';

const SITE = 'https://site.example';
const files = { ASSETS: { fetch: vi.fn(async () => new Response('a page')) } };
const ask = (pathname: string, init?: RequestInit) => worker.fetch(new Request(SITE + pathname, init), files);

async function mcp(method: string, params: object) {
  const response = await ask('/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  expect(response.status).toBe(200);
  const body = await response.text();
  return JSON.parse(body.match(/^data: (.*)$/m)?.[1] ?? body).result;
}

describe('the site Worker', () => {
  it('refuses unknown API addresses and methods', async () => {
    expect((await ask('/api/nothing')).status).toBe(404);
    const wrong = await ask('/api/csp-report');
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('allow')).toBe('POST');
    expect(files.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it('answers the docs MCP, with reading tools only', async () => {
    const { tools } = await mcp('tools/list', {});
    expect(tools.map(({ name }: { name: string }) => name)).toEqual(['search_docs', 'get_doc', 'list_crates', 'explain_path']);

    const found = await mcp('tools/call', { name: 'search_docs', arguments: { query: 'fixed internet address' } });
    expect(JSON.parse(found.content[0].text)[0].slug).toBe('guide/static-ip');

    const page = await mcp('resources/read', { uri: 'flinttrade://docs/guide%2Fstatic-ip' });
    expect(page.contents[0].text).toContain('Source: docs/guide/static-ip.md');
  });
});
