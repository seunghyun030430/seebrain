# SeeBrain Wiki — Index

> 최종 갱신: 2026-04-20. 스키마는 [[CLAUDE-WIKI|CLAUDE-WIKI.md]] 참고. Obsidian으로 `wiki/` 폴더 열면 Graph View 바로 동작.

## Overview

- [[overview|overview.md]] — 현재 해부학 파이프라인 상태 synthesis
- [[hot|hot.md]] — 롤링 세션 캐시 (세션 시작 시 먼저 읽기)
- [[log|log.md]] — 시간순 작업 로그

## Entities (실제 객체)

`entities/`는 세 서브폴더로 분류한다. 각 폴더 README가 포함 범위·승격 규칙을 정의한다.

### [[entities/anatomy/README|anatomy]] — 뇌 구조·template·parcellation

| 페이지 | 한줄 요약 |
|---|---|
| [[fsaverage6]] | FreeSurfer 표준 피질 템플릿. 40,962 verts/반구. 우리 cortex mesh 출처 |
| [[desikan-killiany-atlas|Desikan-Killiany Atlas]] | 피질 36영역 파셀레이션. `.annot`으로 vertex별 라벨 제공 |
| [[icbm152-brainstorm|ICBM152 / Brainstorm ASEG]] | Brainstorm이 배포하는 MNI ICBM152_2023b 템플릿 + 피질하 테셀레이션 |
| [[fsaverage-family|fsaverage Family]] | fsaverage3~7, 해상도별 용도 비교 |
| [[hcp1065-tractography|HCP1065 Tractography Atlas]] | 1,065 HCP 청년 평균 백질 streamline (Yeh 2022). MNI152 정렬, SeeBrain의 신경섬유다발 시각화 원천 |

### [[entities/neuroscience/README|neuroscience]] — 분자·세포·시스템 생리

분자 분포 지도 / PET 데이터셋:

| 페이지 | 한줄 요약 |
|---|---|
| [[hansen-2022-pet-atlas|Hansen 2022 PET Atlas]] | 9개 신경전달물질계 × 19 receptor/transporter, N≈1200 통합 |
| [[sv2a-atlas-tuncel-2024|SV2A Atlas (Tuncel 2024)]] | 시냅스 밀도, HRRT 1.22mm voxel, cerebellum 포함 + pmol/mL 절대 정량 |
| [[neuromaps-toolbox|neuromaps]] | 뇌 영상 지도 통합 허브. 25+ 맵, 좌표계 변환 자동화 |
| [[julich-brain-atlas|Jülich Brain Atlas]] | Cytoarchitecture + autoradiography. PET과 별 modality, EBRAINS |
| [[openneuropet|OpenNeuroPET]] | BIDS-PET 표준·raw PET 데이터 호스팅 |

신경전달물질/neuromodulator 개별 entity 40여 개는 [[neurotransmitter-canon-40]]에서, 수용체 패밀리는 [[receptor-family-canon]], 뉴런 타입은 [[neuron-type-canon]]에서 허브처럼 묶어 관리한다.

### [[entities/pathology/README|pathology]] — 질환·약리·병적 상태

현재 비어 있음. 뇌 질환·약물·병리 바이오마커 entity 축적 대기. 관련 synthesis로 [[adhd-pharmacology|ADHD Pharmacology]] 등 존재.

## Concepts (포맷·좌표계·알고리즘)

| 페이지 | 한줄 요약 |
|---|---|
| [[coordinate-systems|Coordinate Systems]] | MNI RAS vs Brainstorm SCS vs Three.js default. 축 변환 정리 |
| [[gifti-format|GIfTI Format]] | FreeSurfer 메쉬 교환용 XML+base64. "GZipBase64Binary" 함정 |
| [[freesurfer-annot-format|FreeSurfer Annot Format]] | `.annot` 바이너리 포맷, CTAB 버전 2 레이아웃 |
| [[mesh-compression-options|Mesh Compression Options]] | Draco vs Meshopt, 양자화 옵션, 디코더 크기 비교 |
| [[brain-shading-techniques|Brain Shading Techniques]] | Curvature-coded shading. Gyri 밝게 / Sulci 어둡게 |
| [[neurochemical-entity-schema|Neurochemical Entity Schema]] | transmitter·receptor·neuron 문서와 코드 데이터를 맞추는 공용 스키마 |
| [[pet-measurement-physics|PET Measurement Physics]] | coincidence detection·attenuation·TOF·BPND·reference region — Hansen overlay 이해 기반 |

## Pipeline (우리 빌드 파이프라인)

| 페이지 | 한줄 요약 |
|---|---|
| [[asset-pipeline|Asset Pipeline]] | GIfTI/annot/Brainstorm mat → 단일 `brain.glb` + `atlas.json` |
| [[render-architecture|Render Architecture]] | React Three Fiber 씬 구성. Cortex·Subcortical 분리 |

## Decisions (의사결정 기록)

| 페이지 | 한줄 요약 |
|---|---|
| [[001-mesh-source|D001 · Mesh Source]] | Procedural → fsaverage6 + Brainstorm ASEG 채택 이유 |
| [[002-coordinate-convention|D002 · Coordinate Convention]] | MNI direct 채택, `camera.up=[0,0,1]` 이유 |
| [[003-vertex-color-packing|D003 · Vertex Color Packing]] | COLOR_0.rgb=DK color, .a=sulc depth. 샤더에서 shade 곱하기 |
| [[004-compression-plan|D004 · Compression Plan]] | Meshopt 채택 계획 (아직 미실행) |
| [[005-molecule-viewer-3dmol|D005 · Molecule Viewer]] | 3Dmol.js 채택 — 소분자 SDF + 펩타이드 PDB fallback |

## Syntheses (교차 분석)

교차 source로 만든 second-order knowledge.

| 페이지 | 한줄 요약 |
|---|---|
| [[doc-system-overhaul-2026-04|Doc System Overhaul (2026-04)]] | AGENTS·ROADMAP·handbook·wiki v2 schema 전면 개편 distill — 6 lessons |
| [[pet-landscape-2024-2026|PET Landscape 2024-2026]] | Hansen 이후 SV2A atlas·neuromaps·NeuroEXPLORER·tau PET·AI 재구성 — actionable 자산 |
| [[similar-projects-landscape|Similar Projects Landscape]] | SeeBrain과 비슷한 atlas/교육/시각화 서비스 비교와 포지셔닝 |
| [[platform-capability-matrix|Platform Capability Matrix]] | 참조 플랫폼별 parcellation·connectivity·layer·재사용성 비교표 |
| [[neurotransmitter-atlas-research|Neurotransmitter Atlas Research]] | 학술 카탈로그 + 데이터 소스(Hansen 2022 PET) + Tier A/B/C 구현 계획 |
| [[neurotransmitter-canon-40|주요 신경전달물질 40]] | SeeBrain용 canonical 40개 transmitter/modulator와 atlas 적용 등급 정리 |
| [[receptor-family-canon|주요 수용체 패밀리]] | 반복적으로 쓰는 receptor family를 family 단위 entity와 함께 정리 |
| [[neuron-type-canon|주요 뉴런 타입]] | SeeBrain 설명에 자주 등장하는 neuron type / peptide neuron 허브 |
| [[adhd-pharmacology|ADHD Pharmacology]] | ADHD 약물(stimulant·atomoxetine·guanfacine)의 transporter/수용체 타깃과 PFC-striatum catecholamine 회로 |
| [[molecule-relation-ui-stack|분자 뷰어 + 관계도 UI 스택]] | 3Dmol.js·react-force-graph-2d·React Router·Zustand persist·PubChem/RCSB 기법 정리 |

생성 규칙은 [[README]] (`wiki/syntheses/README.md`).

## Sources (외부 원천)

| 페이지 | 한줄 요약 |
|---|---|
| [[external-data-sources|External Data Sources]] | fsaverage6·DK·ICBM152 다운로드 URL과 라이선스 |
| [[reference-platforms|Reference Platforms]] | SeeBrain과 비교할 외부 atlas 플랫폼·교육 서비스·시각화 도구 카탈로그 |

## Inbox (미가공 자료 staging)

정식 페이지로 승격되기 전 자료가 모이는 곳. 현재 비어있음. 규칙은 [[README]] (`wiki/inbox/README.md`). `/wiki-ingest`로 처리.

## Workflow

스키마 v2 적용 (2026-04-20). 신규 페이지는 v2 frontmatter (`last_confirmed`, 수치 confidence, `sources_count`, typed `relations`). 기존 페이지는 `/wiki-lint`가 마이그레이션 후보로 점진 식별. 상세는 [[CLAUDE-WIKI]].

- [`.claude/commands/wiki-ingest.md`](../.claude/commands/wiki-ingest.md) — 새 자료 흡수 (v2 schema 작성)
- [`.claude/commands/wiki-query.md`](../.claude/commands/wiki-query.md) — 질문 응답 + filed-back
- [`.claude/commands/wiki-lint.md`](../.claude/commands/wiki-lint.md) — 건강 검진 + 마이그레이션 후보
- [`.claude/commands/wiki-distill.md`](../.claude/commands/wiki-distill.md) — Crystallization (작업 흐름 → synthesis)
