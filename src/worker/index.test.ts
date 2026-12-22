import { describe, expect, it, vi } from 'vitest';

import worker, { type SiteEnv } from './index';

const SITE = 'https://site.example';

/** Static files by path; anything else is the 404 page, as Cloudflare answers. */
function siteEnv(files: Record<string, string>) {
  const fetch = vi.fn(async (request: Request) => {
    const body = files[new URL(request.url).pathname];
    return body === undefined ? new Response('not found page', { status: 404 }) : new Response(body);
  });
  return { env: { ASSETS: { fetch } } satisfies SiteEnv, fetch };
}

describe('site Worker', () => {
  it.each(['/demo-app', '/demo-app/', '/demo-app/welcome', '/demo-app/terminal/a/b'])(
    'opens the demo page at %s',
    async (pathname) => {
      const { env } = siteEnv({ '/demo-app/': 'demo page' });
      const response = await worker.fetch(new Request(SITE + pathname), env);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe('demo page');
    },
  );

  it('answers 404, not the demo page, for a missing demo file', async () => {
    const { env } = siteEnv({ '/demo-app/': 'demo page', '/demo-app/logo.svg': 'logo' });
    expect(await (await worker.fetch(new Request(`${SITE}/demo-app/logo.svg`), env)).text()).toBe('logo');
    expect((await worker.fetch(new Request(`${SITE}/demo-app/missing.js`), env)).status).toBe(404);
  });

  it('answers unknown API routes and methods without touching the files', async () => {
    const { env, fetch } = siteEnv({});
    expect((await worker.fetch(new Request(`${SITE}/api/nothing`), env)).status).toBe(404);
    const wrongMethod = await worker.fetch(new Request(`${SITE}/api/csp-report`), env);
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.get('allow')).toBe('POST');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('answers a docs MCP request', async () => {
    const { env } = siteEnv({});
    const response = await worker.fetch(
      new Request(`${SITE}/api/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
        }),
      }),
      env,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('flinttrade-docs');
  });
});
