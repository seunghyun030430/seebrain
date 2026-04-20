---
type: entity
aka: [Julich-Brain, Jülich, EBRAINS atlas, cytoarchitectonic atlas, receptor autoradiography]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.85
sources_count: 3
sources:
  - "[[pet-landscape-2024-2026]]"
  - "[[neurotransmitter-atlas-research]]"
  - "[[reference-platforms]]"
relations:
  uses: []
  contradicts: []
tags: [dataset, atlas, autoradiography, cytoarchitecture, ebrains, julich]
---

# Jülich Brain Atlas — 세포구축학 + 수용체 autoradiography

독일 Jülich Research Centre의 **probabilistic cytoarchitectonic atlas**. [Zilles & Amunts](https://pubmed.ncbi.nlm.nih.gov/37316653/) 그룹이 수십 년간 사후 뇌 slice를 염색해 세포 밀도로 영역 경계를 그린 것. [[hansen-2022-pet-atlas|Hansen 2022]]가 PET in vivo 방식이라면 Jülich는 **in vitro autoradiography** — 같은 "receptor density"라는 말을 써도 modality가 근본적으로 다르다.

## 핵심 사실

- **홈**: [julich-brain-atlas.de](https://julich-brain-atlas.de/)
- **인프라**: [EBRAINS](https://ebrains.eu/) (EU Human Brain Project 후속)
- **최신 릴리스**: **Release 3.1 (2026-02)** — [news](https://ebrains.eu/news-and-events/2024/new-release-of-the-julich-brain-atlas-adds-52-new-maps) — **52개 신규 map** 추가
- **영역 수**: 300+ cytoarchitectonic areas (확률맵, 각 영역이 MNI152에 probability volume으로 존재)
- **커버**: 피질 · subcortex · **cerebellar nuclei 일부**
- **뷰어**: [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer) (Apache-2.0) — 웹 기반 다중 스케일 탐색
- **Python API**: [siibra-python](https://github.com/FZJ-INM1-BDA/siibra-python)
- **라이선스**: **CC BY-NC-SA 4.0**

## PET와의 근본 차이 — modality mismatch

| 축 | Hansen PET | Jülich autoradiography |
|---|---|---|
| 측정 | in vivo radiotracer binding | **post-mortem in vitro** tritium ligand |
| 단위 | BPND 또는 z-score | **fmol/mg protein** (절대값) |
| 공간 정밀도 | ~6mm effective | **<100 μm** (slice 수준) |
| Subject N | 수십-수백/tracer | slice 단위, 소수 brain |
| 영역 경계 | DK/Cammoun parcellation | **직접 cytoarchitecture로 정의** |
| Cerebellum | 비어있음 (reference region) | **일부 포함** (dentate·vermis 세부 영역) |

### 시사점
같은 viridis 색맵으로 Hansen BPND z-score와 Jülich fmol/mg를 겹치면 **단위가 달라 거짓 비교**. 수치 축척도 서로 변환 불가 (autoradiography absolute vs PET relative).

## Receptor fingerprint (polar plot) 관례

Jülich의 대표 시각화 방법은 **영역당 15+ receptor density를 폴라 차트**로 그리는 "receptor fingerprint". [[similar-projects-landscape#siibra|siibra-explorer]]의 시그니처 UI. SeeBrain이 차용할 만한 요약 표현이지만 PET 데이터로는 해상도 부족.

## 커버 receptor (autoradiography panel)

주요 ligand: AMPA, kainate, NMDA (glutamate ionotropic); GABA-A(muscimol), GABA-A/benzodiazepine, GABA-B; 5-HT1a, 5-HT2; M1·M2·M3 muscarinic; α1/α2 adrenergic; D1; kainate; nAChR. Hansen PET panel과 약 **7-8개 겹치지만 측정법 다름** — 예: Jülich GABA-A(muscimol) vs Hansen GABA-A(flumazenil PET).

## 한계 — SeeBrain 맥락

- **별도 modality 트랙**: PET과 합치려면 별도 라벨링 + 사용자 교육 필수. "같은 receptor라도 in vitro는 다른 숫자" 명시
- **시료 한계**: post-mortem 소수 brain 기반. 개인간 변이 추정 어려움
- **Parcellation 충돌**: Jülich 영역은 DK와 1:1 매핑 안 됨 (세포구축학 경계 ≠ 해부학적 gyrus 경계)
- **CC BY-NC-SA**: Hansen·SV2A와 같은 비상업 라이선스 — 일관성은 있으나 상업 배포 제약 동일
- **Cerebellum coverage는 부분적**: dentate/interposed/fastigial 핵과 vermis 세부는 포함, 소뇌 피질 전체 cytoarchitecture는 아직 미포함

## SeeBrain에서의 쓰임

### 현재
미사용. [[reference-platforms|reference platforms 카탈로그]]에 "EBRAINS / siibra explorer"로 등재만 되어 있음.

### 가능한 활용
1. **Subcortex receptor supplement** — Hansen subcortex가 전체 구조 평균 1 숫자인 반면, Jülich는 시상 하부핵 세부 보유. fmol/mg → relative rank로 변환하면 보조 overlay 가능
2. **Receptor fingerprint UI** — 영역 선택 시 polar plot 표시 (데이터는 Hansen으로, 시각 디자인은 Jülich 차용)
3. **Cerebellar nuclei 메쉬 출처** — Jülich 확률맵을 threshold해 새 mesh segment 추출 ([[sv2a-atlas-tuncel-2024]]와 보완 관계)

### 미통합 이유
- Modality 혼동 위험이 ingest 가치보다 큼
- siibra API가 무거움 (Angular + Neuroglancer 스택)
- PET 데이터만으로도 교육용 충분

## 참고

- 홈: [julich-brain-atlas.de](https://julich-brain-atlas.de/) / [EBRAINS](https://ebrains.eu/)
- Release 3.1 공지: [ebrains.eu news 2024](https://ebrains.eu/news-and-events/2024/new-release-of-the-julich-brain-atlas-adds-52-new-maps)
- 뷰어: [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer) · [siibra-python](https://github.com/FZJ-INM1-BDA/siibra-python)
- 배경 논문: [Amunts K et al. 2020 *Science*](https://www.science.org/doi/10.1126/science.abb4588) (BigBrain-anchored Julich-Brain)
- 내부: [[hansen-2022-pet-atlas]] · [[pet-landscape-2024-2026]] · [[reference-platforms]]
- 관련 데이터셋: [[neuromaps-toolbox]] (별 트랙, PET) · [[sv2a-atlas-tuncel-2024]] (in vivo 시냅스)
