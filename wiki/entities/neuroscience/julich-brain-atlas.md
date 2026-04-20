---
type: entity
aka: [Julich-Brain, Jülich, EBRAINS atlas, cytoarchitectonic atlas, receptor autoradiography]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.85
sources_count: 3
sources: []
relations:
  uses: []
  contradicts: []
tags: [dataset, atlas, autoradiography, cytoarchitecture, ebrains, julich]
---

# Jülich Brain Atlas — 세포구축학·수용체 autoradiography 아틀라스

독일 Jülich 연구센터(Forschungszentrum Jülich)의 Katrin Amunts와 Karl Zilles(2020년 작고) 그룹이 수십 년에 걸쳐 축적해 온 **확률적 세포구축학 atlas**. 사후 뇌 조직을 얇게 자르고 염색해 세포 밀도와 배열(cytoarchitecture) 기준으로 피질·피질하 영역 경계를 그리고, 같은 brain에서 추출한 조직에 방사성 ligand를 결합시켜 **in vitro autoradiography**로 수용체 밀도를 측정한다. PET처럼 살아있는 뇌에서 얻는 측정이 아니라 **post-mortem 고해상도 참조 자료**라는 점이 본질적 차이이며, 현재는 유럽 Human Brain Project 후속인 [EBRAINS 인프라](https://ebrains.eu/) 위에서 배포·탐색된다.

## 역사와 배경

- **1920-1960년대** — Brodmann, von Economo, Sarkissov 등이 피질 세포구축을 손으로 그림
- **1990년대** — Zilles 그룹이 관찰자 편향을 제거하기 위해 GLI(Gray Level Index) 정량화 도입, 컴퓨터가 layer 경계를 탐지
- **2000년대** — 10개 사후 뇌를 얇게(20 μm) 잘라 MRI 기준 좌표계로 정렬, 확률 맵 생성 방법 확립
- **2013-2020** — BigBrain (한 뇌의 7404 slice, 20 μm isotropic 재구성) 발표, Jülich-Brain을 3D 다면적 뇌 모델의 일부로 통합
- **2020 이후** — EBRAINS 플랫폼 출범과 함께 웹 기반 siibra-explorer·siibra-python API 제공
- **2026-02** — Release 3.1로 52개 신규 확률 맵 추가 (피질 및 피질하)

## 데이터 종류

Jülich Brain Atlas라는 이름 아래 세 계열의 데이터가 함께 배포된다:

### 1. 확률적 세포구축 지도 (probabilistic cytoarchitectonic maps)

10개 post-mortem brain을 관찰자 독립적으로 라벨링 후 MNI152 공간에 정렬해 만든 **영역별 확률 volume**. "이 voxel이 영역 X에 속할 확률 p"로 정의되며, 일반 atlas처럼 단일 라벨이 아닌 중첩 확률로 표현된다. 현재 300+ 영역이 공개되어 있다.

### 2. 수용체 autoradiography 지도

사후 뇌 조직의 얇은 절편에 [³H]로 표지된 ligand를 결합시켜 현미경 해상도로 결합 밀도를 측정한 데이터. 주요 ligand 패널:

- **Glutamate ionotropic** — AMPA ([³H]AMPA), kainate ([³H]kainate), NMDA ([³H]MK-801)
- **GABA** — GABA-A agonist ([³H]muscimol), benzodiazepine site ([³H]flumazenil in vitro), GABA-B ([³H]CGP54626)
- **Monoamines** — 5-HT1A ([³H]8-OH-DPAT), 5-HT2 ([³H]ketanserin), D1 ([³H]SCH23390), α1/α2 adrenergic
- **Acetylcholine** — M1·M2·M3 muscarinic, nicotinic
- **Peptide** — opioid 등 일부

단위는 **fmol/mg protein (절대값)**. PET BPND처럼 비율이 아니라 물리적 결합 수이다.

### 3. BigBrain 세포밀도·층 정보

한 뇌 전체를 20 μm isotropic으로 스캔한 BigBrain에서 layer별 두께·세포 밀도·microstructure를 추출한 2D/3D 지도. Jülich Brain의 확률 맵과 같은 좌표계로 정렬되어 있다.

## PET와의 근본적 차이

| 축 | Hansen PET · SV2A PET | Jülich autoradiography |
|---|---|---|
| 측정 환경 | in vivo 살아있는 뇌 | post-mortem 절편 |
| 단위 | BPND 또는 z-score (PET), pmol/mL (SV2A 절대) | **fmol/mg protein** (절대) |
| 공간 정밀도 | 약 6 mm effective | <100 μm (slice 단위) |
| Subject N | 수십-수백/tracer | 보통 8-15 brains |
| 영역 경계 | 외부 parcellation (DK 등)에 투영 | **cytoarchitecture로 직접 정의** |
| Ligand 선택 | 뇌-혈관 장벽 통과 가능 분자만 | 시험관 조건이라 제약 적음 |
| 시간 해상도 | 동적 PET 가능 | 사후 고정 시점 |

같은 "GABA-A 밀도"라도 in vivo PET [¹¹C]flumazenil(뇌투과형)과 in vitro autoradiography [³H]muscimol(agonist site) 또는 [³H]flumazenil은 다른 조건에서 다른 site를 잰 숫자이므로, 수치 축척과 단위 모두 직접 비교되지 않는다.

## 세포구축학적 parcellation의 성격

Desikan-Killiany(gyrus·sulcus 기반) 같은 거시해부 atlas는 뇌 표면의 봉우리·골 경계를 따르지만, Jülich의 경계는 **현미경 관찰 하에서 각 cortical layer의 세포 크기·밀도·수직 정렬이 변하는 지점**으로 정의된다. 따라서 거시 gyrus 하나 안에 여러 Jülich 영역이 있을 수 있고, 한 Jülich 영역이 sulcus를 건너 두 gyrus에 걸칠 수도 있다. 두 체계의 1:1 매핑은 불가능하다.

## Receptor fingerprint — 영역별 폴라 차트

Jülich 그룹의 시그니처 시각화. 한 cytoarchitectonic 영역에 대해 15+ 수용체의 fmol/mg 값을 정규화해 **폴라 차트로 그린 "receptor fingerprint"**. 영역 간 fingerprint 패턴의 유사성이 기능적 네트워크 경계와 상관한다는 일련의 논문(Palomero-Gallagher, Zilles, Amunts 등)이 이 표현의 해석적 근거를 제공한다.

## 인프라와 접근

- **웹 뷰어**: [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer) — 브라우저에서 3D 다중 스케일 탐색, Angular + Neuroglancer 기반
- **Python API**: [siibra-python](https://github.com/FZJ-INM1-BDA/siibra-python) — atlas·map·feature를 프로그램으로 fetch
- **EBRAINS 계정**: 대부분의 raw 데이터 접근은 EBRAINS 무료 계정 등록 후 가능

## 라이선스

- **데이터**: CC BY-NC-SA 4.0 (비상업·동일조건변경허락)
- **siibra-explorer 코드**: Apache-2.0
- 인용 의무: 영역별 원 논문 인용 (Amunts, Palomero-Gallagher, Schleicher 등)

## 한계

1. **Post-mortem 편향** — 사후 조직은 고정·수분·autolysis로 미세 변화 발생. absolute fmol/mg 값의 절대 정확도는 tissue preparation에 민감
2. **Small N** — 대부분 영역이 8-15 brain에 기반. 개인간 변이 추정에 통계력 부족
3. **부분 커버리지** — 전체 피질이 아직 완전히 세포구축학적으로 라벨링되지 않음. 일부 영역은 확률 맵 없음
4. **In vitro 조건의 한계** — 살아있는 뇌의 endogenous 점유·G단백질 coupling 상태 무시
5. **참조 vs. subject 공간 변환** — 개별 brain에서 MNI152로 warp하는 과정에서 세포구축 경계가 조금씩 흐려짐
6. **Jülich parcellation 학습 곡선** — Brodmann area 기반이지만 세부 분할이 많아 입문자에게 영역 수가 압도적

## 영향과 관련 플랫폼

- **BigBrain** — 2013년 *Science*에 발표된 7404-slice 3D 뇌 재구성. Jülich Brain 영역들이 BigBrain 위에 어떻게 놓이는지가 [BigBrainWarp](https://bigbrainwarp.readthedocs.io/) 도구로 제공
- **EBRAINS Multilevel Atlas** — Jülich Brain을 기본 reference atlas로 삼아 connectivity, dynamics, simulation 데이터를 같은 좌표계로 묶는 EU 인프라
- **Cerebellar nuclei** — Release 3.1부터 dentate·interposed·fastigial 핵 영역 포함, 소뇌 피질 세부는 SUIT atlas가 더 성숙

## 참고

- 홈: [julich-brain-atlas.de](https://julich-brain-atlas.de/) · [EBRAINS](https://ebrains.eu/)
- Release 3.1 공지 (2026-02): [ebrains.eu news](https://ebrains.eu/news-and-events/2024/new-release-of-the-julich-brain-atlas-adds-52-new-maps)
- 대표 논문: Amunts K, Mohlberg H, Bludau S, Zilles K. (2020). Julich-Brain: A 3D probabilistic atlas of the human brain's cytoarchitecture. *Science* 369(6506):988-992. [doi](https://www.science.org/doi/10.1126/science.abb4588)
- BigBrain: Amunts K, Lepage C, Borgeat L, et al. (2013). BigBrain: an ultrahigh-resolution 3D human brain model. *Science* 340(6139):1472-1475
- Receptor fingerprint 방법론: Palomero-Gallagher N, Zilles K. (2019). Cyto- and receptor architectonic mapping of the human brain. *Handbook of Clinical Neurology* 150:355-387
- 뷰어: [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer) · [siibra-python](https://github.com/FZJ-INM1-BDA/siibra-python)
- 관련 entity: [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[neuromaps-toolbox]]
