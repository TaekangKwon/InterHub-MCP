import { describe, it, expect } from 'vitest';
import { defaultConfig } from '../catalog/defaults';
import { searchDocumentItems } from './search';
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

describe('searchDocumentItems', () => {
  it('B1: query が label に部分一致する document のみ返す', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [
        buildItem({ label: '設計書ドラフト', path: 'draft.md' }),
        buildItem({ label: 'モック一覧', path: 'mock.md' }),
      ],
    });
    const config = buildConfig([folder]);

    const items = searchDocumentItems(config, { query: '設計' });

    expect(items).toHaveLength(1);
    const result = items[0]!;
    expect(result.label).toBe('設計書ドラフト');
    expect(result.path).toBe('docs/draft.md');
    expect(result.classCode).toBe('doc');
    expect(result.tags).toEqual(['t1']);
  });

  it('B2: query が path に部分一致する document のみ返す（label は不一致）', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [
        buildItem({ label: '一覧画面', path: 'screens/list.md' }),
        buildItem({ label: '詳細画面', path: 'screens/detail.md' }),
      ],
    });
    const config = buildConfig([folder]);

    const items = searchDocumentItems(config, { query: 'detail' });

    expect(items).toHaveLength(1);
    expect(items[0]!.path).toBe('docs/screens/detail.md');
  });

  it('B3: query の前後空白・大文字小文字が正規化されてヒットする', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [buildItem({ label: 'Design Spec', path: 'design.md' })],
    });
    const config = buildConfig([folder]);

    const items = searchDocumentItems(config, { query: '  DESIGN  ' });

    expect(items).toHaveLength(1);
    expect(items[0]!.label).toBe('Design Spec');
  });

  it('B4: query と type の AND 条件で絞り込まれる', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [
        buildItem({ label: '設計メモ', path: 'memo.md', classCode: 'doc' }),
        buildItem({ label: '設計モック', path: 'mock.md', classCode: 'mock' }),
      ],
    });
    const config = buildConfig([folder]);

    const items = searchDocumentItems(config, { query: '設計', type: 'doc' });

    expect(items).toHaveLength(1);
    expect(items[0]!.label).toBe('設計メモ');
  });

  it('B5: どの document にも一致しない query は空配列を返す', () => {
    const folder = buildFolder({
      path: 'docs',
      items: [buildItem({ label: '設計書ドラフト', path: 'draft.md' })],
    });
    const config = buildConfig([folder]);

    const items = searchDocumentItems(config, { query: 'zzz該当なし' });

    expect(items).toHaveLength(0);
  });
});
