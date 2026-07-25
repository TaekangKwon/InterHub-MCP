import type { InterHubConfig } from '../catalog/schema';
import { resolveId } from './resolve-id';

/**
 * matchesFilters が判定する対象。FolderItem に所属 folder 由来の categoryId を伝播したもの。
 * （categoryId の伝播＝横断集約は ISSUE-04 の責務。ここでは受け取って判定するのみ。）
 */
export interface FilterableDocument {
  label: string;
  path: string;
  classCode: string;
  tags: string[];
  categoryId: string;
}

/**
 * MCP フィルタの3軸 + query。全軸 AND 合成。未指定（undefined / 空配列）の軸は素通しする。
 * category / tags は id・label のどちらでも指定可（resolveId で解決）。type は classCode の完全一致。
 */
export interface DocumentFilters {
  query?: string;
  category?: string;
  type?: string;
  tags?: string[];
}

/** doc が filters の全条件（AND）に合致するかを判定する。 */
export function matchesFilters(
  doc: FilterableDocument,
  filters: DocumentFilters,
  config: InterHubConfig,
): boolean {
  const query = filters.query?.trim().toLowerCase();
  if (query) {
    const hit =
      doc.label.toLowerCase().includes(query) || doc.path.toLowerCase().includes(query);
    if (!hit) return false;
  }
  if (filters.type && doc.classCode !== filters.type) return false;
  if (filters.category) {
    const resolved = resolveId(config.categories, filters.category);
    if (doc.categoryId !== resolved) return false;
  }
  if (filters.tags && filters.tags.length > 0) {
    for (const t of filters.tags) {
      const resolved = resolveId(config.tags, t);
      if (!resolved || !doc.tags.includes(resolved)) return false;
    }
  }
  return true;
}
