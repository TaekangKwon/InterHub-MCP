// InterHub-MCP mcp-server — list_documents ツール（ISSUE-06）。
// core の純ロジック listDocumentItems を MCP ツールとして薄く配線するアダプタ。
// transport 層のためユニットテスト対象外（tsc --noEmit・目視で品質担保）。
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { listDocumentItems, type FileStore } from '@interhub-mcp/core';
import type { ToolContext } from './index';

/** list_documents の入力スキーマ（category/type/tags の3軸、すべて省略可）。 */
const inputShape = {
  category: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
};

/** ルート相対パス（`/` 区切り）の親ディレクトリを返す。ルート直下は `''`。 */
function dirOf(relPath: string): string {
  const idx = relPath.lastIndexOf('/');
  return idx === -1 ? '' : relPath.slice(0, idx);
}

/**
 * `paths` それぞれの実体有無を `FileStore.list` の親ディレクトリ列挙で判定し、
 * 実在するものだけの集合を返す。ファイル本文は読まない（`read` + try/catch より
 * 副作用・コストが小さいため）。同一ディレクトリの候補はまとめて 1 回の `list` で判定する。
 * 対象ディレクトリ自体が読めない場合（未存在等）は配下の全パスを「存在しない」として扱う。
 */
export async function resolveExistingPaths(store: FileStore, paths: string[]): Promise<Set<string>> {
  const pathsByDir = new Map<string, string[]>();
  for (const p of paths) {
    const dir = dirOf(p);
    const bucket = pathsByDir.get(dir);
    if (bucket) {
      bucket.push(p);
    } else {
      pathsByDir.set(dir, [p]);
    }
  }

  const existing = new Set<string>();
  await Promise.all(
    Array.from(pathsByDir.entries()).map(async ([dir, candidates]) => {
      try {
        const entries = await store.list(dir);
        const entryPaths = new Set(entries.map((entry) => entry.path));
        for (const candidate of candidates) {
          if (entryPaths.has(candidate)) {
            existing.add(candidate);
          }
        }
      } catch {
        // ディレクトリ自体が存在しない場合は配下すべて missing 扱いのため何もしない。
      }
    }),
  );
  return existing;
}

/**
 * `list_documents` ツールを `server` へ登録する。
 * カタログ読み込み → filters（category/type/tags）で絞り込み →
 * 各アイテムの実体有無を確認して `missing` を付与した上で JSON テキストとして返す。
 */
export function registerListDocuments(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'list_documents',
    {
      description: 'カタログ上の document を category/type/tags の3軸で絞り込んで一覧する。',
      inputSchema: inputShape,
    },
    async (args) => {
      const config = await ctx.loadCatalog();
      const filters = { category: args.category, type: args.type, tags: args.tags };
      const candidates = listDocumentItems(config, filters);
      const existing = await resolveExistingPaths(
        ctx.store,
        candidates.map((item) => item.path),
      );
      const items = listDocumentItems(config, filters, (p) => existing.has(p));
      return {
        content: [{ type: 'text', text: JSON.stringify({ items }, null, 2) }],
      };
    },
  );
}
