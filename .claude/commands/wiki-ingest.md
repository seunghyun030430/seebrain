---
description: 새 자료를 wiki에 흡수. inbox에 올린 자료를 읽고, 관련 entity/concept/synthesis 페이지를 갱신하거나 생성하고, log.md에 이벤트 추가.
---

# /wiki-ingest

**입력**: `$ARGUMENTS` — 처리할 자료의 경로/URL/설명. 비어있으면 `wiki/inbox/`에서 `status: unprocessed`인 파일 찾기

**수행**:

1. `wiki/CLAUDE-WIKI.md`의 스키마·컨벤션을 확인
2. 원본 자료 읽기 (파일이면 그대로, URL이면 WebFetch)
3. 핵심 사실·주장 추출 후 사용자와 간단히 논의 (2~3문장)
4. `wiki/index.md`에서 관련 페이지 후보 찾기
5. 다음 중 해당되는 것을 수행:
   - 기존 entity/concept 페이지 업데이트 (frontmatter `updated:` 갱신, `sources:`에 새 출처 추가)
   - 새 entity/concept 페이지 생성 (표준 프론트매터 필수)
   - synthesis가 필요하면 `syntheses/`에 새 페이지, 또는 기존 synthesis 갱신
6. **교차 참조 추가** — 관련 페이지들끼리 `[[wikilink]]` 양방향으로
7. inbox에서 왔다면 원본 파일 `status: promoted` + `promoted_to: [[...]]`로 표시 후 `inbox/archive/YYYY-MM/`로 이동
8. `wiki/index.md` 카탈로그 갱신 (새 페이지 등록)
9. `wiki/log.md`에 `## [YYYY-MM-DD] ingest | 제목` 항목 append — 어떤 페이지들을 건드렸는지 요약
10. `wiki/hot.md` 조정 — "현재 초점"이 바뀌었으면 업데이트

**주의**:

- **Model collapse 방지**: 기존 페이지 업데이트 시 원본 source를 반드시 재독 (wiki 페이지만 읽고 재작성 금지)
- **Provenance**: LLM 추론으로 채운 내용은 `> [!note] inferred` 블록으로 표시
- **모순**: 새 자료가 기존 페이지와 충돌하면 삭제하지 말고 `> [!warning] 모순` 블록으로 양쪽 보존, `log.md`에 기록
