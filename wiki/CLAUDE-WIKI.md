---
type: schema
---

# SeeBrain Wiki — 스키마 & 운영 규칙

이 디렉토리는 [Andrej Karpathy의 llm-wiki 패턴](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)을 따라 SeeBrain 프로젝트의 해부학 데이터 파이프라인, 참조 지식, 의사결정을 축적하는 공간입니다. 저장소 루트의 [[llm-wiki|llm-wiki.md]]가 원문. LLM 에이전트(현재는 Claude Code)가 유지보수하고, 사람은 읽기/큐레이션 담당.

## 디렉토리 구조

```
wiki/
  CLAUDE-WIKI.md          # 이 파일. 스키마
  index.md                # 모든 페이지 카탈로그
  log.md                  # 시간순 작업 로그
  hot.md                  # 롤링 세션 캐시 (500단어 이내). 세션 시작 시 읽음
  overview.md             # 현재 시스템 상태 synthesis
  entities/               # 구체 객체: 아틀라스·템플릿·데이터셋
  concepts/               # 추상 개념: 포맷·좌표계·알고리즘
  syntheses/              # 교차 분석 — second-order knowledge
  pipeline/               # 우리 파이프라인 구성 문서
  decisions/              # 왜 이 선택을 했나 (ADR 비슷한)
  sources/                # 외부 원천 URL·라이선스
  inbox/                  # 미가공 자료 staging (정식 페이지로 승격 대기)
  overview.md             # 현재 시스템 상태 synthesis
```

## 페이지 컨벤션

- **파일명**: kebab-case, 영문 (`desikan-killiany-atlas.md`). basename은 wiki 전체에서 고유
- **프론트매터 YAML** (필수/권장):
  ```yaml
  ---
  type: entity | concept | synthesis | decision | source | pipeline | schema | hot | folder-readme
  aka: [alias1, alias2]              # 검색용 별칭
  updated: YYYY-MM-DD
  tags: [optional, tags]
  confidence: high | medium | low     # 권장 — synthesis/inferred 페이지에선 필수
  sources: [[entity1]] [[entity2]]    # 권장 — 이 페이지가 의존하는 source/entity
  filed_from_query: true              # 쿼리에서 파생된 경우만
  ---
  ```
- **제목**: 1개의 `# H1`, 한국어 우선 + 영문 보조 (예: `# Desikan-Killiany Atlas (DK 아틀라스)`)
- **길이**: 30~200줄. 길어지면 쪼개기
- **링크 — 두 형식 모두 허용**:
  - **내부 wiki 링크는 Obsidian `[[wikilink]]` 형식**이 기본. basename으로 지칭: `[[coordinate-systems]]` 또는 alias 붙여 `[[coordinate-systems|좌표계]]`. Obsidian graph view가 이걸 읽음
  - 외부 URL은 전통 markdown `[text](https://...)`
  - 변환 자동화: `scripts/wikify-links.mjs` 제공
- **Provenance 표시**:
  - LLM 추론으로 채운 내용은 `> [!note] inferred` 블록
  - 원문에서 확실히 가져온 사실은 그대로 서술
  - 모순 감지 시 `> [!warning] 모순 감지 — 양쪽 보존` 블록 + `log.md` 기록
- **코드**: 실제 파일 참조는 `path:line` 형식으로 — `scripts/gifti-to-glb.mjs:58`
- **인용**: 외부 출처는 `sources/`에 등록하고 본문에서 링크

## 페이지 섹션 관례

엔티티/개념 페이지는 대체로:

1. 한 문단 요약
2. **핵심 사실** (bullet)
3. **세부 내용** (여러 subsection)
4. **우리 프로젝트에서의 쓰임**
5. **참고 링크** (내부 + 외부)

## 워크플로 (LLM 에이전트용)

세 가지 주요 동작은 `.claude/commands/`에 슬래시 커맨드로 정의되어 있음:

- **`/wiki-ingest [자료]`** — 새 자료를 흡수. inbox/ → 정식 페이지 승격. 관련 페이지 교차 갱신. `log.md`에 기록
- **`/wiki-query [질문]`** — 카탈로그 우선 조회 → 종합 응답 → 재사용 가치 있으면 `syntheses/`에 filed-back
- **`/wiki-lint`** — 건강 검진: 끊어진 링크, 모순, stale, orphan, index 불일치, inbox 적체

각 커맨드 파일이 세부 절차·주의사항 보유. 사용자가 직접 `/wiki-*` 호출하거나, Claude가 맥락에 따라 자발적으로 트리거.

## 버전 / 커밋

- wiki도 코드와 같은 git repo에서 관리. 커밋 메시지는 `wiki: <페이지> <동사>` 형식 권장
- 대규모 재편성은 `log.md`에 이벤트로 기록

## Hot.md 활용

세션 시작 시 LLM이 `wiki/hot.md`를 silently 읽어 최근 focus·미완 작업·재발 방지 주의사항을 컨텍스트에 복원. 500단어 이내 유지. 오래된 항목은 `log.md`로 이동.
