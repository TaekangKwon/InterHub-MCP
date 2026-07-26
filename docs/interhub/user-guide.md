# InterHub User Manual

**English** · [日本語](user-guide.ja.md) · [한국어](user-guide.ko.md)

> Interactive HUB Viewer — a Chrome extension that reads design documents, mockups, images and data scattered across your disk in a single screen
>
> This one file takes you from installation to daily use. In a hurry? Start at [3. Get started in 5 minutes](#3-get-started-in-5-minutes).

---

## 1. What kind of program InterHub is

### It started with "too many md files"

Develop with AI and documents multiply explosively. Requirements, functional specs, design docs, ADRs, research notes, issue tickets, work orders — all `.md` files. Mix in screen mockups in HTML, screenshots in PNG and sample CSVs, and your `docs/` folder becomes a warehouse of dozens to hundreds of files in no time.

The problem is that it is **hard to read**.

- Open a `.md` in an editor and you see the Markdown source (`##`, `|---|`, ```` ``` ````) as-is. A Mermaid diagram is just a block of text.
- Mockup HTML opens in a browser, images open in yet another app. Every hop from document → mockup → image is a window switch.
- Above all, **"what stage and what kind of thing is this document?"** cannot be answered from the filename. When `03_architecture.md` and `cmd1_bugfix.md` sit in the same folder, two documents with completely different characters are indistinguishable.

So I built **InterHub (interactive HUB viewer)**. Originally it was a **single HTML file** that, opened in a browser, read a local folder and rendered the documents nicely. The more I used it, the more I ran into the limits of the HTML file itself.

| Inconvenience in the single-HTML era | Cause |
| --- | --- |
| Restart the browser and folder permission expires — reconnect every time | Permission obtained under `file://` is not retained for long |
| Images and mockups sometimes fail to display with a security error | CSP and relative-path resolution constraints of `file://` |
| Moving to another PC meant hand-copying the HTML and `vendor/` | No distribution mechanism |
| The config file was tied to the project folder and awkward to handle | The source of truth was pinned to disk |

**The current InterHub is a rewrite as a Chrome extension (Manifest V3) that resolves all of those constraints at once.** Extension pages always run in a secure context so permissions stay stable, settings live in browser storage, and installation is a single zip. Meanwhile the core concepts of the single-HTML era — project / category / folder / class code / tag, and the principle of **never touching your original files** — carry over unchanged.

### In one line

> **Register your document folders once, and read Markdown, mockup HTML, images, CSV, Excel and PDF in a single browser tab — organized by category, class code and tag. A personal document hub.**

### Three characteristics

**No server needed.** Your files are never uploaded anywhere. The browser's File System Access API reads the folders you authorized, directly. No network traffic.

**Your original files are never modified.** Every operation labeled "delete" in InterHub means *remove from the list*. The file on disk stays. The only things the extension writes to disk are its own config files (`interhub.config.json` and, for the MCP integration, `.interhub/interhub.config.json`) — your document files are read-only.

**What a human organizes, an AI can read too.** The class codes and tags you assign are handed straight to AI agents such as Claude Code through the sister project [InterHub-MCP](../../README.md). → [Chapter 9](#9-backup-migration-and-the-mcp-integration)

---

## 2. What you can do with InterHub

Concrete situations beat an abstract feature list.

### Situation 1 — Read design documents as *readable documents*

Register `docs/plan/` and `01_requirements.md` through `11_encoding-detection.md` line up as cards. Click one and the Markdown renders — tables as tables, `mermaid` blocks as **actual diagrams**. If a diagram is complex, open it with 🔍 zoom and read it while scrolling the mouse wheel to zoom and dragging to pan. Relative links inside a document such as `[02_functional-spec.md](02_functional-spec.md)` are followed inside InterHub. No going back to the editor.

### Situation 2 — Put a document and its mockup side by side

Keep the functional spec on the left and open the corresponding screen mockup HTML in a ⧉ **separate window** on the right. The mockup switches instantly between 💻 full / 🖥️ 1024 / 📲 768 / 📱 390 widths, so you can check responsiveness too. "The spec says this but the mockup does that" becomes visible.

### Situation 3 — "How many ADRs did this project have?"

Tag documents with `#ADR`, `#confirmed`, `#on-hold` and so on, and the **Group** screen in the top menu collects them by tag, by class code or by category. Documents of the same character in one cluster, regardless of folder structure. A file belongs to only one folder, but it can carry many tags — so you can **layer a different organizing axis on top without touching your folder structure**.

### Situation 4 — Move between multiple projects

Register project A (work) and project B (personal) and the selector at the top switches between them instantly. The organization state (categories, tags, class codes) is kept independently per project.

### Situation 5 — Skim data files

View a sample CSV or an API response JSON three ways: 📄 text / ▦ table / 🌳 tree. The table pins its header row and row-number column (sticky), so even a 100-row CSV never loses you. Excel (`.xlsx`) even shows sheet tabs. No launching Office just to open a spreadsheet.

### Situation 6 — Hand "already-organized documents" to an AI agent

Save the catalog you organized in InterHub to `.interhub/interhub.config.json`, and InterHub-MCP reads it and exposes it to Claude Code as the `list_documents` / `search_documents` / `get_document` tools. Instead of blindly crawling all of `docs/`, the AI first looks at **a list a human selected and classified**.

### What it cannot do

Stated honestly.

- **Chrome / Edge only.** It does not work in Firefox or Safari (no File System Access API).
- **No full-text search of contents.** Search covers file labels and paths.
- **You cannot edit documents.** It is a viewer for reading and organizing. Edit in your editor.
- **No cloud sync.** To move settings to another PC, use export / import.

---

## 3. Get started in 5 minutes

### What you need

- Chrome or Edge (Chromium-based)
- The installation file: [interhub-v1.0.0_v5.zip](interhub-v1.0.0_v5.zip)
- A local folder with documents you want to read

### 3-1. Install (2 minutes)

1. **Extract** `interhub-v1.0.0_v5.zip` somewhere convenient. Example: `D:\tools\interhub\`
   - It is correct when `manifest.json` is **directly visible** inside the extracted folder. If there is one more level, use that inner folder.
   - Leave this folder in place — Chrome keeps referring to it.
2. Type `chrome://extensions` in the address bar (Edge: `edge://extensions`).
3. Turn on **Developer mode** at the top right.
4. Press **"Load unpacked"** and select the folder you extracted in step 1.
5. Click the puzzle icon in the toolbar → press 📌 on InterHub to **pin** it.

> **Note**: The version shown on the extension card is `0.1.0`. It differs from the package filename (`v1.0.0_v5`) — the filename is the distribution round, `0.1.0` is the internal manifest version. This is not a bug.

### 3-2. Register a project (2 minutes)

1. Click the InterHub icon in the toolbar → press **"Open InterHub"**. The main screen opens in a new tab.
   - The `PoC: separate-window permission test` button in the popup is a development leftover. Ignore it.
   - You can also open it by right-clicking on a web page → **"Open with interhub"**.
2. Click **＋ Project** at the top.
3. Enter a project name (leave it blank and the folder name is used).
4. Press **"Select a folder and register"** and choose the project's root folder. Example: `D:\GitHub\MyProject`
5. Allow access when the browser asks for permission to the folder.

> **If folder selection says "contains system files"**
> The browser blocks Downloads / Desktop / Documents / your user home **themselves, at the top level**. This is the browser's behavior, not InterHub's. Create one subfolder inside (e.g. `Documents\docs-hub\`) and select that instead — subfolders are allowed.

### 3-3. Register a document folder (1 minute)

Registering the project root still leaves the file list empty. You need to choose **which subfolders to look at**.

1. Click **＋ Register folder** at the bottom of the left sidebar.
2. **① Select target folder** — choose the folder you want to see. Example: `docs/plan`
   (It must be under the project root. Selecting a folder outside gives you a warning.)
3. After the folder is scanned recursively, the **② Registration settings** screen appears.
   - **Label / icon / category** — decide the name shown in the list and where it belongs.
   - **Select target files** — the files found are listed in a table. Everything is selected initially.
     - The **extension chips** at the top (`.md`, `.png`, `.html`, …) toggle whole extensions on / off.
     - You can change a row's **class code** right there.
     - Uncheck files you do not need.
4. Press **✔ Register with these settings**.

That is it. Click a card and the document opens. You can register multiple folders, so splitting by character — `docs/plan`, `docs/issues`, `docs/mockups` — is the easiest way to work.

---

## 4. Learning the screen

The main screen has three regions: **top bar + sidebar + main view**.

```
┌──────────────────────────────────────────────────────────┐
│ 🗂️ interhub  ☰Menu▾  [Project ▾]  ✓Saved  🌙 🌐          │  Top bar
├───────────────┬──────────────────────────────────────────┤
│ 🔍 Search…    │                                          │
│ [All][Spec]   │            Main view                     │
│ 🗂 Categories │  (Home / Folder / Document / Group /     │
│  └ 📄 Spec    │   Settings)                              │
│     └ plan    │                                          │
│ 🏷 Tags       │                                          │
│ ＋ Register   │                                          │
│ 3 folders/57  │                                          │
└───────────────┴──────────────────────────────────────────┘
```

### Top bar

| Element | Description |
| --- | --- |
| 🗂️ interhub | Click for Home |
| ☰ Menu ▾ | Home / Group / Settings |
| Project selector | Switch registered projects (most recently used first). **🔌 Reconnect** (when permission expires) and **＋ Project** live here too |
| Save badge | `✓ Saved` / `● Unsaved`. Setting changes auto-save after 0.5 s |
| 🌙 / ☀️ | Toggle dark / light theme (the icon shown is the *target* theme) |
| 🌐 | UI language — 日本語 / English / 한국어 |

### Sidebar

- **Search** — instant filter on label and path (applied per keystroke). While an IME is composing, it applies after confirmation.
- **Class filter chips** — narrow by `All` or by each class code
- **🗂 Category tree** — category → folder → file hierarchy. Branches with zero items hide automatically.
- **🏷 Tag tree** — tag → matching files, listed flat with no folder hierarchy
- **＋ Register folder** / folder and item counts at the bottom

**Scroll position is preserved** whether you click a file or expand and collapse a category. Long lists never jump back to the top.

### Main view

| View | Contents |
| --- | --- |
| **Home** | Project name + folder cards grouped by category |
| **Folder** | The file list of one folder. **Card ⇔ tree** toggle. Header has 🔄 Re-scan / ⚙ Settings / 🗑 Delete |
| **Document** | The content reader (Markdown / PDF / data / Excel / image / mockup) |
| **Group** | Aggregated views by tag, by class code, by category |
| **Settings** | Project · load settings · categories · class codes · tags · config JSON |

Open a document and a **file info header** sits above the content: breadcrumbs (🏠 Home / category / folder / filename), full path, class-code and tag badges, and the action buttons (view toggle / ← back to folder / ⧉ separate window / 🗑 remove from list).

### Keyboard and misc

- **Esc** — closes what is open, one layer at a time from the inside out (dropdown → popover / lightbox → modal)
- **Click outside** — closes menus, badge popovers and tag dropdowns
- **Narrow screens (820px or less)** — the sidebar becomes a drawer toggled with ☰

---

## 5. Three layers of organization — category / class code / tag

InterHub has three organizing axes. Once you grasp that each plays a different role, the rest is easy.

| Axis | Attached to | Count | Character |
| --- | --- | --- | --- |
| 🗂 **Category** | **Folder** | one per folder | "What group is this folder?" — the big drawer |
| 🎨 **Class code** | **File** | one per file | "What kind of file is this?" — auto-inferred from the extension |
| 🏷 **Tag** | **Folder & file** | many | "What character does this have?" — a free cross-cutting label |

### Category — the big drawer for a folder

Chosen when you register a folder. Things like `📄 Spec`, `🖼 Screen mockup`, `📚 Documentation`. The cards on the Home screen are grouped by category.

Only one is provided by default: `📦 Other` (unclassified). Add your own in the 🗂 Categories section of Settings, or open **📋 Add from template** and insert a ready-made candidate in one click (Spec / Screen design & mockup / Documentation / Requirements & specification / Source code / Materials & assets / Research / Meeting notes & memos / Decisions & ADR / Archive). Reorder by dragging the ⠿ handle on the left, or with ↑ ↓. `Other` is the default category and cannot be deleted.

### Class code — the file-kind badge

Assigned **automatically from the extension** when a folder is scanned.

| Extension | Automatic class code | How it looks when opened |
| --- | --- | --- |
| `.md` `.mdx` `.txt` | 🔵 Spec | Markdown rendering (including Mermaid) |
| `.pdf` | 🔵 Spec | Built-in PDF viewer |
| `.html` `.htm` | 🟠 Mock HTML | Sandboxed preview + width switching |
| `.png` `.jpg` `.jpeg` `.gif` `.svg` `.webp` `.avif` | 🟢 Image | Lightbox (zoom, pan, move) |
| `.json` `.csv` | 🟣 Data | Text / table / tree |
| `.xlsx` `.xls` | 🟣 Data | Spreadsheet with sheet tabs |
| Other document extensions | 🔵 Spec | Plain text |

If you dislike the automatic guess, change it any time. `README.md` becomes `Guide` instead of Spec; a report HTML that is not a mockup becomes `Spec`. The colors make them easy to tell apart in a list.

### Tag — the free cross-cutting axis

Category and class code allow only one each, but you can attach as many tags as you like. Record **state or character** — `#confirmed`, `#in-review`, `#Phase1`, `#important`, `#on-hold` — and the Group screen collects them by tag. It is how you layer a different organizing axis without reshaping your folders.

### How you actually assign them — click the badge

This is the operation you will use most. Click the **class-code badge on a file card in the Folder screen**, or the **badge in the file info header of the Document screen**, and a small popover opens.

- Pick a class code from the select → applied instantly
- Click a tag chip to toggle it on / off → applied instantly
- If the class code or tag you want does not exist yet, **create it on the spot** from the **＋ New class code name** / **＋ New tag name** row inside the popover. No trip to the Settings screen.

Every change auto-saves (0.5 s debounce). The popover stays open and keeps its position, which suits organizing several files in a row.

Folder-level tags are assigned from **⚙ Settings** in the Folder screen header, where you edit label, icon, owning category and folder tags together.

---

## 6. Viewers by file kind

### Markdown — Mermaid included

Rendered with `marked`. Tables, code blocks, quotes and checklists all come out correctly.

- **Relative links inside a document** — clicking `[03_architecture.md](03_architecture.md)` navigates to that document inside InterHub. The target must be a **registered file**; if it is not, you get a guidance message.
- **Mermaid diagrams** — ```` ```mermaid ```` blocks are drawn as actual diagrams. The toolbar above a diagram offers:
  - `📘 Diagram` ⇔ `</> Code` toggle
  - Zoom `－ 100% ＋` (click the number to return to 1:1)
  - `🔍 Enlarge` — opens a bigger separate popup. Inside it, **the mouse wheel zooms around the cursor**, **dragging pans**, dragging the title bar moves the window, and the bottom-right corner resizes it. Architecture diagrams with many nodes become readable.
- **Content width** — follows the window width (minimum 800px, maximum 95%). It is not a fixed width.
- Toggle **📄 Preview / </> Source** to see the raw Markdown.

### Mockup HTML — safely, at any width

HTML files are displayed isolated in a **sandboxed iframe**. Even HTML written by someone else, or a mockup containing scripts, cannot affect the extension itself.

- `🖥️ Preview` ⇔ `</> Code` toggle
- While previewing, width chips: `💻 Full` / `🖥️ 1024` / `📲 768` / `📱 390`
- Cards in the Folder screen show an **actually rendered thumbnail**. No hunting by filename.

### Images — lightbox

- Step forward and back through the images in the same folder
- Zoom `－ 100% ＋`, **mouse-wheel zoom** (around the cursor), **drag to pan**
- Drag the title bar to move the window, use the bottom-right handle to resize
- Background, border and text colors follow the theme

Thumbnails lazy-load once they enter the viewport, so even image-heavy folders do not bog down on first paint.

### CSV / JSON — three viewpoints

| Tab | Use |
| --- | --- |
| 📄 Text | The raw contents |
| ▦ Table | Tabular. **Header row and row-number column are pinned (sticky)** |
| 🌳 Tree | Walk the JSON hierarchy, expanding and collapsing |

Table height is measured against the window height. However many rows there are, you never scroll the whole page vertically — you scroll inside the table, both ways. It follows window resizes too.

**Automatic encoding detection** — CSV and TXT files are read correctly even when they are Shift_JIS or EUC-JP rather than UTF-8. The `Encoding` select in the toolbar shows `Detected: <encoding>`, and if detection got it wrong you can **switch manually**. If some characters cannot be decoded you get a `⚠ partially undecodable` warning. Check here when an old CSV opens as mojibake.

### Excel — sheet tabs included

`.xlsx` / `.xls` are converted to HTML tables. Multiple sheets become tabs. As with the CSV table, pinned headers and window-height fitting apply.

### PDF

Displayed in the browser's built-in viewer. In case it cannot render, `↗ Open in new tab` / `⬇ Download` are also provided.

---

## 7. Features worth knowing

### ⧉ Separate window — several documents at once

Press **⧉ Separate window** in the file info header or on a folder card and the file opens in an independent popup window (900×800). It is **read-only**, one file per window. This is the feature for lining up a spec + a mockup + a screenshot and comparing them at the same time.

### 🔄 Re-scan — when files are added or removed

Document folders keep changing. Press **🔄 Re-scan** in the Folder screen header and it compares against disk:

| Badge | Meaning | What the checkbox means |
| --- | --- | --- |
| **New** | On disk but not registered | Checked = include in the registration |
| (none) | Registered and present on disk | Checked = keep as-is |
| **Gone** | Registered but no longer on disk | ⚠ Checked = **remove from the list** (the opposite meaning) |

A summary such as `new 3 · existing 54 · gone 1` appears above. Note that **only the checkbox on a "gone" row has inverted meaning**. If a file was merely moved temporarily and you want to keep it listed, uncheck it. When you are happy, press **✔ Apply re-scan results**.

Class codes and tags you already assigned survive a re-scan.

### Group screen — looking across folders

☰ Menu → **Group**. Choose an axis — `🏷 By tag` / `🎨 By class code` / `🗂 By category` — and see the whole project's files in sections ordered by count. Use it for queries that cross folder boundaries, like "every document tagged Phase1".

### Search and filter

The sidebar search covers labels and paths. It **combines with** the class filter chips, so you can narrow to "mock HTML containing `login`". (There is no full-text search of contents.)

### Template presets — faster initial setup

When creating categories, class codes and tags one by one for a new project feels tedious, open **📋 Add from template** in each Settings section. Candidates appear as chips and are added the moment you click one (already-registered ones are disabled). **＋ Add all unregistered** inserts them in bulk.

---

## 8. The Settings screen

☰ Menu → **Settings**. There are five sections.

**📦 Project** — edit project name and description, and see the list of registered projects. Each entry has `Open` / `Unregister`. Unregistering **does not delete the files on disk** — only the extension's registration information goes away.

**⚙️ Load settings** — tune scanning behavior.

| Item | Default | Description |
| --- | --- | --- |
| Relative base path | (empty) | The reference point for path resolution |
| Excluded directories | `node_modules`, `.git`, `.next`, `dist`, `build`, `coverage`, `.interhub` | Skipped when scanning |
| HTML extensions | `.html`, `.htm` | Treated as mock HTML |
| Image extensions | `.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`, `.webp`, `.avif` | Treated as images |
| Document extensions | `.md`, `.mdx`, `.pdf`, `.txt`, `.csv`, `.json`, `.xlsx`, `.xls` | Treated as documents and data |

All are comma-separated. If you also want to see `.log` or `.yaml`, add them to the document extensions.

**🗂 Categories / 🎨 Class codes / 🏷 Tags** — add, edit, delete and reorder. Class codes take a color, categories take an icon. For tags you can enter several at once as `#tagname` followed by Enter (space- or comma-separated). `Other` cannot be deleted from either categories or class codes.

**🧩 config JSON** — edit the entire configuration directly as JSON and press `✔ Apply`. Handy for bulk fixes, but invalid syntax is not applied and produces an error message. Below it are `⬇ Export` / `⬆ Import` / `💾 Save environment file`. → next chapter

---

## 9. Backup, migration and the MCP integration

### Where settings are stored

The source of truth is **browser storage** (`chrome.storage.local`). It is designed that way so your organization survives an expired folder permission or an extension restart. Changes auto-save 0.5 s later and the top-bar badge switches to `✓ Saved`.

Only the folder handle (the folder access permission itself) cannot be serialized to JSON, so it is kept separately in IndexedDB.

### Moving to another PC

1. On the old PC: Settings → **⬇ Export** → get `interhub.config.json`
2. Install the extension on the new PC and register the same project folder
3. Settings → **⬆ Import** → select that JSON

Categories, class codes, tags and the file list are restored as they were. It doubles as a backup.

### 💾 Save environment file — handing it to an AI agent

Press **💾 Save environment file** and the catalog is written out to `.interhub/interhub.config.json` inside the project folder. This file is the point of contact with [InterHub-MCP](../../README.md).

```
project folder/
├── docs/
│   └── plan/01_requirements.md      ← the actual documents
└── .interhub/
    └── interhub.config.json         ← the catalog a human organized
                                       ↑ written by the extension / read by MCP
```

Connect InterHub-MCP to Claude Code and the AI looks for documents through this catalog.

| MCP tool | Role |
| --- | --- |
| `list_documents` | Return the list of registered documents with class codes and tags |
| `search_documents` | Search by label and path |
| `get_document` | Read a document's contents |

In short: **the human organizes in a GUI, and the AI reads that organization.** The point of the integration is that instead of blindly crawling all of `docs/`, the AI starts from a list a human selected and classified.

- If write permission is available, the file is **also updated automatically** whenever settings change (0.5 s debounce). The manual button is for "reflect it right now, for certain".
- Without write permission it silently skips. This does not affect how the extension works. If you see `Failed to save the environment file`, check write permission on the project folder.
- The direction is **one-way only**: extension → file. Editing the file by hand does not flow back into the extension.
- `.interhub` is excluded from scanning by default, so the catalog itself never appears in the list.

For installing and configuring the MCP server, see the [InterHub-MCP install guide](../guides/install_guide.md).

---

## 10. When things go wrong

### 🔌 Reconnect — "permission has expired"

The most common situation. Restart the browser or reload the extension and the folder access permission is lost. Press **🔌 Reconnect** in the project selector, re-authorize, and you are back. **Your organization is not lost** — it lives in browser storage; you are only re-acquiring folder access.

### The folder cannot be selected

The browser blocks Downloads / Desktop / Documents / your user home **themselves, at the top level**. This is browser behavior that the extension cannot work around, and it is indistinguishable from a cancel. → **Create a subfolder and register that.** Subfolders are allowed.

### File-count limit warning

A single scan stops at **3,000 files**. If you see `The list was truncated because the file count reached the limit (3000)`, split the target into narrower folders or add more excluded directories in the load settings.

### By symptom

| Symptom | What to check |
| --- | --- |
| The extension does not open on the first try | Fixed in this build (v5). If it still fails, reload the extension from `chrome://extensions` |
| Mermaid does not render | `Mermaid render error` in place of the diagram means a syntax problem. The rest of the page still displays fine |
| Mockup HTML does not display | The file may have been moved or deleted. Check with 🔄 Re-scan |
| An image card shows `⚠ load failed` | The file is gone or corrupt. 🔄 Re-scan |
| A CSV is mojibake | Switch manually in the encoding select (Shift_JIS / EUC-JP) |
| Excel does not open | `Failed to load the Excel display library (xlsx)` means you should reload the extension |
| I want the UI in another language | Choose 日本語 / English / 한국어 from 🌐 |
| It does not work in Firefox / Safari | Not planned. No File System Access API |

### If you are worried about losing files

**InterHub never deletes your files.** `🗑 Delete`, `🗑 Remove from list` and `Unregister` all operate purely on the extension's registration data. The confirmation dialogs state explicitly that the file on disk will not be deleted. The only files the extension creates on disk are its own config files (`interhub.config.json` / `.interhub/interhub.config.json`); your existing documents are only ever read.

---

## Appendix

### A. Terminology

| Term | Meaning |
| --- | --- |
| **Project** | The top-level unit of registration. Usually one repository root folder |
| **Folder** | A subfolder inside a project that was scanned and registered. The unit of display |
| **Item** | One file registered inside a folder |
| **Category** | The broad grouping attached to a folder (one) |
| **Class code** | The kind badge attached to a file (one). Auto-inferred from the extension |
| **Tag** | A free label attached to folders and files (many) |
| **Catalog** | All of the above organization, together. The contents of `interhub.config.json` |

### B. Defaults at a glance

| Item | Value |
| --- | --- |
| Default category | `📦 Other` (unclassified) — cannot be deleted |
| Default class codes | 🔵 Spec / 🟠 Mock HTML / 🟢 Image / 🟣 Data / ⚪ Other (cannot be deleted) |
| Default tags | None (add your own) |
| Excluded directories | `node_modules` `.git` `.next` `dist` `build` `coverage` `.interhub` |
| Scan limit | 3,000 files per scan |
| Auto-save | 0.5 s after a change |
| Theme | Light (default) |
| Language | 日本語 (default) / English / 한국어 |
| Separate-window size | 900 × 800 |

### C. Permissions the extension uses

| Permission | Purpose |
| --- | --- |
| `storage` | Saving settings, the catalog and UI state |
| `contextMenus` | The right-click menu item "Open with interhub" |
| `host_permissions: file:///*` | Reading local files |

It makes no network requests. Files are read only from folders you authorized.

### D. Further reading

- [InterHub-MCP README](../../README.md) — overview of the MCP server
- [InterHub-MCP usage guide](../guides/usage_guide.md) — how to use the MCP tools
- [InterHub-MCP install guide](../guides/install_guide.md) — installation and verification
- Japanese: [user-guide.ja.md](user-guide.ja.md) · Korean: [user-guide.ko.md](user-guide.ko.md)

InterHub's own design documents (requirements, functional spec, UI design, ADRs, …) live in `docs/plan/` of the InterHub repository.
