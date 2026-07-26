# InterHub-MCP 利用ガイド（利用者向け）

[English](usage_guide.md) · **日本語** · [한국어](usage_guide.ko.md)

> TL;DR
> - InterHub-MCP は、ローカルの設計文書カタログ（`.interhub/interhub.config.json`）を AI エージェント（Claude Code 等）に **MCP ツール**として公開するローカル専用サーバー。
> - 使い方は「①カタログのあるフォルダを `--root` に指定して MCP 登録 → ②AI に `list_documents` / `search_documents` / `get_document` を使わせる」の 2 ステップ。
> - MVP は**読み取り専用 3 ツール**。カタログは InterHub Chrome 拡張が書き出す（連携は上流実装待ち。当面は手動作成も可）。

このガイドは**利用者（MCP を自分のエージェントに組み込んで使う人）目線**の説明書です。全体像・技術構成は [../../README.ja.md](../../README.ja.md)、動作確認の手順は [install_guide.ja.md](install_guide.ja.md) を参照してください。

---

## 1. これは何か（30 秒で理解する）

- **人**は InterHub の Chrome 拡張 UI でローカル文書（md / html / pdf / png 等）を分類・タグ付けして整理する。
- **AI** は、その整理結果を MCP 経由で理解し、「認証まわりの設計文書を出して」「このモックの中身を読んで」といった依頼に答える。
- 両者を結ぶのは**対象フォルダ内のファイルだけ**（`.interhub/interhub.config.json`）。プロセス間通信はしない。

```mermaid
graph LR
    subgraph 対象フォルダ["対象フォルダ（= --root）"]
        F[文書ファイル群<br>md / html / pdf / png]
        C[.interhub/interhub.config.json<br>分類・タグの正本]
    end
    HUMAN[人] -- Chrome 拡張 UI で整理 --> C
    MCP[interhub-mcp<br>読み取りのみ] -- node:fs で読む --> C
    MCP -- node:fs で読む --> F
    AGENT[Claude Code 等の AI] -- MCP ツール呼び出し --> MCP
```

- 公開範囲は起動時の `--root` 配下**のみ**。`..` や絶対パスで外へ抜ける要求は拒否される（パストラバーサル検証）。
- サーバーは **stdio・ローカル起動限定**。ネットワークには一切出ない。

---

## 2. 前提

| 項目 | 内容 |
| --- | --- |
| ランタイム | Node.js 22 以上 |
| エージェント | Claude Code など MCP クライアント（stdio 対応） |
| カタログ | 対象フォルダ内に `.interhub/interhub.config.json` が存在すること |
| 提供ツール | `list_documents` / `search_documents` / `get_document`（**読み取りのみ**） |

---

## 3. 使い方（今すぐ試す・ローカル起動）

> ℹ️ 現状 `interhub-mcp` は **npm 未公開**です。当面は本リポジトリでビルドした `dist/index.js` を直接起動します（npm 公開後は §4 の `npx` に移行）。

### 3.1 ビルド

```bash
pnpm install
pnpm -r build
```

- 成果物は `packages/mcp-server/dist/index.js`（単一実行ファイル・core を内包）。

### 3.2 カタログを用意する

対象フォルダ直下に `.interhub/interhub.config.json` を置きます。用意の仕方は 2 通り。

1. **InterHub Chrome 拡張で整理する**（本来の使い方）
   - 拡張でフォルダを開いて分類・タグ付けすると、拡張がこのファイルを書き出す。
   - ※ 拡張側の「正本をこのファイルへ外部化する」改修は**上流で実装待ち**。それまでは 2 の手動作成でも動作確認できる。
2. **手動で最小構成を書く**（動作確認・レビュー用）→ §6 の最小例を参照。

### 3.3 Claude Code に登録する

`--root` には**カタログのある対象フォルダの絶対パス**を渡します。

```bash
claude mcp add interhub -- node <このリポジトリの絶対パス>/packages/mcp-server/dist/index.js --root <カタログのある対象フォルダの絶対パス>
```

- Windows の場合はパス区切りに `\` を使う（例：`node C:\repos\InterHub-MCP\packages\mcp-server\dist\index.js --root C:\work\my-docs`）。
- `interhub` は任意の登録名。`--root` 以下だけが AI に見える範囲になる。
- 登録後、Claude Code の `/mcp` でツール（`list_documents` 等）が見えれば成功。

### 3.4 AI に使わせる

あとは自然文で依頼するだけ。AI が自動でツールを選びます（会話例は §5）。

```text
このプロジェクトの設計文書を種別ごとに一覧して。
「認証」に関するモックHTMLを探して、内容を要約して。
```

---

## 4. 使い方（完成後の理想形）

npm 公開後・拡張連携完了後は、より簡単になります。

- **登録**：ローカルビルド不要。`npx` で最新版を取得して起動。

  ```bash
  claude mcp add interhub -- npx interhub-mcp --root <カタログのある対象フォルダの絶対パス>
  ```

- **カタログ**：InterHub 拡張でフォルダを開き整理すると `.interhub/interhub.config.json` が自動生成・更新される。手動作成は不要。
- **役割分担**：人は拡張 UI で整理、AI は MCP で同じ整理を理解する（書き込みは拡張のみ・MCP は読むだけなので競合しない）。

> 現時点（MVP）では npm 未公開・拡張連携未実装のため、この節は将来像です。実運用は §3 の手順で。

---

## 5. ツールリファレンス

すべて**読み取り専用**。返り値は JSON テキスト。

### 5.1 一覧

| ツール | 目的 | 主な引数 |
| --- | --- | --- |
| `list_documents` | カタログ上の文書を 3 軸で絞り込み一覧 | `category?` / `type?` / `tags?`（すべて省略可） |
| `search_documents` | キーワード＋3 軸で文書を検索 | `query`（必須）＋ `category?` / `type?` / `tags?` |
| `get_document` | 文書 1 件の本文を取得 | `path`（必須・公開パス） |

- **3 軸フィルタ**（`list` / `search` 共通・指定した軸は **AND 合成**）
  - `category`: 大分類。カテゴリの **id または label** で指定。
  - `type`: 種別（`classCode`）。既定は `doc` / `mock` / `img` / `data` / `other`。**完全一致**。
  - `tags`: タグ配列。id または label で指定し、**指定タグをすべて含む**もの（AND）。
- `query`（`search` のみ・必須）: 文書の **label または path** への部分一致（大小無視）。**メタデータ検索のみ**で、本文全文検索は含まない。

### 5.2 返り値の形

`list_documents` / `search_documents` は `{ items: [...] }` を返す。各 item:

| フィールド | 意味 |
| --- | --- |
| `path` | 公開パス（`get_document` にそのまま渡せる一意識別子） |
| `classCode` | 種別（`doc` / `mock` / …） |
| `label` | 表示名 |
| `tags` | タグ id の配列 |
| `category` | 所属カテゴリ（補助情報） |
| `missing` | `true` の場合、カタログにあるが実体ファイルが見つからない |

`get_document` は種別に応じて返す。

| 実体の種別 | 返却形式 |
| --- | --- |
| テキスト系（.md / .html / .txt / .csv / .json 等） | `{ media: "text", encoding: "utf-8", content: "..." }` |
| 画像系（.png / .jpg / .svg 等） | `{ media: "binary", encoding: "base64", content: "..." }` |
| PDF | **MVP ではエラー** `UNSUPPORTED_MEDIA`（テキスト抽出は Phase 3 予定） |

### 5.3 公開パス（`path`）の決まり方

- 公開パス = `folder.path` + `/` + `item.path` を正規化したもの（`\`→`/`・重複スラッシュ圧縮）。
- 実体は `--root` 起点で解決される（例：公開パス `auth/login.md` → `<root>/auth/login.md`）。
- `get_document` に渡せるのは**カタログに登録済みのパスのみ**。未登録パスの直接読み取りはできない。

---

## 6. カタログファイル（`.interhub/interhub.config.json`）

- 置き場所：対象フォルダ直下の `.interhub/interhub.config.json`（UTF-8・JSON・2 スペース整形）。
- 通常は InterHub 拡張が生成する。以下は**手動作成の最小例**（`auth/login.md` を 1 件登録）。

```json
{
  "version": 1,
  "project": { "name": "サンプル", "description": "" },
  "settings": {
    "relativeBaseFromHub": "",
    "excludeDirs": ["node_modules", ".git", ".interhub"],
    "htmlExt": [".html", ".htm"],
    "imageExt": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif"],
    "docExt": [".md", ".mdx", ".pdf", ".txt", ".csv", ".json", ".xlsx", ".xls"]
  },
  "categories": [
    { "id": "design", "label": "設計", "icon": "📐" },
    { "id": "other", "label": "その他", "icon": "📦", "desc": "未分類" }
  ],
  "classCodes": [
    { "id": "doc", "label": "設計文書", "color": "#60a5fa" },
    { "id": "mock", "label": "モックHTML", "color": "#f59e0b" },
    { "id": "img", "label": "画像素材", "color": "#34d399" },
    { "id": "data", "label": "データ", "color": "#a78bfa" },
    { "id": "other", "label": "その他", "color": "#94a3b8" }
  ],
  "tags": [
    { "id": "api", "label": "API", "color": "#60a5fa" }
  ],
  "folders": [
    {
      "id": "f1",
      "categoryId": "design",
      "label": "認証",
      "icon": "📁",
      "path": "auth",
      "tags": [],
      "items": [
        { "path": "login.md", "label": "ログイン設計", "classCode": "doc", "tags": ["api"] }
      ]
    }
  ]
}
```

- この例では対象フォルダに実ファイル `<root>/auth/login.md` を置けば `get_document` で読める。
- カタログは**壊れていても寛容に正規化**して起動を継続する（欠損は既定補完）。JSON 自体が壊れている場合のみ `CATALOG_INVALID_JSON`。

---

## 7. AI との会話例

```text
あなた: このプロジェクトの設計文書を種別ごとに整理して見せて。
AI:    （list_documents を type ごとに呼ぶ）→ doc / mock / img 別に一覧を提示。

あなた: 「認証」カテゴリの文書だけに絞って。
AI:    （list_documents { category: "認証" }）→ 認証フォルダの文書のみ提示。

あなた: API タグが付いたログイン設計の中身を要約して。
AI:    （search_documents { query: "ログイン", tags: ["api"] } → get_document { path: "auth/login.md" }）
       → 本文を読んで要約。
```

- AI は基本 **search/list で当たりを付けてから get_document で本文取得**という流れをとる。
- 返り値に `missing: true` があれば「カタログにあるが実体が見つからない」ため、AI にはその旨が伝わる。

---

## 8. エラーと対処

| エラーコード | 意味 | 対処 |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | `--root` 配下に `.interhub/interhub.config.json` が無い | `--root` の指定先を確認。カタログを配置する（§3.2 / §6） |
| `CATALOG_INVALID_JSON` | カタログの JSON が壊れている | JSON の構文を修正（末尾カンマ・引用符など） |
| `DOCUMENT_NOT_IN_CATALOG` | 指定 `path` がカタログに未登録 | まず `list`/`search` で正しい公開パスを取得してから渡す |
| `DOCUMENT_MISSING_ON_DISK` | カタログにあるが実体ファイルが無い | ファイルの移動・削除を確認。拡張で再スキャン |
| `PATH_OUT_OF_ROOT` | `--root` の外を指すパス | `--root` 配下のパスのみ指定する |
| `UNSUPPORTED_MEDIA` | MVP 非対応の型（**PDF 等**） | MVP では PDF 本文取得は不可（Phase 3 で対応予定） |

---

## 9. 制約・既知の未対応（MVP）

- **読み取り専用**：分類・タグの書き込み（`classify_document`）は未提供（Phase 3）。整理は Chrome 拡張で行う。
- **PDF 本文は未対応**：`get_document` は PDF に `UNSUPPORTED_MEDIA` を返す（テキスト抽出は Phase 3）。
- **本文全文検索なし**：`search_documents` はメタデータ（label / path / category / type / tags）のみ対象。
- **npm 未公開**：現状はローカルビルドを `node` で起動（§3）。`npx interhub-mcp` は公開後（§4）。
- **拡張連携は上流実装待ち**：カタログ自動書き出しの改修が入るまでは手動カタログでも動作確認可能。

---

## 10. 関連ドキュメント

| 文書 | 内容 |
| --- | --- |
| [../../README.ja.md](../../README.ja.md) | 全体像・技術スタック・ディレクトリ構成・ロードマップ |
| [install_guide.ja.md](install_guide.ja.md) | ビルドから Claude Code 登録までの段階的な動作確認手順 |
| [../interhub/user-guide.ja.md](../interhub/user-guide.ja.md) | カタログを書き出す InterHub Chrome 拡張の取扱説明書 |
| [../../packages/core/src/catalog/schema.ts](../../packages/core/src/catalog/schema.ts) | カタログ（`InterHubConfig`）の zod スキーマ（実装が仕様の正） |
| [../../.interhub/interhub.config.json](../../.interhub/interhub.config.json) | 本リポジトリ自身を対象にしたサンプルカタログ |
