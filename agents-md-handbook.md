# AGENTS.md Handbook

LLM 코딩 에이전트(Claude Code, Codex, Cursor, Aider, OpenCode)가 한 리포에서 어떻게 일할지 지시하는 `AGENTS.md`(또는 `CLAUDE.md`) 파일을 쓰고 유지하는 방법. 이 문서 자체가 어느 프로젝트에든 복사해서 따를 수 있도록 일반화되어 있음.

## 핵심 원칙

1. **150줄 이하 유지.** GitHub의 2,500+ 리포 분석 결과 그 이상은 추론 비용 20~23% 증가, 품질 향상 없음. Anthropic 공식 가이드: *"Bloated CLAUDE.md files cause Claude to ignore your actual instructions."*
2. **"이 줄을 지워도 에이전트가 실수 안 하면 삭제."** 모든 줄이 자기 몫을 해야. 코드·README·언어 기본값에서 유추 가능한 건 전부 빼라.
3. **Commands first, prose last.** 가장 ROI 높은 섹션은 실행 가능한 명령어(플래그 포함). 맨 위에.
4. **3-tier Boundaries.** "코딩 규칙" 같은 모호한 표현 대신 ✅ Always / ⚠️ Ask first / 🚫 Never 블록. 2026년 de facto 표준.
5. **Show, don't describe.** 한 줄 코드 스니펫이 세 문단 산문보다 가치 있다. "축 변환은 `pos.setXYZ(i, x, z, -y)`" > "좌표계 주의하세요."
6. **원칙이 아닌 gotcha를 적어라.** "코드는 깔끔하게" = 노이즈. "GIfTI 'GZipBase64Binary'는 zlib이지 gzip이 아님" = 시그널.
7. **위키·스킬은 포인터, 콘텐츠 아님.** `@wiki/index.md`, `@.claude/skills/foo/SKILL.md` 형태로 링크만. 인라인 요약 금지 — 두 곳 동기화 깨짐.
8. **코드처럼 다뤄라.** PR에서 리뷰, 주기적 prune, 워크플로 변경 시 갱신. 에이전트 행동이 실제 변하는지로 검증.

## 권장 섹션 구조 (목표 80~120줄)

```
1. One-paragraph identity      프로젝트가 뭐고 누가 쓰나 (3~5줄)
2. Quick commands              dev/build/test/typecheck — 플래그까지
3. Architecture map            file → role 한 줄씩. 다이어그램은 부담될 때만
4. Non-obvious rules           코드만 봐선 못 잡아내는 gotcha 모음
5. Boundaries                  ✅ Always / ⚠️ Ask first / 🚫 Never
6. Language policy (선택)      다국어 프로젝트면 명시 계약
7. Verification                에이전트가 자기 작업을 어떻게 검증하나
8. Pointers                    wiki/, docs/, SKILL.md 등 외부 깊은 컨텍스트
9. Completion ritual (선택)    작업 끝 → 다음 후보 N개 브리핑 같은 절차
```

미래 계획·역사·아키텍처 장문은 `README.md` / `ROADMAP.md` / `wiki/`로 분리.

## 안티패턴

- ❌ **맨 위 철학 선언/매니페스토** — 비전은 README, AGENTS는 룰북
- ❌ **기술 스택 테이블** — 에이전트는 `package.json`을 markdown 테이블보다 빠르게 파싱
- ❌ **로드맵 섹션** — 매 세션마다 무관한 정보 오염. `ROADMAP.md` 분리
- ❌ **같은 룰 두 곳에 중복** — 한 곳에 정착시키고 나머진 링크
- ❌ **모호한 산문 룰** ("X 우선", "조심") — 트리거가 명시되지 않으면 무시당함
- ❌ **검증 블록 부재** — Anthropic이 꼽는 #1 실패 모드. "어떻게 작업을 증명하나" 없으면 에이전트는 추측한다
- ❌ **Never 리스트 부재** — 명시 안 된 것은 시도된다. `--no-verify`, `dist/` 커밋, 의존성 추가 등을 막아라
- ❌ **위키 내용 인라인 복붙** — 두 출처가 갈라지면 신뢰 0
- ❌ **Bilingual 전체 번역** — 길이만 두 배. 언어 정책으로 트리거 분리

## 다국어 프로젝트의 언어 정책

전체 번역하지 말고 **계약을 명시**하라:

```markdown
## Language policy
- 사용자 응답·UI 문자열·커밋 본문: 한국어
- 식별자·타입명·파일 경로·로그 키: 영문
- 코드 주석은 비자명한 "왜"만, 한국어 OK
```

이러면 에이전트가 매번 어떤 언어로 출력할지 추측하지 않음.

## Verification 블록 작성 패턴

다음 4종을 명시:
1. 타입 체크 명령 — `tsc --noEmit`, `mypy`, `cargo check` 등
2. 린트/포맷 — `eslint`, `ruff`, `gofmt`
3. UI/렌더 변경이면 시각 확인 절차 (스크린샷, MCP 브라우저 도구)
4. 산출물 회귀 — 빌드 사이즈, 번들 크기, 마이그레이션 영향

명령은 **현재 디렉토리 기준 그대로 복붙 가능**해야. `cd ../foo && ...` 같은 컨텍스트 의존 금지.

## Boundaries 작성 패턴

각 항목은 **구체적 파일/명령/조건**을 가리켜야:

| 좋음 | 나쁨 |
|---|---|
| ⚠️ `data/regions.ts` 좌표 수정은 사전 확인 | ⚠️ 데이터 변경 시 신중하게 |
| 🚫 `git commit --no-verify` 금지 | 🚫 hook 우회 금지 |
| ✅ 신규 entity는 wiki에 ingest 후 링크 | ✅ 문서화 잘 하기 |

## 갱신 트리거

다음 일이 일어나면 AGENTS.md를 손봐라:
- 빌드 명령·런타임 버전 변경
- 디렉토리 구조 재편 (새 top-level 폴더, 큰 모듈 이동)
- 결정(ADR) 통과 — 옛 결정으로 인한 룰이 무효화될 때
- 새 의존성·도구가 워크플로 일부가 됐을 때
- 에이전트가 같은 실수를 두 번 이상 했을 때 → gotcha 추가
- 분기마다 한 번 prune 패스

## 모범 사례 레퍼런스

- [agents.md spec](https://agents.md/) — 커뮤니티 표준
- [GitHub: Lessons from 2,500+ repos](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/) — 통계 근거
- [Anthropic: Best Practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [OpenAI Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)
- [Temporal AGENTS.md](https://github.com/temporalio/temporal/blob/main/AGENTS.md) — 100+줄 짜리 모범 사례
- [Vercel Labs agent-skills](https://github.com/vercel-labs/agent-skills) — AGENTS.md + skills 조합 패턴

## 한 줄 요약

> AGENTS.md는 **에이전트가 코드만 봐선 절대 못 알 사실의 최소 집합**이다. 그 외는 모두 다른 곳에.
