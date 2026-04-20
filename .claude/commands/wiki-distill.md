---
description: Crystallization. 흩어진 작업/세션/대화 흐름을 단일 synthesis로 응축. 최근 log.md 활동·여러 페이지에 걸친 발견·해결된 contradiction을 모아 first-class 페이지로 승격.
---

# /wiki-distill

탐색·디버깅·분석 같은 "기간성 작업"이 끝나면 그 흐름을 한 페이지로 요약해 wiki에 영속화한다. llm-wiki-v2의 **Crystallization** 패턴.

**입력**: `$ARGUMENTS` — 다음 중 하나:
- 주제 키워드 (예: `"DK 픽킹 통합"`)
- 기간 (예: `"2026-04-15..2026-04-20"`)
- 비어있으면 `wiki/log.md` 마지막 7일 + `wiki/hot.md`로부터 자동 추론

**수행**:

1. **소스 수집**:
   - `wiki/log.md`에서 해당 기간/주제의 ingest·query·refactor 이벤트 추출
   - 인용된 페이지 따라가서 실제 내용 읽기
   - `wiki/hot.md`의 미완 작업·결정 항목 참조
   - 필요하면 git log로 코드 변경 컨텍스트 보강
2. **응축**:
   - **Question**: 이 흐름이 답하려 한 질문은?
   - **Findings**: 핵심 발견 (bullet, 출처 인용)
   - **Files/Entities touched**: 영향받은 페이지·파일·결정
   - **Lessons**: 추출된 일반화된 교훈 (다음에 쓸 수 있는 패턴)
   - **Open questions**: 남은 미해결 항목
3. **첫급 페이지로 등록**:
   - `wiki/syntheses/<kebab-주제>.md` 생성 (또는 기존 synthesis 갱신)
   - v2 frontmatter:
     ```yaml
     ---
     type: synthesis
     updated: YYYY-MM-DD
     last_confirmed: YYYY-MM-DD
     confidence: 0.0~1.0          # 출처 일치도 기반
     sources_count: n             # 참조된 wiki 페이지 + 외부 출처
     sources: [[…]]
     filed_from_query: false      # distill은 query가 아닌 종합
     relations:
       supersedes: [[…]]          # 이전 partial synthesis가 있다면
     tags: [distilled]
     ---
     ```
4. **승격 처리**:
   - 응축 과정에서 발견된 **반복 등장 사실**(N≥2)이 entity/concept로 승격할 만하면 별도 페이지 생성 제안
   - 추출된 **lesson**이 procedural 패턴이면 `decisions/`에 ADR 후보로
5. **인덱스 갱신**: `wiki/index.md`의 syntheses 섹션에 등재
6. **로그**: `wiki/log.md`에 `## [YYYY-MM-DD] distill | 주제 — n events → synthesis` append
7. **Hot 정리**: distill 완료된 미완 항목은 hot.md에서 제거 (working → semantic 승격 완료)

**출력 페이지 구조 (권장)**:

```markdown
# <주제>

> 응축 기간: YYYY-MM-DD ~ YYYY-MM-DD · 출처 이벤트 n건

## Question
이 작업이 답하려 한 핵심 질문 한 문단.

## Findings
- 핵심 발견 1 ([[source]])
- 핵심 발견 2 ([[source]])
- ...

## Files / entities touched
| 종류 | 항목 | 변경 |
|---|---|---|
| code | `src/data/dk-to-region.ts` | 18→34 entries |
| wiki | [[neurotransmitter-canon-40]] | confidence 0.6→0.85 |
| ... | ... | ... |

## Lessons
- 일반화된 교훈 (다음 작업에 재사용 가능)
- ...

## Open questions
- 미해결 1
- ...

## 관련
- [[…]] · [[…]]
```

**주의**:

- distill은 **응축**이지 새 사실 생성 아님 — 출처에 없는 주장 추가 금지
- 같은 주제로 기존 synthesis가 있으면 **supersede 또는 merge** (지우지 말고 supersession 블록)
- confidence는 응축 대상 페이지들의 **min/평균** 보수적 산정
- distill 결과가 부실(소스 < 3건, lesson 0개)이면 **응축하지 말고 사용자에게 보고만**
- 매번 distill 강요 금지 — 단발성 작업, 사용자가 "기록 안 해도 됨"이면 skip
