import type { InterHubConfig } from '../catalog/schema';

/**
 * 分類コード `data` として扱うデータ系拡張子。
 * docExt には .csv/.json/.xlsx/.xls も含まれるため、doc と data を分けるために先に判定する。
 */
const DATA_EXT = ['.csv', '.json', '.xlsx', '.xls'];

/**
 * ファイル名から拡張子（小文字・先頭ドット付き。例 `.md`）を返す。
 * 拡張子が無い場合は空文字を返す。
 */
export function extname(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return '';
  return name.slice(dot).toLowerCase();
}

/**
 * ファイル名の拡張子から分類コード id（doc/mock/img/data/other）を判定する。
 * 判定順: 拡張子なし→other、htmlExt→mock、imageExt→img、DATA_EXT→data、docExt→doc、いずれも該当なし→other。
 */
export function fileKind(name: string, settings: InterHubConfig['settings']): string {
  const ext = extname(name);
  if (!ext) return 'other';
  if (settings.htmlExt.includes(ext)) return 'mock';
  if (settings.imageExt.includes(ext)) return 'img';
  if (DATA_EXT.includes(ext)) return 'data';
  if (settings.docExt.includes(ext)) return 'doc';
  return 'other';
}
