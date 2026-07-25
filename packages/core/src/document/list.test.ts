import { describe, it, expect } from 'vitest';
import { defaultConfig } from '../catalog/defaults';
import { listDocumentItems } from './list';
import type { Folder, FolderItem, InterHubConfig } from '../catalog/schema';

function buildItem(overrides: Partial<FolderItem> = {}): FolderItem {
  return {
    path: 'a.md',
    label: '文書A',
    classCode: 'doc',
    tags: ['t1'],
    ...overrides,
  };
}

function buildFolder(overrides: Partial<Folder> = {}): Folder {
  return {
    id: 'f1',
    categoryId: 'c1',
    label: 'フォルダ1',
    icon: '📁',
    path: 'docs',
    tags: [],
    items: [buildItem()],
    ...overrides,
  };
}

function buildConfig(folders: Folder[]): InterHubConfig {
  const config = defaultConfig();
  config.categories.push({ id: 'c1', label: '設計文書カテゴリ', icon: '📄' });
  config.tags.push({ id: 't1', label: 'タグ1', color: '#60a5fa' }, { id: 't2', label: 'タグ2', color: '#34d399' });
  config.folders.push(...folders);
  return config;
}

describe('listDocumentItems', () => {
  it('B1: filters 未指定で全 document を path/classCode/label/tags そのままに整形して返す', () => {
    const item = buildItem({ label: '設計書', path: 'x.md', classCode: 'doc', tags: ['t1', 't2'] });
    const folder = buildFolder({ categoryId: 'c1', path: 'docs', items: [item] });
    const config = buildConfig([folder]);

    const items = listDocumentItems(config);

    expect(items).toHaveLength(1);
    const result = items[0]!;
    expect(result.path).toBe('docs/x.md');
    expect(result.classCode).toBe('doc');
    expect(result.label).toBe('設計書');
    expect(result.tags).toEqual(['t1', 't2']);
  });

  it('B1: category は categoryId を config.categories から解決した label になる', () => {
    const folder = buildFolder({ categoryId: 'c1' });
    const config = buildConfig([folder]);

    const items = listDocumentItems(config);

    expect(items[0]!.category).toBe('設計文書カテゴリ');
  });

  it('B1: categoryId が解決できない場合は categoryId をそのまま category に入れる', () => {
    const folder = buildFolder({ categoryId: 'unknown-cat' });
    const config = buildConfig([folder]);

    const items = listDocumentItems(config);

    expect(items[0]!.category).toBe('unknown-cat');
  });

  it('B1: missing / exists 未指定なら missing は付かない', () => {
    const folder = buildFolder();
    const config = buildConfig([folder]);

    const items = listDocumentItems(config);

    expect(items[0]!.missing).toBeUndefined();
  });

  it('B1: filters に空オブジェクトを渡しても全件返す', () => {
    const folder1 = buildFolder({ id: 'f1', items: [buildItem({ label: 'A' })] });
    const folder2 = buildFolder({ id: 'f2', items: [buildItem({ label: 'B' })] });
    const config = buildConfig([folder1, folder2]);

    const items = listDocumentItems(config, {});

    expect(items.map((i) => i.label)).toEqual(['A', 'B']);
  });

  it('B2: exists(path) が false のアイテムに missing:true が付き、true のアイテムには付かない', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [
        buildItem({ label: 'あり', path: 'ok.md' }),
        buildItem({ label: 'なし', path: 'missing.md' }),
      ],
    });
    const config = buildConfig([folder]);
    const exists = (path: string): boolean => path !== 'docs/missing.md';

    const items = listDocumentItems(config, undefined, exists);

    expect(items).toHaveLength(2);
    expect(items.find((i) => i.label === 'あり')!.missing).toBeUndefined();
    expect(items.find((i) => i.label === 'なし')!.missing).toBe(true);
  });

  it('B3: type 指定で classCode が一致するアイテムのみ残る', () => {
    const folder = buildFolder({
      items: [
        buildItem({ label: 'doc文書', classCode: 'doc' }),
        buildItem({ label: 'mock文書', classCode: 'mock' }),
      ],
    });
    const config = buildConfig([folder]);

    const items = listDocumentItems(config, { type: 'doc' });

    expect(items.map((i) => i.label)).toEqual(['doc文書']);
  });

  it('B3: category を label 指定しても解決されて絞り込める', () => {
    const folder1 = buildFolder({ id: 'f1', categoryId: 'c1', items: [buildItem({ label: 'A' })] });
    const folder2 = buildFolder({
      id: 'f2',
      categoryId: 'unknown-cat',
      items: [buildItem({ label: 'B' })],
    });
    const config = buildConfig([folder1, folder2]);

    const items = listDocumentItems(config, { category: '設計文書カテゴリ' });

    expect(items.map((i) => i.label)).toEqual(['A']);
  });

  it('B3: tags 複数指定で AND 合致のみ残る', () => {
    const folder = buildFolder({
      items: [
        buildItem({ label: '両方', tags: ['t1', 't2'] }),
        buildItem({ label: '片方のみ', tags: ['t1'] }),
      ],
    });
    const config = buildConfig([folder]);

    const items = listDocumentItems(config, { tags: ['t1', 't2'] });

    expect(items.map((i) => i.label)).toEqual(['両方']);
  });
});
