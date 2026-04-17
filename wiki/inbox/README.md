---
type: folder-readme
---

# inbox/ — 원자료 staging

정식 wiki 구조에 편입되기 전 임시 보관소. Web Clipper로 긁어온 아티클, PDF 덤프, 대화 스크린샷, Slack 스레드 복붙 — "나중에 정리하면 wiki에 반영할 만한 것들".

## 원칙

- **append-only** — 들어온 것은 지우지 말고 처리 후 "promoted" 마킹만
- **정식 디렉토리가 아님** — index.md에는 등재되지 않음. Obsidian graph에도 isolated 섬으로 남아도 OK
- **언제 비우나**: LLM 에이전트가 주기적으로 inbox 훑어서 entities/concepts/syntheses로 승격. 승격 완료된 원본은 `inbox/archive/YYYY-MM/` 하위로 이동

## 파일 컨벤션

```
inbox/
├── README.md                      # 이 파일
├── 2026-04-17-some-article.md     # YYYY-MM-DD-slug 형식
├── 2026-04-17-paper-xyz.pdf       # 바이너리 그대로 저장 가능
└── archive/
    └── 2026-04/
        └── 2026-04-10-handled.md  # 승격 후 이동
```

## 프론트매터 (텍스트 파일의 경우)

```yaml
---
type: inbox
title: 원본 제목
source_url: https://...
captured: YYYY-MM-DD
status: unprocessed | processing | promoted
promoted_to: [[wiki-page-name]]    # promoted 상태일 때만
---
```

## 처리 워크플로 (LLM용)

1. `inbox/` 에서 `status: unprocessed` 파일 찾기
2. 해당 원자료 읽고 사용자와 핵심 내용 논의
3. 관련 기존 wiki 페이지 갱신 또는 새 페이지 생성
4. 원본 frontmatter `status: promoted`, `promoted_to: [[target]]` 기록
5. `inbox/archive/YYYY-MM/`으로 이동
6. `log.md`에 ingest 이벤트 append
