import type { InterHubConfig } from '../catalog/schema';
import { extname, fileKind } from './file-kind';

/** get_document 取得時の返却形式。 */
export type MediaKind = 'text' | 'binary' | 'unsupported';

/** data 分類のうちテキストとして扱う拡張子（それ以外の data 系は binary 扱い）。 */
const TEXT_DATA_EXT = ['.csv', '.json'];

/**
 * ファイル名の実拡張子から get_document の返却形式（MediaKind）を判定する（ISSUE-08）。
 * doc テキスト系（.md/.mdx/.txt）・mock（.html/.htm）・data テキスト系（.csv/.json）は 'text'。
 * img 系（.png/.svg 等）・data バイナリ系（.xlsx/.xls）・未知拡張子（other）は 'binary'（安全側の既定：
 * テキストと断定できないものは生バイトで返す）。
 */
export function mediaKind(name: string, settings: InterHubConfig['settings']): MediaKind {
  const ext = extname(name);
  if (ext === '.pdf') return 'unsupported';
  const kind = fileKind(name, settings);
  if (kind === 'doc' || kind === 'mock') return 'text';
  if (kind === 'data') {
    return TEXT_DATA_EXT.includes(ext) ? 'text' : 'binary';
  }
  // img・other（未知拡張子）はテキストと断定できないため、安全側の既定として binary（生バイト）を返す。
  return 'binary';
}
