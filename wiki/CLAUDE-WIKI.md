---
type: schema
version: 2
updated: 2026-04-20
---

# SeeBrain Wiki — 스키마 & 운영 규칙 (v2)

[Andrej Karpathy의 llm-wiki 패턴](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)을 기반으로 [llm-wiki-v2](../llm-wiki-v2.md) 의 lifecycle 확장(confidence·supersession·typed relations·consolidation tiers)을 적용한 SeeBrain 지식 베이스. LLM 에이전트가 유지보수, 사람은 큐레이션.

## 디렉토리 구조 + Consolidation 계층

각 폴더는 메모리 위계의 한 층을 구현한다. v2 핵심 변화: 계층 간 **승격 규칙**이 명시됨.

```
wiki/
  CLAUDE-WIKI.md       # 이 파일
  index.md             # 카탈로그 (모든 페이지)
  overview.md          # synthesis 허브
                       │
  hot.md               # ─── Working memory (≤500 words, fast-decay)
  log.md               # ─── Episodic memory (chronological events)
                       │
  entities/            # ─── Semantic memory (cross-session facts)
  concepts/            #     ↑ 승격: working/episodic 패턴이 N회 반복되면
  syntheses/           #
                       │
  pipeline/            # ─── Procedural memory (workflows, ADR)
  decisions/           #     ↑ 승격: semantic 사실이 안정적 패턴으로 굳으면
                       │
  sources/             # ─── 외부 원천 (소스 → semantic으로 ingest됨)
  inbox/               # ─── Raw / 미가공 staging
```

### 승격 규칙

- **Working → Episodic**: 세션 종료 시 hot.md의 결정·발견을 log.md에 timestamp로 append
- **Episodic → Semantic**: 같은 사실/엔티티가 N(≥2)회 등장하면 entities/ 또는 concepts/에 정식 페이지
- **Semantic → Procedural**: 같은 워크플로/결정 패턴이 반복 검증되면 pipeline/ 또는 decisions/로 ADR화

## 페이지 컨벤션 (v2)

### 파일명
- kebab-case 영문, basename은 wiki 전체에서 고유 (`desikan-killiany-atlas.md`)

### Frontmatter

```yaml
---
type: entity | concept | synthesis | decision | source | pipeline | schema | hot | folder-readme
aka: [alias1, alias2]                 # 검색용
updated: YYYY-MM-DD                   # 마지막 편집일
last_confirmed: YYYY-MM-DD            # NEW — 마지막 사실 검증일 (편집 없어도 갱신 가능)
confidence: 0.0~1.0                   # CHANGED — 수치. legacy high/medium/low도 readable
sources_count: n                      # NEW — 독립 출처 개수
sources:                              # 권장 — 의존 source/entity
  - "[[entity1]]"
  - "[[entity2]]"
relations:                            # NEW — typed relations (선택)
  uses: [[]]
  depends_on: [[]]
  contradicts: [[]]
  supersedes: [[]]
  superseded_by: [[]]
tags: [optional]
filed_from_query: true                # query 파생일 때만
---
```

### Confidence 수치 가이드

| 수치 | 의미 | 예 |
|---|---|---|
| 0.95~1.00 | 표준 정의 / 직접 확인 | FreeSurfer 공식 포맷, MNI152 좌표 |
| 0.75~0.94 | 다중 출처 일치 | 교과서 합의된 신경해부 |
| 0.50~0.74 | 단일 출처 / 추론 | 단일 논문 주장, LLM 합성 |
| 0.30~0.49 | 추정 / 미검증 | 옛 자료, 미확인 카탈로그 |
| < 0.30 | 폐기 후보 | superseded 미마킹 stale |

Legacy 매핑: `high → 0.85`, `medium → 0.6`, `low → 0.3` (lint가 마이그레이션 후보 제시).

### 제목 / 길이
- `# H1` 1개, 한국어 우선 + 영문 보조 (`# 도파민 (Dopamine)`)
- 30~200줄. 초과 시 쪼개기

### 링크
- 내부: Obsidian `[[wikilink]]` (basename 기준, alias는 `[[page|표시]]`)
- 외부: 전통 markdown `[text](https://...)`
- 변환 자동화: `scripts/wikify-links.mjs`

### Provenance & 모순 처리

- **Inferred 표시**: LLM 추론은 `> [!note] inferred` 블록
- **Supersession (v2 신규)**: 옛 주장을 **삭제하지 말고 callout으로 보존**:

  ```markdown
  > [!note] superseded
  > 이전 주장: 65 region 데이터, 모두 procedural blob.
  > 새 주장: 83 regions, 30/34 DK parcel이 authored region에 매핑.
  > 출처: [[002-coordinate-convention]] · [[overview]]
  > Date: 2026-04-20
  ```

  동시에 frontmatter `superseded_by: [[새 페이지]]` 추가하고, 새 페이지에 `supersedes: [[옛 페이지]]` 호혜적 등록.

- **Contradiction 감지**: 새 자료가 충돌하면 `> [!warning] 모순 감지` 블록으로 양쪽 보존, `relations.contradicts: [[other]]`, `log.md` 기록. 즉시 결정 못 하면 unresolved로.

- **코드 참조**: 실제 파일은 `path:line` 형식 (`scripts/gifti-to-glb.mjs:58`)
- **외부 출처**: `sources/`에 등록 후 본문 링크

## 페이지 섹션 관례

엔티티/개념 페이지는 대체로:
1. 한 문단 요약
2. **핵심 사실** (bullet)
3. **세부 내용**
4. **우리 프로젝트에서의 쓰임**
5. **참고 링크** (내부 + 외부)

## 워크플로 (LLM 에이전트용)

`.claude/commands/`에 정의된 슬래시 커맨드:

- **`/wiki-ingest [자료]`** — 새 자료 흡수, v2 frontmatter로 작성, 관련 페이지 교차 갱신, log 기록
- **`/wiki-query [질문]`** — index/hot 우선 조회 → 종합 응답 → 재사용 가치 있으면 syntheses/에 filed-back
- **`/wiki-lint`** — 건강 검진: 끊어진 링크, 모순, stale, orphan, index 불일치, 마이그레이션 후보, 망각 곡선 candidate
- **`/wiki-distill [주제 또는 기간]`** — Crystallization. 최근 log 흐름·세션 결과를 단일 synthesis로 응축

각 커맨드 파일이 세부 절차 보유.

## Lifecycle 정책

### Last_confirmed 갱신 트리거
- 새 출처가 같은 사실을 재확인 → `last_confirmed` 갱신, `sources_count++`, confidence 상향 검토
- 같은 사실에 인용 발생 (예: query에서 참조) → `last_confirmed` 갱신
- 단순 편집(오타 수정 등)은 `updated`만 갱신, `last_confirmed`는 유지

### 망각 곡선 (Ebbinghaus 적용)
- `last_confirmed`가 6개월 이상 지나고 confidence < 0.7 → lint가 stale 후보로 표시
- 12개월 이상 + 인용 0회 → 폐기 후보 (사용자 결정)
- 결정/decision 페이지는 decay 느림 (ADR은 시간이 지나도 유효)
- 이벤트성 작업 로그는 decay 빠름

### Supersession 전파
- `superseded_by` 마킹된 페이지의 모든 인용처를 lint가 검출 → 새 페이지로 갱신 제안

## 버전 / 커밋
- 코드와 같은 git repo. 커밋 메시지: `wiki: <페이지> <동사>` 권장
- 대규모 재편성은 `log.md` 이벤트 기록

## Hot.md 활용
- 세션 시작 시 LLM이 silently 읽어 단기 컨텍스트 복원
- 500단어 이내. 오래된 항목은 log.md로 이동
- 세션 종료 시 갱신 (working → episodic 승격)
