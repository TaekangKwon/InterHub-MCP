# InterHub-MCP 도입 · 동작 확인 가이드

[English](install_guide.md) · [日本語](install_guide.ja.md) · **한국어**

## TL;DR
- 확인은 「안쪽에서 바깥쪽으로」 단계적으로: 빌드 → 단위 테스트 → 서버 기동 → MCP Inspector 로 수동 실행 → Claude Code 등록.
- MCP 가 처음이라면 **Step 5(MCP Inspector)** 에서 「동작한다」를 눈으로 확인한 뒤 Claude Code 에 연결하는 것이 안전합니다.
- 이 저장소에는 샘플 카탈로그가 동봉되어 있으므로, 외부 문서를 따로 준비하지 않아도 전 과정을 시험해 볼 수 있습니다.

이용자용 사양 설명(도구의 인자 · 반환값 · 에러 코드)은 [usage_guide.ko.md](usage_guide.ko.md), 전체 그림은 [../../README.ko.md](../../README.ko.md) 를 참고하세요.

---

## 1. 전제

| 항목 | 내용 |
| --- | --- |
| 런타임 | Node.js **22 이상** (`tsup` / `pdfjs-dist` legacy 요구사항) |
| 패키지 관리 | pnpm (Node 에 동봉된 `corepack` 을 통해 호출 가능) |
| 에이전트 | Claude Code 등 stdio 를 지원하는 MCP 클라이언트 |
| 구현 범위 | 읽기 전용 3 도구 (`list_documents` / `search_documents` / `get_document`) |

`pnpm` 이 PATH 에 없는 환경이라면, 아래의 모든 `pnpm ...` 을 **`corepack pnpm ...`** 으로 바꿔 읽으세요.

---

## 2. 동작 확인의 전체 흐름

MCP 는 「AI 에 등록하기 전에, 서버 단독으로 올바르게 응답하는지」를 먼저 확인할 수 있습니다. 곧바로 Claude Code 에 연결하지 말고 **안쪽에서 바깥쪽으로** 단계적으로 확인하는 편이 안전합니다.

```text
Step0 전제 확인 → Step1 빌드 → Step2 단위 테스트(로직 정합성)
   → Step3 서버 기동 확인 → Step4 테스트용 카탈로그 준비
   → Step5 MCP Inspector 로 3 도구 수동 실행 ★여기서 「동작한다」를 눈으로 확인
   → Step6 Claude Code 에 등록해 대화로 확인
```

아래 명령 예시는 **Windows PowerShell** 표기입니다. macOS / Linux 에서는 경로 구분자를 `/` 로 바꿔 읽으세요 (`New-Item` 등 PowerShell 전용 명령은 Step 4 에만 있습니다).

---

### Step 0. 전제 확인

```powershell
node -v          # v22 이상일 것
corepack -v      # 있으면 OK (Node 동봉)
```

- `node -v` 가 v22 미만이면 Node.js 를 업데이트하세요. 환경 전제는 이것 하나뿐입니다.

---

### Step 1. 빌드 (의존성 설치 + 전체 패키지 빌드)

```powershell
corepack pnpm install
corepack pnpm -r build
```

- 산출물 [../../packages/mcp-server/dist/index.js](../../packages/mcp-server/dist/index.js) (core 를 내장한 단일 실행 파일) 가 생성되면 성공입니다.

---

### Step 2. 유닛 테스트 (core 로직의 정합성)

```powershell
corepack pnpm test
```

- Vitest 가 [../../packages/core/src/](../../packages/core/src/) 의 순수 로직을 실행합니다. **전부 통과하면 분류 · 검색 · 필터의 내용은 올바르다**는 토대를 확인한 셈입니다.
- watch 는 멈춰 버리므로 사용하지 않습니다 (설정상 `run` 상당).

---

### Step 3. 서버 단독 기동 확인 (MCP 에 연결하기 전 생존 확인)

먼저 **일부러 실패**시켜 에러 처리가 동작하는지 봅니다.

```powershell
# --root 없음 → 사용법 에러로 즉시 종료되어야 함
node .\packages\mcp-server\dist\index.js
```

다음으로 저장소에 동봉된 샘플 카탈로그([../../.interhub/interhub.config.json](../../.interhub/interhub.config.json))를 사용해, **저장소 루트를 `--root`** 로 지정해 기동합니다.

```powershell
# stdio 대기 상태로 무반응 = 정상. Ctrl+C 로 정지
node .\packages\mcp-server\dist\index.js --root <이 저장소의 절대 경로>
```

- stdio 서버는 **표준 입력을 기다리며 침묵**하는 것이 정상입니다. 에러 없이 멈춘 듯 보이면 기동 성공입니다. `Ctrl+C` 로 빠져나오세요.
- `CATALOG_NOT_FOUND` 가 나오면 `--root` 아래에 `.interhub/interhub.config.json` 이 없다는 뜻입니다.

---

### Step 4. 테스트용 카탈로그 준비 (선택 · 깨끗한 환경에서 시험할 경우)

Step 3 의 동봉 샘플만으로도 3 도구를 모두 시험할 수 있지만, 외부 폴더를 대상으로 하는 본래의 사용법을 확인하고 싶다면 전용 폴더를 하나 만듭니다.

```powershell
# 예: C:\interhub-test 에 최소 구성을 만들기
New-Item -ItemType Directory -Force C:\interhub-test\.interhub | Out-Null
New-Item -ItemType Directory -Force C:\interhub-test\auth | Out-Null
Set-Content -Path C:\interhub-test\auth\login.md -Value "# 로그인 설계`n인증 플로우 메모." -Encoding UTF8
```

`C:\interhub-test\.interhub\interhub.config.json` 을 [usage_guide.ko.md](usage_guide.ko.md) §6 의 최소 예시 내용으로 만듭니다. 이것으로 `auth/login.md` 1 건이 등록된 상태가 됩니다.

---

### Step 5. MCP Inspector 로 3 도구 수동 실행 ★가장 중요

MCP 공식 디버그 UI 입니다. **Claude Code 에 연결하지 않고도 브라우저에서 각 도구를 호출해 결과를 눈으로 확인**할 수 있습니다. 첫 동작 확인에는 이 방법이 가장 명확합니다.

```powershell
npx @modelcontextprotocol/inspector node <이 저장소의 절대 경로>\packages\mcp-server\dist\index.js --root <대상 폴더의 절대 경로>
```

- 처음 실행할 때는 Inspector 를 네트워크에서 가져옵니다 (일회성 실행 · 설치 불필요). 기동하면 로컬 URL 이 터미널에 출력되므로 브라우저로 엽니다.
- UI 에서 **Connect → Tools 탭**을 열면 3 도구가 나열됩니다. 동봉 샘플(`--root` = 저장소 루트)로 확인하는 흐름:
  1. `list_documents` (인자 없이 실행) → `README.md` 와 가이드 2 건이 반환됨
  2. `search_documents` (`query: "guide"`) → 가이드 2 건이 히트
  3. `get_document` (`path: "README.md"`) → 본문 텍스트가 반환됨
- **여기까지 반환되면 MCP 서버로서는 완전히 동작**하고 있는 것입니다.

> Inspector 없이 원시 JSON-RPC 를 확인하고 싶다면 `initialize → tools/list → tools/call` 을 stdin 으로 흘려보내는 방법도 있지만, 처음이라면 Inspector 를 강력히 권장합니다.

---

### Step 6. Claude Code 에 등록해 대화로 확인 (최종형)

서버 단독 동작이 확인되면 실제 에이전트에 연결합니다.

```powershell
claude mcp add interhub -- node <이 저장소의 절대 경로>\packages\mcp-server\dist\index.js --root <대상 폴더의 절대 경로>
```

- Claude Code 에서 `/mcp` 를 실행해 `interhub` 아래에 3 도구가 보이면 등록 성공입니다.
- 그다음은 자연어로 확인:
  - 「이 프로젝트의 문서를 목록으로 보여줘」→ `list_documents` 가 호출됨
  - 「"로그인"에 관한 문서 내용을 요약해줘」→ `search_documents` → `get_document` 연계

---

## 3. 막혔을 때의 확인 포인트

| 증상 | 확인할 곳 |
| --- | --- |
| `pnpm` 을 찾을 수 없음 | `corepack pnpm ...` 으로 호출 (PATH 미등록 환경인 경우) |
| `CATALOG_NOT_FOUND` | `--root` 바로 아래에 `.interhub/interhub.config.json` 이 있는지 |
| `DOCUMENT_MISSING_ON_DISK` | 카탈로그의 `path` 에 해당하는 실제 파일이 존재하는지 (Step 4) |
| `/mcp` 에 도구가 나오지 않음 | `claude mcp add` 의 경로가 `dist/index.js` 의 절대 경로인지, `--root` 가 올바른지 |
| PDF 에서 `UNSUPPORTED_MEDIA` | 사양대로입니다 (MVP 는 PDF 본문 미지원 · Phase 3 예정) |
