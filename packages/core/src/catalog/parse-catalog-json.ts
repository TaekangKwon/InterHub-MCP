// InterHub-MCP core — interhub.config.json 文字列の安全なパース。
// importConfig を try/catch で包み、例外を投げずに判別可能ユニオンで結果を返す。
import { importConfig } from './io';
import type { InterHubConfig } from './schema';

/**
 * {@link parseCatalogJson} の結果を表す判別可能ユニオン。
 * 成功時は `ok: true` と正規化済みの {@link InterHubConfig} を、
 * 失敗時は `ok: false` と中立な理由コードを返す。
 */
export type ParseCatalogResult =
  | { ok: true; config: InterHubConfig }
  | { ok: false; reason: 'invalid-json' };

/**
 * interhub.config.json の JSON 文字列をパースする。
 * {@link importConfig} を呼び出し、JSON パース不能など例外が発生した場合は
 * 例外を投げずに `{ ok: false, reason: 'invalid-json' }` を返す。
 */
export function parseCatalogJson(raw: string): ParseCatalogResult {
  try {
    const config = importConfig(raw);
    return { ok: true, config };
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }
}
