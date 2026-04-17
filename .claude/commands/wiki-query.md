---
description: wiki에 대한 질문 응답. index-first로 관련 페이지 찾고, 종합 답변 후, 재사용 가치 있으면 syntheses/에 filed-back.
---

# /wiki-query

**입력**: `$ARGUMENTS` — 질문

**수행**:

1. `wiki/index.md`를 먼저 읽어 카탈로그 스캔 — 직접 관련 페이지 후보 선별
2. `wiki/hot.md`도 읽어 현재 컨텍스트 복원
3. 후보 페이지들을 병렬로 Read — 3~5개 까지가 적정. 더 필요하면 `[[wikilink]]` 따라 한 단계씩 확장
4. 답변 작성:
   - 단일 페이지로 해결되면 해당 페이지 링크 + 요약
   - 여러 페이지가 필요한 경우 종합 — 출처를 `[[wikilink]]` 인라인으로 인용
   - 정보 부족하면 명시적으로 "wiki에는 없음, 추가 ingest 필요" 선언
5. **filed-back 판단**: 답변이 재사용 가치가 있고 (단순 조회가 아닌 비교/분석/합성) 기존 synthesis에 없으면:
   - `wiki/syntheses/`에 새 페이지 생성
   - 프론트매터에 `filed_from_query: true`
   - `wiki/index.md`에 등재
   - `wiki/log.md`에 `## [YYYY-MM-DD] query+file | 질문 요약` 기록
6. **filed-back 하지 않을 때**: 단순 조회, 사용자가 "기록 안 해도 됨"으로 지시, 시시한 질문

**출력 스타일**:

- 사용자에게: 한국어 우선, 간결하게 (≤100 words 기본)
- 인용은 `[[page-name]]` 또는 `[text](path/page.md)`
- 확실치 않은 부분은 `[inferred]` / `[low confidence]` 태그로 명시
