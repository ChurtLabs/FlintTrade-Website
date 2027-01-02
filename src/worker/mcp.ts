import { createMcpHandler } from 'mcp-handler';

import { registerDocsMcp, serverInfo } from '@/lib/mcp/registry';

/** The docs MCP over HTTP. It keeps nothing between requests. */
export const handle: (request: Request) => Promise<Response> = createMcpHandler(registerDocsMcp, { serverInfo });
