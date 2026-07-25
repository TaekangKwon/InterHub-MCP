import { describe, it, expect } from 'vitest';
import { resolveWithinRoot } from './within-root';

describe('resolveWithinRoot', () => {
  describe('root 配下に収まる場合は正規化した / 区切りパスを返す', () => {
    it.each([
      ['a/b/c.md', 'a/b/c.md'],
      ['a/../b', 'b'],
      ['a/./b', 'a/b'],
      ['a\\b\\..\\c', 'a/c'],
      ['', ''],
      ['.', ''],
    ])('%s → %s', (input, expected) => {
      expect(resolveWithinRoot(input)).toBe(expected);
    });
  });

  describe('root を抜ける・絶対パスの場合は null を返す', () => {
    it.each([
      ['../secret'],
      ['a/b/../../../x'],
      ['/etc/passwd'],
      ['C:\\Windows\\x'],
      ['\\\\host\\share'],
    ])('%s → null', (input) => {
      expect(resolveWithinRoot(input)).toBeNull();
    });
  });
});
