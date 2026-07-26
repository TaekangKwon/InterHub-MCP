# InterHub MCP

> A local-only MCP server that hands your AI coding agent a **human-curated catalog** of local design documents — instead of letting it guess its way through `docs/`.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-stdio-6E56CF.svg)](https://modelcontextprotocol.io/)
[![CI](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml)

**English** · [日本語](README.ja.md) · [한국어](README.ko.md)

---

## Why this exists

InterHub MCP started as a side effect of a different problem.

When you develop with AI, `.md` files multiply — requirements, specs, ADRs, research notes, issue tickets, work orders. Add screen mockups in HTML, screenshots in PNG, sample CSVs, and `docs/` turns into a warehouse. Reading it becomes the bottleneck: Markdown source is not a document, Mermaid blocks are just text, mockups need a browser, images need another app. So I built **InterHub** — an *Interactive HUB viewer*, a Chrome extension that reads all of it in one screen and lets you label what each file actually is.

My colleague **hori** then asked the obvious next question: if a human has already sorted these documents by category and tag, why is the AI still crawling the folder blind? Expose that curation over MCP, and pointing an agent at the right document stops being a manual step.

I am not an AI specialist, and this is my first Chrome extension and my first MCP server — so temper your expectations accordingly. But if you manage documents the way I do, I think this scratches the same itch.

---

## InterHub and InterHub MCP

Two programs, one file between them. They never talk to each other directly.

|  | **InterHub** | **InterHub MCP** (this repo) |
| --- | --- | --- |
| What it is | Chrome / Edge extension — *Interactive HUB Viewer* | MCP server — Node.js, stdio |
| Who uses it | Humans | AI agents (Claude Code, Claude Desktop, Cursor, …) |
| What it does | Reads md / html / pdf / image / csv / xlsx in one screen; you assign **category**, **class code**, and **tags** | Serves that curation as MCP tools |
| The catalog | **Writes** it | **Reads** it — never writes |
| Ships as | [`docs/interhub/interhub-v1.0.0_v5.zip`](docs/interhub/interhub-v1.0.0_v5.zip) ([user guide](docs/interhub/user-guide.md)) | `packages/mcp-server` in this repo |

**The human organizes in a GUI. The AI reads that organization over MCP.**

That is the whole idea — and it is why this is not "grep with extra steps". Filtering by *"class code = spec, tag = login"* is semantic, not textual. A file named `IMG_0234.png` is findable if someone tagged it. No amount of string matching gets you there.

InterHub MCP is also useful **without** the extension: the catalog is plain JSON, so you can hand-write or generate it (see [Catalog format](#catalog-format)).

---

## How it works

```mermaid
graph LR
    subgraph target["Target folder = --root"]
        F["Document files<br>md / html / pdf / png / csv"]
        C[".interhub/interhub.config.json<br>categories · class codes · tags"]
    end
    HUMAN["Human"] -- "organizes in the Chrome extension" --> C
    MCP["interhub-mcp<br>Node.js · stdio · read-only"] -- "node:fs" --> C
    MCP -- "node:fs" --> F
    AGENT["Claude Code / Cursor / …"] -- "MCP tool calls" --> MCP
```

No native messaging, no WebSocket bridge, no daemon. The extension writes a file; the server reads it. That is the entire integration surface.

---

## Tools

All three are **read-only**. Return values are JSON text.

| Tool | Purpose | Arguments |
| --- | --- | --- |
| `list_documents` | List catalog documents, narrowed by up to three axes | `category?`, `type?`, `tags?` |
| `search_documents` | Search by keyword plus the same three axes | `query` (required), `category?`, `type?`, `tags?` |
| `get_document` | Read one document's contents | `path` (required) |

The three filter axes are **AND-composed**. Full reference in [Tool reference](#tool-reference).

---

## Requirements

| | |
| --- | --- |
| Runtime | **Node.js 22+** |
| Package manager | pnpm (available via `corepack`) |
| Client | Any stdio MCP client — Claude Code, Claude Desktop, Cursor, VS Code, … |
| Catalog | `.interhub/interhub.config.json` must exist under `--root` |

---

## Installation

> [!NOTE]
> `interhub-mcp` is **not published to npm yet**. Build from source for now. Once published, `npx interhub-mcp` will replace step 1.

### 1. Build

```bash
git clone https://github.com/TaekangKwon/InterHub-MCP.git
cd InterHub-MCP
corepack pnpm install
corepack pnpm -r build
```

This produces `packages/mcp-server/dist/index.js` — a single executable file with `core` bundled in.

### 2. Prepare a catalog

Your target folder needs `.interhub/interhub.config.json`. Two ways to get one:

- **With the InterHub extension (intended path).** Install [`docs/interhub/interhub-v1.0.0_v5.zip`](docs/interhub/interhub-v1.0.0_v5.zip) as an unpacked extension in Chrome/Edge, register your project folder, organize your files, then press **💾 Save environment file**. It also auto-saves on change (0.5 s debounce) when it has write permission. See the [InterHub user guide](docs/interhub/user-guide.md).
- **By hand.** The format is plain JSON — see [Catalog format](#catalog-format).

This repository ships its own sample catalog at [`.interhub/interhub.config.json`](.interhub/interhub.config.json), so you can point `--root` at the repo root and try everything immediately.

### 3. Register the server

`--root` takes the **absolute path of the folder that contains the catalog**. Everything under it — and nothing outside it — becomes visible to the agent.

#### Claude Code (CLI)

```bash
claude mcp add interhub -- node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/your/docs
```

Then run `/mcp` in Claude Code. If `interhub` shows three tools, you are done.

#### `mcp.json` — Claude Code (project-scoped), Claude Desktop, Cursor

The same block works for all three. Place it in:

- **Claude Code** — `.mcp.json` in the project root
- **Claude Desktop** — `claude_desktop_config.json`
  (macOS: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`)
- **Cursor** — `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global)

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

On Windows, escape the backslashes:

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

#### `mcp.json` — VS Code

VS Code uses `servers` and an explicit `type`. Place this in `.vscode/mcp.json`:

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

#### After npm publish (not available yet)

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

### 4. Verify before connecting an agent (recommended)

MCP Inspector lets you call each tool by hand in a browser — much easier to debug than a chat session:

```bash
npx @modelcontextprotocol/inspector node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/InterHub-MCP
```

Open the printed URL → **Connect** → **Tools**. With the bundled sample catalog, `list_documents` (no arguments) returns `README.md` plus the two guides. Step-by-step walkthrough: [install guide](docs/guides/install_guide.md).

---

## Catalog format

`.interhub/interhub.config.json`, directly under the target folder. UTF-8, 2-space JSON. Minimal hand-written example registering one file:

```json
{
  "version": 1,
  "project": { "name": "Sample", "description": "" },
  "settings": {
    "relativeBaseFromHub": "",
    "excludeDirs": ["node_modules", ".git", ".interhub"],
    "htmlExt": [".html", ".htm"],
    "imageExt": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif"],
    "docExt": [".md", ".mdx", ".pdf", ".txt", ".csv", ".json", ".xlsx", ".xls"]
  },
  "categories": [
    { "id": "design", "label": "Design", "icon": "📐" },
    { "id": "other", "label": "Other", "icon": "📦", "desc": "Unclassified" }
  ],
  "classCodes": [
    { "id": "doc", "label": "Spec", "color": "#60a5fa" },
    { "id": "mock", "label": "Mock HTML", "color": "#f59e0b" },
    { "id": "img", "label": "Image", "color": "#34d399" },
    { "id": "data", "label": "Data", "color": "#a78bfa" },
    { "id": "other", "label": "Other", "color": "#94a3b8" }
  ],
  "tags": [{ "id": "api", "label": "API", "color": "#60a5fa" }],
  "folders": [
    {
      "id": "f1",
      "categoryId": "design",
      "label": "Auth",
      "icon": "📁",
      "path": "auth",
      "tags": [],
      "items": [
        { "path": "login.md", "label": "Login design", "classCode": "doc", "tags": ["api"] }
      ]
    }
  ]
}
```

With `<root>/auth/login.md` on disk, that document is now readable via `get_document`.

Three organizing axes, deliberately distinct:

| Axis | Attached to | Count | Meaning |
| --- | --- | --- | --- |
| **category** | folder | one per folder | Which drawer this folder belongs to |
| **classCode** (`type`) | file | one per file | What kind of file this is — auto-inferred from extension |
| **tags** | folder & file | many | Free-form cross-cutting labels |

The loader is deliberately forgiving: a malformed catalog is normalized with defaults rather than rejected. Only broken JSON syntax fails hard (`CATALOG_INVALID_JSON`). The canonical schema is [`packages/core/src/catalog/schema.ts`](packages/core/src/catalog/schema.ts).

---

## Tool reference

### `list_documents` / `search_documents`

Both return `{ items: [...] }`.

| Filter | Meaning |
| --- | --- |
| `category` | Category **id or label** |
| `type` | Class code (`doc` / `mock` / `img` / `data` / `other` by default) — **exact match** |
| `tags` | Array of tag ids or labels — a document must carry **all** of them (AND) |
| `query` (search only, required) | Case-insensitive substring match against the document's **label or path**. Metadata only — this is **not** full-text search |

Each item:

| Field | Meaning |
| --- | --- |
| `path` | Public path — the identifier you pass straight to `get_document` |
| `classCode` | Kind (`doc`, `mock`, …) |
| `label` | Display name |
| `tags` | Array of tag ids |
| `category` | Owning category |
| `missing` | `true` when the catalog lists it but the file is not on disk |

Public paths are `folder.path` + `/` + `item.path`, normalized (`\` → `/`, collapsed slashes), resolved against `--root`.

### `get_document`

| File kind | Returned as |
| --- | --- |
| Text (`.md`, `.html`, `.txt`, `.csv`, `.json`, …) | `{ media: "text", encoding: "utf-8", content: "…" }` |
| Image (`.png`, `.jpg`, `.svg`, …) | `{ media: "binary", encoding: "base64", content: "…" }` |
| PDF | `UNSUPPORTED_MEDIA` error — text extraction is planned |

Only paths **already registered in the catalog** can be read. There is no arbitrary file read.

### Errors

| Code | Meaning | Fix |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | No `.interhub/interhub.config.json` under `--root` | Check `--root`; create the catalog |
| `CATALOG_INVALID_JSON` | Catalog JSON is malformed | Fix the syntax (trailing commas, quotes) |
| `DOCUMENT_NOT_IN_CATALOG` | `path` is not registered | Get a valid path from `list` / `search` first |
| `DOCUMENT_MISSING_ON_DISK` | Registered, but the file is gone | Check moves/deletions; re-scan in the extension |
| `PATH_OUT_OF_ROOT` | Path escapes `--root` | Only paths under `--root` are allowed |
| `UNSUPPORTED_MEDIA` | Kind not supported in the MVP (PDF) | Planned for a later phase |

The [usage guide](docs/guides/usage_guide.md) walks the same ground from a user's seat: how the AI chains the tools, what a real conversation looks like, and what to do about each error.

---

## Security model

- **stdio, local process only.** The server never opens a network connection and never uploads anything.
- **Scoped to `--root`.** Paths using `..` or absolute escapes are rejected (path-traversal validation).
- **Read-only.** No writes to the catalog or to documents.
- **Catalog-gated reads.** `get_document` serves only paths present in the catalog — an unregistered file in the same folder stays invisible.

---

## Example prompts

Once registered, you just talk. The agent picks the tools.

```text
List this project's design documents grouped by kind.
Find the mock HTML related to "auth" and summarize it.
Show only documents in the "Payments" category tagged "API".
Check whether this implementation matches the spec document.
```

A typical chain: `search_documents` to locate → `get_document` to read → work. You never type a path.

---

## Limitations (MVP)

- **Read-only.** Writing tags/classifications from the agent (`classify_document`) is not implemented — organize in the extension.
- **No PDF text.** `get_document` returns `UNSUPPORTED_MEDIA` for PDFs.
- **No full-text search.** `search_documents` matches metadata (label, path, category, type, tags) only.
- **Not on npm.** Build from source; `npx interhub-mcp` comes later.
- **`packages/extension` is a skeleton.** The working extension is the zip under `docs/interhub/`; folding it into this monorepo is future work.
- **Chrome / Edge only** for the extension — the File System Access API is not available in Firefox or Safari.

---

## Project layout

```text
InterHub-MCP/                     # pnpm workspaces monorepo
├── packages/
│   ├── core/                     # Environment-neutral pure TypeScript (no DOM, no node:*)
│   │   └── src/
│   │       ├── catalog/          #   types · zod schema · normalization · I/O
│   │       ├── classify/         #   extension → file-kind / media-kind
│   │       ├── document/         #   folder/item aggregation · list · search
│   │       ├── search/           #   three-axis filter predicates (pure functions)
│   │       ├── path/             #   under-root validation (path traversal)
│   │       └── file-store.ts     #   FileStore interface — no implementation
│   ├── extension/                # Chrome extension (skeleton for now)
│   └── mcp-server/               # MCP server (Node.js / stdio)
│       ├── src/
│       │   ├── index.ts          #   bin entry
│       │   ├── server.ts         #   McpServer setup · tool registration · --root validation
│       │   ├── node-file-store.ts  # FileStore over node:fs/promises
│       │   └── tools/            #   one file per tool
│       └── tsup.config.ts        #   bundles core inline into a single file
├── docs/guides/                  # usage & install guides (en / ja / ko)
├── docs/interhub/                # InterHub extension zip + user guide (en / ja / ko)
└── .interhub/                    # sample catalog targeting this repo
```

The split is dictated by runtime, not taste: the extension runs in a browser (DOM, no `fs`), the server runs in Node (`fs`, no DOM). The one thing they cannot share — file access — is abstracted behind `core`'s `FileStore` interface, with a thin adapter on each side.

---

## Development

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm -r build` | Build all packages |
| `pnpm test` | Unit tests (Vitest, `run` mode — watch is disabled) |
| `pnpm lint` | ESLint |
| `pnpm changeset` | Record a release note for `interhub-mcp` |

Conventions: `core` stays pure TypeScript (enforced by `tsconfig` `lib` and lint); all file access goes through `FileStore`; the server stays stdio-only with path-traversal validation.

**Stack** — TypeScript · Node 22+ · pnpm workspaces · [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk) (high-level `McpServer`) · zod · tsup · Vitest · ESLint + Prettier · Changesets.

---

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| MVP | Three read tools, catalog validation, path-traversal validation | ✅ Done |
| Next | npm publish · fold the shipped extension into this monorepo | 🚧 Planned |
| Later | PDF text extraction · write tool (`classify_document`) · full-text search | 📋 Backlog |

---

## Documentation

Every guide below exists in English, Japanese and Korean. The links are the English editions; each page carries a language switcher on its first line.

| Document | Contents |
| --- | --- |
| [Usage guide](docs/guides/usage_guide.md) | **Read this to *use* the server.** What each of the three tools does — arguments, the three AND-composed filter axes, return shapes, how a public path is derived, the catalog format with a minimal hand-written example, a worked agent conversation, and every error code with its fix. |
| [Install guide](docs/guides/install_guide.md) | **Read this to *stand the server up*.** The inside-out verification path — prerequisites → build → unit tests → server start check → test catalog → driving all three tools by hand in MCP Inspector → registering with Claude Code — plus a symptom-to-cause troubleshooting table. |
| [InterHub extension manual](docs/interhub/user-guide.md) | **Read this to *fill the catalog*.** The Chrome extension that writes it: installation, registering projects and folders, the category / class-code / tag model, the viewer for each file kind, re-scanning after files change, and **💾 Save environment file** — the button that produces `.interhub/interhub.config.json`. |

Other languages:

- **日本語** — [利用ガイド](docs/guides/usage_guide.ja.md) · [導入ガイド](docs/guides/install_guide.ja.md) · [InterHub 取扱説明書](docs/interhub/user-guide.ja.md)
- **한국어** — [이용 가이드](docs/guides/usage_guide.ko.md) · [도입 가이드](docs/guides/install_guide.ko.md) · [InterHub 사용설명서](docs/interhub/user-guide.ko.md)

---

## Acknowledgements

The MCP idea came from **hori**, who suggested that InterHub's classification work should be readable by agents, not just by people. The design is modeled after [Serena](https://github.com/oraios/serena), which turned language-server capabilities into MCP tools — the same move, applied to a document catalog.

## License

[MIT](LICENSE)
