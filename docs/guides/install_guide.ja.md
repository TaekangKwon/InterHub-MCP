# InterHub-MCP 導入・動作確認ガイド

[English](install_guide.md) · **日本語** · [한국어](install_guide.ko.md)

## TL;DR
- 確認は「内側から外側へ」段階的に：ビルド → 単体テスト → サーバー起動 → MCP Inspector で手動実行 → Claude Code 登録。
- MCP が初めてなら **Step 5（MCP Inspector）** で「動いた」を目視してから Claude Code に繋ぐのが安全。
- 本リポジトリにはサンプルカタログが同梱されているため、外部の文書を用意しなくても一通り試せる。

利用者向けの仕様説明（ツールの引数・返り値・エラーコード）は [usage_guide.ja.md](usage_guide.ja.md)、全体像は [../../README.ja.md](../../README.ja.md) を参照。

---

## 1. 前提

| 項目 | 内容 |
| --- | --- |
| ランタイム | Node.js **22 以上**（`tsup` / `pdfjs-dist` legacy の要件） |
| パッケージ管理 | pnpm（Node 同梱の `corepack` 経由で呼べる） |
| エージェント | Claude Code など stdio 対応の MCP クライアント |
| 実装範囲 | 読み取り 3 ツール（`list_documents` / `search_documents` / `get_document`） |

`pnpm` が PATH に無い環境では、以下すべての `pnpm ...` を **`corepack pnpm ...`** に読み替えてください。

---

## 2. 動作確認の全体像

MCP は「AI に登録する前に、サーバー単体で正しく応答するか」を先に確かめられます。いきなり Claude Code に繋がず、**内側から外側へ**段階的に確認するのが安全です。

```text
Step0 前提確認 → Step1 ビルド → Step2 単体テスト（ロジック正当性）
   → Step3 サーバー起動チェック → Step4 テスト用カタログ準備
   → Step5 MCP Inspector で3ツールを手動実行 ★ここで「動いた」を目視
   → Step6 Claude Code に登録して会話で確認
```

以下のコマンド例は **Windows PowerShell** 表記です。macOS / Linux ではパス区切りを `/` に読み替えてください（`New-Item` 等の PowerShell 固有コマンドは Step 4 のみ）。

---

### Step 0. 前提確認

```powershell
node -v          # v22 以上であること
corepack -v      # あればOK（Node 同梱）
```

- `node -v` が v22 未満なら Node.js を更新してください。ここが唯一の環境前提です。

---

### Step 1. ビルド（依存導入＋全パッケージビルド）

```powershell
corepack pnpm install
corepack pnpm -r build
```

- 成果物 [../../packages/mcp-server/dist/index.js](../../packages/mcp-server/dist/index.js)（core を内包した単一実行ファイル）が生成されれば成功。

---

### Step 2. ユニットテスト（core ロジックの正当性）

```powershell
corepack pnpm test
```

- Vitest が [../../packages/core/src/](../../packages/core/src/) の純ロジックを実行します。**全 pass なら分類・検索・フィルタの中身は正しい**という土台の確認になります。
- watch はハングするので使いません（設定で `run` 相当）。

---

### Step 3. サーバー単体の起動チェック（MCP に繋ぐ前の生存確認）

まず**わざと失敗**させて、エラーハンドリングが効くか見ます。

```powershell
# --root 無し → 使い方エラーで即終了するはず
node .\packages\mcp-server\dist\index.js
```

次に、リポジトリ同梱のサンプルカタログ（[../../.interhub/interhub.config.json](../../.interhub/interhub.config.json)）を使い、**リポジトリルートを `--root`** にして起動します。

```powershell
# stdio 待受で無反応 = 正常。Ctrl+C で停止
node .\packages\mcp-server\dist\index.js --root <このリポジトリの絶対パス>
```

- stdio サーバーは**標準入力待ちで沈黙**するのが正常です。エラーが出ず固まれば起動成功。`Ctrl+C` で抜けてください。
- `CATALOG_NOT_FOUND` が出た場合は `--root` 配下に `.interhub/interhub.config.json` が無いという意味です。

---

### Step 4. テスト用カタログを用意（任意・クリーンな環境で試す場合）

Step 3 の同梱サンプルでも 3 ツールすべて試せますが、外部フォルダを対象にした本来の使い方を確認したい場合は、専用フォルダを 1 つ作ります。

```powershell
# 例：C:\interhub-test に最小構成を作る
New-Item -ItemType Directory -Force C:\interhub-test\.interhub | Out-Null
New-Item -ItemType Directory -Force C:\interhub-test\auth | Out-Null
Set-Content -Path C:\interhub-test\auth\login.md -Value "# ログイン設計`n認証フローのメモ。" -Encoding UTF8
```

`C:\interhub-test\.interhub\interhub.config.json` を、[usage_guide.ja.md](usage_guide.ja.md) §6 の最小例の内容で作成します。これで `auth/login.md` が 1 件登録された状態になります。

---

### Step 5. MCP Inspector で3ツールを手動実行 ★最重要

MCP 公式のデバッグ UI です。**Claude Code に繋がなくても、ブラウザで各ツールを叩いて結果を目視**できます。初めての動作確認はこれが一番わかりやすいです。

```powershell
npx @modelcontextprotocol/inspector node <このリポジトリの絶対パス>\packages\mcp-server\dist\index.js --root <対象フォルダの絶対パス>
```

- 初回は Inspector をネットから取得します（一時実行・インストール不要）。起動するとローカル URL がターミナルに出るのでブラウザで開きます。
- UI 上で **Connect → Tools タブ**を開くと 3 ツールが並びます。同梱サンプル（`--root` = リポジトリルート）で確認する流れ：
  1. `list_documents`（引数なしで実行）→ `README.md` と 2 件のガイドが返る
  2. `search_documents`（`query: "guide"`）→ ガイド 2 件がヒット
  3. `get_document`（`path: "README.md"`）→ 本文テキストが返る
- **ここまで返れば、MCP サーバーとしては完全に動作**しています。

> Inspector を使わず生の JSON-RPC を確認したい場合は、`initialize → tools/list → tools/call` を stdin に流す方法もありますが、初回は Inspector を強く推奨します。

---

### Step 6. Claude Code に登録して会話で確認（最終形）

サーバー単体が動くと確認できたら、実際のエージェントに繋ぎます。

```powershell
claude mcp add interhub -- node <このリポジトリの絶対パス>\packages\mcp-server\dist\index.js --root <対象フォルダの絶対パス>
```

- Claude Code で `/mcp` を実行し、`interhub` の下に 3 ツールが見えれば登録成功。
- あとは自然文で確認：
  - 「このプロジェクトの文書を一覧して」→ `list_documents` が呼ばれる
  - 「"ログイン"に関する文書の中身を要約して」→ `search_documents` → `get_document` の連携

---

## 3. つまずいた時のチェックポイント

| 症状 | 見るところ |
| --- | --- |
| `pnpm` が見つからない | `corepack pnpm ...` で呼ぶ（PATH 未登録環境の場合） |
| `CATALOG_NOT_FOUND` | `--root` 直下に `.interhub/interhub.config.json` があるか |
| `DOCUMENT_MISSING_ON_DISK` | カタログの `path` に対応する実ファイルが存在するか（Step 4） |
| `/mcp` にツールが出ない | `claude mcp add` のパスが `dist/index.js` の絶対パスか、`--root` が正しいか |
| PDF で `UNSUPPORTED_MEDIA` | 仕様通り（MVP は PDF 本文非対応・Phase 3） |
