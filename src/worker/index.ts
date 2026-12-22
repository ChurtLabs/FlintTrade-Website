/**
 * The Cloudflare Worker behind the site.
 *
 * Every page is a file that Cloudflare serves by itself. wrangler.jsonc sends
 * only two groups of requests here: /api/*, and the terminal demo's own
 * addresses under /demo-app/, which all open the same page.
 */
import * as cspReport from './csp-report';
import * as desktopRelease from './desktop-release';
import * as mcp from './mcp';

export interface SiteEnv {
  /** The static files in out/, with the rules in _headers applied. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

type Handler = (request: Request, env: SiteEnv) => Response | Promise<Response>;

const apiRoutes: Record<string, Partial<Record<string, Handler>>> = {
  '/api/csp-report': { POST: cspReport.POST },
  '/api/desktop-release': {
    GET: (request, env) => desktopRelease.GET(request, () => savedReleases(request, env)),
    OPTIONS: desktopRelease.OPTIONS,
  },
  '/api/mcp': { GET: mcp.GET, POST: mcp.POST, DELETE: mcp.DELETE },
};

/** The GitHub releases saved with the build (src/app/desktop-releases.json). */
async function savedReleases(request: Request, env: SiteEnv): Promise<unknown> {
  const response = await env.ASSETS.fetch(new Request(new URL('/desktop-releases.json', request.url)));
  return response.ok ? ((await response.json()) as { releases?: unknown }).releases : null;
}

async function api(request: Request, env: SiteEnv, pathname: string): Promise<Response> {
  const route = apiRoutes[pathname.replace(/\/$/, '')];
  if (!route) return Response.json({ error: 'Not found.' }, { status: 404 });

  const method = request.method === 'HEAD' && route.GET ? 'GET' : request.method;
  const handler = route[method];
  if (!handler) {
    return new Response(null, { status: 405, headers: { Allow: Object.keys(route).join(', ') } });
  }
  const response = await handler(request, env);
  return request.method === 'HEAD' ? new Response(null, response) : response;
}

/** A file when the address names one, else the demo's single page. */
function demo(request: Request, env: SiteEnv, pathname: string): Promise<Response> {
  if (/\.[a-z0-9]+$/i.test(pathname) && !pathname.endsWith('.html')) return env.ASSETS.fetch(request);
  return env.ASSETS.fetch(new Request(new URL('/demo-app/', request.url), request));
}

const worker = {
  async fetch(request: Request, env: SiteEnv): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) return api(request, env, pathname);
    if (pathname === '/demo-app' || pathname.startsWith('/demo-app/')) return demo(request, env, pathname);
    return env.ASSETS.fetch(request);
  },
};

export default worker;
