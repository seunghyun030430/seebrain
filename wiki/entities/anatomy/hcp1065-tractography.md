---
type: entity
aka: [HCP1065, Yeh 2022 tractography atlas, hcp1065_avg_tracts, HCP-YA1065]
updated: 2026-05-10
last_confirmed: 2026-05-10
confidence: 0.92
sources_count: 3
sources:
  - "[[icbm152-brainstorm]]"
  - "[[fsaverage-family]]"
relations:
  uses: ["[[icbm152-brainstorm]]"]
tags: [atlas, tractography, white-matter, dwi, MNI152]
---

# HCP1065 Tractography Atlas (Yeh 2022)

1,065 Human Connectome Project 청년 피험자에서 추출한 streamline을 MNI152 (ICBM 2009a Nonlinear Asymmetric) 공간에 평균낸 **population-averaged 백질 섬유 아틀라스**. SeeBrain의 신경섬유다발 시각화(`public/meshes/tracts.bin`) 원천.

## 핵심 사실

- **좌표계**: ICBM 2009a Nonlinear Asymmetric (= SeeBrain 표준 MNI152) — 피질 GLB와 같은 frame, 축 변환 불필요 ([[002-coordinate-convention]])
- **포맷**: TRK (TrackVis streamlines) + NIFTI volume + DSI-Studio FIB
- **번들 단위**: association/projection/commissural/cerebellum/cranial nerve 카테고리로 50+ 번들 분리 배포
- **라이선스**: CC BY-SA 4.0 + WU-Minn HCP open access
- **첫 도입**: 2022년 (HCP842 → HCP1065 업데이트), Yeh FC. 추가 분리: SLF1/2/3, corticopontine, corticostriatal, thalamic radiation
- **다운로드**: [data-others/atlas releases](https://github.com/data-others/atlas/releases/tag/hcp1065) — `hcp1065_avg_tracts_trk.zip` (561MB)
- **레퍼런스 페이지**: [brain.labsolver.org/hcp_trk_atlas.html](https://brain.labsolver.org/hcp_trk_atlas.html)

## TRK 포맷 메모 (변환 시 주의)

- 1000-byte 헤더, streamline은 **voxel-corner mm space** (`voxel_size × voxel_index`)에 저장 — RAS로 변환하려면 `vox_to_ras / voxel_size` 행렬 적용 필요. SeeBrain converter [`scripts/trk-to-tracts.mjs`](../../scripts/trk-to-tracts.mjs) 가 처리.
- 헤더 `vox_to_ras` 4×4 row-major float32 @ offset 440
- streamline 끝에 per-point scalars / per-streamline properties가 옵션 — HCP1065는 둘 다 0
- 다운샘플 권장: 번들당 30k+ streamline은 모바일에서 무겁다. 1.5k stratified subsample + 32 points/streamline 리샘플로 충분히 형태 보존

## SeeBrain에서의 사용

| 번들 | TRK 파일 | 카테고리 | SeeBrain ID |
|---|---|---|---|
| 피질척수로 (Corticospinal) | CST_L/R | projection | CST |
| 궁상다발 (Arcuate) | AF_L/R | association | AF |
| 하전두후두다발 | IFOF_L/R | association | IFOF |
| 하종다발 | ILF_L/R | association | ILF |
| 구상다발 | UF_L/R | association | UF |
| 상종다발 (SLF1+2+3 통합) | SLF{1,2,3}_L/R | association | SLF |
| 뇌량 | CC | commissural | CC |

번들 ↔ 영역 매핑은 [`src/data/tract-bundles.ts`](../../src/data/tract-bundles.ts) — region 선택 시 관련 번들만 부각, 무관 번들은 dim.

**자산 크기**: 7개 번들 + 다운샘플 후 `tracts.bin` ≈ 3.7MB (8MB brain.glb 가드라인 안에 여유 있음).

**렌더링**: `THREE.LineSegments` per bundle, 각 vertex는 tangent 방향 절대값으로 RGB 컬러 (X=red lateral, Y=green AP, Z=blue SI — 트랙토그래피 표준 directional colormap).

## 번들 미포함

PoC 단계라 다음은 의도적으로 제외:
- cerebellum/CB, ICP, MCP, SCP — 소뇌 회로 표시는 별도 디자인 필요
- cranial nerve/* — 굵기·길이가 기존 fiber 와 어울리지 않음
- 추가 association: MdLF, FAT, EMC, VOF, PAT — 사용자 가치 vs 시각 혼잡 trade-off

추가 가능. converter `BUNDLES` 배열 + tract-bundles.ts 데이터에 추가하면 끝.

## 참고

- 원논문: Yeh, F.-C. (2022). [Population-based tract-to-region connectome of the human brain](https://www.sciencedirect.com/science/article/pii/S1053811922006206). NeuroImage.
- HCP842 → HCP1065: Yeh et al. (2018) [Population-averaged atlas of the macroscale human structural connectome and its network topology](https://pmc.ncbi.nlm.nih.gov/articles/PMC6921501/)
