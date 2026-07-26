# InterHub-MCP 이용 가이드 (이용자용)

[English](usage_guide.md) · [日本語](usage_guide.ja.md) · **한국어**

> TL;DR
> - InterHub-MCP 는 로컬 설계 문서 카탈로그(`.interhub/interhub.config.json`)를 AI 에이전트(Claude Code 등)에 **MCP 도구**로 공개하는 로컬 전용 서버입니다.
> - 사용법은 「① 카탈로그가 있는 폴더를 `--root` 로 지정해 MCP 등록 → ② AI 가 `list_documents` / `search_documents` / `get_document` 를 쓰게 한다」의 2 단계.
> - MVP 는 **읽기 전용 3 도구**. 카탈로그는 InterHub Chrome 확장이 써냅니다 (연계는 상류 구현 대기 중. 당분간은 수동 작성도 가능).

이 가이드는 **이용자(MCP 를 자신의 에이전트에 붙여 쓰는 사람) 관점**의 설명서입니다. 전체 그림과 기술 구성은 [../../README.ko.md](../../README.ko.md), 동작 확인 절차는 [install_guide.ko.md](install_guide.ko.md) 를 참고하세요.

---

## 1. 이게 무엇인가 (30 초로 이해하기)

- **사람**은 InterHub 의 Chrome 확장 UI 에서 로컬 문서(md / html / pdf / png 등)를 분류하고 태그를 붙여 정리합니다.
- **AI** 는 그 정리 결과를 MCP 를 통해 이해하고, 「인증 관련 설계 문서를 꺼내줘」 「이 목업 내용을 읽어줘」 같은 요청에 답합니다.
- 둘을 잇는 것은 **대상 폴더 안의 파일 하나뿐**(`.interhub/interhub.config.json`)입니다. 프로세스 간 통신은 하지 않습니다.

```mermaid
graph LR
    subgraph target["대상 폴더 (= --root)"]
        F[문서 파일들<br>md / html / pdf / png]
        C[.interhub/interhub.config.json<br>분류·태그의 정본]
    end
    HUMAN[사람] -- Chrome 확장 UI 로 정리 --> C
    MCP[interhub-mcp<br>읽기 전용] -- node:fs 로 읽음 --> C
    MCP -- node:fs 로 읽음 --> F
    AGENT[Claude Code 등의 AI] -- MCP 도구 호출 --> MCP
```

- 공개 범위는 기동 시 지정한 `--root` 아래**뿐**입니다. `..` 나 절대 경로로 바깥으로 빠져나가려는 요청은 거부됩니다 (경로 탐색 검증).
- 서버는 **stdio · 로컬 기동 전용**입니다. 네트워크로는 일절 나가지 않습니다.

---

## 2. 전제

| 항목 | 내용 |
| --- | --- |
| 런타임 | Node.js 22 이상 |
| 에이전트 | Claude Code 등 MCP 클라이언트 (stdio 지원) |
| 카탈로그 | 대상 폴더 안에 `.interhub/interhub.config.json` 이 존재할 것 |
| 제공 도구 | `list_documents` / `search_documents` / `get_document` (**읽기 전용**) |

---

## 3. 사용법 (지금 바로 시험 · 로컬 기동)

> ℹ️ 현재 `interhub-mcp` 는 **npm 미공개**입니다. 당분간은 이 저장소에서 빌드한 `dist/index.js` 를 직접 기동합니다 (npm 공개 후에는 §4 의 `npx` 로 이행).

### 3.1 빌드

```bash
pnpm install
pnpm -r build
```

- 산출물은 `packages/mcp-server/dist/index.js` (단일 실행 파일 · core 내장).

### 3.2 카탈로그 준비

대상 폴더 바로 아래에 `.interhub/interhub.config.json` 을 둡니다. 준비 방법은 두 가지.

1. **InterHub Chrome 확장으로 정리한다** (본래의 사용법)
   - 확장에서 폴더를 열어 분류·태그를 붙이면 확장이 이 파일을 써냅니다.
   - ※ 확장 쪽의 「정본을 이 파일로 외부화한다」 개선은 **상류에서 구현 대기 중**입니다. 그때까지는 2 의 수동 작성으로도 동작 확인이 가능합니다.
2. **수동으로 최소 구성을 쓴다** (동작 확인 · 리뷰용) → §6 의 최소 예시를 참고.

### 3.3 Claude Code 에 등록

`--root` 에는 **카탈로그가 있는 대상 폴더의 절대 경로**를 넘깁니다.

```bash
claude mcp add interhub -- node <이 저장소의 절대 경로>/packages/mcp-server/dist/index.js --root <카탈로그가 있는 대상 폴더의 절대 경로>
```

- Windows 라면 경로 구분자로 `\` 를 씁니다 (예: `node C:\repos\InterHub-MCP\packages\mcp-server\dist\index.js --root C:\work\my-docs`).
- `interhub` 는 임의의 등록명입니다. `--root` 아래만이 AI 에게 보이는 범위가 됩니다.
- 등록 후 Claude Code 의 `/mcp` 에서 도구(`list_documents` 등)가 보이면 성공입니다.

### 3.4 AI 에게 쓰게 하기

이후로는 자연어로 부탁하면 됩니다. AI 가 알아서 도구를 고릅니다 (대화 예시는 §7).

```text
이 프로젝트의 설계 문서를 종류별로 목록화해줘.
「인증」에 관한 목업 HTML 을 찾아서 내용을 요약해줘.
```

---

## 4. 사용법 (완성 후의 이상적인 형태)

npm 공개 후 · 확장 연계 완료 후에는 훨씬 간단해집니다.

- **등록**: 로컬 빌드 불필요. `npx` 로 최신판을 받아 기동.

  ```bash
  claude mcp add interhub -- npx interhub-mcp --root <카탈로그가 있는 대상 폴더의 절대 경로>
  ```

- **카탈로그**: InterHub 확장에서 폴더를 열어 정리하면 `.interhub/interhub.config.json` 이 자동 생성 · 갱신됩니다. 수동 작성은 불필요합니다.
- **역할 분담**: 사람은 확장 UI 로 정리하고, AI 는 MCP 로 같은 정리를 이해합니다 (쓰기는 확장만 · MCP 는 읽기만 하므로 충돌하지 않습니다).

> 현시점(MVP)에서는 npm 미공개 · 확장 연계 미구현이므로 이 절은 미래상입니다. 실운용은 §3 의 절차로.

---

## 5. 도구 레퍼런스

전부 **읽기 전용**입니다. 반환값은 JSON 텍스트.

### 5.1 목록

| 도구 | 목적 | 주요 인자 |
| --- | --- | --- |
| `list_documents` | 카탈로그의 문서를 3 축으로 좁혀 목록화 | `category?` / `type?` / `tags?` (모두 생략 가능) |
| `search_documents` | 키워드 + 3 축으로 문서 검색 | `query` (필수) + `category?` / `type?` / `tags?` |
| `get_document` | 문서 1 건의 본문 취득 | `path` (필수 · 공개 경로) |

- **3 축 필터** (`list` / `search` 공통 · 지정한 축은 **AND 결합**)
  - `category`: 대분류. 카테고리의 **id 또는 label** 로 지정.
  - `type`: 종별(`classCode`). 기본값은 `doc` / `mock` / `img` / `data` / `other`. **완전 일치**.
  - `tags`: 태그 배열. id 또는 label 로 지정하며, **지정한 태그를 전부 포함**하는 것(AND).
- `query` (`search` 전용 · 필수): 문서의 **label 또는 path** 에 대한 부분 일치 (대소문자 무시). **메타데이터 검색만**이며 본문 전문 검색은 포함하지 않습니다.

### 5.2 반환값의 형태

`list_documents` / `search_documents` 는 `{ items: [...] }` 를 반환합니다. 각 item:

| 필드 | 의미 |
| --- | --- |
| `path` | 공개 경로 (`get_document` 에 그대로 넘길 수 있는 고유 식별자) |
| `classCode` | 종별 (`doc` / `mock` / …) |
| `label` | 표시명 |
| `tags` | 태그 id 배열 |
| `category` | 소속 카테고리 (보조 정보) |
| `missing` | `true` 이면 카탈로그에는 있으나 실제 파일을 찾을 수 없음 |

`get_document` 는 종별에 따라 반환합니다.

| 실제 파일의 종별 | 반환 형식 |
| --- | --- |
| 텍스트 계열 (.md / .html / .txt / .csv / .json 등) | `{ media: "text", encoding: "utf-8", content: "..." }` |
| 이미지 계열 (.png / .jpg / .svg 등) | `{ media: "binary", encoding: "base64", content: "..." }` |
| PDF | **MVP 에서는 에러** `UNSUPPORTED_MEDIA` (텍스트 추출은 Phase 3 예정) |

### 5.3 공개 경로(`path`)가 정해지는 방식

- 공개 경로 = `folder.path` + `/` + `item.path` 를 정규화한 것 (`\`→`/` · 중복 슬래시 압축).
- 실제 파일은 `--root` 기준으로 해석됩니다 (예: 공개 경로 `auth/login.md` → `<root>/auth/login.md`).
- `get_document` 에 넘길 수 있는 것은 **카탈로그에 등록된 경로뿐**입니다. 미등록 경로의 직접 읽기는 불가능합니다.

---

## 6. 카탈로그 파일 (`.interhub/interhub.config.json`)

- 위치: 대상 폴더 바로 아래의 `.interhub/interhub.config.json` (UTF-8 · JSON · 2 스페이스 정렬).
- 보통은 InterHub 확장이 생성합니다. 아래는 **수동 작성의 최소 예시**(`auth/login.md` 1 건 등록).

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
    { "id": "doc", "label": "설계 문서", "color": "#60a5fa" },
    { "id": "mock", "label": "목업 HTML", "color": "#f59e0b" },
    { "id": "img", "label": "이미지 소재", "color": "#34d399" },
    { "id": "data", "label": "데이터", "color": "#a78bfa" },
    { "id": "other", "label": "기타", "color": "#94a3b8" }
  ],
  "tags": [
    { "id": "api", "label": "API", "color": "#60a5fa" }
  ],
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

- 이 예시에서는 대상 폴더에 실제 파일 `<root>/auth/login.md` 를 두면 `get_document` 로 읽을 수 있습니다.
- 카탈로그는 **깨져 있어도 관대하게 정규화**해 기동을 계속합니다 (누락은 기본값으로 보완). JSON 자체가 깨진 경우에만 `CATALOG_INVALID_JSON`.

---

## 7. AI 와의 대화 예시

```text
당신: 이 프로젝트의 설계 문서를 종류별로 정리해서 보여줘.
AI:   (list_documents 를 type 별로 호출) → doc / mock / img 별로 목록 제시.

당신: 「인증」 카테고리의 문서만으로 좁혀줘.
AI:   (list_documents { category: "인증" }) → 인증 폴더의 문서만 제시.

당신: API 태그가 붙은 로그인 설계 내용을 요약해줘.
AI:   (search_documents { query: "로그인", tags: ["api"] } → get_document { path: "auth/login.md" })
      → 본문을 읽고 요약.
```

- AI 는 기본적으로 **search/list 로 후보를 좁힌 뒤 get_document 로 본문을 취득**하는 흐름을 따릅니다.
- 반환값에 `missing: true` 가 있으면 「카탈로그에는 있으나 실제 파일이 없다」는 뜻이므로 AI 에게도 그 사실이 전달됩니다.

---

## 8. 에러와 대처

| 에러 코드 | 의미 | 대처 |
| --- | --- | --- |
| `CATALOG_NOT_FOUND` | `--root` 아래에 `.interhub/interhub.config.json` 이 없음 | `--root` 지정 대상을 확인. 카탈로그를 배치 (§3.2 / §6) |
| `CATALOG_INVALID_JSON` | 카탈로그의 JSON 이 깨짐 | JSON 문법을 수정 (마지막 쉼표 · 따옴표 등) |
| `DOCUMENT_NOT_IN_CATALOG` | 지정한 `path` 가 카탈로그에 미등록 | 먼저 `list`/`search` 로 올바른 공개 경로를 얻은 뒤 넘김 |
| `DOCUMENT_MISSING_ON_DISK` | 카탈로그에는 있으나 실제 파일이 없음 | 파일 이동 · 삭제를 확인. 확장에서 재스캔 |
| `PATH_OUT_OF_ROOT` | `--root` 바깥을 가리키는 경로 | `--root` 아래의 경로만 지정 |
| `UNSUPPORTED_MEDIA` | MVP 미지원 형식 (**PDF 등**) | MVP 에서는 PDF 본문 취득 불가 (Phase 3 에서 대응 예정) |

---

## 9. 제약 · 알려진 미대응 (MVP)

- **읽기 전용**: 분류 · 태그의 쓰기(`classify_document`)는 미제공 (Phase 3). 정리는 Chrome 확장에서 합니다.
- **PDF 본문 미대응**: `get_document` 는 PDF 에 `UNSUPPORTED_MEDIA` 를 반환합니다 (텍스트 추출은 Phase 3).
- **본문 전문 검색 없음**: `search_documents` 는 메타데이터(label / path / category / type / tags)만 대상으로 합니다.
- **npm 미공개**: 현재는 로컬 빌드를 `node` 로 기동합니다 (§3). `npx interhub-mcp` 는 공개 후 (§4).
- **확장 연계는 상류 구현 대기**: 카탈로그 자동 출력 개선이 들어가기 전까지는 수동 카탈로그로도 동작 확인이 가능합니다.

---

## 10. 관련 문서

| 문서 | 내용 |
| --- | --- |
| [../../README.ko.md](../../README.ko.md) | 전체 그림 · 기술 스택 · 디렉터리 구성 · 로드맵 |
| [install_guide.ko.md](install_guide.ko.md) | 빌드부터 Claude Code 등록까지의 단계적 동작 확인 절차 |
| [../interhub/user-guide.ko.md](../interhub/user-guide.ko.md) | 카탈로그를 써내는 InterHub Chrome 확장 사용설명서 |
| [../../packages/core/src/catalog/schema.ts](../../packages/core/src/catalog/schema.ts) | 카탈로그(`InterHubConfig`)의 zod 스키마 (구현이 사양의 정본) |
| [../../.interhub/interhub.config.json](../../.interhub/interhub.config.json) | 이 저장소 자신을 대상으로 한 샘플 카탈로그 |
