import { describe, it, expect } from 'vitest';
import { CONFIG_VERSION, CONFIG_FILENAME, HUB_DIR, defaultConfig } from './defaults';

describe('defaults', () => {
  it('defaultConfig() は既定値を返す', () => {
    const config = defaultConfig();
    expect(config.version).toBe(1);
    expect(config.project.name).toBe('');
    expect(config.categories).toHaveLength(1);
    expect(config.categories[0]?.id).toBe('other');
    expect(config.classCodes.map((c) => c.id)).toEqual(['doc', 'mock', 'img', 'data', 'other']);
    expect(config.tags).toEqual([]);
    expect(config.folders).toEqual([]);
  });

  it('defaultConfig(name) は project.name に name を設定する', () => {
    const config = defaultConfig('X');
    expect(config.project.name).toBe('X');
  });

  it('定数が期待値と一致する', () => {
    expect(CONFIG_VERSION).toBe(1);
    expect(CONFIG_FILENAME).toBe('interhub.config.json');
    expect(HUB_DIR).toBe('.interhub');
  });
});
