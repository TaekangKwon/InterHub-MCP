import { describe, it, expect } from 'vitest';
import { defaultConfig } from '../catalog/defaults';
import { aggregateDocuments } from './aggregate';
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
  config.folders.push(...folders);
  return config;
}

describe('aggregateDocuments', () => {
  it('B1: 1 folder・1 item から Document 1件が返り、label/classCode/tags が item の値と一致する', () => {
    const item = buildItem({ label: '設計書', classCode: 'doc', tags: ['t1', 't2'] });
    const folder = buildFolder({ items: [item] });
    const before = aggregateDocuments(defaultConfig()).length;
    const docs = aggregateDocuments(buildConfig([folder]));

    expect(docs.length - before).toBe(1);
    const doc = docs[docs.length - 1]!;
    expect(doc.label).toBe('設計書');
    expect(doc.classCode).toBe('doc');
    expect(doc.tags).toEqual(['t1', 't2']);
  });

  it('B2: folder.path と item.path を正規化して連結する', () => {
    const cases: [string, string, string][] = [
      ['docs/', 'a.md', 'docs/a.md'],
      ['/docs', '/sub/b.md', 'docs/sub/b.md'],
      ['docs\\x', 'c.md', 'docs/x/c.md'],
    ];
    for (const [folderPath, itemPath, expected] of cases) {
      const folder = buildFolder({ path: folderPath, items: [buildItem({ path: itemPath })] });
      const docs = aggregateDocuments(buildConfig([folder]));
      expect(docs[docs.length - 1]!.path).toBe(expected);
    }
  });

  it('B3: Document の categoryId は親 folder の categoryId と一致する', () => {
    const folder = buildFolder({ categoryId: 'cat-x', items: [buildItem()] });
    const docs = aggregateDocuments(buildConfig([folder]));
    expect(docs[docs.length - 1]!.categoryId).toBe('cat-x');
  });

  it('B4: 2 folder（各複数 item）から全 item を展開した件数・順序が正しい', () => {
    const folder1 = buildFolder({
      id: 'f1',
      categoryId: 'c1',
      items: [buildItem({ label: 'A1' }), buildItem({ label: 'A2' })],
    });
    const folder2 = buildFolder({
      id: 'f2',
      categoryId: 'c2',
      items: [buildItem({ label: 'B1' }), buildItem({ label: 'B2' }), buildItem({ label: 'B3' })],
    });
    const before = aggregateDocuments(defaultConfig()).length;
    const docs = aggregateDocuments(buildConfig([folder1, folder2]));

    expect(docs.length - before).toBe(5);
    const added = docs.slice(before);
    expect(added.map((d) => d.label)).toEqual(['A1', 'A2', 'B1', 'B2', 'B3']);
  });

  it('B5(AC): 異なる folder に同名 item.path があっても公開パスが衝突しない', () => {
    const folder1 = buildFolder({ id: 'f1', path: 'docs', items: [buildItem({ path: 'index.md' })] });
    const folder2 = buildFolder({ id: 'f2', path: 'mocks', items: [buildItem({ path: 'index.md' })] });
    const before = aggregateDocuments(defaultConfig()).length;
    const docs = aggregateDocuments(buildConfig([folder1, folder2]));

    const paths = docs.slice(before).map((d) => d.path);
    expect(paths).toEqual(['docs/index.md', 'mocks/index.md']);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
