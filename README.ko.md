# InterHub MCP

> AI 코딩 에이전트에게 `docs/`를 헤매게 하는 대신 **사람이 정리한 카탈로그** 를 건네주는 로컬 전용 MCP 서버.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-stdio-6E56CF.svg)](https://modelcontextprotocol.io/)
[![CI](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/TaekangKwon/InterHub-MCP/actions/workflows/ci.yml)

[English](README.md) · [日本語](README.ja.md) · **한국어**

---

## 만들게 된 계기

이 InterHub MCP는 원래 다른 문제를 풀다가 나온 파생 프로젝트입니다.

AI를 이용해서 프로젝트 개발 작업을 진행하다 보면 `.md` 파일이 끝없이 생성됩니다. 요구사항, 기능명세, ADR, 조사 메모, 이슈 티켓, 작업 지시서. 여기에 화면 목업 HTML, 스크린샷 PNG, 샘플 CSV까지 섞이면 `docs/` 폴더는 금세 창고가 됩니다. 그리고 병목은 **읽는 쪽** 이었습니다. 마크다운 원문은 문서가 아니고, Mermaid는 그냥 텍스트 덩어리고, 목업은 브라우저로, 이미지는 또 다른 앱으로 열어야 합니다. 그래서 수많은 md 파일을 좀 더 효율적으로 읽고 확인할 방법을 찾다가 만든 것이 **InterHub**(interactive HUB viewer) — 그 전부를 한 화면에서 읽고, 각 파일이 무엇인지 라벨을 붙일 수 있는 Chrome 확장입니다.

거기서 동료인 **호리** 씨의 의견을 받았습니다. 사람이 이미 카테고리와 태그로 분류해 놓았는데 AI는 왜 아직도 폴더를 맨눈으로 훑고 있느냐는 것이었습니다. 이걸 MCP로 만들어서 활용하면 대상 파일을 AI에 참조시키는 작업 자체가 좀 더 자연스럽고 정확해지지 않을까 하는 제안이었습니다.

저는 AI에 정통한 개발자도 아닐뿐더러 Chrome 확장프로그램이나 MCP도 처음 만들어본 것이라 기대에 못 미칠 수도 있습니다. 다만 분명한 건, 저와 같이 문서를 관리하는 데 있어서 가려운 부분을 긁어주는 프로젝트가 되지 않을까 생각합니다.

---

## InterHub와 InterHub MCP의 관계

두 개의 프로그램, 그 사이에 놓인 파일 하나. 둘은 서로 직접 통신하지 않습니다.

|  | **InterHub** | **InterHub MCP**(이 저장소) |
| --- | --- | --- |
| 정체 | Chrome / Edge 확장 — *Interactive HUB Viewer* | MCP 서버 — Node.js / stdio |
| 사용자 | 사람 | AI 에이전트(Claude Code, Claude Desktop, Cursor …) |
| 하는 일 | md / html / pdf / 이미지 / csv / xlsx를 한 화면에서 읽고, **카테고리**·**분류 코드**·**태그** 를 부여 | 그 정리 결과를 MCP 도구로 제공 |
| 카탈로그 | **쓴다** | **읽기만 한다**(쓰지 않음) |
| 배포 형태 | [`docs/interhub/interhub-v1.0.0_v6.zip`](docs/interhub/interhub-v1.0.0_v6.zip)([사용설명서](docs/interhub/user-guide.ko.md)) | 이 저장소의 `packages/mcp-server` |

**사람은 GUI로 정리하고, AI는 그 정리를 MCP로 읽는다.**

이것이 전부이며, 동시에 이게 "grep에 단계만 더한 것"이 아닌 이유이기도 합니다. *"분류 코드 = 설계서, 태그 = 로그인"* 으로 좁히는 것은 문자열 일치가 아니라 의미로 하는 검색입니다. `IMG_0234.png` 같은 무의미한 파일명이어도 누군가 태그를 붙여 뒀다면 찾을 수 있습니다. 문자열 검색으로는 원리적으로 도달할 수 없는 영역입니다.

참고로 확장 없이도 InterHub MCP는 동작합니다. 카탈로그는 그냥 JSON이라 직접 작성하거나 생성해도 됩니다([카탈로그 형식](#카탈로그-형식) 참조).

---

## 동작 구조

```mermaid
graph LR
    subgraph target["대상 폴더 = --root"]
        F["문서 파일들<br>md / html / pdf / png / csv"]
        C[".interhub/interhub.config.json<br>카테고리 · 분류 코드 · 태그"]
    end
    HUMAN["사람"] -- "Chrome 확장에서 정리" --> C
    MCP["interhub-mcp<br>Node.js · stdio · 읽기 전용"] -- "node:fs" --> C
    MCP -- "node:fs" --> F
    AGENT["Claude Code / Cursor / …"] -- "MCP 도구 호출" --> MCP
```

Native Messaging도, WebSocket 브리지도, 상주 프로세스도 없습니다. 확장이 파일을 쓰고 서버가 그걸 읽습니다. 연동 지점은 이것뿐입니다.

---

## 제공 도구

셋 다 **읽기 전용** 이며, 반환값은 JSON 텍스트입니다.

| 도구 | 목적 | 인자 |
| --- | --- | --- |
| `list_documents` | 카탈로그의 문서를 3축으로 좁혀서 나열 | `category?` / `type?` / `tags?` |
| `search_documents` | 키워드 + 동일한 3축으로 검색 | `query`(필수) + `category?` / `type?` / `tags?` |
| `get_document` | 문서 1건의 본문을 읽기 | `path`(필수) |

3축 필터는 **AND로 합성** 됩니다. 자세한 내용은 [도구 레퍼런스](#도구-레퍼런스)를 보세요.

---

## 요구 사항

| | |
| --- | --- |
| 런타임 | **Node.js 22 이상** |
| 패키지 관리 | pnpm(`corepack` 경유로 호출 가능) |
| 클라이언트 | stdio를 지원하는 MCP 클라이언트 — Claude Code, Claude Desktop, Cursor, VS Code … |
| 카탈로그 | `--root` 아래에 `.interhub/interhub.config.json` 이 존재할 것 |

---

## 설치

> [!NOTE]
> `interhub-mcp` 는 아직 **npm에 공개되지 않았습니다**. 당분간은 소스에서 빌드해 주세요. 공개 후에는 1단계가 `npx interhub-mcp` 로 대체됩니다.

### 1. 빌드

```bash
git clone https://github.com/TaekangKwon/InterHub-MCP.git
cd InterHub-MCP
corepack pnpm install
corepack pnpm -r build
```

결과물은 `packages/mcp-server/dist/index.js` — core를 내장한 단일 실행 파일입니다.

### 2. 카탈로그 준비

대상 폴더에 `.interhub/interhub.config.json` 이 필요합니다. 방법은 두 가지.

- **InterHub 확장 사용(본래의 사용법).** [`docs/interhub/interhub-v1.0.0_v6.zip`](docs/interhub/interhub-v1.0.0_v6.zip) 을 압축 해제한 뒤 Chrome / Edge에 "압축해제된 확장 프로그램"으로 로드합니다. 프로젝트 폴더를 등록하고 파일을 정리한 다음 **💾 환경 파일 저장** 을 누릅니다. 쓰기 권한이 있으면 변경 시 자동 저장도 됩니다(0.5초 디바운스). 자세한 내용은 [InterHub 사용설명서](docs/interhub/user-guide.ko.md).
- **직접 작성.** 그냥 JSON입니다 — [카탈로그 형식](#카탈로그-형식) 참조.

이 저장소에는 샘플 카탈로그 [`.interhub/interhub.config.json`](.interhub/interhub.config.json) 이 함께 들어 있어서, `--root` 에 저장소 루트를 넘기면 곧바로 전부 시험해 볼 수 있습니다.

### 3. 서버 등록

`--root` 에는 **카탈로그가 있는 대상 폴더의 절대 경로** 를 넘깁니다. 그 아래만 AI에게 보이고, 바깥은 전혀 보이지 않습니다.

#### Claude Code (CLI)

```bash
claude mcp add interhub -- node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/your/docs
```

등록 후 Claude Code에서 `/mcp` 를 실행해 `interhub` 아래에 도구 3개가 보이면 성공입니다.

#### `mcp.json` — Claude Code(프로젝트 단위) / Claude Desktop / Cursor

같은 블록을 셋 다에서 그대로 쓸 수 있습니다. 위치는 각각:

- **Claude Code** — 프로젝트 루트의 `.mcp.json`
- **Claude Desktop** — `claude_desktop_config.json`
  (macOS: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`)
- **Cursor** — `.cursor/mcp.json`(프로젝트) 또는 `~/.cursor/mcp.json`(전역)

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

Windows에서는 백슬래시를 이스케이프합니다.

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

VS Code는 `servers` 키와 명시적인 `type` 을 사용합니다. `.vscode/mcp.json` 에 둡니다.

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

#### npm 공개 이후(현재는 사용 불가)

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

### 4. 에이전트에 연결하기 전 동작 확인(권장)

MCP Inspector를 쓰면 브라우저에서 각 도구를 직접 호출해 결과를 눈으로 확인할 수 있습니다. 채팅으로 확인하는 것보다 훨씬 편합니다.

```bash
npx @modelcontextprotocol/inspector node /absolute/path/to/InterHub-MCP/packages/mcp-server/dist/index.js --root /absolute/path/to/InterHub-MCP
```

출력된 URL을 열고 **Connect → Tools**. 동봉된 샘플 카탈로그라면 인자 없는 `list_documents` 가 `README.md` 와 가이드 2건을 돌려줍니다. 단계별 절차는 [도입 가이드](docs/guides/install_guide.ko.md).

---

## 카탈로그 형식

대상 폴더 바로 아래의 `.interhub/interhub.config.json`. UTF-8, 2칸 들여쓰기 JSON입니다. 파일 1건만 등록한 최소 예시:

```json
{
  "version": 1,
  "project": { "name": "샘플", "description": "" },
  "settings": {
    "relativeBaseFromHub": "",
    "excludeDirs": ["node_modules", ".git", ".interhub"],
    "htmlExt": [".html", ".htm"],
    "imageExt": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif"],
    "docExt": [".md", ".mdx", ".pdf", ".txt", ".csv", ".json", ".xlsx", ".xls"]
  },
  "categories": [
    { "id": "design", "label": "설계", "icon": "📐" },
    { "id": "other", "label": "기타", "icon": "📦", "desc": "미분류" }
  ],
  "classCodes": [
    { "id": "doc", "label": "설계문서", "color": "#60a5fa" },
    { "id": "mock", "label": "목업HTML", "color": "#f59e0b" },
    { "id": "img", "label": "이미지", "color": "#34d399" },
    { "id": "data", "label": "데이터", "color": "#a78bfa" },
    { "id": "other", "label": "기타", "color": "#94a3b8" }
  ],
  "tags": [{ "id": "api", "label": "API", "color": "#60a5fa" }],
  "folders": [
    {
      "id": "f1",
      "categoryId": "design",
      "label": "인증",
      "icon": "📁",
      "path": "auth",
      "tags": [],
      "items": [
        { "path": "login.md", "label": "로그인 설계", "classCode": "doc", "tags": ["api"] }
      ]
    }
  ]
}
```

실제로 `<root>/auth/login.md` 를 두면 이 문서를 `get_document` 로 읽을 수 있게 됩니다.

정리 축은 3개이며, 역할이 의도적으로 분리되어 있습니다.

| 축 | 부착 대상 | 개수 | 의미 |
| --- | --- | --- | --- |
| **카테고리** | 폴더 | 폴더당 1개 | 이 폴더가 어느 서랍인가 |
| **분류 코드**(`type`) | 파일 | 파일당 1개 | 이 파일이 무슨 종류인가 — 확장자로 자동 추정 |
| **태그** | 폴더·파일 | 여러 개 | 자유로운 가로축 라벨 |

로더는 의도적으로 관대합니다. 망가진 카탈로그는 거부하지 않고 기본값으로 보정해 정규화합니다. 하드하게 실패하는 건 JSON 문법 자체가 깨진 경우뿐입니다(`CATALOG_INVALID_JSON`). 스키마의 정본은 [`packages/core/src/catalog/schema.ts`](packages/core/src/catalog/schema.ts) 입니다.

---

## 도구 레퍼런스

### `list_documents` / `search_documents`

둘 다 `{ items: [...] }` 를 반환합니다.

| 필터 | 의미 |
| --- | --- |
| `category` | 카테고리의 **id 또는 label** |
| `type` | 분류 코드(기본값 `doc` / `mock` / `img` / `data` / `other`) — **완전 일치** |
| `tags` | 태그 id 또는 label 배열. **지정한 태그를 전부 가진** 문서만(AND) |
| `query`(search 전용·필수) | 문서의 **label 또는 path** 에 대한 부분 일치(대소문자 무시). 메타데이터만 대상이며 **본문 전문 검색이 아닙니다** |

각 item:

| 필드 | 의미 |
| --- | --- |
| `path` | 공개 경로 — `get_document` 에 그대로 넘기는 식별자 |
| `classCode` | 종별(`doc`, `mock` …) |
| `label` | 표시명 |
| `tags` | 태그 id 배열 |
| `category` | 소속 카테고리 |
| `missing` | `true` 면 카탈로그에는 있으나 실제 파일이 없음 |

공개 경로는 `folder.path` + `/` + `item.path` 를 정규화한 것(`\` → `/`, 중복 슬래시 압축)이며 `--root` 기준으로 해석됩니다.

### `get_document`

| 파일 종류 | 반환 형식 |
| --- | --- |
| 텍스트(`.md` / `.html` / `.txt` / `.csv` / `.json` …) | `{ media: "text", encoding: "utf-8", content: "…" }` |
| 이미지(`.png` / `.jpg` / `.svg` …) | `{ media: "binary", encoding: "base64", content: "…" }` |
| PDF | `UNSUPPORTED_MEDIA` 에러 — 텍스트 추출은 추후 대응 예정 |

읽을 수 있는 것은 **카탈로그에 등록된 경로뿐** 입니다. 임의 파일 읽기는 불가능합니다.

### 에러

| 코드 | 의미 | 대처 |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | `--root` 아래에 `.interhub/interhub.config.json` 이 없음 | `--root` 확인, 카탈로그 배치 |
| `CATALOG_INVALID_JSON` | 카탈로그 JSON이 깨짐 | 문법 수정(끝 쉼표, 따옴표 등) |
| `DOCUMENT_NOT_IN_CATALOG` | 지정한 `path` 가 미등록 | 먼저 `list` / `search` 로 올바른 공개 경로를 얻기 |
| `DOCUMENT_MISSING_ON_DISK` | 등록되어 있으나 실제 파일이 없음 | 이동·삭제 확인, 확장에서 재스캔 |
| `PATH_OUT_OF_ROOT` | `--root` 바깥을 가리킴 | `--root` 아래 경로만 지정 |
| `UNSUPPORTED_MEDIA` | MVP 미지원 형식(PDF) | 이후 단계에서 대응 예정 |

같은 내용을 이용자 관점에서 따라간 것이 [이용 가이드](docs/guides/usage_guide.ko.md)입니다. AI가 도구를 어떻게 연쇄시키는지, 실제 대화 예시, 각 에러의 대처까지 담겨 있습니다.

---

## 보안 경계

- **stdio·로컬 프로세스 전용.** 네트워크 연결을 전혀 열지 않고, 아무것도 업로드하지 않습니다.
- **`--root` 아래로 한정.** `..` 나 절대 경로로 바깥으로 빠져나가는 요청은 거부합니다(경로 순회 검증).
- **읽기 전용.** 카탈로그에도 문서에도 쓰지 않습니다.
- **카탈로그를 통해서만 읽기.** `get_document` 는 카탈로그에 있는 경로만 제공합니다. 같은 폴더의 미등록 파일은 보이지 않습니다.

---

## 사용 예시

등록만 끝나면 자연어로 말하기만 하면 됩니다. 도구는 AI가 알아서 고릅니다.

```text
이 프로젝트의 설계 문서를 종류별로 정리해서 보여줘.
"인증" 관련 목업 HTML을 찾아서 내용을 요약해줘.
"결제" 카테고리에서 API 태그가 붙은 문서만 보여줘.
이 구현이 설계서와 어긋나지 않는지 확인해줘.
```

전형적인 흐름은 `search_documents` 로 후보를 좁히고 → `get_document` 로 본문을 읽고 → 작업. 경로를 직접 입력할 일은 한 번도 없습니다.

---

## 제약 사항(MVP)

- **읽기 전용.** 에이전트 쪽에서 분류·태그를 쓰는 기능(`classify_document`)은 미구현 — 정리는 확장에서 합니다.
- **PDF 본문 미지원.** `get_document` 는 PDF에 `UNSUPPORTED_MEDIA` 를 반환합니다.
- **본문 전문 검색 없음.** `search_documents` 의 대상은 메타데이터(label / path / category / type / tags)뿐입니다.
- **npm 미공개.** 당분간 소스 빌드. `npx interhub-mcp` 는 공개 이후.
- **`packages/extension` 은 골격만 있습니다.** 실제로 동작하는 확장은 `docs/interhub/` 의 zip이며, 모노레포로 흡수하는 것은 앞으로의 작업입니다.
- **확장은 Chrome / Edge 전용.** Firefox·Safari는 File System Access API 미지원이라 동작하지 않습니다.

---

## 디렉터리 구성

```text
InterHub-MCP/                     # pnpm workspaces 모노레포
├── packages/
│   ├── core/                     # 환경 중립 순수 TypeScript(DOM / node:* 직접 사용 금지)
│   │   └── src/
│   │       ├── catalog/          #   타입 · zod 스키마 · 정규화 · 입출력
│   │       ├── classify/         #   확장자로부터 종별 판정(file-kind / media-kind)
│   │       ├── document/         #   folder/item 집계 · 목록 · 검색
│   │       ├── search/           #   3축 필터 판정(순수 함수)
│   │       ├── path/             #   --root 하위 판정(경로 순회 검증)
│   │       └── file-store.ts     #   FileStore 인터페이스 정의(구현 없음)
│   ├── extension/                # Chrome 확장(현재는 골격만)
│   └── mcp-server/               # MCP 서버(Node.js / stdio)
│       ├── src/
│       │   ├── index.ts          #   bin 진입점
│       │   ├── server.ts         #   McpServer 구성 · 도구 등록 · --root 검증
│       │   ├── node-file-store.ts  # FileStore의 node:fs/promises 구현
│       │   └── tools/            #   도구 1개당 파일 1개
│       └── tsup.config.ts        #   core를 inline해 단일 실행 파일로 번들
├── docs/guides/                  # 이용 가이드 · 도입 가이드(en / ja / ko)
├── docs/interhub/                # InterHub 확장 zip + 사용설명서(en / ja / ko)
└── .interhub/                    # 이 저장소 자체를 대상으로 한 샘플 카탈로그
```

이 분리는 취향이 아니라 실행 환경이 결정한 것입니다. 확장은 브라우저(DOM 있음·`fs` 없음), 서버는 Node(`fs` 있음·DOM 없음)에서 돕니다. 유일하게 공유할 수 없는 파일 접근은 `core` 의 `FileStore` 인터페이스로 흡수하고, 양쪽에 얇은 어댑터를 하나씩 둡니다.

---

## 개발

| 명령 | 용도 |
| --- | --- |
| `pnpm install` | 의존성 설치 |
| `pnpm -r build` | 전체 패키지 빌드 |
| `pnpm test` | 유닛 테스트(Vitest `run` · watch 금지) |
| `pnpm lint` | Lint |
| `pnpm changeset` | `interhub-mcp` 릴리스용 변경 메모 작성 |

규약: `core` 는 순수 TypeScript로 유지(`tsconfig` 의 `lib` 과 lint로 기계적으로 강제), 파일 접근은 반드시 `FileStore` 경유, 서버는 stdio 전용에 경로 순회를 검증할 것.

**기술 스택** — TypeScript · Node 22+ · pnpm workspaces · [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk)(고수준 `McpServer`) · zod · tsup · Vitest · ESLint + Prettier · Changesets

---

## 로드맵

| 단계 | 내용 | 상태 |
| --- | --- | --- |
| MVP | 읽기 도구 3종 · 카탈로그 검증 · 경로 순회 검증 | ✅ 구현 완료 |
| 다음 | npm 공개 · 배포 중인 확장을 모노레포로 흡수 | 🚧 예정 |
| 이후 | PDF 텍스트 추출 · 쓰기 도구(`classify_document`) · 본문 전문 검색 | 📋 검토 중 |

---

## 관련 문서

아래 가이드는 모두 영어 · 일본어 · 한국어로 준비되어 있습니다. 링크는 한국어판이며, 각 페이지 첫 줄에 언어 전환 링크가 있습니다.

| 문서 | 내용 |
| --- | --- |
| [이용 가이드](docs/guides/usage_guide.ko.md) | **서버를 「쓰기」 위한 문서.** 3 도구 각각의 의미론 — 인자, AND 로 결합되는 3 축 필터, 반환값의 형태, 공개 경로가 정해지는 방식, 수기 최소 예시가 붙은 카탈로그 형식, AI 와의 대화 예시, 그리고 전체 에러 코드와 대처. |
| [도입 가이드](docs/guides/install_guide.ko.md) | **서버를 「띄우기」 위한 문서.** 안쪽에서 바깥쪽으로 확인하는 절차 — 전제 확인 → 빌드 → 단위 테스트 → 기동 확인 → 테스트용 카탈로그 → MCP Inspector 로 3 도구 수동 실행 → Claude Code 등록 — 과 증상별 체크 표. |
| [InterHub 사용설명서](docs/interhub/user-guide.ko.md) | **카탈로그를 「만들기」 위한 문서.** 그것을 써내는 Chrome 확장의 설명 — 설치, 프로젝트 · 폴더 등록, 카테고리 / 분류 코드 / 태그의 정리 모델, 파일 종별 뷰어, 재스캔, 그리고 `.interhub/interhub.config.json` 을 생성하는 **💾 환경 파일 저장**. |

다른 언어:

- **English** — [Usage guide](docs/guides/usage_guide.md) · [Install guide](docs/guides/install_guide.md) · [InterHub manual](docs/interhub/user-guide.md)
- **日本語** — [利用ガイド](docs/guides/usage_guide.ja.md) · [導入ガイド](docs/guides/install_guide.ja.md) · [InterHub 取扱説明書](docs/interhub/user-guide.ja.md)

---

## 감사의 말

MCP로 만들자는 아이디어는 **호리** 씨의 것입니다. InterHub의 분류 작업은 사람만이 아니라 에이전트도 읽을 수 있어야 한다는 제안에서 시작됐습니다. 설계는 언어 서버의 기능을 MCP 도구로 만든 [Serena](https://github.com/oraios/serena)를 본보기로 삼았습니다. 같은 발상을 문서 카탈로그에 적용한 것입니다.

## 라이선스

[MIT](LICENSE)
