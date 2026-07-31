# InterHub MCP

> AI コーディングエージェントに、`docs/` を手探りさせる代わりに **人が整理したカタログ** を渡すローカル専用 MCP サーバー。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-stdio-6E56CF.svg)](https://modelcontextprotocol.io/)
[![CI](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml)

[English](README.md) · **日本語** · [한국어](README.ko.md)

---

## なぜ作ったか

InterHub MCP は、別の問題の副産物として生まれました。

AI を使って開発していると `.md` ファイルが増え続けます。要求定義、機能仕様、ADR、調査メモ、issue チケット、作業指示書。そこに画面モックの HTML、スクリーンショットの PNG、サンプル CSV が混ざると、`docs/` はあっという間に倉庫になります。そして詰まるのは **読む** ところでした。Markdown の原文は文書ではないし、Mermaid はただのテキスト塊、モックはブラウザ、画像は別アプリ。そこで作ったのが **InterHub** —— *Interactive HUB viewer*。全部を 1 画面で読み、各ファイルが何なのかにラベルを付けられる Chrome 拡張です。

そこで同僚の **ほり** さんから、当然の次の問いが出ました。人がすでにカテゴリとタグで仕分けしているのに、なぜ AI はいまだにフォルダを手探りしているのか。その整理結果を MCP で公開すれば、「対象ファイルを AI に参照させる」という手作業の工程そのものが消えるのではないか、と。

私は AI に精通した開発者ではなく、Chrome 拡張も MCP も初めて作ったものなので、期待に届かない部分はあるかもしれません。ただ、私と同じように文書管理で困っている人には、同じかゆいところに手が届くはずだと思っています。

---

## InterHub と InterHub MCP の関係

2 つのプログラムと、その間にある 1 つのファイル。両者は直接通信しません。

|  | **InterHub** | **InterHub MCP**（本リポジトリ） |
| --- | --- | --- |
| 正体 | Chrome / Edge 拡張 —— *Interactive HUB Viewer* | MCP サーバー —— Node.js / stdio |
| 使う人 | 人間 | AI エージェント（Claude Code、Claude Desktop、Cursor …） |
| すること | md / html / pdf / 画像 / csv / xlsx を 1 画面で読む。**カテゴリ**・**分類コード**・**タグ** を付ける | その整理結果を MCP ツールとして提供する |
| カタログ | **書く** | **読むだけ**（書き込まない） |
| 配布物 | [`docs/interhub/interhub-v1.0.0_v6.zip`](docs/interhub/interhub-v1.0.0_v6.zip)（[取扱説明書](docs/interhub/user-guide.ja.md)） | 本リポジトリの `packages/mcp-server` |

**人は GUI で整理し、AI はその整理を MCP で読む。**

これが全体の骨子です。そしてこれが「grep に手間を足しただけ」ではない理由でもあります。*「分類コード = 設計書、タグ = ログイン」* での絞り込みは文字列一致ではなく意味での検索です。`IMG_0234.png` のような無機質な名前でも、誰かがタグを付けていれば見つかります。文字列検索では原理的に届きません。

なお、拡張なしでも InterHub MCP は使えます。カタログはただの JSON なので、手書きでも生成でも構いません（[カタログ形式](#カタログ形式)参照）。

---

## 仕組み

```mermaid
graph LR
    subgraph target["対象フォルダ = --root"]
        F["文書ファイル群<br>md / html / pdf / png / csv"]
        C[".interhub/interhub.config.json<br>カテゴリ・分類コード・タグ"]
    end
    HUMAN["人"] -- "Chrome 拡張で整理" --> C
    MCP["interhub-mcp<br>Node.js · stdio · 読み取り専用"] -- "node:fs" --> C
    MCP -- "node:fs" --> F
    AGENT["Claude Code / Cursor / …"] -- "MCP ツール呼び出し" --> MCP
```

Native Messaging も WebSocket ブリッジも常駐プロセスもありません。拡張がファイルを書き、サーバーがそれを読む。連携面はこれだけです。

---

## 提供ツール

3 つとも **読み取り専用**。返り値は JSON テキストです。

| ツール | 目的 | 引数 |
| --- | --- | --- |
| `list_documents` | カタログ上の文書を 3 軸で絞り込んで一覧 | `category?` / `type?` / `tags?` |
| `search_documents` | キーワード + 同じ 3 軸で検索 | `query`（必須）+ `category?` / `type?` / `tags?` |
| `get_document` | 文書 1 件の本文を取得 | `path`（必須） |

3 軸フィルタは **AND 合成** されます。詳細は [ツールリファレンス](#ツールリファレンス)へ。

---

## 動作要件

| | |
| --- | --- |
| ランタイム | **Node.js 22 以上** |
| パッケージ管理 | pnpm（`corepack` 経由で呼べます） |
| クライアント | stdio 対応の MCP クライアント全般 —— Claude Code、Claude Desktop、Cursor、VS Code … |
| カタログ | `--root` 配下に `.interhub/interhub.config.json` があること |

---

## 導入手順

> [!NOTE]
> `interhub-mcp` は **npm 未公開** です。当面はソースからビルドしてください。公開後は手順 1 が `npx interhub-mcp` に置き換わります。

### 1. ビルド

```bash
git clone https://github.com/TaekangKwon/InterHub-MCP.git
cd InterHub-MCP
corepack pnpm install
corepack pnpm -r build
```

成果物は `packages/mcp-server/dist/index.js` —— core を内包した単一実行ファイルです。

### 2. カタログを用意する

対象フォルダに `.interhub/interhub.config.json` が必要です。方法は 2 つ。

- **InterHub 拡張を使う（本来の使い方）**。[`docs/interhub/interhub-v1.0.0_v6.zip`](docs/interhub/interhub-v1.0.0_v6.zip) を展開し、Chrome / Edge に「パッケージ化されていない拡張機能」として読み込みます。プロジェクトフォルダを登録して整理したあと **💾 環境ファイル保存** を押します。書込権限があれば変更時に自動保存もされます（0.5 秒デバウンス）。詳細は [InterHub 取扱説明書](docs/interhub/user-guide.ja.md)。
- **手書きする**。ただの JSON です —— [カタログ形式](#カタログ形式)参照。

本リポジトリにはサンプルカタログ [`.interhub/interhub.config.json`](.interhub/interhub.config.json) が同梱されているので、`--root` にリポジトリルートを渡せばそのまま一通り試せます。

### 3. サーバーを登録する

`--root` には **カタログのある対象フォルダの絶対パス** を渡します。その配下だけが AI に見え、外は一切見えません。

#### Claude Code（CLI）

```bash
claude mcp add interhub -- node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/your/docs
```

登録後、Claude Code で `/mcp` を実行し `interhub` の下に 3 ツールが見えれば成功です。

#### `mcp.json` —— Claude Code（プロジェクト単位）/ Claude Desktop / Cursor

同じブロックが 3 つとも使えます。置き場所:

- **Claude Code** —— プロジェクトルートの `.mcp.json`
- **Claude Desktop** —— `claude_desktop_config.json`
  （macOS: `~/Library/Application Support/Claude/`、Windows: `%APPDATA%\Claude\`）
- **Cursor** —— `.cursor/mcp.json`（プロジェクト）または `~/.cursor/mcp.json`（グローバル）

```json
{
  "mcpServers": {
    "interhub": {
      "command": "node",
      "args": [
        "/absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js",
        "--root",
        "/absolute/path/to/your/docs"
      ]
    }
  }
}
```

Windows ではバックスラッシュをエスケープします。

```json
{
  "mcpServers": {
    "interhub": {
      "command": "node",
      "args": [
        "C:\\repos\\InterHub-MCP\\packages\\mcp-server\\dist\\index.js",
        "--root",
        "C:\\work\\my-docs"
      ]
    }
  }
}
```

#### `mcp.json` —— VS Code

VS Code は `servers` キーと明示的な `type` を使います。`.vscode/mcp.json` に置きます。

```json
{
  "servers": {
    "interhub": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js",
        "--root",
        "/absolute/path/to/your/docs"
      ]
    }
  }
}
```

#### npm 公開後（現時点では未対応）

```json
{
  "mcpServers": {
    "interhub": {
      "command": "npx",
      "args": ["-y", "interhub-mcp", "--root", "/absolute/path/to/your/docs"]
    }
  }
}
```

### 4. エージェントに繋ぐ前の動作確認（推奨）

MCP Inspector を使えば、ブラウザ上で各ツールを手で叩いて結果を目視できます。チャット越しに調べるよりずっと楽です。

```bash
npx @modelcontextprotocol/inspector node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/InterHub-MCP
```

表示された URL を開き **Connect → Tools**。同梱サンプルなら、引数なしの `list_documents` で `README.md` とガイド 2 件が返ります。段階的な手順は [導入ガイド](docs/guides/install_guide.ja.md)。

---

## カタログ形式

対象フォルダ直下の `.interhub/interhub.config.json`。UTF-8・2 スペース整形の JSON です。1 件だけ登録した最小の手書き例:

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
  "tags": [{ "id": "api", "label": "API", "color": "#60a5fa" }],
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

実体として `<root>/auth/login.md` を置けば、この文書は `get_document` で読めるようになります。

整理の軸は 3 つ。役割が意図的に分かれています。

| 軸 | 付く対象 | 個数 | 意味 |
| --- | --- | --- | --- |
| **カテゴリ** | フォルダ | 1 フォルダに 1 つ | このフォルダはどの引き出しか |
| **分類コード**（`type`） | ファイル | 1 ファイルに 1 つ | このファイルは何の種類か —— 拡張子から自動推定 |
| **タグ** | フォルダ・ファイル | 複数 | 自由な横軸ラベル |

ローダーは意図的に寛容です。壊れたカタログは拒否せず既定値で補完して正規化します。ハードに失敗するのは JSON 構文そのものが壊れている場合だけ（`CATALOG_INVALID_JSON`）。仕様の正は [`packages/core/src/catalog/schema.ts`](packages/core/src/catalog/schema.ts) です。

---

## ツールリファレンス

### `list_documents` / `search_documents`

どちらも `{ items: [...] }` を返します。

| フィルタ | 意味 |
| --- | --- |
| `category` | カテゴリの **id または label** |
| `type` | 分類コード（既定は `doc` / `mock` / `img` / `data` / `other`）—— **完全一致** |
| `tags` | タグ id または label の配列。**指定タグをすべて含む** もの（AND） |
| `query`（search のみ・必須） | 文書の **label または path** への部分一致（大小無視）。メタデータのみが対象で、**本文全文検索ではありません** |

各 item:

| フィールド | 意味 |
| --- | --- |
| `path` | 公開パス —— `get_document` にそのまま渡せる識別子 |
| `classCode` | 種別（`doc` / `mock` …） |
| `label` | 表示名 |
| `tags` | タグ id の配列 |
| `category` | 所属カテゴリ |
| `missing` | `true` ならカタログにはあるが実体が見つからない |

公開パスは `folder.path` + `/` + `item.path` を正規化したもの（`\` → `/`、重複スラッシュ圧縮）で、`--root` 起点で解決されます。

### `get_document`

| 実体の種別 | 返却形式 |
| --- | --- |
| テキスト系（`.md` / `.html` / `.txt` / `.csv` / `.json` …） | `{ media: "text", encoding: "utf-8", content: "…" }` |
| 画像系（`.png` / `.jpg` / `.svg` …） | `{ media: "binary", encoding: "base64", content: "…" }` |
| PDF | `UNSUPPORTED_MEDIA` エラー —— テキスト抽出は今後対応予定 |

読めるのは **カタログに登録済みのパスのみ** です。任意ファイルの読み取りはできません。

### エラー

| コード | 意味 | 対処 |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | `--root` 配下に `.interhub/interhub.config.json` が無い | `--root` を確認。カタログを配置する |
| `CATALOG_INVALID_JSON` | カタログの JSON が壊れている | 構文を修正（末尾カンマ・引用符など） |
| `DOCUMENT_NOT_IN_CATALOG` | 指定 `path` が未登録 | まず `list` / `search` で正しい公開パスを得る |
| `DOCUMENT_MISSING_ON_DISK` | 登録済みだが実体が無い | 移動・削除を確認。拡張で再スキャン |
| `PATH_OUT_OF_ROOT` | `--root` の外を指している | `--root` 配下のパスのみ指定する |
| `UNSUPPORTED_MEDIA` | MVP 非対応の型（PDF） | 今後のフェーズで対応予定 |

同じ内容を利用者目線でたどったのが [利用ガイド](docs/guides/usage_guide.ja.md) です。AI がツールをどう連鎖させるか、実際の会話例、各エラーの対処まで書いてあります。

---

## セキュリティ境界

- **stdio・ローカルプロセスのみ。** ネットワーク接続は一切開かず、何もアップロードしません。
- **`--root` 配下に限定。** `..` や絶対パスで外へ抜ける要求は拒否します（パストラバーサル検証）。
- **読み取り専用。** カタログにも文書にも書き込みません。
- **カタログ経由のみ読める。** `get_document` が返すのはカタログに載っているパスだけ。同じフォルダにある未登録ファイルは見えません。

---

## 依頼の例

登録さえ済めば、あとは自然文で話すだけです。ツールは AI が選びます。

```text
このプロジェクトの設計文書を種別ごとに整理して見せて。
「認証」に関するモックHTMLを探して、内容を要約して。
「決済」カテゴリで API タグが付いた文書だけに絞って。
この実装、設計書と食い違ってないかチェックして。
```

典型的な流れは `search_documents` で当たりを付ける → `get_document` で本文取得 → 作業。パスを打つ場面は一度もありません。

---

## 制約（MVP）

- **読み取り専用。** エージェント側からの分類・タグ書き込み（`classify_document`）は未実装 —— 整理は拡張で行います。
- **PDF 本文は未対応。** `get_document` は PDF に `UNSUPPORTED_MEDIA` を返します。
- **本文全文検索なし。** `search_documents` の対象はメタデータ（label / path / category / type / tags）のみ。
- **npm 未公開。** 当面はソースからビルド。`npx interhub-mcp` は公開後。
- **`packages/extension` は骨格のみ。** 実働する拡張は `docs/interhub/` の zip です。モノレポへの取り込みは今後の作業。
- **拡張は Chrome / Edge 専用。** Firefox・Safari は File System Access API 非対応のため動きません。

---

## ディレクトリ構成

```text
InterHub-MCP/                     # pnpm workspaces モノレポ
├── packages/
│   ├── core/                     # 環境中立の純 TypeScript（DOM / node:* を直接触らない）
│   │   └── src/
│   │       ├── catalog/          #   型・zod スキーマ・正規化・入出力
│   │       ├── classify/         #   拡張子からの種別判定（file-kind / media-kind）
│   │       ├── document/         #   folder/item の横断集約・一覧・検索
│   │       ├── search/           #   3 軸フィルタ判定（純粋関数）
│   │       ├── path/             #   --root 配下判定（パストラバーサル検証）
│   │       └── file-store.ts     #   FileStore インターフェース定義（実装は持たない）
│   ├── extension/                # Chrome 拡張（現状は骨格のみ）
│   └── mcp-server/               # MCP サーバー（Node.js / stdio）
│       ├── src/
│       │   ├── index.ts          #   bin エントリ
│       │   ├── server.ts         #   McpServer 構築・ツール登録・--root 検証
│       │   ├── node-file-store.ts  # FileStore の node:fs/promises 実装
│       │   └── tools/            #   1 ツール 1 ファイル
│       └── tsup.config.ts        #   core を inline した単一実行ファイルへバンドル
├── docs/guides/                  # 利用ガイド・導入ガイド（en / ja / ko）
├── docs/interhub/                # InterHub 拡張の zip + 取扱説明書（en / ja / ko）
└── .interhub/                    # 本リポジトリ自身を対象にしたサンプルカタログ
```

この分割は好みではなく実行環境で決まっています。拡張はブラウザ（DOM あり・`fs` なし）、サーバーは Node（`fs` あり・DOM なし）。唯一共用できないファイルアクセスは `core` の `FileStore` インターフェースで吸収し、両側に薄いアダプタを 1 つずつ置いています。

---

## 開発

| コマンド | 用途 |
| --- | --- |
| `pnpm install` | 依存導入 |
| `pnpm -r build` | 全パッケージビルド |
| `pnpm test` | ユニットテスト（Vitest `run`・watch 禁止） |
| `pnpm lint` | Lint |
| `pnpm changeset` | `interhub-mcp` リリース用の変更メモ作成 |

規約: `core` は純 TypeScript に保つ（`tsconfig` の `lib` と lint で機械的に強制）。ファイルアクセスは必ず `FileStore` 経由。サーバーは stdio のみ・パストラバーサルを検証する。

**技術スタック** —— TypeScript · Node 22+ · pnpm workspaces · [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk)（高レベル `McpServer`）· zod · tsup · Vitest · ESLint + Prettier · Changesets

---

## ロードマップ

| フェーズ | 内容 | 状態 |
| --- | --- | --- |
| MVP | 読み取り 3 ツール・カタログ検証・パストラバーサル検証 | ✅ 実装済み |
| 次 | npm 公開・配布中の拡張をモノレポへ取り込み | 🚧 予定 |
| その先 | PDF テキスト抽出・書き込みツール（`classify_document`）・本文全文検索 | 📋 検討中 |

---

## 関連ドキュメント

以下のガイドはすべて英語・日本語・韓国語で用意されています。リンク先は日本語版で、各ページの 1 行目に言語切替があります。

| 文書 | 内容 |
| --- | --- |
| [利用ガイド](docs/guides/usage_guide.ja.md) | **サーバーを「使う」ための文書。** 3 ツールそれぞれの意味論 —— 引数、AND 合成される 3 軸フィルタ、返り値の形、公開パスの決まり方、手書きの最小例つきカタログ形式、AI との会話例、そして全エラーコードと対処。 |
| [導入ガイド](docs/guides/install_guide.ja.md) | **サーバーを「立ち上げる」ための文書。** 内側から外側へ確認する手順 —— 前提確認 → ビルド → 単体テスト → 起動チェック → テスト用カタログ → MCP Inspector で 3 ツールを手動実行 → Claude Code 登録 —— と、症状別のつまずきチェック表。 |
| [InterHub 取扱説明書](docs/interhub/user-guide.ja.md) | **カタログを「作る」ための文書。** それを書き出す Chrome 拡張の説明 —— 導入、プロジェクト・フォルダ登録、カテゴリ / 分類コード / タグの整理モデル、ファイル種別ごとのビューア、再スキャン、そして `.interhub/interhub.config.json` を生成する **💾 環境ファイル保存**。 |

他の言語:

- **English** — [Usage guide](docs/guides/usage_guide.md) · [Install guide](docs/guides/install_guide.md) · [InterHub manual](docs/interhub/user-guide.md)
- **한국어** — [이용 가이드](docs/guides/usage_guide.ko.md) · [도입 가이드](docs/guides/install_guide.ko.md) · [InterHub 사용설명서](docs/interhub/user-guide.ko.md)

---

## 謝辞

MCP 化のアイデアは **ほり** さんによるものです。InterHub の分類作業は人だけでなくエージェントからも読めるべきだ、という提案から始まりました。設計は [Serena](https://github.com/oraios/serena) —— 言語サーバーの機能を MCP ツール化したプロジェクト —— を手本にしています。同じ発想を文書カタログに当てはめたものです。

## ライセンス

[MIT](LICENSE)
