import { defineConfig } from 'tsup';

// core を inline した単一実行ファイル（dist/index.js）にバンドルする（ISSUE-05）。
// shebang は src/index.ts 先頭の1個のみとし、banner での二重付与は行わない。
export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  // @interhub-mcp/core は publish されないためバンドルへ inline する。
  // @modelcontextprotocol/sdk は利用側の node_modules 解決に任せ external のまま。
  noExternal: [/@interhub-mcp\/core/],
  clean: true,
});
