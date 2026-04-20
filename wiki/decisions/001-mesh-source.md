---
type: decision
id: D001
status: accepted
date: 2026-04-17
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 2
sources:
  - "[[fsaverage6]]"
  - "[[icbm152-brainstorm]]"
relations:
  uses:
    - "[[fsaverage6]]"
    - "[[icbm152-brainstorm]]"
tags: [mesh, atlas, decision]
---

# D001 · Mesh Source — Procedural 껍질 → 실제 해부학 데이터

## 상황

초기 SeeBrain은 `brain-geometry.ts`의 FBM 노이즈 기반 procedural mesh로 뇌 껍질을 생성. 65개 region은 MNI152 좌표에 구(sphere) 마커로 배치. 사용자 피드백: "토이프로젝트 느낌. 전문 툴처럼 제대로 해라."

## 결정

피질 메쉬는 **FreeSurfer fsaverage6**, 피질하·뇌간·소뇌는 **Brainstorm ICBM152_2023b ASEG**로 전면 교체. 두 소스 모두 웹에서 라이선스상 사용 가능하며 좌표계가 MNI152 정렬되어 우리 region 좌표와 정렬됨.

## 대안들과 검토

| 대안 | 장점 | 단점 | 결론 |
|---|---|---|---|
| Procedural 개선 (더 정교한 FBM, 실제 이랑 모사) | 의존성 없음, 용량 0 | 해부학적 부정확. 지역 위치 임의적 | 기각 — 사용자 요구사항과 충돌 |
| FreeSurfer fsaverage5 | 경량 (10k verts/반구), 모바일 OK | DK 영역 경계 jagged | 기각 — 데스크톱 기본 해상도로 불충분 |
| **FreeSurfer fsaverage6** | 40k verts/반구, 웹 60fps, DK 호환 | 용량 ~10MB (압축 전) | **채택** |
| FreeSurfer fsaverage (7) | 최고 해상도 (163k) | 웹/모바일에서 40MB+, 과함 | 기각 — LOD 상위 단계로 옵션 보류 |
| HCP multimodal parcellation | 180 영역 × 2반구, 최신 | 메쉬 따로 관리 필요, 라이선스 복잡 | 보류 — 후속 고려 |
| Niivue mz3 포맷 직접 사용 | 커스텀 decoder 내장 | 생태계 locked, gltf 유연성 손실 | 기각 — 범용 glTF/GLB 채택 |

피질하 대안:
| 대안 | 장점 | 단점 | 결론 |
|---|---|---|---|
| FreeSurfer `aseg.mgz` 볼륨 → marching cubes | 풀 파이프라인 | 복잡, 브라우저 친화 도구 부족 | 기각 |
| Harvard-Oxford subcortical NIfTI | FSL 표준 | 볼륨, 메쉬로 추가 변환 필요 | 기각 |
| **Brainstorm ICBM152_2023b `tess_aseg.mat`** | 이미 tessellated, 17 구조 라벨링 | MATLAB 포맷, SCS→MNI 변환 필요 | **채택** |

## 결과

- 시각 품질: 신경영상학 전문 툴(FreeView, PySurfer, Niivue) 수준의 해부학적 그럴듯함
- 용량: 15.78 MB (피질 10 + 피질하 5.8). [[004-compression-plan|D004]]에서 압축 예정
- 파이프라인: `tmp/` 원천 → Python/Node 두 스크립트 → `public/meshes/brain.glb` + `atlas.json`

## 영향 받은 코드

- 추가: `src/components/canvas/BrainCortex.tsx`, `src/components/canvas/Subcortical.tsx`
- 수정: `src/components/canvas/BrainScene.tsx` (BrainCortex procedural 제거)
- 수정: `src/components/canvas/BrainRegionMesh.tsx` (suppress 로직 추가)
- 추가: `scripts/gifti-to-glb.mjs`, `scripts/parse-annot.mjs`, `scripts/extract-subcortical.py`
- deprecated: `src/utils/brain-geometry.ts:createRealisticBrainGeometry` (아직 삭제 안 함 — MesoView가 `createRegionPatch`는 씀)

## 참고

- [[fsaverage6]]
- [[icbm152-brainstorm|ICBM152 Brainstorm]]
- [[external-data-sources|외부 소스]]
