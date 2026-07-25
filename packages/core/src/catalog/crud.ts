// InterHub-MCP core — 分類資産（カテゴリ/分類コード/タグ/フォルダ）の CRUD ヘルパ。
// old_src/lib/config.ts の挙動をそのまま移植する（ISSUE-03）。crypto.randomUUID() は newId() 経由に置換。
import type { Category, ClassCode, Tag, Folder, FolderItem, InterHubConfig } from './schema';
import { newId } from './id';

const TAG_PALETTE: string[] = [
  '#60a5fa', '#f59e0b', '#34d399', '#a78bfa',
  '#f472b6', '#22d3ee', '#fbbf24', '#f87171',
];

/** カテゴリを追加して返す。 */
export function addCategory(
  config: InterHubConfig,
  params: { label: string; icon: string; desc?: string },
): Category {
  const category: Category = {
    id: newId(),
    label: params.label,
    icon: params.icon,
    ...(params.desc ? { desc: params.desc } : {}),
  };
  config.categories.push(category);
  return category;
}

/** 指定 id の folder に patch を適用する。存在しなければ何もしない。 */
export function updateFolder(
  config: InterHubConfig,
  id: string,
  patch: Partial<Pick<Folder, 'label' | 'icon' | 'categoryId' | 'tags'>>,
): void {
  const folder = config.folders.find((f) => f.id === id);
  if (!folder) return;
  Object.assign(folder, patch);
}

/** 指定 id のカテゴリに patch を適用する。存在しなければ何もしない。 */
export function updateCategory(
  config: InterHubConfig,
  id: string,
  patch: Partial<Omit<Category, 'id'>>,
): void {
  const category = config.categories.find((c) => c.id === id);
  if (!category) return;
  Object.assign(category, patch);
}

/** カテゴリを削除する。'other' は削除不可。削除時は所属 folder を 'other' へ再割当。 */
export function removeCategory(config: InterHubConfig, id: string): boolean {
  if (id === 'other') return false;
  const index = config.categories.findIndex((c) => c.id === id);
  if (index === -1) return false;
  config.categories.splice(index, 1);
  for (const folder of config.folders) {
    if (folder.categoryId === id) folder.categoryId = 'other';
  }
  return true;
}

/** カテゴリを dir(-1/1) 方向に1つ移動する。端なら false。 */
export function moveCategory(config: InterHubConfig, id: string, dir: -1 | 1): boolean {
  const from = config.categories.findIndex((c) => c.id === id);
  if (from === -1) return false;
  const to = from + dir;
  if (to < 0 || to >= config.categories.length) return false;
  const [moved] = config.categories.splice(from, 1);
  if (!moved) return false;
  config.categories.splice(to, 0, moved);
  return true;
}

/** カテゴリを toIndex 位置へ並べ替える。 */
export function reorderCategory(config: InterHubConfig, id: string, toIndex: number): boolean {
  const from = config.categories.findIndex((c) => c.id === id);
  if (from === -1) return false;
  const [moved] = config.categories.splice(from, 1);
  if (!moved) return false;
  const clamped = Math.max(0, Math.min(toIndex, config.categories.length));
  config.categories.splice(clamped, 0, moved);
  return true;
}

/** 分類コードを追加して返す。 */
export function addClassCode(
  config: InterHubConfig,
  params: { label: string; color: string; desc?: string },
): ClassCode {
  const classCode: ClassCode = {
    id: newId(),
    label: params.label,
    color: params.color,
    ...(params.desc ? { desc: params.desc } : {}),
  };
  config.classCodes.push(classCode);
  return classCode;
}

/** 指定 id の分類コードに patch を適用する。存在しなければ何もしない。 */
export function updateClassCode(
  config: InterHubConfig,
  id: string,
  patch: Partial<Omit<ClassCode, 'id'>>,
): void {
  const classCode = config.classCodes.find((c) => c.id === id);
  if (!classCode) return;
  Object.assign(classCode, patch);
}

/** 分類コードを削除する。'other' は削除不可。削除時は該当 item の classCode を 'other' へ再割当。 */
export function removeClassCode(config: InterHubConfig, id: string): boolean {
  if (id === 'other') return false;
  const index = config.classCodes.findIndex((c) => c.id === id);
  if (index === -1) return false;
  config.classCodes.splice(index, 1);
  for (const folder of config.folders) {
    for (const item of folder.items) {
      if (item.classCode === id) item.classCode = 'other';
    }
  }
  return true;
}

/** 入力文字列（空白/カンマ/読点区切り・先頭#除去）からタグを重複なく追加し、追加分を返す。 */
export function addTagsFromInput(config: InterHubConfig, input: string): Tag[] {
  const rawLabels = input
    .split(/[\s,、，]+/)
    .map((s) => s.trim().replace(/^[#＃]+/, '').trim())
    .filter((s) => s.length > 0);

  const added: Tag[] = [];
  let paletteIndex = config.tags.length;
  for (const label of rawLabels) {
    const exists =
      config.tags.some((t) => t.label === label) || added.some((t) => t.label === label);
    if (exists) continue;
    const tag: Tag = {
      id: newId(),
      label,
      color: TAG_PALETTE[paletteIndex % TAG_PALETTE.length] ?? TAG_PALETTE[0]!,
    };
    paletteIndex += 1;
    config.tags.push(tag);
    added.push(tag);
  }
  return added;
}

/** 指定 id のタグに patch を適用する。存在しなければ何もしない。 */
export function updateTag(
  config: InterHubConfig,
  id: string,
  patch: Partial<Omit<Tag, 'id'>>,
): void {
  const tag = config.tags.find((t) => t.id === id);
  if (!tag) return;
  Object.assign(tag, patch);
}

/** タグを削除し、全 folder / item の tags 参照からも取り除く。 */
export function removeTag(config: InterHubConfig, id: string): boolean {
  const index = config.tags.findIndex((t) => t.id === id);
  if (index === -1) return false;
  config.tags.splice(index, 1);
  for (const folder of config.folders) {
    folder.tags = folder.tags.filter((tagId) => tagId !== id);
    for (const item of folder.items) {
      item.tags = item.tags.filter((tagId) => tagId !== id);
    }
  }
  return true;
}

/** item のタグ付与/解除をトグルする。 */
export function toggleItemTag(item: FolderItem, tagId: string): void {
  const index = item.tags.indexOf(tagId);
  if (index === -1) {
    item.tags.push(tagId);
  } else {
    item.tags.splice(index, 1);
  }
}

/** folder のタグ付与/解除をトグルする。 */
export function toggleFolderTag(folder: Folder, tagId: string): void {
  if (!folder.tags.includes(tagId)) {
    folder.tags.push(tagId);
  } else {
    folder.tags = folder.tags.filter((t) => t !== tagId);
  }
}
