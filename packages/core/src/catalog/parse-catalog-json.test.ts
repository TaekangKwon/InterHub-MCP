import { describe, it, expect } from 'vitest';
import { parseCatalogJson } from './parse-catalog-json';
import { importConfig } from './io';

describe('parseCatalogJson', () => {
  it('妥当な JSON は ok: true と importConfig 相当の config を返す', () => {
    const raw = '{}';
    const result = parseCatalogJson(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config).toEqual(importConfig(raw));
    }
  });

  it('構文的に壊れた JSON は ok: false, reason: invalid-json を返す', () => {
    const result = parseCatalogJson('{ not json');
    expect(result).toEqual({ ok: false, reason: 'invalid-json' });
  });

  it('空文字列も ok: false, reason: invalid-json を返す', () => {
    const result = parseCatalogJson('');
    expect(result).toEqual({ ok: false, reason: 'invalid-json' });
  });
});
