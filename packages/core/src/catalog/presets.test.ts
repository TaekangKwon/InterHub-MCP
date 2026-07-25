import { describe, it, expect } from 'vitest';
import { PRESET_CATEGORIES, PRESET_CLASSCODES, PRESET_TAGS, presetLabelExists } from './presets';

describe('presets', () => {
  it('PRESET_CATEGORIES は10件で先頭は設計文書', () => {
    expect(PRESET_CATEGORIES).toHaveLength(10);
    expect(PRESET_CATEGORIES[0]?.label).toBe('設計文書');
  });

  it('PRESET_CLASSCODES は8件', () => {
    expect(PRESET_CLASSCODES).toHaveLength(8);
  });

  it('PRESET_TAGS は「重要」を含む', () => {
    expect(PRESET_TAGS).toContain('重要');
  });
});

describe('presetLabelExists', () => {
  it('大文字小文字を無視して一致すれば true', () => {
    expect(presetLabelExists([{ label: 'ABC' }], 'abc')).toBe(true);
  });

  it('一致しなければ false', () => {
    expect(presetLabelExists([{ label: 'ABC' }], 'xyz')).toBe(false);
  });
});
