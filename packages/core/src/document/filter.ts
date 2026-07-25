// InterHub-MCP core — Document[] への matchesFilters 適用の合成関数（ISSUE-04）。
import type { InterHubConfig } from '../catalog/schema';
import type { Document } from './aggregate';
import { matchesFilters, type DocumentFilters } from '../search/matches-filters';
import type { FileStore } from '../file-store';

/**
 * docs のうち filters（3軸 + query・全 AND）に合致するものだけを残す。
 * 各 doc の判定は既存 {@link matchesFilters} に委譲し、本関数は配列全体への合成のみを担う。
 */
export function filterDocuments(
  docs: Document[],
  filters: DocumentFilters,
  config: InterHubConfig,
): Document[] {
  return docs.filter((d) => matchesFilters(d, filters, config));
}

/**
 * docs のうち実ファイルとして存在するものだけを残す存在確認の受け口。
 * ISSUE-05 以降で store を用いた存在確認を実装する予定で、現段階は全件パススルーする。
 */
export async function filterExistingDocuments(
  docs: Document[],
  _store: FileStore,
): Promise<Document[]> {
  return docs;
}
