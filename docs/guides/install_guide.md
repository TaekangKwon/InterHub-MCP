# InterHub-MCP Install & Verification Guide

**English** · [日本語](install_guide.ja.md) · [한국어](install_guide.ko.md)

## TL;DR
- Verify from the inside out: build → unit tests → server starts → drive the tools by hand in MCP Inspector → register with Claude Code.
- If MCP is new to you, get a visible "it works" at **Step 5 (MCP Inspector)** before you connect Claude Code.
- This repository ships its own sample catalog, so you can walk through everything without preparing any external documents.

For the user-facing specification (tool arguments, return values, error codes) see [usage_guide.md](usage_guide.md); for the big picture see [../../README.md](../../README.md).

---

## 1. Requirements

| Item | Detail |
| --- | --- |
| Runtime | Node.js **22 or newer** (required by `tsup` / `pdfjs-dist` legacy) |
| Package manager | pnpm (callable through `corepack`, which ships with Node) |
| Agent | Claude Code or any other stdio-capable MCP client |
| Scope | Three read tools (`list_documents` / `search_documents` / `get_document`) |

If `pnpm` is not on your PATH, read every `pnpm ...` below as **`corepack pnpm ...`**.

---

## 2. The verification path

With MCP you can confirm that the server answers correctly *before* registering it with an AI. Rather than jumping straight to Claude Code, work **from the inside out**.

```text
Step0 prerequisites → Step1 build → Step2 unit tests (logic correctness)
   → Step3 server start check → Step4 prepare a test catalog
   → Step5 drive the three tools in MCP Inspector ★ see it work here
   → Step6 register with Claude Code and confirm in conversation
```

The commands below are written for **Windows PowerShell**. On macOS / Linux, read the path separators as `/` (the only PowerShell-specific commands, such as `New-Item`, are in Step 4).

---

### Step 0. Check prerequisites

```powershell
node -v          # must be v22 or newer
corepack -v      # fine as long as it exists (bundled with Node)
```

- If `node -v` reports below v22, update Node.js. This is the only environmental prerequisite.

---

### Step 1. Build (install dependencies + build every package)

```powershell
corepack pnpm install
corepack pnpm -r build
```

- Success means [../../packages/mcp-server/dist/index.js](../../packages/mcp-server/dist/index.js) exists — a single executable file with `core` bundled in.

---

### Step 2. Unit tests (correctness of the core logic)

```powershell
corepack pnpm test
```

- Vitest runs the pure logic under [../../packages/core/src/](../../packages/core/src/). **All green means classification, search and filtering are correct** — the foundation everything else stands on.
- Watch mode hangs, so it is not used (the config runs the equivalent of `run`).

---

### Step 3. Server start check (a liveness test before touching MCP)

First **fail on purpose** to confirm error handling works.

```powershell
# no --root → should exit immediately with a usage error
node .\packages\mcp-server\dist\index.js
```

Now start it against the sample catalog shipped in this repository ([../../.interhub/interhub.config.json](../../.interhub/interhub.config.json)), passing the **repository root as `--root`**.

```powershell
# silent, waiting on stdio = correct. Ctrl+C to stop
node .\packages\mcp-server\dist\index.js --root <absolute path to this repository>
```

- A stdio server is **supposed to sit silently waiting on standard input**. No error and an apparent hang means it started successfully. Leave with `Ctrl+C`.
- `CATALOG_NOT_FOUND` means there is no `.interhub/interhub.config.json` under `--root`.

---

### Step 4. Prepare a test catalog (optional — for trying a clean target)

The bundled sample from Step 3 already exercises all three tools, but if you want to confirm the intended usage against an *external* folder, create one dedicated folder.

```powershell
# example: a minimal setup under C:\interhub-test
New-Item -ItemType Directory -Force C:\interhub-test\.interhub | Out-Null
New-Item -ItemType Directory -Force C:\interhub-test\auth | Out-Null
Set-Content -Path C:\interhub-test\auth\login.md -Value "# Login design`nNotes on the auth flow." -Encoding UTF8
```

Create `C:\interhub-test\.interhub\interhub.config.json` with the contents of the minimal example in [usage_guide.md](usage_guide.md) §6. That registers exactly one document, `auth/login.md`.

---

### Step 5. Drive the three tools in MCP Inspector ★ most important

This is MCP's official debug UI. **You can call each tool from a browser and see the result with your own eyes, without connecting Claude Code.** For a first verification, nothing else is this clear.

```powershell
npx @modelcontextprotocol/inspector node <absolute path to this repository>\packages\mcp-server\dist\index.js --root <absolute path to the target folder>
```

- The first run fetches Inspector from the network (one-off execution, no install). It prints a local URL — open it in a browser.
- Open **Connect → the Tools tab** and the three tools are listed. With the bundled sample (`--root` = repository root):
  1. `list_documents` (run with no arguments) → returns `README.md` and the two guides
  2. `search_documents` (`query: "guide"`) → hits the two guides
  3. `get_document` (`path: "README.md"`) → returns the text contents
- **If you get that far, the MCP server is fully working.**

> If you would rather inspect raw JSON-RPC instead of using Inspector, you can pipe `initialize → tools/list → tools/call` into stdin — but for a first run, Inspector is strongly recommended.

---

### Step 6. Register with Claude Code and confirm in conversation (the real thing)

Once the server works on its own, connect it to an actual agent.

```powershell
claude mcp add interhub -- node <absolute path to this repository>\packages\mcp-server\dist\index.js --root <absolute path to the target folder>
```

- Run `/mcp` in Claude Code. Three tools under `interhub` means registration succeeded.
- Then just confirm in natural language:
  - "List the documents in this project" → `list_documents` is called
  - "Summarize the documents about *login*" → `search_documents` followed by `get_document`

---

## 3. Checkpoints when you get stuck

| Symptom | Where to look |
| --- | --- |
| `pnpm` not found | Call it as `corepack pnpm ...` (when it is not on the PATH) |
| `CATALOG_NOT_FOUND` | Is there a `.interhub/interhub.config.json` directly under `--root`? |
| `DOCUMENT_MISSING_ON_DISK` | Does a real file exist for the catalog's `path`? (Step 4) |
| No tools shown by `/mcp` | Is the `claude mcp add` path the absolute path to `dist/index.js`, and is `--root` correct? |
| `UNSUPPORTED_MEDIA` on a PDF | Working as specified (the MVP does not read PDF text — planned for Phase 3) |
