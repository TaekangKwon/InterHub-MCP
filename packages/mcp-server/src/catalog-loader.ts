// InterHub-MCP mcp-server — カタログ正本（.interhub/interhub.config.json）の読み込み。
// core の中立な結果（ParseCatalogResult・fs 例外）を MCP のエラーコードへ境界変換する。
import type { FileStore, InterHubConfig } from '@interhub-mcp/core';
import { CONFIG_FILENAME, HUB_DIR, parseCatalogJson } from '@interhub-mcp/core';
import { ToolError } from './errors';

/**
 * `FileStore` からカタログ正本（`${HUB_DIR}/${CONFIG_FILENAME}`）を読み込み、
 * 正規化済みの {@link InterHubConfig} を返す。
 * ファイル未検出は `CATALOG_NOT_FOUND`、JSON パース不能は `CATALOG_INVALID_JSON` として
 * {@link ToolError} を投げる。
 */
export async function loadCatalog(store: FileStore): Promise<InterHubConfig> {
  const relPath = `${HUB_DIR}/${CONFIG_FILENAME}`;

  let bytes: Uint8Array;
  try {
    bytes = await store.read(relPath);
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      throw new ToolError('CATALOG_NOT_FOUND', `カタログが見つかりません: ${relPath}`);
    }
    throw err;
  }

  const raw = new TextDecoder().decode(bytes);
  const result = parseCatalogJson(raw);
  if (!result.ok) {
    throw new ToolError('CATALOG_INVALID_JSON', `カタログの JSON が不正です: ${relPath}`);
  }
  return result.config;
}
