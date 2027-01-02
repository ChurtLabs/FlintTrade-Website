/** The same docs MCP as /api/mcp, over standard input and output: `pnpm run mcp:stdio`. */
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

import { registerDocsMcp, serverInfo } from '../lib/mcp/registry';

void serveStdio(
  () => {
    const server = new McpServer(serverInfo);
    registerDocsMcp(server);
    return server;
  },
  {
    legacy: 'serve',
    onerror: (error) => process.stderr.write(`[flinttrade-docs] ${error instanceof Error ? error.stack : String(error)}\n`),
  },
);
