// InterHub-MCP core — ファイルアクセスの環境中立インターフェース（PLAN-03 §3.3）。
// core は DOM API / Node API を直接触らず、拡張機能（File System Access API）と
// mcp-server（node:fs/promises）は本 IF の薄いアダプタとしてのみ実装を提供する。

/** `FileStore.list` が返す 1 件のエントリ。path はルート相対・`/` 区切り。 */
export interface FileEntry {
  path: string;
  isDirectory: boolean;
}

/**
 * カタログ正本（.interhub/catalog.json）および対象フォルダ配下のファイルへ
 * アクセスするための環境中立インターフェース。
 * 実装は extension（File System Access API）・mcp-server（node:fs/promises）に限定する。
 */
export interface FileStore {
  /** subdir 配下（省略時はルート）の直下エントリ一覧を返す。 */
  list(subdir?: string): Promise<FileEntry[]>;
  /** path のファイル内容を読み出す。 */
  read(path: string): Promise<Uint8Array>;
  /** path へ内容を書き込む（存在しなければ作成）。 */
  write(path: string, data: Uint8Array): Promise<void>;
}
