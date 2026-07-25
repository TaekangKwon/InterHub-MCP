// InterHub-MCP core — list_documents ツールの純ロジック部分。
// aggregateDocuments で横断集約した Document を、MCP レスポンス向けの
// DocumentListItem に整形する（ISSUE-06 系 B1: filters 未指定時の全件整形）。
import type { InterHubConfig } from '../catalog/schema';
import { aggregateDocuments } from './aggregate';
import { matchesFilters, type DocumentFilters } from '../search/matches-filters';

/** list_documents の絞り込み条件。3軸のみで query は扱わない。 */
export interface ListDocumentsFilters {
  category?: string;
  type?: string;
  tags?: string[];
}

/** list_documents が返す 1 件分の整形済みドキュメント。 */
export interface DocumentListItem {
  path: string;
  classCode: string;
  label: string;
  tags: string[];
  category?: string;
  missing?: boolean;
}

/**
 * config を横断集約し、filters（matchesFilters の3軸+query）・存在確認を適用した
 * DocumentListItem[] を返す共有整形パイプライン。listDocumentItems / searchDocumentItems
 * の重複整形ロジックをここに集約する。exists が渡された場合は、各アイテムの path が
 * 実体として存在しない（exists(path) === false）ときに missing: true を付ける。
 * missing なアイテムも結果から除外はしない（乖離をフラグ表示するのみ）。
 */
export function collectDocumentItems(
  config: InterHubConfig,
  filters: DocumentFilters,
  exists?: (path: string) => boolean,
): DocumentListItem[] {
  return aggregateDocuments(config)
    .filter((doc) => matchesFilters(doc, filters, config))
    .map((doc) => {
      const item: DocumentListItem = {
        path: doc.path,
        classCode: doc.classCode,
        label: doc.label,
        tags: doc.tags,
      };
      if (doc.categoryId) {
        const found = config.categories.find((c) => c.id === doc.categoryId);
        item.category = found ? found.label : doc.categoryId;
      }
      if (exists && !exists(doc.path)) {
        item.missing = true;
      }
      return item;
    });
}

/**
 * config を横断集約し、絞り込み・存在確認を適用した DocumentListItem[] を返す。
 * filters（category/type/tags）は matchesFilters に委譲して document を絞り込み、
 * 残った document のみ整形する。exists が渡された場合は、各アイテムの path が
 * 実体として存在しない（exists(path) === false）ときに missing: true を付ける。
 * missing なアイテムも結果から除外はしない（乖離をフラグ表示するのみ）。
 */
export function listDocumentItems(
  config: InterHubConfig,
  filters?: ListDocumentsFilters,
  exists?: (path: string) => boolean,
): DocumentListItem[] {
  return collectDocumentItems(config, filters ?? {}, exists);
}
