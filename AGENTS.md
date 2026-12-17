<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## 옵시디언 볼트 연결 (세컨드 브레인) — 2026-10-17 추가

이 저장소의 작업 맥락은 `F:\projects\brain` 볼트에 있다. 볼트 규칙은 `F:\projects\brain\CLAUDE.md`를 따른다 (기존 내용 삭제 금지·추가만, 충돌은 "⚠️ 충돌"로 양쪽 보존, 비밀값·고객 개인정보 기록 금지).

**작업 시작 전에 읽을 것 (순서대로)**
1. `F:\projects\brain\1_thegrow\projects\더그로우 홈페이지\더그로우 홈페이지 미해결.md` — 지금 열린 일
2. `F:\projects\brain\1_thegrow\projects\더그로우 홈페이지\더그로우 홈페이지 decisions.md` — 이미 정한 것 (뒤집지 말 것, 뒤집어야 하면 새 행 + ⚠️)
3. 관련 사업 노트: `4_academy/그로우 아카데미.md`(에듀 랜딩), `1_thegrow/business/*.md`(창업·위탁·진단 랜딩), `7_me/준영의 작업 방식.md`(답변 틀·검증 선호)

**작업 중**
- 카피 규칙: 사용자 노출 문구에 물음표 금지(인용 대사 예외). 가격·일시·장소는 lib 상수로.
- 결정이 생기면 `더그로우 홈페이지 decisions.md` 표에 `| 날짜 | 결정 | 이유 |` 한 행 추가.
- 새 미해결이 생기면 `더그로우 홈페이지 미해결.md`에 `- [ ]`로, 끝낸 항목은 `- [x]` + 날짜.

**작업 끝나면**
- `F:\projects\brain\log.md` 맨 아래에 추가 (append-only):
  ```
  ## [YYYY-MM-DD] update | thegrowcompany: 한 줄 제목
  - 파일: 바꾼 볼트 노트 / 코드: 커밋 해시(push 여부)
  - 요약: 한 줄
  ```
- 결정·미해결·히스토리에 의미 있는 변경이 있으면 `F:\projects\brain\index.md`의 해당 줄 요약도 갱신.
- 세션 원문 보관: 이 저장소에서 한 Claude Code 세션의 요약(결정·변경 파일·커밋·남은 일)을 `F:\projects\brain\raw\claude-code\thegrowcompany\YYYY-MM-DD.md`에 append. 회원 개인정보·API 키·토큰은 쓰지 않는다.
