// InterHub-MCP mcp-server — get_document ツール（ISSUE-08）。
// カタログに登録済みの document 1件を実体から読み込み、text/binary いずれかの形式で返す。
// transport 層のためユニットテスト対象外（tsc --noEmit・目視で品質担保）。
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { aggregateDocuments, mediaKind } from '@interhub-mcp/core';
import type { ToolContext } from './index';
import { ToolError } from '../errors';

/** get_document の入力スキーマ。path は root 相対の公開パス（`/` 区切り）で必須。 */
const inputShape = {
  path: z.string(),
};

/**
 * `get_document` ツールを `server` へ登録する。
 * 手順: ①カタログ読み込み → ②カタログ突合（未登録なら DOCUMENT_NOT_IN_CATALOG）→
 * ③返却形式判定（unsupported なら UNSUPPORTED_MEDIA）→ ④実体読み込み（実体無しは
 * DOCUMENT_MISSING_ON_DISK、root外は PATH_OUT_OF_ROOT のまま伝播）→
 * ⑤text は UTF-8 文字列、binary は base64 として JSON テキストで返す。
 */
export function registerGetDocument(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'get_document',
    {
      description: 'カタログ上の document を1件、実体から読み込んで内容を返す（text は UTF-8、binary は base64）。',
      inputSchema: inputShape,
    },
    async (args) => {
      const config = await ctx.loadCatalog();

      const documents = aggregateDocuments(config);
      const found = documents.some((d) => d.path === args.path);
      if (!found) {
        throw new ToolError('DOCUMENT_NOT_IN_CATALOG', `カタログに登録されていないパスです: ${args.path}`);
      }

      // mediaKind はファイル名想定のため、パス途中のドットを誤判定しないよう basename を渡す。
      const basename = args.path.slice(args.path.lastIndexOf('/') + 1);
      const kind = mediaKind(basename, config.settings);
      if (kind === 'unsupported') {
        throw new ToolError('UNSUPPORTED_MEDIA', 'PDF 等のテキスト抽出は未対応です');
      }

      let bytes: Uint8Array;
      try {
        bytes = await ctx.store.read(args.path);
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'ENOENT') {
          throw new ToolError('DOCUMENT_MISSING_ON_DISK', `カタログには存在しますが実体がありません: ${args.path}`);
        }
        // PATH_OUT_OF_ROOT を含め、それ以外のエラーはそのまま伝播する。
        throw err;
      }

      if (kind === 'text') {
        const text = new TextDecoder().decode(bytes);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ path: args.path, media: 'text', encoding: 'utf-8', content: text }, null, 2),
            },
          ],
        };
      }

      const base64 = Buffer.from(bytes).toString('base64');
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ path: args.path, media: 'binary', encoding: 'base64', content: base64 }, null, 2),
          },
        ],
      };
    },
  );
}
