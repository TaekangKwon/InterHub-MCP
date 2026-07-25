// InterHub-MCP mcp-server — FileStore の Node 実装（node:fs/promises アダプタ）。
// core の FileStore インターフェースへの薄いアダプタに徹し、
// パストラバーサル検証（NFR-02）を全メソッドの入口で行う。
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { FileEntry, FileStore } from '@interhub-mcp/core';
import { resolveWithinRoot } from '@interhub-mcp/core';
import { ToolError } from './errors';

/**
 * `--root` で指定された絶対ディレクトリ配下限定でファイルアクセスする {@link FileStore} 実装。
 * 相対パスは必ず {@link resolveWithinRoot} で正規化・検証し、
 * root を抜けるパス・絶対パスは {@link ToolError}（PATH_OUT_OF_ROOT）として拒否する。
 */
export class NodeFileStore implements FileStore {
  private readonly rootAbs: string;

  constructor(rootAbs: string) {
    this.rootAbs = rootAbs;
  }

  /**
   * ルート相対パスを安全性検証したうえで絶対パスへ変換する。
   * 正規化後のパスに対しても `path.resolve` した結果が root 配下であることを
   * 二重に確認する（多層防御）。
   */
  private resolveAbs(relPath: string): string {
    const safeRel = resolveWithinRoot(relPath);
    if (safeRel === null) {
      throw new ToolError('PATH_OUT_OF_ROOT', `root 配下を外れたパスです: ${relPath}`);
    }
    const abs = path.join(this.rootAbs, safeRel);
    const resolved = path.resolve(abs);
    const rootResolved = path.resolve(this.rootAbs);
    if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
      throw new ToolError('PATH_OUT_OF_ROOT', `root 配下を外れたパスです: ${relPath}`);
    }
    return resolved;
  }

  async list(subdir?: string): Promise<FileEntry[]> {
    const dirAbs = this.resolveAbs(subdir ?? '');
    const safeSubdir = resolveWithinRoot(subdir ?? '') ?? '';
    const entries = await fs.readdir(dirAbs, { withFileTypes: true });
    return entries.map((entry) => ({
      path: safeSubdir === '' ? entry.name : `${safeSubdir}/${entry.name}`,
      isDirectory: entry.isDirectory(),
    }));
  }

  async read(relPath: string): Promise<Uint8Array> {
    const abs = this.resolveAbs(relPath);
    const buf = await fs.readFile(abs);
    return new Uint8Array(buf);
  }

  async write(relPath: string, data: Uint8Array): Promise<void> {
    const abs = this.resolveAbs(relPath);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, data);
  }
}
