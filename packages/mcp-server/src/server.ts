// InterHub-MCP mcp-server — McpServer の構築・stdio 接続。
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools } from './tools/index';
import type { ToolContext } from './tools/index';

/**
 * package.json から自身のバージョンを読み取る。
 * `import ... with { type: 'json' }` は tsup バンドル後の相対解決に不確実性があるため、
 * ビルド成果物（`dist/index.js`）から見て 1 階層上の `package.json` を実行時に読む。
 */
function readOwnVersion(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const pkgPath = path.join(here, '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version: string };
  return pkg.version;
}

/**
 * `interhub-mcp` の {@link McpServer} を構築し、ツール群を登録して返す。
 */
export function buildServer(ctx: ToolContext): McpServer {
  const server = new McpServer({ name: 'interhub-mcp', version: readOwnVersion() });
  registerTools(server, ctx);
  return server;
}

/**
 * stdio トランスポートで `server` を接続する。
 * MCP プロトコルは stdout を専有するため、ログ出力は必ず stderr へ行うこと。
 */
export async function connectStdio(server: McpServer): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
