---
type: entity
aka: [DK atlas, Desikan-Killiany, aparc]
updated: 2026-04-17
tags: [atlas, parcellation, cortex]
---

# Desikan-Killiany Atlas (DK 아틀라스)

FreeSurfer의 기본 피질 파셀레이션. 한 반구당 36개 해부학 영역으로 나눈다. Desikan 외 (2006) 논문 기반. **SeeBrain 피질 영역 색상의 기준**.

## 핵심 사실

- **영역 수**: 반구당 36개 (좌/우 각각). 양반구 합 72개지만 "같은 이름"은 미러 페어
- **대응 표면**: fsaverage / fsaverage5/6/7 모두 호환. 같은 vertex 순서
- **파일**: `lh.aparc.annot`, `rh.aparc.annot` — 각 반구별 [[freesurfer-annot-format|FreeSurfer `.annot` 포맷]]
- **표준 색상**: 각 영역이 고정 RGB를 가짐 (neuroimaging 툴들이 공통으로 쓰는 색). `ctab_desikan_killiany.txt` 색 테이블
- **라이선스**: FreeSurfer와 동일
- **변종**: DKT (`aparc.DKTatlas40.annot`)는 DK 기반으로 일부 경계 재정의한 것. 현재 미사용

## 36개 영역 목록 (색상은 [공식 LUT](https://surfer.nmr.mgh.harvard.edu/fswiki/CorticalParcellation))

| # | 이름 | 한국어 | RGB | vertices* |
|---|---|---|---|---|
| 0 | unknown | — (medial wall 등) | (25,5,25) | ~3379 |
| 1 | bankssts | 측두상구 둑 | (25,100,40) | 491 |
| 2 | caudalanteriorcingulate | 미측 전대상 | (125,100,160) | 278 |
| 3 | caudalmiddlefrontal | 미측 중전두 | (100,25,0) | 929 |
| 4 | corpuscallosum | 뇌량 (피질 아님, 표면상 라벨) | (120,70,50) | 800 |
| 5 | cuneus | 설상엽 | (220,20,100) | 410 |
| 6 | entorhinal | 내후각피질 | (220,20,10) | 190 |
| 7 | fusiform | 방추형 | (180,220,140) | 1214 |
| 8 | inferiorparietal | 하두정 | (220,60,220) | 1949 |
| 9 | inferiortemporal | 하측두 | (180,40,120) | 1095 |
| 10 | isthmuscingulate | 협대상 | (140,20,140) | 489 |
| 11 | lateraloccipital | 외측후두 | (20,30,140) | 1574 |
| 12 | lateralorbitofrontal | 외측안와전두 | (35,75,50) | 996 |
| 13 | lingual | 설상 | (225,140,140) | 1038 |
| 14 | medialorbitofrontal | 내측안와전두 | (200,35,75) | 587 |
| 15 | middletemporal | 중측두 | (160,100,50) | 1166 |
| 16 | parahippocampal | 해마곁 | (20,220,60) | 415 |
| 17 | paracentral | 중심곁 | (60,220,60) | 821 |
| 18 | parsopercularis | 덮개부 | (220,180,140) | 722 |
| 19 | parsorbitalis | 안와부 | (20,100,50) | 238 |
| 20 | parstriangularis | 삼각부 | (220,60,20) | 484 |
| 21 | pericalcarine | 조거주위 | (120,100,60) | 469 |
| 22 | postcentral | 중심뒤 (체성감각) | (220,20,20) | 2358 |
| 23 | posteriorcingulate | 후대상 | (220,180,220) | 713 |
| 24 | precentral | 중심앞 (운동) | (60,20,220) | 2703 |
| 25 | precuneus | 설상전부 | (160,140,180) | 1818 |
| 26 | rostralanteriorcingulate | 주둥이쪽 전대상 | (80,20,140) | 299 |
| 27 | rostralmiddlefrontal | 주둥이쪽 중전두 | (75,50,125) | 1894 |
| 28 | superiorfrontal | 상전두 | (20,220,160) | 3038 |
| 29 | superiorparietal | 상두정 | (20,180,140) | 2615 |
| 30 | superiortemporal | 상측두 | (140,220,220) | 1808 |
| 31 | supramarginal | 모서리위 | (80,160,20) | 2178 |
| 32 | frontalpole | 전두극 | (100,0,100) | 69 |
| 33 | temporalpole | 측두극 | (70,70,70) | 166 |
| 34 | transversetemporal | 가로측두 (Heschl) | (150,150,200) | 267 |
| 35 | insula | 섬엽 | (255,192,32) | 1302 |

*vertex 수는 fsaverage6 좌반구 기준. 우반구도 비슷.

## 구조 특이점

- **unknown / corpuscallosum**: 피질이 아니지만 표면 vertex에 라벨로 존재 (뇌량은 표면을 따라 이어짐, medial wall은 2D 펼침에서 hole이 되는 부분). 시각화에서는 그대로 색칠하거나 투명 처리
- **bankssts**: `Banks of the superior temporal sulcus`. 작아서 간과되기 쉬움
- **frontalpole / temporalpole**: 매우 작은 영역 (각 수백 vertex)

## 우리 프로젝트에서의 쓰임

- 파일 출처: [[external-data-sources#dk-annotations|CBIG GitHub]] — FreeSurfer 5.3 fsaverage6용 annot
- 파싱: `scripts/parse-annot.mjs` — 상세 [[freesurfer-annot-format|FreeSurfer Annot Format]]
- GLB 병합: `scripts/gifti-to-glb.mjs`가 vertex별 RGB 라벨을 읽어 `COLOR_0.rgb`에 기록
- 렌더: [[render-architecture#braincortex|BrainCortex]] 커스텀 셰이더가 DK 색상을 base로 두고 sulc depth로 셰이드 곱함 → [[003-vertex-color-packing|D003]]

## 참고

- 논문: Desikan RS et al. (2006). An automated labeling system for subdividing the human cerebral cortex... *NeuroImage* 31(3): 968–980
- FreeSurfer 공식: [CorticalParcellation](https://surfer.nmr.mgh.harvard.edu/fswiki/CorticalParcellation)
- 내부 관련: [[fsaverage6]], [[freesurfer-annot-format|FreeSurfer Annot Format]]
