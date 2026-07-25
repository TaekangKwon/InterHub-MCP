import type { Category, ClassCode } from './schema';

type PresetCategoryEntry = Omit<Category, 'id'>;
type PresetClassCodeEntry = Omit<ClassCode, 'id'>;

export const PRESET_CATEGORIES: PresetCategoryEntry[] = [
  { label: '設計文書', icon: '📄', desc: '仕様・設計・要件' },
  { label: '画面設計・モック', icon: '🖼', desc: '画面モックアップ HTML' },
  { label: 'ドキュメント', icon: '📚', desc: 'ガイド・手順・README' },
  { label: '要件・仕様', icon: '📋', desc: 'PRD・要求仕様' },
  { label: 'ソースコード', icon: '💻', desc: '実装コード' },
  { label: '素材・アセット', icon: '🎨', desc: '画像・アイコン・図' },
  { label: '調査・リサーチ', icon: '🔍', desc: '調査メモ・参考資料' },
  { label: '議事録・メモ', icon: '📝', desc: '会議録・作業メモ' },
  { label: '意思決定・ADR', icon: '⚖️', desc: 'アーキテクチャ判断記録' },
  { label: 'アーカイブ', icon: '🗄', desc: '旧版・保管' },
];

export const PRESET_CLASSCODES: PresetClassCodeEntry[] = [
  { label: '仕様書', color: '#38bdf8', desc: 'PRD・要件・仕様' },
  { label: '図・ダイアグラム', color: '#22d3ee', desc: 'フロー図・構成図' },
  { label: 'スライド', color: '#fb7185', desc: 'プレゼン資料' },
  { label: '表計算', color: '#4ade80', desc: 'Excel/CSV 集計' },
  { label: '動画', color: '#f472b6', desc: '録画・デモ動画' },
  { label: '音声', color: '#c084fc', desc: '音声・録音' },
  { label: '設定ファイル', color: '#facc15', desc: '設定・定義ファイル' },
  { label: 'アーカイブ', color: '#94a3b8', desc: 'zip 等の圧縮・保管' },
];

export const PRESET_TAGS = [
  '重要', '要確認', 'レビュー待ち', '作業中', '完了', '保留',
  '最新', '旧版', '参考', 'お気に入り', 'TODO', '破棄予定',
] as const;

/** items に label が（大文字小文字を無視して）既に存在するかを判定する。 */
export function presetLabelExists(
  items: ReadonlyArray<{ label: string }>,
  label: string,
): boolean {
  const target = label.toLowerCase();
  return items.some((item) => item.label.toLowerCase() === target);
}
