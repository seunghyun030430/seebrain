---
description: 새 자료를 wiki에 흡수. inbox/URL/파일을 v2 schema로 정식 페이지화하고, 관련 entity/concept/synthesis를 갱신, log.md에 이벤트 추가.
---

# /wiki-ingest

**입력**: `$ARGUMENTS` — 처리할 자료의 경로/URL/설명. 비어있으면 `wiki/inbox/`에서 `status: unprocessed`인 파일 찾기

**수행**:

1. `wiki/CLAUDE-WIKI.md` 의 v2 스키마 확인 (frontmatter 필드, supersession, 승격 규칙)
2. 원본 자료 읽기 (파일이면 그대로, URL이면 WebFetch)
3. 핵심 사실·주장 추출 후 사용자와 간단히 논의 (2~3문장)
4. `wiki/index.md`에서 관련 페이지 후보 찾기
5. 다음 중 해당되는 것을 수행:
   - **기존 페이지 reinforce**: 같은 사실을 재확인하면 `last_confirmed` 갱신, `sources_count++`, confidence 재평가, sources 추가
   - **기존 페이지 supersede**: 새 사실이 기존 주장과 모순/대체 → 옛 주장에 `> [!note] superseded` 블록, 옛 frontmatter `superseded_by: [[새]]`, 새 페이지 frontmatter `supersedes: [[옛]]`
   - **신규 페이지**: v2 frontmatter로 작성. confidence는 0.0~1.0 수치 (가이드: CLAUDE-WIKI.md)
   - **synthesis 필요**: `syntheses/`에 신규 또는 갱신
6. **교차 참조** — `[[wikilink]]` 양방향. 가능하면 `relations:` (uses/depends_on/contradicts)에 typed로
7. inbox에서 왔다면 원본 `status: promoted` + `promoted_to: [[...]]` + `inbox/archive/YYYY-MM/`로 이동
8. `wiki/index.md` 카탈로그 갱신 (새 페이지 등록)
9. `wiki/log.md`에 `## [YYYY-MM-DD] ingest | 제목` append — 어떤 페이지/관계가 변경됐는지
10. `wiki/hot.md` 조정 — "현재 초점" 바뀌었으면 갱신

**v2 Frontmatter 템플릿** (신규 페이지):

```yaml
---
type: entity        # entity | concept | synthesis | decision | source | pipeline
aka: [별칭]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.85    # 0.0~1.0, CLAUDE-WIKI.md 가이드 참조
sources_count: 2
sources:
  - "[[source-page-1]]"
  - "[[source-page-2]]"
relations:
  uses: []
  depends_on: []
  contradicts: []
tags: []
---
```

**주의**:

- **Model collapse 방지**: 기존 페이지 업데이트 시 원본 source를 재독 (wiki만 보고 재작성 금지)
- **Confidence 산정**: 임의 부여 금지 — 출처 수와 출처 신뢰도로 결정. 가이드 참조
- **Provenance**: LLM 추론 부분은 `> [!note] inferred` 블록
- **Supersession 우선**: 모순 발견 시 결정할 수 있으면 즉시 supersede. 결정 못 하면 `> [!warning] 모순` 양쪽 보존 + `relations.contradicts` 마킹 + log 기록
- **승격 판단**: hot/log에서 N≥2회 등장한 사실은 entity/concept로 승격 후보
