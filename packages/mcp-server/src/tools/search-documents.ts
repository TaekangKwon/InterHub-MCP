// InterHub-MCP mcp-server — search_documents ツール（ISSUE-07）。
// core の純ロジック searchDocumentItems を MCP ツールとして薄く配線するアダプタ。
// transport 層のためユニットテスト対象外（tsc --noEmit・目視で品質担保）。
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { searchDocumentItems } from '@interhub-mcp/core';
import type { ToolContext } from './index';
import { resolveExistingPaths } from './list-documents';

/** search_documents の入力スキーマ。query は必須、category/type/tags の3軸は list_documents と同様に省略可。 */
const inputShape = {
  query: z.string(),
  category: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
};

/**
 * `search_documents` ツールを `server` へ登録する。
 * カタログ読み込み → filters（query/category/type/tags）で絞り込み →
 * 各アイテムの実体有無を確認して `missing` を付与した上で JSON テキストとして返す。
 */
export function registerSearchDocuments(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'search_documents',
    {
      description: 'query（メタデータ）＋任意の3軸フィルタで設計文書を検索する。',
      inputSchema: inputShape,
    },
    async (args) => {
      const config = await ctx.loadCatalog();
      const filters = { query: args.query, category: args.category, type: args.type, tags: args.tags };
      const candidates = searchDocumentItems(config, filters);
      const existing = await resolveExistingPaths(
        ctx.store,
        candidates.map((item) => item.path),
      );
      const items = searchDocumentItems(config, filters, (p) => existing.has(p));
      return {
        content: [{ type: 'text', text: JSON.stringify({ items }, null, 2) }],
      };
    },
  );
}
