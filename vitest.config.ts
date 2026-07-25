import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 対象は core の純ロジックのみ（PLAN-03 §3.6）。watch は使わず run で実行する。
    include: ['packages/core/src/**/*.{test,spec}.ts'],
    passWithNoTests: true,
  },
});
