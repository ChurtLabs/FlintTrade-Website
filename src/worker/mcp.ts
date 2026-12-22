import { createFlintDocsMcpHttpHandler } from '@/lib/mcp/registry';
import { APP_VERSION } from '@/lib/version';

/**
 * Stateless dual-era docs MCP HTTP surface.
 * Callable handler (not `.fetch`); each request gets a fresh registration
 * via mcp-handler@2.1 + @modelcontextprotocol/server@2.0.0.
 */
const handler = createFlintDocsMcpHttpHandler({
  name: 'flinttrade-docs',
  version: APP_VERSION,
});

export async function GET(request: Request): Promise<Response> {
  return handler(request);
}

export async function POST(request: Request): Promise<Response> {
  return handler(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return handler(request);
}
