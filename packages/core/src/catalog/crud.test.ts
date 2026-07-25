import { describe, it, expect } from 'vitest';
import { defaultConfig } from './defaults';
import type { Folder, FolderItem } from './schema';
import {
  addCategory,
  removeCategory,
  updateFolder,
  addClassCode,
  removeClassCode,
  addTagsFromInput,
  removeTag,
  toggleItemTag,
  toggleFolderTag,
  moveCategory,
} from './crud';

/** テスト用の最小 Folder を組み立てるヘルパ。 */
function makeFolder(overrides: Partial<Folder> = {}): Folder {
  return {
    id: 'f1',
    categoryId: 'other',
    label: 'folder',
    icon: '📁',
    path: '/f1',
    tags: [],
    items: [],
    ...overrides,
  };
}

/** テスト用の最小 FolderItem を組み立てるヘルパ。 */
function makeItem(overrides: Partial<FolderItem> = {}): FolderItem {
  return {
    path: '/f1/a.md',
    label: 'a.md',
    classCode: 'other',
    tags: [],
    ...overrides,
  };
}

describe('crud', () => {
  it('addCategory はカテゴリを追加し返り値の label/icon が一致する', () => {
    const config = defaultConfig();
    const category = addCategory(config, { label: '要件', icon: '📝' });
    expect(category.label).toBe('要件');
    expect(category.icon).toBe('📝');
    expect(typeof category.id).toBe('string');
    expect(category.id.length).toBeGreaterThan(0);
    expect(config.categories).toContainEqual(category);
  });

  it('addCategory を2回呼ぶと id が異なる', () => {
    const config = defaultConfig();
    const c1 = addCategory(config, { label: 'A', icon: '📝' });
    const c2 = addCategory(config, { label: 'B', icon: '📝' });
    expect(c1.id).not.toBe(c2.id);
  });

  it('removeCategory は other を削除できない', () => {
    const config = defaultConfig();
    expect(removeCategory(config, 'other')).toBe(false);
    expect(config.categories.some((c) => c.id === 'other')).toBe(true);
  });

  it('removeCategory は存在しない id で false を返す', () => {
    const config = defaultConfig();
    expect(removeCategory(config, 'nope')).toBe(false);
  });

  it('removeCategory はカテゴリを削除し所属 folder を other へ再割当する', () => {
    const config = defaultConfig();
    const c = addCategory(config, { label: '要件', icon: '📝' });
    config.folders.push(makeFolder({ categoryId: c.id }));

    expect(removeCategory(config, c.id)).toBe(true);
    expect(config.categories.some((x) => x.id === c.id)).toBe(false);
    expect(config.folders[0]?.categoryId).toBe('other');
  });

  it('updateFolder は既存 folder に patch を反映する', () => {
    const config = defaultConfig();
    config.folders.push(makeFolder());
    updateFolder(config, 'f1', { label: '新ラベル' });
    expect(config.folders[0]?.label).toBe('新ラベル');
  });

  it('updateFolder は存在しない id で throw せず no-op', () => {
    const config = defaultConfig();
    config.folders.push(makeFolder());
    expect(() => updateFolder(config, 'nope', { label: 'x' })).not.toThrow();
    expect(config.folders[0]?.label).toBe('folder');
  });

  it('addClassCode は分類コードを追加する', () => {
    const config = defaultConfig();
    const cc = addClassCode(config, { label: '仕様書', color: '#111111' });
    expect(cc.label).toBe('仕様書');
    expect(cc.color).toBe('#111111');
    expect(config.classCodes).toContainEqual(cc);
  });

  it('removeClassCode は other を削除できない', () => {
    const config = defaultConfig();
    expect(removeClassCode(config, 'other')).toBe(false);
  });

  it('removeClassCode は分類コードを削除し該当 item の classCode を other へ再割当する', () => {
    const config = defaultConfig();
    const cc = addClassCode(config, { label: '仕様書', color: '#111111' });
    config.folders.push(makeFolder({ items: [makeItem({ classCode: cc.id })] }));

    expect(removeClassCode(config, cc.id)).toBe(true);
    expect(config.classCodes.some((x) => x.id === cc.id)).toBe(false);
    expect(config.folders[0]?.items[0]?.classCode).toBe('other');
  });

  it('addTagsFromInput は区切り文字と先頭#を処理して重複なく追加する', () => {
    const config = defaultConfig();
    const added = addTagsFromInput(config, '#重要, 完了　作業中');
    expect(added).toHaveLength(3);
    expect(added.map((t) => t.label)).toEqual(['重要', '完了', '作業中']);
    expect(config.tags).toHaveLength(3);
  });

  it('addTagsFromInput は既存ラベルを重複追加しない', () => {
    const config = defaultConfig();
    addTagsFromInput(config, '重要');
    const added = addTagsFromInput(config, '重要');
    expect(added).toHaveLength(0);
    expect(config.tags).toHaveLength(1);
  });

  it('removeTag はタグを削除し folder/item の参照からも取り除く', () => {
    const config = defaultConfig();
    const [tag] = addTagsFromInput(config, '重要');
    const folder = makeFolder({ tags: [tag!.id], items: [makeItem({ tags: [tag!.id] })] });
    config.folders.push(folder);

    expect(removeTag(config, tag!.id)).toBe(true);
    expect(config.tags.some((t) => t.id === tag!.id)).toBe(false);
    expect(config.folders[0]?.tags).not.toContain(tag!.id);
    expect(config.folders[0]?.items[0]?.tags).not.toContain(tag!.id);
  });

  it('toggleItemTag は未付与なら付与し再度呼ぶと解除する', () => {
    const item = makeItem();
    toggleItemTag(item, 't1');
    expect(item.tags).toContain('t1');
    toggleItemTag(item, 't1');
    expect(item.tags).not.toContain('t1');
  });

  it('toggleFolderTag は未付与なら付与し再度呼ぶと解除する', () => {
    const folder = makeFolder();
    toggleFolderTag(folder, 't1');
    expect(folder.tags).toContain('t1');
    toggleFolderTag(folder, 't1');
    expect(folder.tags).not.toContain('t1');
  });

  it('moveCategory は dir=1 で並びを入替える', () => {
    const config = defaultConfig();
    config.categories = [
      { id: 'a', label: 'A', icon: '📁' },
      { id: 'b', label: 'B', icon: '📁' },
      { id: 'c', label: 'C', icon: '📁' },
    ];
    expect(moveCategory(config, 'a', 1)).toBe(true);
    expect(config.categories.map((c) => c.id)).toEqual(['b', 'a', 'c']);
  });

  it('moveCategory は端で範囲外方向に動かすと false', () => {
    const config = defaultConfig();
    config.categories = [
      { id: 'a', label: 'A', icon: '📁' },
      { id: 'b', label: 'B', icon: '📁' },
    ];
    expect(moveCategory(config, 'a', -1)).toBe(false);
    expect(moveCategory(config, 'b', 1)).toBe(false);
  });
});
