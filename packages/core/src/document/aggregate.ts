// InterHub-MCP core — folder/item のカタログ構造を横断集約し、matchesFilters が扱える
// 1次元の Document 配列に変換する（ISSUE-04）。categoryId は親 folder から各 item へ伝播する。
import type { InterHubConfig } from '../catalog/schema';
import type { FilterableDocument } from '../search/matches-filters';

/**
 * 横断集約後の 1 件のドキュメント。フィールドは matchesFilters の判定対象
 * {@link FilterableDocument} と完全一致させ、そのまま渡せるようにする。
 */
export type Document = FilterableDocument;

/**
 * folder.path と item.path を連結し、区切り文字・重複スラッシュ・先頭末尾スラッシュを正規化する。
 * `\` は `/` に統一し、連続するスラッシュは単一の `/` に圧縮する。
 */
function normalizePath(folderPath: string, itemPath: string): string {
  const joined = `${folderPath}/${itemPath}`;
  return joined
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
}

/**
 * config.folders[] を順に走査し、各 folder の items[] を展開して 1 次元の Document 配列にする。
 * categoryId は親 folder のものを各 item に伝播し、path は folder.path と item.path を正規化して連結する。
 */
export function aggregateDocuments(config: InterHubConfig): Document[] {
  const documents: Document[] = [];
  for (const folder of config.folders) {
    for (const item of folder.items) {
      documents.push({
        label: item.label,
        path: normalizePath(folder.path, item.path),
        classCode: item.classCode,
        tags: item.tags,
        categoryId: folder.categoryId,
      });
    }
  }
  return documents;
}
