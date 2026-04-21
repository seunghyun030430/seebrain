---
type: synthesis
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.92
sources_count: 8
sources:
  - "[[fsaverage6]]"
  - "[[icbm152-brainstorm]]"
  - "[[desikan-killiany-atlas]]"
  - "[[asset-pipeline]]"
  - "[[001-mesh-source]]"
  - "[[002-coordinate-convention]]"
  - "[[003-vertex-color-packing]]"
  - "[[004-compression-plan]]"
relations:
  uses:
    - "[[asset-pipeline]]"
    - "[[render-architecture]]"
  depends_on:
    - "[[fsaverage6]]"
    - "[[icbm152-brainstorm]]"
tags: [pipeline, current-state]
---

# SeeBrain 해부학 파이프라인 — 현재 상태 Synthesis

이 페이지는 "지금 이 프로젝트의 뇌 모델이 어떻게 생겼고 왜 그런가"를 한눈에 보게 한다. 세부는 링크된 페이지로.

## 한 문단 요약

SeeBrain의 3D 뇌 모델은 **FreeSurfer fsaverage6** 피질 메쉬(양반구 각 40,962 verts, 총 163,840 삼각형)와 **Brainstorm ICBM152_2023b**의 피질하·뇌간·소뇌 테셀레이션(17개 구조, 84,228 verts)을 단일 `public/meshes/brain.glb` (15.78MB)로 합친 것이다. 피질 vertex마다 **Desikan-Killiany** 36영역 색상이 페인팅되어 있고, COLOR_0.a 채널에 정규화된 sulcal depth가 담겨 셰이더에서 이랑(gyri)은 밝게, 고랑(sulci)은 어둡게 표현된다. 좌표계는 MNI152 RAS를 직접 사용하며 (X=우, Y=전방, Z=상방), Three.js 카메라는 `up=[0,0,1]`. 기존 65 regions 데이터의 position·size는 유지하되, 실제 해부학 메쉬로 대체된 15개 ID는 procedural blob을 숨긴다.

## 구조

```
SeeBrain render layers (macro view)
├── BrainCortex       ─── public/meshes/brain.glb  [Cortex_Pial/Cortex_White 노드]
│                         └─ 피질 vertex 색 = DK 영역색 × sulc 셰이드
├── Subcortical       ─── 같은 GLB  [Subcortical 노드, primitive 17개]
│                         └─ primitive마다 extras.regionId로 픽킹 연결
├── BrainRegionMesh × N ── src/data/brain-regions.ts의 65 regions 중
│                           실제 메쉬로 대체되지 않은 영역만 blob 렌더
└── ConnectionLines     ── region간 structural/functional flux 튜브 + streak
```

## 데이터 출처 체인

| 데이터 | 출처 | 경로 | 포맷 |
|---|---|---|---|
| 피질 pial/white 메쉬 | [[external-data-sources#fsaverage6|OSF nilearn 미러]] | `tmp/fsaverage6/*.gii.gz` | GIfTI |
| 피질 sulc/curv 스칼라 | 동상 | 동상 | GIfTI |
| DK 36-영역 라벨 | [[external-data-sources#dk-annotations|CBIG GitHub]] | `tmp/lh.aparc.annot`, `tmp/rh.aparc.annot` | FreeSurfer `.annot` 바이너리 |
| 피질하 17개 메쉬 | [[external-data-sources#brainstorm-icbm152|Brainstorm ICBM152_2023b]] | `tmp/icbm152/tess_aseg.mat` | MATLAB v5 mat |
| SCS↔MNI 변환 | 동상 | `tmp/icbm152/subjectimage_T1.mat` | MATLAB v5 mat |

상세 포맷 이슈: [[gifti-format|GIfTI Format]], [[freesurfer-annot-format|FreeSurfer Annot Format]].

## 빌드 파이프라인 요약

두 단계. 상세는 [[asset-pipeline|Asset Pipeline]].

```
Python │ scripts/extract-subcortical.py
       │    Brainstorm mat → SCS(m) → MNI(mm) 변환
       │    17 구조별 vertex·face slice
       │    → tmp/subcortical.json  (8MB)
       ▼
Node   │ scripts/gifti-to-glb.mjs
       │    fsaverage6 GIfTI 6개 파일 + DK annot 2개 + subcortical.json
       │    → public/meshes/brain.glb   (15.78MB)
       │    → public/meshes/atlas.json  (DK + subcortical 메타)
```

## 렌더 측 핵심 결정

- [[001-mesh-source|D001]] — 왜 procedural 대신 fsaverage6 + Brainstorm을 골랐나
- [[002-coordinate-convention|D002]] — MNI direct + Z-up 카메라 채택 이유
- [[003-vertex-color-packing|D003]] — COLOR_0에 색+sulc 동시 패킹
- [[004-compression-plan|D004]] — Meshopt 압축 계획 (아직 미실행)

## 다음 단계 후보

완료:
- ✅ Meshopt 압축 (2026-04-17) — 15.78MB → 7.49MB (2.1×), [[004-compression-plan|D004]]
- ✅ Cortex DK 픽킹 (2026-04-17) — `_region` attribute + shader 하이라이트 + 한국어 라벨

완료 (추가):
- ✅ InfoPanel ↔ DK 통합 (2026-04-17) — `resolveDkPick`이 real region / synthesized region 반환, `selectRegion`으로 패널 띄움. DK↔real 매핑은 일부 주요 영역만 큐레이션 (precentral, postcentral, pericalcarine 등)
- ✅ 신경전달물질 브라우저 Tier A (2026-04-17) — 34개 catalog + class별 collapsible UI + breathing highlight. 피질은 건드리지 않고 피질하·뇌간 강조 [[neurotransmitter-atlas-research|상세]]
- ✅ PET 수용체 밀도 heatmap Tier B (2026-04-17) — Hansen 2022 CSV 통합, 18 receptor, 피질 Viridis colormap overlay. 데이터 34.6KB, shader uniform 배열 + hemisphere 판정
- ✅ Subcortex heatmap — Tier B 완성 (2026-04-17) — 15개 피질하 mesh에도 동일 Hansen density 적용. per-receptor 독립 normalize. Tier A/B mutex (receptor active 시 transmitter highlight 중지)
- ✅ 역방향 cortex 하이라이트 (2026-04-20) — 검색/시나리오/연결 클릭으로 region 선택 시 cortex 셰이더 하이라이트 동기화. `DK_TO_REAL` 역인덱스
- ✅ Tier C — canonical projection 애니메이션 (2026-04-20) — 10개 pathway, 6 transmitter. TubeGeometry + InstancedMesh 파티클 flow. Tier A와 연동, Tier B mutex
- ✅ 83 region DB + DK 매핑 정비 (2026-04-17) — `brain-regions.ts` 엔트리 수 헤더 정합(83개), Brainstorm 피질하 8쌍 이미 매핑됨 확인. `DK_TO_REAL` 18 → 34 entries로 확장 (30/34 DK 파셀이 authored region으로 resolve). `Subcortical.tsx`의 pallidum/accumbens stale 주석 정리

우선순위 순 남은 작업:
1. **Position quantize 추가 압축** — 현재 7.49MB → ~3MB. `<primitive object={scene}/>` 재구조화로 scene transform 보존 필요
2. **Cortex LOD** — 현재 fsaverage6 일괄. 멀리서는 fsaverage5(10k/반구) 교체로 모바일 대응
3. **Connection 렌더 데이터 업데이트** — 기존 regions 기반 연결선을 DK 영역 기반으로 재구축
4. **ControlPanel search → DK highlight** — 검색으로 region을 선택하면 cortex도 하이라이트되게 (역방향 매핑. `DK_TO_REAL`을 reverse해서 테이블 만들면 됨)
