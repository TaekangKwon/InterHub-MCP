# InterHub-MCP Usage Guide (for users)

**English** · [日本語](usage_guide.ja.md) · [한국어](usage_guide.ko.md)

> TL;DR
> - InterHub-MCP is a local-only server that exposes a catalog of local design documents (`.interhub/interhub.config.json`) to an AI agent (Claude Code, …) as **MCP tools**.
> - Using it is two steps: ① register the server with `--root` pointing at the folder that holds the catalog → ② let the AI call `list_documents` / `search_documents` / `get_document`.
> - The MVP is **three read-only tools**. The catalog is written by the InterHub Chrome extension (that integration is waiting on upstream work — for now you can also write it by hand).

This guide is written from the **user's** point of view — the person wiring MCP into their own agent. For the big picture and the technical layout see [../../README.md](../../README.md); for step-by-step verification see [install_guide.md](install_guide.md).

---

## 1. What this is (in 30 seconds)

- **A human** organizes local documents (md / html / pdf / png, …) in the InterHub Chrome extension UI, assigning categories and tags.
- **An AI** reads that organization over MCP and can answer requests like "pull up the design docs about auth" or "read this mockup and tell me what's in it".
- The only thing connecting the two is **a file inside the target folder** (`.interhub/interhub.config.json`). There is no inter-process communication.

```mermaid
graph LR
    subgraph target["Target folder (= --root)"]
        F[Document files<br>md / html / pdf / png]
        C[.interhub/interhub.config.json<br>source of truth for categories & tags]
    end
    HUMAN[Human] -- organizes in the Chrome extension UI --> C
    MCP[interhub-mcp<br>read-only] -- reads via node:fs --> C
    MCP -- reads via node:fs --> F
    AGENT[Claude Code and other AI] -- MCP tool calls --> MCP
```

- The exposed scope is **only** what lives under the `--root` given at startup. Requests that escape it via `..` or an absolute path are rejected (path-traversal validation).
- The server is **stdio, local process only**. It never touches the network.

---

## 2. Requirements

| Item | Detail |
| --- | --- |
| Runtime | Node.js 22 or newer |
| Agent | Claude Code or any other MCP client (stdio) |
| Catalog | `.interhub/interhub.config.json` must exist inside the target folder |
| Tools | `list_documents` / `search_documents` / `get_document` (**read-only**) |

---

## 3. Usage (try it now — local build)

> ℹ️ `interhub-mcp` is **not published to npm yet**. For now you launch the `dist/index.js` you built from this repository directly (once published, move to the `npx` form in §4).

### 3.1 Build

```bash
pnpm install
pnpm -r build
```

- The artifact is `packages/mcp-server/dist/index.js` — a single executable file with `core` bundled in.

### 3.2 Prepare a catalog

Place `.interhub/interhub.config.json` directly inside the target folder. There are two ways to get one.

1. **Organize with the InterHub Chrome extension** (the intended path)
   - Open the folder in the extension, assign categories and tags, and the extension writes this file.
   - ※ The extension change that externalizes its source of truth into this file is **still pending upstream**. Until then, the manual route (2) is enough to verify everything.
2. **Write a minimal one by hand** (for verification and review) → see the minimal example in §6.

### 3.3 Register with Claude Code

`--root` takes the **absolute path of the target folder that contains the catalog**.

```bash
claude mcp add interhub -- node <absolute path to this repository>/packages/mcp-server/dist/index.js --root <absolute path to the target folder with the catalog>
```

- On Windows, use `\` as the path separator (e.g. `node C:\repos\InterHub-MCP\packages\mcp-server\dist\index.js --root C:\work\my-docs`).
- `interhub` is just a registration name of your choosing. Only what is under `--root` becomes visible to the AI.
- After registering, run `/mcp` in Claude Code — if the tools (`list_documents`, …) are listed, you are done.

### 3.4 Let the AI use it

From here you just ask in plain language. The AI picks the tools itself (see §7 for a worked conversation).

```text
List this project's design documents grouped by kind.
Find the mock HTML related to "auth" and summarize it.
```

---

## 4. Usage (the eventual, finished form)

Once published to npm and once the extension integration lands, this gets simpler.

- **Registration** — no local build. Fetch and run the latest version with `npx`.

  ```bash
  claude mcp add interhub -- npx interhub-mcp --root <absolute path to the target folder with the catalog>
  ```

- **Catalog** — open and organize a folder in the InterHub extension and `.interhub/interhub.config.json` is generated and updated automatically. No hand-writing.
- **Division of labor** — the human organizes in the extension UI, the AI reads that same organization over MCP. Only the extension writes and MCP only reads, so they never conflict.

> As of the MVP, npm publishing and the extension integration are not done, so this section is the future. Use §3 for real work today.

---

## 5. Tool reference

All three are **read-only**. Return values are JSON text.

### 5.1 Overview

| Tool | Purpose | Main arguments |
| --- | --- | --- |
| `list_documents` | List catalog documents, narrowed by three axes | `category?` / `type?` / `tags?` (all optional) |
| `search_documents` | Search by keyword plus the same three axes | `query` (required) + `category?` / `type?` / `tags?` |
| `get_document` | Read the contents of one document | `path` (required — a public path) |

- **The three filter axes** (shared by `list` / `search`; whichever you supply are **AND-composed**)
  - `category`: the broad grouping. Give the category's **id or label**.
  - `type`: kind (`classCode`). The defaults are `doc` / `mock` / `img` / `data` / `other`. **Exact match**.
  - `tags`: an array of tags. Give ids or labels; a document must carry **all** of them (AND).
- `query` (`search` only, required): case-insensitive substring match against the document's **label or path**. This is **metadata search only** — there is no full-text search of the contents.

### 5.2 Shape of the return value

`list_documents` / `search_documents` return `{ items: [...] }`. Each item:

| Field | Meaning |
| --- | --- |
| `path` | Public path — the unique identifier you pass straight to `get_document` |
| `classCode` | Kind (`doc` / `mock` / …) |
| `label` | Display name |
| `tags` | Array of tag ids |
| `category` | Owning category (supplementary information) |
| `missing` | `true` when the catalog lists it but the file cannot be found on disk |

`get_document` returns according to the kind of file.

| Kind of file | Returned as |
| --- | --- |
| Text (.md / .html / .txt / .csv / .json, …) | `{ media: "text", encoding: "utf-8", content: "..." }` |
| Image (.png / .jpg / .svg, …) | `{ media: "binary", encoding: "base64", content: "..." }` |
| PDF | **An error in the MVP** — `UNSUPPORTED_MEDIA` (text extraction is planned for Phase 3) |

### 5.3 How a public path (`path`) is derived

- Public path = `folder.path` + `/` + `item.path`, normalized (`\` → `/`, collapsed duplicate slashes).
- The file is resolved relative to `--root` (e.g. public path `auth/login.md` → `<root>/auth/login.md`).
- `get_document` only accepts **paths already registered in the catalog**. There is no direct read of an unregistered path.

---

## 6. The catalog file (`.interhub/interhub.config.json`)

- Location: `.interhub/interhub.config.json` directly inside the target folder (UTF-8, JSON, 2-space indent).
- Normally the InterHub extension generates it. Below is a **minimal hand-written example** registering one file, `auth/login.md`.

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
  "tags": [
    { "id": "api", "label": "API", "color": "#60a5fa" }
  ],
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

- With this example, putting a real `<root>/auth/login.md` on disk makes that document readable through `get_document`.
- The catalog loader is **deliberately forgiving**: a malformed catalog is normalized (missing fields filled with defaults) and startup continues. Only broken JSON syntax fails hard, with `CATALOG_INVALID_JSON`.

---

## 7. A worked conversation

```text
You: Show me this project's design documents organized by kind.
AI:  (calls list_documents once per type) → presents them split into doc / mock / img.

You: Narrow that to the "Auth" category.
AI:  (list_documents { category: "Auth" }) → presents only the documents in the auth folder.

You: Summarize the login design tagged API.
AI:  (search_documents { query: "login", tags: ["api"] } → get_document { path: "auth/login.md" })
     → reads the contents and summarizes.
```

- The AI generally **narrows down with search/list first, then reads the contents with get_document**.
- If a returned item has `missing: true`, the AI is told that the catalog lists it but the file is not on disk.

---

## 8. Errors and what to do

| Error code | Meaning | Fix |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | No `.interhub/interhub.config.json` under `--root` | Check what `--root` points at; place a catalog there (§3.2 / §6) |
| `CATALOG_INVALID_JSON` | The catalog's JSON is malformed | Fix the syntax (trailing commas, quotes, …) |
| `DOCUMENT_NOT_IN_CATALOG` | The given `path` is not registered in the catalog | Get a valid public path from `list` / `search` first, then pass it |
| `DOCUMENT_MISSING_ON_DISK` | Registered in the catalog, but no such file | Check for moves and deletions; re-scan in the extension |
| `PATH_OUT_OF_ROOT` | The path points outside `--root` | Only specify paths under `--root` |
| `UNSUPPORTED_MEDIA` | A kind the MVP does not support (**PDF**, …) | Reading PDF contents is not possible in the MVP (planned for Phase 3) |

---

## 9. Limitations and known gaps (MVP)

- **Read-only** — writing categories and tags (`classify_document`) is not provided (Phase 3). Organize in the Chrome extension.
- **No PDF text** — `get_document` returns `UNSUPPORTED_MEDIA` for PDFs (text extraction is Phase 3).
- **No full-text search** — `search_documents` only looks at metadata (label / path / category / type / tags).
- **Not on npm** — for now, launch the local build with `node` (§3). `npx interhub-mcp` comes after publishing (§4).
- **Extension integration pending upstream** — until automatic catalog export lands, a hand-written catalog is enough to verify behavior.

---

## 10. Related documents

| Document | Contents |
| --- | --- |
| [../../README.md](../../README.md) | Big picture, tech stack, project layout, roadmap |
| [install_guide.md](install_guide.md) | Step-by-step verification from build to Claude Code registration |
| [../interhub/user-guide.md](../interhub/user-guide.md) | Manual for the InterHub Chrome extension that writes the catalog |
| [../../packages/core/src/catalog/schema.ts](../../packages/core/src/catalog/schema.ts) | The zod schema for the catalog (`InterHubConfig`) — the implementation is the canonical spec |
| [../../.interhub/interhub.config.json](../../.interhub/interhub.config.json) | The sample catalog targeting this repository itself |
