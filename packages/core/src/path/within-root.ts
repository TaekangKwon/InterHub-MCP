// InterHub-MCP core — root 配下パス解決（環境非依存の純文字列アルゴリズム）。
// node:path 等の Node API には依存しない。MCP サーバーの `--root` 配下限定・
// パストラバーサル検証（CLAUDE.md 規約）で利用する。

/**
 * 相対パスを root（`--root` 指定ディレクトリ）配下の正規化済み `/` 区切りパスへ解決する。
 * 絶対パス（先頭 `/`・UNC `//host/share`・Windows ドライブ `C:\` 等）や、
 * `..` によって root を抜けるパスは `null` を返す。
 *
 * @param relPath 入力パス（`\` `/` 混在可）
 * @returns root 配下に収まる正規化済みパス（root 自身は `''`）。root を抜ける／絶対パスの場合は `null`
 */
export function resolveWithinRoot(relPath: string): string | null {
  const norm = relPath.replace(/\\/g, '/');
  if (/^\//.test(norm) || /^[A-Za-z]:/.test(norm)) return null;

  const out: string[] = [];
  for (const seg of norm.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length === 0) return null;
      out.pop();
      continue;
    }
    out.push(seg);
  }
  return out.join('/');
}
