# InterHub-MCP

> **EN**: A local-only MCP (Model Context Protocol) server that exposes a human-curated
> catalog of local design documents (`.interhub/interhub.config.json`) to AI coding agents
> such as Claude Code. Humans organize with a Chrome extension UI; agents read the same
> organization over MCP. Read-only, stdio, never touches the network.

> TL;DR
> - InterHub（ローカル設計文書カタログの Chrome 拡張）の分類資産を、AI コーディングエージェントに **MCP ツール**として公開する。
> - **TypeScript + pnpm workspaces モノレポ**。純 TS の `core` を、Chrome 拡張と MCP サーバーで共用する疎結合構成。
> - 拡張と MCP が実行時に共有するのは**ファイルのみ**（対象フォルダ内の `.interhub/interhub.config.json`）。

**現状（MVP）**：読み取り専用 3 ツール（`list_documents` / `search_documents` / `get_document`）が実装済み。npm 未公開・Chrome 拡張本体との自動連携は未実装（カタログは手動作成でも動作する）。

- 使い方 → [docs/guides/usage_guide.md](docs/guides/usage_guide.md)
- 動作確認・導入手順 → [docs/guides/install_guide.md](docs/guides/install_guide.md)

---

## 全体像

人は Chrome 拡張の UI で文書を整理し、AI は同じ整理を MCP 経由で理解する。両者を結ぶのは対象フォルダ内のファイルだけ。

```mermaid
graph LR
    subgraph 対象フォルダ["対象フォルダ（利用者のローカル）"]
        F[文書ファイル群<br>md / html / pdf / png]
        C[.interhub/interhub.config.json<br>分類・タグの正本]
    end
    subgraph repo["interhub-mcp（本リポジトリ）"]
        CORE[packages/core<br>型・検証・検索/分類・FileStore IF]
        EXT[packages/extension<br>Chrome 拡張 / 人間用 UI]
        MCP[packages/mcp-server<br>Node / stdio / エージェント用]
    end
    AGENT[Claude Code 等の<br>AI エージェント]

    CORE --> EXT
    CORE --> MCP
    EXT -- File System Access API --> F
    EXT -- 読み書き --> C
    MCP -- node:fs --> F
    MCP -- 読み取り --> C
    AGENT -- MCP プロトコル --> MCP
```

共用の境界は**実行環境の違い**で決まる。拡張はブラウザ（DOM あり・`fs` なし）、MCP サーバーは Node.js（`fs` あり・DOM なし）。唯一共用できないファイルアクセスは `core` の `FileStore` インターフェースで吸収し、実装を 2 つ（File System Access / `node:fs`）持つ。

### セキュリティ境界

- サーバーは **stdio・ローカル起動限定**。ネットワークには一切出ない。
- 公開範囲は起動時の `--root` 配下**のみ**。`..` や絶対パスで外へ抜ける要求は拒否する（パストラバーサル検証）。
- **読み取り専用**。カタログ・文書への書き込みは行わない。
- `get_document` で読めるのは**カタログに登録済みのパスのみ**。未登録ファイルの直接読み取りはできない。

---

## 提供ツール

| ツール | 目的 | 主な引数 |
| --- | --- | --- |
| `list_documents` | カタログ上の文書を 3 軸で絞り込み一覧 | `category?` / `type?` / `tags?` |
| `search_documents` | キーワード＋3 軸で文書を検索 | `query`（必須）＋ `category?` / `type?` / `tags?` |
| `get_document` | 文書 1 件の本文を取得 | `path`（必須・公開パス） |

3 軸フィルタ（`category` / `type` / `tags`）は指定した軸を **AND 合成**する。詳細な意味論・返り値・エラーコードは [利用ガイド](docs/guides/usage_guide.md) を参照。

---

## クイックスタート

```bash
pnpm install
pnpm -r build
```

ビルド成果物 `packages/mcp-server/dist/index.js`（core を内包した単一実行ファイル）を、カタログのあるフォルダを `--root` に指定して起動する。

```bash
claude mcp add interhub -- node /absolute/path/to/packages/mcp-server/dist/index.js --root /absolute/path/to/your/docs
```

本リポジトリ自身にサンプルカタログ（[.interhub/interhub.config.json](.interhub/interhub.config.json)）が同梱されているため、`--root` にリポジトリルートを渡せばそのまま動作確認できる。段階的な確認手順は [導入ガイド](docs/guides/install_guide.md) を参照。

---

## 技術スタック

| 領域 | 採用技術 | 備考 |
| --- | --- | --- |
| 言語 / ランタイム | TypeScript / Node.js 22+ | モノレポ全体で共通。Node 22+ は `pdfjs-dist` legacy の要件 |
| パッケージ管理 | pnpm workspaces | `packages/*` を宣言。設定はルート集中管理 |
| 共用コア | 純 TypeScript（DOM/Node API 非依存） | `packages/core`。型・zod スキーマ検証・検索/分類・`FileStore` IF |
| MCP サーバー | [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk)（公式・高レベル `McpServer`）+ stdio | `packages/mcp-server`。`type:module`・`bin`・shebang。ビルドは **tsup**（core を inline した単一実行ファイル） |
| 拡張機能 | Vite + [CRXJS](https://crxjs.dev/)（`@crxjs/vite-plugin` v2・MV3） | `packages/extension`。`FileStore` は File System Access API 実装 |
| PDF 抽出 | `pdfjs-dist`（Node は legacy ビルド・worker 無効） | core 経由で両環境共用（Phase 3） |
| テスト | [Vitest](https://vitest.dev/)（`run`・watch 禁止） | 対象は core の純ロジックのみ |
| Lint / Format | ESLint（flat config）/ Prettier | ルート集中管理 |
| 版管理・公開 | [Changesets](https://github.com/changesets/changesets) | 公開対象は `interhub-mcp` のみ（extension / core は private） |

### 設計判断（なぜこの構成か）

- **設定専用パッケージ（`@interhub/tsconfig` 等）は作らない**：3 パッケージ規模では過剰。共通 TS 設定は `tsconfig.base.json`、lint/format はルート直下に集中。小さいリポジトリは "boring に保つ" のが標準。
- **ビルドは package ごとに最適解**：`core`＝`tsc`、`extension`＝Vite + CRXJS、`mcp-server`＝**tsup**。tsup を選ぶのは `workspace:*` の内包バンドル（`noExternal`）が安定していて、単一実行ファイル（`npx interhub-mcp`）に束ねられるため。
- **タスク実行は `pnpm -r` の内蔵機能で足りる**：Turborepo はパッケージ増でキャッシュが効いてから導入する任意項目。
- **公開は Changesets**：npm に出すのは MCP サーバーのみ。拡張と core は private でバージョン同期を強制しない。

---

## ディレクトリ構成

```text
InterHub-MCP/                        # リポジトリルート（pnpm workspaces モノレポ）
├── packages/
│   ├── core/                        # ① 環境中立の純 TS（DOM/Node API を直接触らない）
│   │   └── src/
│   │       ├── catalog/             #   interhub.config.json の型・zod スキーマ・正規化・入出力
│   │       ├── classify/            #   拡張子からの種別判定（file-kind / media-kind）
│   │       ├── document/            #   folder/item の横断集約・一覧・検索・フィルタ
│   │       ├── search/              #   3 軸フィルタ判定・ID 解決の純粋関数
│   │       ├── path/                #   --root 配下判定（パストラバーサル検証）
│   │       ├── file-store.ts        #   FileStore インターフェース定義（実装は持たない）
│   │       └── index.ts             #   公開 API 集約（barrel）
│   │
│   ├── extension/                   # ② Chrome 拡張（ブラウザ環境・MV3）※ 骨格のみ
│   │   └── src/
│   │
│   └── mcp-server/                  # ③ MCP サーバー（Node.js / stdio）
│       ├── src/
│       │   ├── index.ts             #   bin エントリ（先頭に #!/usr/bin/env node）
│       │   ├── server.ts            #   McpServer 構築・ツール登録・--root 検証
│       │   ├── catalog-loader.ts    #   カタログ正本の読み込み
│       │   ├── errors.ts            #   エラーコード定義
│       │   ├── node-file-store.ts   #   FileStore の node:fs/promises 実装
│       │   └── tools/               #   ツール定義（1 ツール 1 ファイル）
│       └── tsup.config.ts           #   core を inline した単一実行ファイルへバンドル
│
├── docs/guides/                     # 利用ガイド・導入ガイド
├── .interhub/                       # 本リポジトリ自身を対象にしたサンプルカタログ
├── .changeset/                      # Changesets 設定・未リリースの変更メモ
├── .github/workflows/               # CI（install → build → test → lint）
├── pnpm-workspace.yaml              # packages/* を宣言
├── package.json                     # ルート：scripts 集約・共通 devDependencies
├── tsconfig.base.json               # 全 package が extends する共通 TS 設定
├── eslint.config.ts                 # ESLint flat config（ルート集中管理）
└── prettier.config.mjs
```

> **注**：実運用でのカタログ正本 `.interhub/interhub.config.json` は**利用者の対象フォルダ内**に置かれる実行時データ。本リポジトリに同梱しているものは動作確認用のサンプルである。

---

## よく使うコマンド

| コマンド | 用途 |
| --- | --- |
| `pnpm install` | 依存導入 |
| `pnpm -r build` | 全パッケージビルド |
| `pnpm test` | ユニットテスト（Vitest `run`・watch 禁止） |
| `pnpm lint` | Lint |
| `pnpm changeset` | リリース用の変更メモ作成（`interhub-mcp` 公開時） |

---

## コーディング規約（要点）

- `core` は**環境中立の純 TypeScript**に保つ（DOM / Node API を直接触らない）。`tsconfig` の `lib` と lint で機械的に強制する。
- ファイルアクセスは `FileStore` インターフェース経由。実装は extension / mcp-server の薄いアダプタに限定する。
- MCP サーバーは stdio・ローカル起動のみ。公開範囲は `--root` 配下に限定し、**パストラバーサルを検証**する。
- 公開関数・複雑なロジックには日本語の doc コメントを付ける。

---

## ロードマップ

| フェーズ | 内容 | 状態 |
| --- | --- | --- |
| MVP | 読み取り 3 ツール（`list` / `search` / `get`）・カタログ検証・パストラバーサル検証 | 実装済み |
| Phase 2 | Chrome 拡張本体からのカタログ自動書き出し連携 | 未着手（上流実装待ち） |
| Phase 3 | PDF 本文抽出・書き込みツール（`classify_document`）・本文全文検索 | 未着手 |

---

## ライセンス

[MIT](LICENSE)
