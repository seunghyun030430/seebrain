---
description: wiki 건강 검진 — 끊어진 링크, 모순, stale 페이지, orphan, index 불일치, 누락 교차 참조 검출 후 사용자에게 보고.
---

# /wiki-lint

**입력**: `$ARGUMENTS` — 선택적 스코프. 비어있으면 전체 검사

**검사 항목** (발견된 문제만 리포트):

1. **끊어진 링크** — `[[page]]` 또는 상대 markdown 링크가 존재하지 않는 파일을 가리킴
2. **Orphan 페이지** — 어떤 페이지도 링크하지 않는 파일 (index.md 제외)
3. **Index 불일치** — `wiki/index.md`에 등재됐는데 파일 없음 / 파일 있는데 등재 안 됨
4. **Stale 페이지** — `updated:` frontmatter가 오래됐는데 참조하는 source/entity가 그 사이에 바뀐 경우
5. **모순 의심** — 같은 주장을 서로 다르게 서술하는 페이지 페어 (예: thalamus vertex count이 페이지마다 다름)
6. **Confidence 누락** — frontmatter에 `confidence` 필드 없거나 `low`인데 활발히 참조되는 페이지
7. **누락된 교차 참조** — A가 B를 링크하는데 B의 `related:` frontmatter에 A가 없는 경우 (양방향 링크 권장)
8. **비대해진 페이지** — 300줄 넘으면 쪼개기 후보
9. **inbox 적체** — `inbox/` 에 `status: unprocessed`인 파일이 3개 이상
10. **Hot.md 오래됨** — `updated:`가 7일 이상 지났는데 `log.md`에 최근 활동 있음

**출력 형식**:

```markdown
# /wiki-lint 결과 — YYYY-MM-DD

## 🔴 즉시 조치 필요
- ...

## 🟡 검토 권장
- ...

## 🟢 참고
- ...

## 제안 액션
1. `/wiki-ingest inbox/<file>` — unprocessed 처리
2. `/wiki-query ...` — stale 페이지 갱신용 질문
3. 수동 편집 필요: ...
```

**주의**:

- 린트 자체는 파일을 **수정하지 않음**. 보고만
- 사용자가 승인하면 `/wiki-ingest` 또는 Edit로 후속 조치
- `wiki/log.md`에 `## [YYYY-MM-DD] lint | 전체/스코프` 기록
