---
type: folder-readme
---

# syntheses/ — 교차 분석 페이지

여러 source/entity/concept를 가로질러 읽어야만 나오는 **second-order knowledge**의 집이다. 단일 source 요약(→ `sources/`)도 아니고, 엔지니어링 의사결정(→ `decisions/`)도 아닌 것들.

## 언제 여기에 페이지를 만드나

- 여러 개의 entity를 비교·대조한 결과 (예: "fsaverage vs HCP vs Schaefer — parcellation 선택 가이드")
- 한 주제에 대한 여러 source를 종합한 이해 (예: "뇌간 해부학 — FreeSurfer ASEG vs 교과서 vs 임상 소견 종합")
- 쿼리 응답이었으나 재사용 가치가 높아 filed-back된 분석
- "이 개념들은 왜 연결되는가"를 엮는 서술형 페이지

## 언제 여기가 아닌가

- 단일 source에서 뽑은 사실 → `entities/` 또는 `concepts/`
- "우리 프로젝트에서는 X를 고른다"의 근거 → `decisions/`
- 시간순 로그 → `log.md`
- 포맷·알고리즘 같은 재사용 가능한 지식 조각 → `concepts/`

## 프론트매터

```yaml
---
type: synthesis
title: ...
sources: [[entity-name]] [[another-entity]] [[concept-name]]   # 여러 입력
related: [[adjacent-page]]
created: YYYY-MM-DD
updated: YYYY-MM-DD
confidence: high | medium | low
filed_from_query: true                 # 쿼리에서 파생된 경우만
---
```

## 유지보수 원칙

- 구성 source가 바뀌면 synthesis도 갱신. `sources:` frontmatter로 역추적
- **Model collapse 방지**: 업데이트 시 synthesis 페이지만 읽고 재작성하지 말 것. 원본 source를 반드시 재독
- 모순 발견 시 페이지 내 `> [!warning] 모순 감지` 블록으로 양쪽 보존, `log.md`에 기록
