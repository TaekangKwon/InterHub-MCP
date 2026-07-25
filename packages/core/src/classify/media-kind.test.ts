import { describe, it, expect } from 'vitest';
import { mediaKind } from './media-kind';
import { defaultConfig } from '../catalog/defaults';

describe('mediaKind', () => {
  const settings = defaultConfig().settings;

  it('doc テキスト系・mock・data テキスト系の拡張子は text を返す', () => {
    expect(mediaKind('spec.md', settings)).toBe('text');
    expect(mediaKind('spec.mdx', settings)).toBe('text');
    expect(mediaKind('note.txt', settings)).toBe('text');
    expect(mediaKind('index.html', settings)).toBe('text');
    expect(mediaKind('index.htm', settings)).toBe('text');
    expect(mediaKind('data.csv', settings)).toBe('text');
    expect(mediaKind('data.json', settings)).toBe('text');
  });

  it('img 系・data バイナリ系の拡張子は binary を返す（data テキスト系は text のまま）', () => {
    expect(mediaKind('shot.png', settings)).toBe('binary');
    expect(mediaKind('icon.svg', settings)).toBe('binary');
    expect(mediaKind('book.xlsx', settings)).toBe('binary');
    expect(mediaKind('book.xls', settings)).toBe('binary');
    expect(mediaKind('data.csv', settings)).toBe('text');
    expect(mediaKind('data.json', settings)).toBe('text');
  });

  it('.pdf は unsupported を返す（PDF テキスト抽出は Phase 3 のため MVP では特別扱い）', () => {
    expect(mediaKind('a.pdf', settings)).toBe('unsupported');
  });

  it('未知拡張子（fileKind=other）は binary を返す（doc/mock は text のまま）', () => {
    expect(mediaKind('archive.zip', settings)).toBe('binary');
    expect(mediaKind('README', settings)).toBe('binary');
    expect(mediaKind('spec.md', settings)).toBe('text');
    expect(mediaKind('index.html', settings)).toBe('text');
  });
});
