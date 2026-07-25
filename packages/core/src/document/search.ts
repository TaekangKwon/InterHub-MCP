// InterHub-MCP core — search_documents ツールの純ロジック部分。
// aggregateDocuments で横断集約した Document を matchesFilters（query 含む3軸+query）で
// 絞り込み、MCP レスポンス向けの DocumentListItem に整形する（ISSUE-06系 B1: query→label 部分一致）。
import type { InterHubConfig } from '../catalog/schema';
import { collectDocumentItems, type DocumentListItem } from './list';

/** search_documents の絞り込み条件。query は必須、3軸は list_documents と同様に任意。 */
export interface SearchDocumentsFilters {
  query: string;
  category?: string;
  type?: string;
  tags?: string[];
}

/**
 * config を横断集約し、query を含む絞り込み・存在確認を適用した DocumentListItem[] を返す。
 * filters（query/category/type/tags）は matchesFilters に委譲して document を絞り込み、
 * 残った document のみ整形する。exists が渡された場合は、各アイテムの path が
 * 実体として存在しない（exists(path) === false）ときに missing: true を付ける。
 */
export function searchDocumentItems(
  config: InterHubConfig,
  filters: SearchDocumentsFilters,
  exists?: (path: string) => boolean,
): DocumentListItem[] {
  return collectDocumentItems(config, filters, exists);
}
