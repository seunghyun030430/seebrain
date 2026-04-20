---
type: synthesis
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 6
sources:
  - "[[../AGENTS|AGENTS.md]]"
  - "[[../ROADMAP|ROADMAP.md]]"
  - "[[../agents-md-handbook|agents-md-handbook.md]]"
  - "[[../llm-wiki-v2|llm-wiki-v2.md]]"
  - "[[CLAUDE-WIKI]]"
  - "[[log]]"
filed_from_query: false
relations:
  uses:
    - "[[CLAUDE-WIKI]]"
  depends_on:
    - "[[../llm-wiki-v2|llm-wiki-v2]]"
tags: [distilled, meta, doc-system]
---

# 문서 시스템 전면 개편 — 2026-04-20

> 응축 기간: 2026-04-20 단일 세션 · 출처 이벤트 6건 (3 git commits + log entries)

## Question

루트 `AGENTS.md`(115줄)가 옛 procedural toy 시절 내용을 담고 있어 에이전트가 D002(MNI direct 좌표계)를 위반하는 옛 축 변환 룰을 따르고 있었다. **에이전트에게 주는 컨텍스트 문서 시스템 전체를 — AGENTS.md, ROADMAP, wiki schema, 슬래시 커맨드 — 2026년 best practice에 맞춰 재설계할 수 있나?** 그리고 그 과정에서 추출된 원칙은 다른 프로젝트에 transfer 가능한 형태로 일반화 가능한가?

## Findings

### 1. AGENTS.md는 "에이전트가 코드만 봐선 절대 못 알 사실의 최소 집합"이어야 한다
GitHub의 2,500+ 리포 분석에 따르면 150줄 초과 시 추론 비용 20~23% 증가, 품질 향상 없음 ([[../agents-md-handbook|handbook]]). Anthropic 공식 가이드: *"Bloated CLAUDE.md files cause Claude to ignore your actual instructions."* 옛 SeeBrain AGENTS.md는 철학·기술 스택·로드맵을 모두 담아 ~115줄에 달하면서도 정작 **현재 상태**(fsaverage6 mesh, MNI direct, Meshopt GLB)를 반영하지 못했다.

### 2. 이전 룰이 stale 상태로 위험하게 살아 있었다
구체적으로 `pos.setXYZ(i, x, z, -y)` 축 변환 룰 — procedural blob 시절 필요했지만 [[002-coordinate-convention|D002]]로 폐기됨. 그러나 AGENTS.md에 그대로 남아있어 에이전트가 따라 코드를 수정하면 뇌가 뒤집힌다. 옛 결정으로 무효화된 룰을 능동적으로 prune하는 **갱신 트리거**가 부재했다.

### 3. 3-tier Boundaries (✅/⚠️/🚫)가 de facto 표준
"코딩 규칙" 같은 모호한 표현 대신 ✅ Always · ⚠️ Ask first · 🚫 Never 블록이 2026년 표준. Temporal·OpenAI Codex·Anthropic 가이드 모두 채택 ([[../agents-md-handbook|handbook]]).

### 4. wiki schema도 같은 진화 곡선이 필요
[[../llm-wiki-v2|llm-wiki-v2]] 가 짚은 것: 모든 fact를 동일 confidence로 다루면 wiki는 정크 서랍이 된다. **lifecycle (confidence·last_confirmed·supersession·망각곡선)**, **typed graph (relations.uses/depends_on/contradicts)**, **consolidation 계층 (working/episodic/semantic/procedural)** 이 빠진 v1 wiki는 ~100 페이지에서 신뢰도가 떨어지기 시작한다.

### 5. Crystallization은 작업의 영속화 메커니즘
긴 디버깅·탐색·리팩터 흐름이 git log + 채팅으로만 남으면 다음 세션이 재발견한다. distill은 그 흐름을 **Question/Findings/Files touched/Lessons/Open questions** 구조로 응축해 first-class wiki 페이지로 만든다 — 이 페이지가 그 적용 사례.

### 6. 일괄 마이그레이션은 함정
v2 schema로 121/124 페이지를 한 번에 migrate하면 변경 폭발 + 자동화 안 되는 필드(`last_confirmed`·`sources_count`)에서 결정 필요. 점진적으로 `/wiki-lint` → `/wiki-ingest` reinforce 흐름이 안전 ([[../wiki/log|2026-04-20 lint 결과]]).

## Files / entities touched

| 종류 | 항목 | 변경 |
|---|---|---|
| doc | [`AGENTS.md`](../../AGENTS.md) | 115→138줄 전면 재작성. Quick commands·Architecture map·Boundaries·Verification·Pointers·Next-3 브리핑 도입. 옛 축 변환 룰 제거 |
| doc (신규) | [`ROADMAP.md`](../../ROADMAP.md) | 완료/단기/중기/장기 4단 분리 |
| doc (신규) | [`agents-md-handbook.md`](../../agents-md-handbook.md) | 8 원칙·9 안티패턴·언어정책·Verification 패턴 일반화 (98줄) |
| doc (신규) | [`llm-wiki-v2.md`](../../llm-wiki-v2.md) | wiki v2 reference (사용자 제공) |
| doc | [`README.md`](../../README.md) | 문서 섹션에 ROADMAP·handbook 링크 |
| schema | [[CLAUDE-WIKI]] | v2: 수치 confidence·last_confirmed·sources_count·typed relations·supersession callout·consolidation 4계층·망각곡선 |
| command | `.claude/commands/wiki-ingest.md` | v2 frontmatter 작성, supersession 우선, 승격 판단 |
| command | `.claude/commands/wiki-lint.md` | 신규 검사 7종 (마이그레이션 후보·stale·supersession 미전파·relations 비대칭·contradiction 미해결·log 비대·승격 후보) |
| command (신규) | `.claude/commands/wiki-distill.md` | Crystallization 구현 |
| wiki | [[overview]] · [[dopamine]] | v2 frontmatter 마이그레이션 (exemplar) |
| wiki | [[index]] | Workflow 섹션 v2 안내 + /wiki-distill 등재 |
| wiki | [[hot]] | overhaul 컨텍스트 갱신 |
| wiki | [[log]] | schema overhaul + lint 이벤트 기록 |
| wiki (삭제) | `BrainCortex.md` · `Subcortical.md` | 빈 stub 정리 (별도 commit) |

git: `458e6b7` (docs overhaul) → `bfa4e34` (stub cleanup) → `472a505` (wiki v2 overhaul)

## Lessons

다른 프로젝트·도메인에 그대로 적용 가능한 교훈:

1. **에이전트 컨텍스트 문서는 stale fail-louder.** 옛 룰이 남아있으면 단순히 무용지물이 아니라 **능동적으로 잘못된 코드를 만든다**. 결정(ADR)이 통과하면 즉시 AGENTS의 관련 룰을 같이 prune하는 갱신 트리거를 명시적으로 둬야.
2. **분리 가능한 콘텐츠는 분리하라.** 비전·로드맵·기술 스택·역사는 AGENTS의 시그널을 흐린다. README·ROADMAP·git log·wiki에 위탁. AGENTS는 룰북이지 매니페스토가 아님.
3. **일반화 → 메타 문서로 추출.** 한 프로젝트에서 배운 패턴은 즉시 transferable handbook으로. handbook은 다음 프로젝트에서 setup 시간을 시간 단위로 단축한다 (handbook 없이 매번 이 리서치 반복하지 않게).
4. **Schema 변경 + 점진 마이그레이션이 일괄보다 안전.** 124 페이지 일괄 마이그레이션은 결정 필요 필드(`last_confirmed`·confidence 산정)에서 자동화 못 함. exemplar 2~3개로 패턴 시연하고 lint가 점진 surface하는 방식이 변경 폭발 회피.
5. **Crystallization은 LLM 시대의 documentation hygiene.** 작업이 끝나면 곧장 다음으로 가지 말고 한 번 distill — 흐름이 휘발되기 전에 syntheses에 영속화. 이 페이지 자체가 적용 사례.
6. **연쇄 명령(/lint → /distill)은 단일 슬래시보다 강력.** 각 명령이 독립적이지만 연쇄로 호출하면 wiki 자체가 자기 갱신.

## Open questions

1. **자동화 훅** — Phase 3 보류. on-session-end로 hot.md 자동 갱신, on-write로 index.md 재생성을 Claude Code hooks로 구현 가능. 시기는?
2. **121 페이지 점진 마이그레이션의 속도** — `/wiki-lint`가 매번 같은 후보를 surface해도 사용자가 ingest 안 하면 누적된다. 분기당 일괄 마이그레이션 sprint를 두는 게 나을지?
3. **handbook의 자기적용** — `agents-md-handbook.md` 자체가 handbook의 원칙을 따르는가? 98줄로 살짝 길지만 reference 문서라 다른 기준 적용 가능. 별도 점검 필요
4. **하이브리드 검색 임계점** — 현 124 페이지 → 200+ 도달 시 BM25+vector+graph 도입. qmd 같은 도구 평가 필요
5. **다른 프로젝트로의 transfer 검증** — handbook + wiki schema가 신규 프로젝트에서 실제 작동하는지 1회 적용 + 피드백 루프 필요

## 관련

- [[CLAUDE-WIKI]] — v2 스키마 정의서
- [[../llm-wiki-v2|llm-wiki-v2]] — 응축 기준이 된 reference 문서
- [[../agents-md-handbook|agents-md-handbook]] — AGENTS 작성 원칙 일반화 산물
- [[../AGENTS|AGENTS.md]] — 개편 결과
- [[../ROADMAP|ROADMAP.md]] — 분리된 로드맵
- [[overview]] · [[dopamine]] — v2 schema exemplar 페이지
