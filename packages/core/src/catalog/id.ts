/**
 * 環境中立な UUID 生成。Web Crypto（Node 19+ / ブラウザ双方の globalThis.crypto）を用いる。
 * core は DOM/Node lib 非依存のため globalThis 経由で型付けする。
 */
export function newId(): string {
  return (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto.randomUUID();
}
