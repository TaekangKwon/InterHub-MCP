// InterHub-MCP mcp-server — MCP ツール登録の受け口。
// list_documents（ISSUE-06）・search_documents（ISSUE-07）・get_document（ISSUE-08）は実装済み。
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { FileStore, InterHubConfig } from '@interhub-mcp/core';
import { registerListDocuments } from './list-documents';
import { registerSearchDocuments } from './search-documents';
import { registerGetDocument } from './get-document';

/** ツール実装が共通で必要とする依存（FileStore・カタログ読み込み関数）。 */
export interface ToolContext {
  store: FileStore;
  loadCatalog: () => Promise<InterHubConfig>;
}

/**
 * `server` へ MCP ツールを登録する。
 * ISSUE-06 で list_documents、ISSUE-07 で search_documents、ISSUE-08 で get_document を登録済み。
 */
export function registerTools(server: McpServer, ctx: ToolContext): void {
  registerListDocuments(server, ctx);
  registerSearchDocuments(server, ctx);
  registerGetDocument(server, ctx);
}
