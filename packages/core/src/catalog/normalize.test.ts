import { describe, it, expect } from 'vitest';
import { normalizeConfig } from './normalize';
import { defaultConfig } from './defaults';

describe('normalizeConfig', () => {
  // B2: 非オブジェクト・null 入力は既定値へフォールバックする
  it('null/文字列/数値の入力は defaultConfig 相当を返す', () => {
    for (const input of [null, 'x', 123]) {
      const config = normalizeConfig(input);
      expect(config.version).toBe(1);
      expect(config.categories.some((c) => c.id === 'other')).toBe(true);
      expect(config.classCodes).toHaveLength(5);
    }
  });

  // B3: フィールド単位で型 OK なら採用し、不正なら既定値へ補完する
  it('project/settings はフィールド単位で採用・補完する', () => {
    const config = normalizeConfig({
      project: { name: 5 },
      settings: { excludeDirs: 'bad', htmlExt: ['.x'] },
    });
    expect(config.project.name).toBe('');
    expect(config.settings.excludeDirs).toEqual(defaultConfig().settings.excludeDirs);
    expect(config.settings.htmlExt).toEqual(['.x']);
  });

  // B4: categories は不正要素を除外し、other を自動補完する
  it('categories は不正要素を除外し other を補完する', () => {
    const config = normalizeConfig({
      categories: [{ id: 'a', label: 'A', icon: 'i' }, { id: 1 }, 'x'],
    });
    expect(config.categories).toHaveLength(2);
    expect(config.categories.some((c) => c.id === 'a')).toBe(true);
    expect(config.categories.some((c) => c.id === 'other')).toBe(true);

    const emptyConfig = normalizeConfig({ categories: [] });
    expect(emptyConfig.categories).toHaveLength(1);
    expect(emptyConfig.categories[0]?.id).toBe('other');
  });

  // B5: classCodes は不正要素を除外し、other を自動補完する
  it('classCodes は採用した要素に other を補完する', () => {
    const config = normalizeConfig({
      classCodes: [{ id: 'doc', label: 'd', color: '#000' }],
    });
    expect(config.classCodes).toHaveLength(2);
    expect(config.classCodes.some((c) => c.id === 'doc')).toBe(true);
    expect(config.classCodes.some((c) => c.id === 'other')).toBe(true);
  });

  // B6: tags/folders の不正要素除外
  it('tags の不正要素を除外する', () => {
    const config = normalizeConfig({
      tags: [{ id: 't', label: 'T', color: '#111' }, { bad: 1 }],
    });
    expect(config.tags).toHaveLength(1);
    expect(config.tags[0]?.id).toBe('t');
  });

  it('folders の必須 string 欠損要素を除外し、tags/items を既定補完する', () => {
    const config = normalizeConfig({
      folders: [
        { id: 'f', categoryId: 'c', label: 'L', icon: 'i', path: 'p' },
        { id: 'f2' },
      ],
    });
    expect(config.folders).toHaveLength(1);
    expect(config.folders[0]?.tags).toEqual([]);
    expect(config.folders[0]?.items).toEqual([]);
  });

  it('folder.items 内の不正 item を除外する', () => {
    const config = normalizeConfig({
      folders: [
        {
          id: 'f',
          categoryId: 'c',
          label: 'L',
          icon: 'i',
          path: 'p',
          items: [
            { path: 'a.md', label: 'A', classCode: 'doc', tags: [] },
            { path: 'bad' },
          ],
        },
      ],
    });
    expect(config.folders[0]?.items).toHaveLength(1);
    expect(config.folders[0]?.items[0]?.path).toBe('a.md');
  });

  // B7: version は入力に関わらず CONFIG_VERSION に固定する
  it('version は入力に関わらず 1 に固定する', () => {
    expect(normalizeConfig({ version: 99 }).version).toBe(1);
    expect(normalizeConfig({ version: 'abc' }).version).toBe(1);
  });
});
