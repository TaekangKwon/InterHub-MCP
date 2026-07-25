import { describe, it, expect } from 'vitest';
import { defaultConfig } from '../catalog/defaults';
import { aggregateDocuments } from './aggregate';
import { filterDocuments, filterExistingDocuments } from './filter';
import type { Folder, FolderItem, InterHubConfig } from '../catalog/schema';
import type { FileEntry, FileStore } from '../file-store';

/** テスト用の in-memory FileStore。Map ベースの最小実装。 */
class InMemoryFileStore implements FileStore {
  private files = new Map<string, Uint8Array>();

  async list(subdir?: string): Promise<FileEntry[]> {
    const prefix = subdir ? `${subdir}/` : '';
    return [...this.files.keys()]
      .filter((p) => p.startsWith(prefix))
      .map((p) => ({ path: p, isDirectory: false }));
  }

  async read(path: string): Promise<Uint8Array> {
    const data = this.files.get(path);
    if (!data) throw new Error(`not found: ${path}`);
    return data;
  }

  async write(path: string, data: Uint8Array): Promise<void> {
    this.files.set(path, data);
  }
}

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

function buildConfig(): InterHubConfig {
  const config = defaultConfig();
  config.categories.push({ id: 'c1', label: 'カテゴリ1', icon: '📁' });
  config.categories.push({ id: 'c2', label: 'カテゴリ2', icon: '📁' });
  config.folders.push(
    buildFolder({
      id: 'f1',
      categoryId: 'c1',
      items: [
        buildItem({ label: 'A', classCode: 'doc', tags: ['t1'] }),
        buildItem({ label: 'B', classCode: 'mock', tags: ['t2'] }),
      ],
    }),
    buildFolder({
      id: 'f2',
      categoryId: 'c2',
      items: [buildItem({ label: 'C', classCode: 'img', tags: [] })],
    }),
  );
  return config;
}

describe('filterDocuments', () => {
  it('B5-1: type 指定で classCode 一致のみ残る', () => {
    const config = buildConfig();
    const docs = aggregateDocuments(config);
    const result = filterDocuments(docs, { type: 'doc' }, config);
    expect(result.map((d) => d.label)).toEqual(['A']);
  });

  it('B5-2: category 指定（id・label 双方）で該当カテゴリのみ残る', () => {
    const config = buildConfig();
    const docs = aggregateDocuments(config);

    const byId = filterDocuments(docs, { category: 'c2' }, config);
    expect(byId.map((d) => d.label)).toEqual(['C']);

    const byLabel = filterDocuments(docs, { category: 'カテゴリ1' }, config);
    expect(byLabel.map((d) => d.label)).toEqual(['A', 'B']);
  });

  it('B5-3: フィルタ未指定なら全件返る', () => {
    const config = buildConfig();
    const docs = aggregateDocuments(config);
    const result = filterDocuments(docs, {}, config);
    expect(result).toEqual(docs);
  });
});

describe('filterExistingDocuments', () => {
  it('B6: in-memory FileStore を渡すと、現段階は渡した docs が全件そのまま返る', async () => {
    const config = buildConfig();
    const docs = aggregateDocuments(config);
    const store = new InMemoryFileStore();

    const result = await filterExistingDocuments(docs, store);

    expect(result).toEqual(docs);
  });
});
