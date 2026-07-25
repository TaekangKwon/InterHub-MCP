import { describe, it, expect } from 'vitest';
import { exportConfig, importConfig } from './io';
import { defaultConfig } from './defaults';

describe('importConfig', () => {
  it('B8: 壊れた JSON は throw する', () => {
    expect(() => importConfig('{ not json')).toThrow();
  });

  it('B8補: 空文字も throw する', () => {
    expect(() => importConfig('')).toThrow();
  });

  it('B10: 正常 JSON を正規化して返す', () => {
    const json = JSON.stringify(defaultConfig());
    const config = importConfig(json);
    expect(config.version).toBe(1);
    expect(config.categories.some((c) => c.id === 'other')).toBe(true);
  });
});

describe('exportConfig', () => {
  it('B11: 2スペース整形で往復可能', () => {
    const config = defaultConfig();
    const str = exportConfig(config);
    expect(JSON.parse(str)).toEqual(config);
    expect(str.includes('\n  "version"')).toBe(true);
  });
});

describe('ラウンドトリップ安定性', () => {
  it('B9: export/import を繰り返しても同一文字列・同一内容になる', () => {
    const a = defaultConfig();
    const s1 = exportConfig(a);
    const b = importConfig(s1);
    const s2 = exportConfig(b);
    expect(s1).toBe(s2);
    expect(b).toEqual(a);
  });

  it('B9補: 欠損入力の正規化結果も安定する', () => {
    const first = exportConfig(importConfig(JSON.stringify({})));
    const second = exportConfig(importConfig(first));
    expect(second).toBe(first);
  });
});
