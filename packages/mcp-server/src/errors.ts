// InterHub-MCP mcp-server — MCP ツール共通のエラー型（ISSUE-05）。
// core の中立な結果（ok/reason 等）を MCP 応答向けのエラーコードへ境界変換する際に使う。
// get_document 系の追加コードは ISSUE-08 で拡張済み。

/** MCP ツールが返すエラーコード（ISSUE-05 の基盤3種 + ISSUE-08 の get_document 用3種）。 */
export type ToolErrorCode =
  | 'CATALOG_NOT_FOUND'
  | 'CATALOG_INVALID_JSON'
  | 'PATH_OUT_OF_ROOT'
  | 'DOCUMENT_NOT_IN_CATALOG'
  | 'DOCUMENT_MISSING_ON_DISK'
  | 'UNSUPPORTED_MEDIA';

/** ツール実行時のエラーを表す。`code` で機械判定し、`message` は人が読む説明。 */
export class ToolError extends Error {
  readonly code: ToolErrorCode;

  constructor(code: ToolErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'ToolError';
    this.code = code;
  }
}
