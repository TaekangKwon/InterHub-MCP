// InterHub-MCP core — interhub.config.json の既定値。
// old_src/lib/config.ts の defaultConfig 系を挙動そのままに移植する（ISSUE-02）。
import type { Category, ClassCode, InterHubConfig } from './schema';

/** interhub.config.json の現行スキーマ版。 */
export const CONFIG_VERSION = 1;

/** interhub.config.json のファイル名（PLAN-06 準拠）。 */
export const CONFIG_FILENAME = 'interhub.config.json';

/** カタログ正本を格納するディレクトリ名（対象フォルダ直下）。 */
export const HUB_DIR = '.interhub';

/**
 * `other` カテゴリの既定値。`normalizeConfig` でも欠損時の補完に使う。
 */
export function defaultOtherCategory(): Category {
  return { id: 'other', label: 'その他', icon: '📦', desc: '未分類' };
}

/**
 * 既定の分類コード一覧（拡張子から推定する種別バッジ）。
 * `other` は削除不可の固定枠として必ず含める。
 */
export function defaultClassCodes(): ClassCode[] {
  return [
    { id: 'doc', label: '設計文書', color: '#60a5fa', desc: 'Markdown/PDF 等のドキュメント' },
    { id: 'mock', label: 'モックHTML', color: '#f59e0b', desc: '画面モックアップ HTML' },
    { id: 'img', label: '画像素材', color: '#34d399', desc: '画像・アイコン・スクリーンショット' },
    { id: 'data', label: 'データ', color: '#a78bfa', desc: 'JSON/CSV 等のデータ' },
    { id: 'other', label: 'その他', color: '#94a3b8', desc: '上記以外' },
  ];
}

/**
 * 既定の動作設定値。
 * 戻り値の型注釈をあえて付けない（構造的に推論させる）ことで、
 * `InterHubConfig`（schema.ts・z.infer 由来）への型依存を作らない。
 * schema.ts 側の `SettingsSchema` が各フィールドの既定補完値として
 * このまま利用できるようにするための設計（型の循環参照回避）。
 */
export function defaultSettings() {
  return {
    relativeBaseFromHub: '',
    excludeDirs: ['node_modules', '.git', '.next', 'dist', 'build', 'coverage'],
    htmlExt: ['.html', '.htm'],
    imageExt: ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif'],
    docExt: ['.md', '.mdx', '.pdf', '.txt', '.csv', '.json', '.xlsx', '.xls'],
  };
}

/**
 * プロジェクト新規作成時の既定 InterHubConfig を生成する。
 * old_src/interhub/interhub.md の `defaultConfig()` 仕様に準拠。
 */
export function defaultConfig(name?: string): InterHubConfig {
  return {
    version: CONFIG_VERSION,
    project: { name: name ?? '', description: '' },
    settings: defaultSettings(),
    categories: [defaultOtherCategory()],
    classCodes: defaultClassCodes(),
    tags: [],
    folders: [],
  };
}
