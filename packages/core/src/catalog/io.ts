// InterHub-MCP core — interhub.config.json の読み書き（シリアライズ/デシリアライズ）。
// old_src/lib/config.ts の importConfig/exportConfig を挙動そのままに移植する（ISSUE-02）。
import { normalizeConfig } from './normalize';
import type { InterHubConfig } from './schema';

/**
 * {@link InterHubConfig} を interhub.config.json へ書き出すための
 * 整形済み JSON 文字列（インデント2スペース）に変換する。
 */
export function exportConfig(config: InterHubConfig): string {
  return JSON.stringify(config, null, 2);
}

/**
 * interhub.config.json の JSON 文字列を読み込み、{@link normalizeConfig} で
 * 正規化した {@link InterHubConfig} を返す。
 * JSON としてパース不能な場合のみ例外を投げる（呼び出し側でハンドリングする）。
 */
export function importConfig(json: string): InterHubConfig {
  const raw = JSON.parse(json) as unknown;
  return normalizeConfig(raw);
}
