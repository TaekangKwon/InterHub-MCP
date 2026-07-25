import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/node_modules/**', 'coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // `_` プレフィックスの引数・変数は「意図的な未使用」を示す慣例として許容する
    // （例: 将来実装用のプレースホルダ引数 `_store`）。
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    // core は環境中立（DOM/Node API 非依存）に保つ。DOM/Node グローバルの直接参照を禁止する下地。
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'process',
          message: 'core は環境中立に保つ。Node API は FileStore 実装側（mcp-server）へ。',
        },
        { name: 'document', message: 'core は環境中立に保つ。DOM は extension 側へ。' },
        { name: 'window', message: 'core は環境中立に保つ。DOM は extension 側へ。' },
        { name: '__dirname', message: 'core は環境中立に保つ。Node API は FileStore 実装側へ。' },
        { name: '__filename', message: 'core は環境中立に保つ。Node API は FileStore 実装側へ。' },
      ],
    },
  },
);
