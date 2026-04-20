---
description: wiki 건강 검진 (v2). 끊어진 링크·모순·stale·orphan·index 불일치·v1→v2 마이그레이션 후보·supersession 미전파·망각곡선 candidate를 검출.
---

# /wiki-lint

**입력**: `$ARGUMENTS` — 선택적 스코프 (예: `entities/`, `decisions/`). 비어있으면 전체

**검사 항목** (발견된 문제만 리포트):

### 구조

1. **끊어진 링크** — `[[page]]` 또는 상대 markdown 링크가 존재하지 않는 파일을 가리킴
2. **Orphan 페이지** — 어떤 페이지도 링크하지 않는 파일 (index.md·overview.md·CLAUDE-WIKI.md 제외, 허브 패턴 OK)
3. **Index 불일치** — `wiki/index.md` 등재 ↔ 파일 존재 mismatch
4. **비대 페이지** — 300줄 초과 → 쪼개기 후보
5. **inbox 적체** — `inbox/`에 `status: unprocessed` 3개 이상

### Lifecycle (v2 신규)

6. **v1→v2 마이그레이션 후보** — frontmatter가 옛 schema:
   - `confidence: high|medium|low` 문자열 → 수치(0.85/0.6/0.3) 권장
   - `last_confirmed` 누락 → `updated` 값 복사 권장
   - `sources_count` 누락 → `sources` 배열 길이로 자동 산정 권장
7. **Stale (망각 곡선)** — `last_confirmed`가:
   - 6개월 이상 + confidence < 0.7 → 재검증 후보
   - 12개월 이상 + 인용 0회 → 폐기 후보 (사용자 결정)
   - 결정/decisions 페이지는 24개월까지 관대
8. **Confidence 누락 또는 < 0.5** — 활발히 참조되는데 confidence 낮으면 `/wiki-ingest`로 reinforce
9. **Sources_count 0** — 출처 미명시 사실 (synthesis 제외)

### 모순 / Supersession (v2 신규)

10. **모순 의심** — 같은 주장을 서로 다르게 서술하는 페이지 페어 (예: vertex count, file size 페이지마다 다름)
11. **Supersession 미전파** — 페이지 A의 frontmatter에 `superseded_by: [[B]]`가 있는데 다른 페이지가 여전히 A의 옛 주장 인용
12. **Relations 비대칭** — A의 `relations.uses: [[B]]` 인데 B에 `relations.depends_on: [[A]]` 없음 (선택적, 강제 아님)
13. **Contradiction 미해결** — `> [!warning] 모순` 블록이 30일 이상 unresolved

### 핫 / 로그

14. **Hot.md 오래됨** — `updated:`가 14일 이상 지났는데 `log.md`에 최근 활동 있음
15. **Log.md 비대** — 1000줄 넘으면 `log-archive/YYYY-Qn.md`로 분리 후보
16. **승격 후보** — hot/log에 같은 fact가 N≥2회 등장하는데 entity/concept 페이지 없음

**출력 형식**:

```markdown
# /wiki-lint 결과 — YYYY-MM-DD

## 🔴 즉시 조치 필요
- 끊어진 링크: ...
- Supersession 미전파: ...

## 🟡 검토 권장
- v1→v2 마이그레이션 후보 (n개): ...
- Stale 페이지 (n개): ...

## 🟢 참고
- Orphan 후보: ...
- 승격 후보: ...

## 제안 액션
1. `/wiki-ingest <자료>` — unprocessed n개 처리
2. `/wiki-distill <주제>` — 흩어진 같은 주제 합치기
3. 일괄 마이그레이션: ... (confirm 후 수행)
```

**주의**:

- 린트 자체는 파일 **수정하지 않음**, 보고만
- 사용자 승인 시 `/wiki-ingest`·Edit·일괄 마이그레이션 후속
- `wiki/log.md`에 `## [YYYY-MM-DD] lint | 전체/스코프 — n issues` 기록
- 일괄 마이그레이션 (예: legacy confidence → 수치)은 사용자 승인 후 한 번에 수행 가능
