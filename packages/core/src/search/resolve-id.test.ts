import { describe, it, expect } from 'vitest';
import { resolveId } from './resolve-id';

describe('resolveId', () => {
  it('id が完全一致すればその id を返す', () => {
    expect(resolveId([{ id: 'c1', label: '設計' }], 'c1')).toBe('c1');
  });

  it('label が完全一致すれば対応する id を返す', () => {
    expect(resolveId([{ id: 'c1', label: '設計' }], '設計')).toBe('c1');
  });

  it('id にも label にも一致しなければ undefined を返す', () => {
    expect(resolveId([{ id: 'c1', label: '設計' }], 'nope')).toBeUndefined();
  });

  it('id 一致を label 一致より優先する', () => {
    expect(
      resolveId(
        [
          { id: 'a', label: 'b' },
          { id: 'x', label: 'a' },
        ],
        'a',
      ),
    ).toBe('a');
  });
});
