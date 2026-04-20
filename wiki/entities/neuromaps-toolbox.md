---
type: entity
aka: [neuromaps, netneurolab neuromaps, PET map hub, listofmaps]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 3
sources: []
relations:
  uses: []
  depends_on: []
tags: [dataset, toolbox, pet, hub, neuromaps, netneurolab]
---

# neuromaps — 뇌 영상 지도 통합 허브

캐나다 McGill의 Network Neuroscience Lab(Bratislav Misic 연구실) 및 Ross Markello 주도로 개발·유지되는 **Python toolbox 겸 데이터 catalog**. 서로 다른 코호트·좌표계·공간 해상도로 흩어져 있던 인간 뇌 표현형 지도들(PET receptor/transporter, FDG 대사, MRI-derived 구조·기능 지도 등)을 **하나의 API와 공통 좌표계로 묶어** 연구자가 fetch·변환·비교할 수 있게 만든 프로젝트. 2022년 *Nature Methods* 발표 이후 neuroimaging 커뮤니티에서 "Hansen 2022 + 그 이후 확장판"이 모이는 사실상의 standard hub가 되었다.

## 역할과 설계 원칙

neuromaps가 해결하는 문제는 세 가지다:

1. **접근성 통합** — 각 연구팀이 OSF, GitHub, figshare, 개인 lab 페이지 등에 흩뿌려놓은 NIfTI/GIfTI 파일을 하나의 Python 함수(`fetch_annotation`)로 가져온다
2. **좌표계 자동 변환** — MNI152(1/2/3/4mm) · fsaverage(3/4/5/6/7/10k) · fsLR(4k/8k/32k/164k) · CIVET(41k) 사이를 `transforms` 모듈이 template-to-template 워프로 resample
3. **메타데이터 표준화** — 각 annotation에 대해 저자·연도·N·연령·tracer·공간·해상도·라이선스·인용 문자열을 구조화 필드로 제공 (`datasets.available_annotations()`)

원칙적으로 neuromaps 자체는 데이터를 새로 수집하지 않는다. 기존 공개 지도를 **미러링·메타데이터화·변환 엔진과 엮어** 재배포하는 인프라 계층이다.

## 포함된 지도 (catalog)

[공식 listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html)에 전체 목록이 있다. 2022년 초판 19개에서 2024년 25개 이상으로 확장되었으며 지속적으로 PR을 통해 추가된다. 대표 카테고리:

### PET receptor/transporter

Hansen 2022와 중첩되는 dopamine, serotonin, GABA, opioid 계열 맵. 같은 NIfTI를 미러링하지만 neuromaps 메타 필드와 좌표계 변환이 얹혀 있다.

### PET 확장 (Hansen 이후)

| ID | Target | Tracer | N | 주출처 |
|---|---|---|---|---|
| `malen2022-raclopride` | D2/D3 | [¹¹C]raclopride | 156 | Malén, Sandstrøm, Knudsen |
| `castrillon2023-cmrglc` | 글루코스 대사 | [¹⁸F]FDG | ~20 | Castrillon |
| `finnema2016-ucbj` | SV2A 시냅스 | [¹¹C]UCB-J | 76 | Yale (Finnema/Carson) |
| `lukow2022-ro154513` | GABA-A α5 subunit | [¹¹C]Ro15-4513 | 11 | Lukow |
| `kim2020-ps13` | COX-1 (신경염증) | [¹¹C]PS13 | 11 | Kim |
| `lois2018-pbr28` | TSPO (microglia) | [¹¹C]PBR28 | 24 | Lois |

### MRI·functional·구조 지도

- **Margulies 2016 principal functional gradient** (`margulies2016-fcgradient01`) — unimodal↔transmodal 축
- **Hill 2010 evolutionary expansion**, **Reardon 2018 scaling** — 영장류 비교 해부
- **Burt 2018 myelin T1w/T2w** — 수초화 지도
- **Demirtas 2019 gene expression PC1** — AHBA microarray 요약
- **HCP group-average thickness/curvature/myelin**

## API 설계 패턴

```python
from neuromaps import datasets, transforms

# 1. 카탈로그 조회
datasets.available_annotations(source='hansen2022')

# 2. 특정 map fetch — 표준 필드 (source, desc, space, res)로 명세
path = datasets.fetch_annotation(
    source='malen2022', desc='raclopride',
    space='MNI152', res='2mm'
)

# 3. 좌표계 변환 — MNI → fsaverage
surf = transforms.mni152_to_fsaverage(path, fsavg_density='41k')
```

모든 fetch는 OSF에 호스팅된 실제 데이터 파일을 lazy download + 로컬 캐시(`~/neuromaps-data/`)한다.

## 좌표계 변환 엔진

neuromaps의 변환은 **미리 계산된 template-to-template 워프**를 사용한다. 예를 들어 MNI152 → fsaverage는 Wu et al. 2018의 registration fusion 방법으로 유도된 voxel↔vertex 대응을 내장. 변환 방향별 정확도가 일정하지 않으며(volume→surface가 가장 손실), 공식 문서가 권장 경로와 손실 경향을 명시한다. 왕복 변환(예: MNI→fsaverage→MNI)은 fidelity 저하가 커서 피한다.

## 통계 분석 모듈

단순 fetch·변환을 넘어 자주 쓰이는 고차 분석이 내장되어 있다:

- **Spatial null models** — `nulls.alexander_bloch`, `nulls.vasa`, `nulls.burt2020` 등 구면 permutation 기반 null (뇌의 spatial autocorrelation 때문에 기본 Pearson/Spearman 비교의 p-value가 부풀려지는 문제 해결)
- **Parcellater** — voxel/vertex 지도를 임의 parcellation으로 집계
- **Statsmodels 연동** — 두 지도 사이 correlation + spatial null p-value 한 줄

## 라이선스

- **toolbox 코드**: BSD-3-Clause (netneurolab/neuromaps)
- **개별 map**: fetch 시 각 `license` 필드에 명시. CC0, CC BY, CC BY-NC-SA, 원 논문 허가 등 혼합. 상업 용도는 항상 개별 확인 필요

## 한계

1. **신규 수집 없음** — 공개되지 않은 데이터는 들어올 수 없음. lab-specific 데이터는 여전히 별도 channel로 배포됨
2. **변환 손실** — template 간 resample은 가역적이지 않고 parcellation 집계 후엔 원본 voxel 복원 불가
3. **Parcellation-only map 혼재** — 일부 맵은 parcel 평균 CSV만 제공, voxel 수준 재샘플 불가. API는 동일하게 보여도 해상도가 달라짐
4. **Cerebellum 공백 계승** — PET 쪽은 원 연구의 reference region 가정이 그대로 유지되어 neuromaps 카탈로그에도 cerebellum 0이 많음
5. **버전 관리** — 새로 추가된 map은 Python 패키지 업데이트로 들어오므로 오래된 환경은 최신 카탈로그를 자동으로 보지 못함

## 영향과 후속

neuromaps가 하나의 API 포인트가 됨으로써, 2023년 이후 새로 공개되는 뇌 지도는 OSF/neuromaps PR 경로를 기본으로 삼는 문화가 형성되었다. 연구 논문의 "Data availability" 섹션이 "via neuromaps (`source='X', desc='Y'`)"라고 쓰는 사례가 늘고 있다. 같은 그룹이 2026년 neuropeptide PET 확장판(Hansen et al. 2026)을 발표하면서 neuromaps 데이터 모델이 neuropeptide system까지 확장되는 추세.

## 참고

- 리포: [netneurolab/neuromaps](https://github.com/netneurolab/neuromaps)
- 공식 문서: [netneurolab.github.io/neuromaps](https://netneurolab.github.io/neuromaps/)
- 지도 카탈로그: [listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html)
- 논문: Markello RD, Hansen JY, Liu ZQ, Bazinet V, Shafiei G, Suárez LE, Blostein N, Seidlitz J, Baillet S, Satterthwaite TD, Chakravarty MM, Raznahan A, Misic B. (2022). neuromaps: structural and functional interpretation of brain maps. *Nature Methods* 19(11):1472-1479. [doi](https://www.nature.com/articles/s41592-022-01625-w)
- 변환 기반: Wu J et al. (2018). Accurate nonlinear mapping between MNI volumetric and FreeSurfer surface coordinate systems. *Human Brain Mapping* 39(9):3793-3808
- 관련 entity: [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[julich-brain-atlas]] · [[openneuropet]]
