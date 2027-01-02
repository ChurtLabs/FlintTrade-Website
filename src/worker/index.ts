/**
 * The Cloudflare Worker behind the site. Every page is a file that Cloudflare
 * serves by itself; wrangler.jsonc sends only /api/* here.
 */
import * as cspReport from './csp-report';
import * as mcp from './mcp';

export interface SiteEnv {
  /** The static files in out/, with the rules in _headers applied. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

type Handler = (request: Request) => Response | Promise<Response>;

const routes: Record<string, Partial<Record<string, Handler>>> = {
  '/api/csp-report': { POST: cspReport.POST },
  '/api/mcp': { GET: mcp.handle, POST: mcp.handle, DELETE: mcp.handle },
};

const worker = {
  async fetch(request: Request, env: SiteEnv): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const route = routes[pathname.replace(/\/$/, '')];
    if (!route) return Response.json({ error: 'Not found.' }, { status: 404 });
    const handler = route[request.method];
    return handler
      ? handler(request)
      : new Response(null, { status: 405, headers: { Allow: Object.keys(route).join(', ') } });
  },
};

export default worker;
