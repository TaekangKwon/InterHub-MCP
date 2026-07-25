#!/usr/bin/env node
// InterHub-MCP サーバー エントリ。
// `--root <path>` で指定された対象フォルダ配下限定で MCP ツールを stdio 公開する。
import * as path from 'node:path';
import { NodeFileStore } from './node-file-store';
import { loadCatalog } from './catalog-loader';
import { buildServer, connectStdio } from './server';
import type { ToolContext } from './tools/index';

/** `--root <path>` / `--root=<path>` を argv から読み取る。未指定なら `undefined`。 */
function parseRootArg(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root') return argv[i + 1];
    if (arg?.startsWith('--root=')) return arg.slice('--root='.length);
  }
  return undefined;
}

async function main(): Promise<void> {
  const given = parseRootArg(process.argv.slice(2));
  if (!given) {
    console.error('interhub-mcp: --root <path> の指定が必要です。');
    process.exit(1);
  }

  const rootAbs = path.resolve(process.cwd(), given);
  const store = new NodeFileStore(rootAbs);
  const ctx: ToolContext = { store, loadCatalog: () => loadCatalog(store) };

  const server = buildServer(ctx);
  await connectStdio(server);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.stack ?? err.message : String(err));
  process.exit(1);
});
