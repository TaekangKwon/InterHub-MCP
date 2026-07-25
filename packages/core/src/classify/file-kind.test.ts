import { describe, it, expect } from 'vitest';
import { extname, fileKind } from './file-kind';
import { defaultConfig } from '../catalog/defaults';

describe('extname', () => {
  it('拡張子を小文字・先頭ドット付きで返す', () => {
    expect(extname('A.MD')).toBe('.md');
  });

  it('拡張子が無い場合は空文字を返す', () => {
    expect(extname('README')).toBe('');
  });

  it('先頭ドットのみのファイル（隠しファイル）は空文字を返す', () => {
    expect(extname('.gitignore')).toBe('');
  });

  it('複数ドットの場合は最後の拡張子を返す', () => {
    expect(extname('a.tar.gz')).toBe('.gz');
  });
});

describe('fileKind', () => {
  const settings = defaultConfig().settings;

  it('htmlExt は mock と判定する', () => {
    expect(fileKind('index.html', settings)).toBe('mock');
  });

  it('imageExt は img と判定する', () => {
    expect(fileKind('a.png', settings)).toBe('img');
  });

  it('DATA_EXT の csv は data と判定する', () => {
    expect(fileKind('data.csv', settings)).toBe('data');
  });

  it('json は docExt にも含まれるが data を優先する', () => {
    expect(fileKind('x.json', settings)).toBe('data');
  });

  it('docExt の md は doc と判定する', () => {
    expect(fileKind('spec.md', settings)).toBe('doc');
  });

  it('docExt の pdf は doc と判定する', () => {
    expect(fileKind('a.pdf', settings)).toBe('doc');
  });

  it('拡張子が無い場合は other と判定する', () => {
    expect(fileKind('README', settings)).toBe('other');
  });

  it('未知の拡張子は other と判定する', () => {
    expect(fileKind('a.zip', settings)).toBe('other');
  });
});
