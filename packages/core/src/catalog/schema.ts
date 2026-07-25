// InterHub-MCP core — interhub.config.json の zod スキーマ（ADR-0004: 単一の正）。
// TS 型は本ファイルの z.infer からのみ導出し、手書き型は持たない。
import { z } from 'zod';
import { defaultOtherCategory, defaultClassCodes, defaultSettings, CONFIG_VERSION } from './defaults';

/**
 * 「不正要素を除外する寛容配列」ヘルパ。
 * old_src の `value.filter(isValid...)` 相当で、配列でない入力は空配列へ、
 * 要素単位で safeParse に失敗したものは黙って除外する。
 */
const lenientArray = <T>(element: z.ZodType<T>) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((arr) =>
      arr.flatMap((x) => {
        const r = element.safeParse(x);
        return r.success ? [r.data] : [];
      }),
    );

/** カテゴリ（分類の大枠）。 */
export const CategorySchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.string(),
  desc: z.string().optional(),
});

/** 分類コード（拡張子から推定する種別バッジ）。 */
export const ClassCodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.string(),
  desc: z.string().optional(),
});

/** タグ。 */
export const TagSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.string(),
  desc: z.string().optional(),
});

/** フォルダ配下アイテム。 */
export const FolderItemSchema = z.object({
  path: z.string(),
  label: z.string(),
  classCode: z.string(),
  tags: z.array(z.string()),
  capped: z.boolean().optional().catch(undefined),
});

/** フォルダ。 */
export const FolderSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  label: z.string(),
  icon: z.string(),
  path: z.string(),
  tags: z.array(z.string()).catch([]),
  items: lenientArray(FolderItemSchema),
});

/**
 * カテゴリ配列。不正要素は除外し、`other` が存在しなければ既定の `other` を追加する。
 */
export const CategoriesSchema = lenientArray(CategorySchema).transform((list) =>
  list.some((c) => c.id === 'other') ? list : [...list, defaultOtherCategory()],
);

/**
 * 分類コード配列。不正要素は除外し、`other` が存在しなければ既定の `other` を追加する。
 */
export const ClassCodesSchema = lenientArray(ClassCodeSchema).transform((list) => {
  if (list.some((c) => c.id === 'other')) return list;
  const fallbackOther = defaultClassCodes().find((c) => c.id === 'other');
  return fallbackOther ? [...list, fallbackOther] : list;
});

/** タグ配列。不正要素は除外する。 */
export const TagsSchema = lenientArray(TagSchema);

/** フォルダ配列。不正要素は除外する。 */
export const FoldersSchema = lenientArray(FolderSchema);

/** プロジェクト情報。フィールド単位で不正なら既定値へ補完する。 */
export const ProjectSchema = z
  .object({
    name: z.string().catch(''),
    description: z.string().catch(''),
  })
  .catch({ name: '', description: '' });

/** 動作設定。フィールド単位で不正なら既定値へ補完する。 */
export const SettingsSchema = z
  .object({
    relativeBaseFromHub: z.string().catch(''),
    excludeDirs: z.array(z.string()).catch(defaultSettings().excludeDirs),
    htmlExt: z.array(z.string()).catch(defaultSettings().htmlExt),
    imageExt: z.array(z.string()).catch(defaultSettings().imageExt),
    docExt: z.array(z.string()).catch(defaultSettings().docExt),
  })
  .catch(defaultSettings());

/**
 * `InterHubConfigSchema` 自体の既定フォールバック値。
 * `defaultConfig()`（defaults.ts）と同一の組立てだが、
 * `InterHubConfig`（本ファイルの z.infer 型）への型依存を作らないよう、
 * ここでは `defaultConfig()` を呼ばず個々の既定値関数から直接組み立てる
 * （呼び出すと `InterHubConfigSchema` の型推論が自身を参照する循環になるため）。
 */
function fallbackConfig() {
  return {
    version: CONFIG_VERSION,
    project: { name: '', description: '' },
    settings: defaultSettings(),
    categories: [defaultOtherCategory()],
    classCodes: defaultClassCodes(),
    tags: [],
    folders: [],
  };
}

/**
 * interhub.config.json の全体スキーマ。
 * `version` は入力に関わらず {@link CONFIG_VERSION} に固定し、
 * 非オブジェクト入力・想定外の例外は全体を既定値へフォールバックする。
 * 壊れた設定ファイルでも起動を継続できることを優先する（old_src `normalizeConfig` 方針を踏襲）。
 */
export const InterHubConfigSchema = z
  .object({
    // zod v4 では z.unknown().transform() が object 内で missing キーを
    // nonoptional 扱いしてしまう既知の挙動があるため、.optional() で明示的に許容する。
    version: z.unknown().optional().transform(() => CONFIG_VERSION),
    project: ProjectSchema,
    settings: SettingsSchema,
    categories: CategoriesSchema,
    classCodes: ClassCodesSchema,
    tags: TagsSchema,
    folders: FoldersSchema,
  })
  .catch(fallbackConfig());

export type InterHubConfig = z.infer<typeof InterHubConfigSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type ClassCode = z.infer<typeof ClassCodeSchema>;
export type Tag = z.infer<typeof TagSchema>;
export type Folder = z.infer<typeof FolderSchema>;
export type FolderItem = z.infer<typeof FolderItemSchema>;
