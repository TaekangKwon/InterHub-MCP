import { describe, it, expect } from 'vitest';
import { defaultConfig } from '../catalog/defaults';
import { matchesFilters, type FilterableDocument, type DocumentFilters } from './matches-filters';
import type { InterHubConfig } from '../catalog/schema';

function buildConfig(): InterHubConfig {
  const config = defaultConfig();
  config.categories.push({ id: 'c1', label: '設計文書', icon: '📄' });
  config.tags.push(
    { id: 't1', label: '重要', color: '#60a5fa' },
    { id: 't2', label: '完了', color: '#34d399' },
  );
  return config;
}

function buildDoc(overrides: Partial<FilterableDocument> = {}): FilterableDocument {
  return {
    label: 'ログイン設計',
    path: 'docs/login.md',
    classCode: 'doc',
    tags: ['t1', 't2'],
    categoryId: 'c1',
    ...overrides,
  };
}

function check(filters: DocumentFilters, overrides: Partial<FilterableDocument> = {}): boolean {
  return matchesFilters(buildDoc(overrides), filters, buildConfig());
}

describe('matchesFilters', () => {
  describe('query', () => {
    it('label が query を含む場合は true', () => {
      expect(check({ query: 'ログイン' })).toBe(true);
    });

    it('label も path も query を含まない場合は false', () => {
      expect(check({ query: '決済' })).toBe(false);
    });

    it('path が query を含む場合は true（大文字小文字を無視）', () => {
      expect(check({ query: 'login' })).toBe(true);
    });

    it('query 未指定は素通しで true', () => {
      expect(check({})).toBe(true);
    });

    it('query が空白のみの場合は素通しで true', () => {
      expect(check({ query: '  ' })).toBe(true);
    });
  });

  describe('type', () => {
    it('classCode が一致する場合は true', () => {
      expect(check({ type: 'doc' })).toBe(true);
    });

    it('classCode が不一致の場合は false', () => {
      expect(check({ type: 'mock' })).toBe(false);
    });
  });

  describe('category', () => {
    it('id 指定で一致する場合は true', () => {
      expect(check({ category: 'c1' })).toBe(true);
    });

    it('label 指定で一致する場合は true', () => {
      expect(check({ category: '設計文書' })).toBe(true);
    });

    it('別カテゴリの場合は false', () => {
      expect(check({ category: 'other' })).toBe(false);
    });

    it('未知の category は false', () => {
      expect(check({ category: 'zzz' })).toBe(false);
    });
  });

  describe('tags（AND）', () => {
    it('単一 id 一致は true', () => {
      expect(check({ tags: ['t1'] })).toBe(true);
    });

    it('label 指定で一致する場合は true', () => {
      expect(check({ tags: ['重要'] })).toBe(true);
    });

    it('複数 id 全一致は true', () => {
      expect(check({ tags: ['t1', 't2'] })).toBe(true);
    });

    it('未解決タグを含む場合は false', () => {
      expect(check({ tags: ['t1', 't3'] })).toBe(false);
    });

    it('複数 label 全一致は true', () => {
      expect(check({ tags: ['重要', '完了'] })).toBe(true);
    });
  });

  describe('複合 AND', () => {
    it('全軸一致する場合は true', () => {
      expect(
        check({ query: 'ログイン', type: 'doc', category: '設計文書', tags: ['重要'] }),
      ).toBe(true);
    });

    it('いずれか1つでも不一致なら false', () => {
      expect(
        check({ query: 'ログイン', type: 'mock', category: '設計文書', tags: ['重要'] }),
      ).toBe(false);
    });
  });
});
