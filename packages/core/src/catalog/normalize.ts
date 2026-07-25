// InterHub-MCP core — 任意の入力値を InterHubConfig へ正規化する。
import { InterHubConfigSchema, type InterHubConfig } from './schema';

/**
 * 任意の入力値を妥当な {@link InterHubConfig} へ正規化する。
 * 欠損・不正な値は既定値で補完し、`categories`/`classCodes` には
 * 必ず `id === 'other'` の要素が存在することを保証する。
 * {@link InterHubConfigSchema} の全ノードに `.catch` を備えているため、
 * この関数は例外を投げない（壊れた設定ファイルでも起動を継続できることを優先する）。
 */
export function normalizeConfig(raw: unknown): InterHubConfig {
  return InterHubConfigSchema.parse(raw);
}
