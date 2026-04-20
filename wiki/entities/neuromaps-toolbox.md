---
type: entity
aka: [neuromaps, netneurolab neuromaps, PET map hub, listofmaps]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 3
sources:
  - "[[pet-landscape-2024-2026]]"
  - "[[neurotransmitter-atlas-research]]"
relations:
  uses: []
  depends_on: []
tags: [dataset, toolbox, pet, hub, neuromaps, netneurolab]
---

# neuromaps — PET/MRI 뇌 지도 통합 허브

[netneurolab/neuromaps](https://github.com/netneurolab/neuromaps)가 **Hansen 2022 이후 사실상의 PET 데이터 standard hub**로 자리잡은 Python toolbox. 2022년 19 맵 → 2024년 **25+ 맵** 카탈로그. 핵심 가치는 (1) **단일 API로 fetch**, (2) **좌표계 변환 자동화** (MNI152 ↔ fsaverage ↔ fsLR ↔ CIVET), (3) **per-map 메타/citation/license 표준화**.

## 핵심 사실

- **리포**: [netneurolab/neuromaps](https://github.com/netneurolab/neuromaps) (Python, BSD-3-Clause)
- **문서/카탈로그**: [netneurolab.github.io/neuromaps](https://netneurolab.github.io/neuromaps/) — [listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html)가 현행 map 전체 인덱스
- **설치**: `pip install neuromaps`
- **데이터 호스팅**: OSF (map 자체는 fetch 시 lazy download, 로컬 캐시)
- **좌표계 변환**: 내장 `transforms` 모듈 — MNI152(1/2/3/4mm) · fsaverage(5/6/10k) · fsLR(4k/8k/32k/164k) · CIVET(41k) 간 resample
- **메타데이터**: `datasets.available_annotations()` / `fetch_annotation(source=, desc=)` — 각 annotation이 N·연령·tracer·논문·라이선스 구조화 보유

## Hansen 이후 추가된 주요 PET 맵

| ID | Target | Tracer | N | 출처 | SeeBrain 시사점 |
|---|---|---|---|---|---|
| `alakurtti2015-raclopride` | D2 (Hansen 기존) | [¹¹C]raclopride | 7 | Hansen | low N, 교체 후보 |
| **`malen2022-raclopride`** | **D2** | [¹¹C]raclopride | **156** | Sasaki/Malén | ★ Hansen D2 교체. neuromaps 4시간 작업 |
| **`castrillon2023-cmrglc`** | **글루코스 대사** | [¹⁸F]FDG | ~20 | Castrillon | 새 modality (metabolism) |
| **`finnema2016-ucbj`** | **SV2A 시냅스** | [¹¹C]UCB-J | 76 | Yale | SV2A의 또 다른 코호트 (Tuncel과 다름) |
| **`lukow2022-ro154513`** | **GABA-A α5** | [¹¹C]Ro15-4513 | ~11 | Lukow | Hansen GABAa(α1 dominant)와 상보적 |
| **`kim2020-ps13`** | **COX-1** | [¹¹C]PS13 | ~11 | Kim | 신경염증 marker |
| **`lois2018-pbr28`** | **TSPO microglia** | [¹¹C]PBR28 | ~24 | Lois | 염증·microglia activation |
| *2024 PR* | **κ-opioid** | — | — | — | 병합 대기 |

전체 카탈로그: [listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html).

## API 사용 패턴 (SeeBrain 통합 시)

```python
from neuromaps import datasets, transforms

# 1. 원하는 맵 fetch — MNI152 volume NIfTI 경로 반환
raclopride = datasets.fetch_annotation(
    source='malen2022', desc='raclopride', space='MNI152', res='2mm'
)

# 2. fsaverage surface로 변환 (SeeBrain 표시와 맞춤 — 다만 SeeBrain은 MNI direct)
surf_map = transforms.mni152_to_fsaverage(raclopride, '41k')

# 3. Hansen 스타일로 z-score + Cammoun/DK 파셀레이션
from neuromaps.parcellate import Parcellater
parc = Parcellater(dk_atlas, 'MNI152')
parcellated = parc.fit_transform(raclopride)
```

SeeBrain의 [build-pet-voxels.py](../../scripts/build-pet-voxels.py)는 Hansen NIfTI를 직접 처리하지만, **neuromaps API로 대체하면 map 추가 시 한 줄 변경**으로 확장 가능.

## Hansen과의 중첩·차이

- **중첩**: Hansen 19 receptor 중 상당수가 neuromaps에도 등록 (같은 NIfTI 미러)
- **차이**: neuromaps가 후속 연구 포함해 더 큼. **Hansen은 "2022년 스냅샷 + pipeline 코드 포함"**, neuromaps는 "상시 확장 카탈로그 + fetch 인프라"
- **실용**: Hansen 재현은 `hansen_receptors` repo, 새 맵 탐색/추가는 neuromaps

## Modality 다양화 — 의미 있는 확장 vs 단순 N 증가

| 확장 축 | 예 | 비용/가치 |
|---|---|---|
| 같은 receptor, 더 큰 N | malen2022-raclopride (N=7→156) | 저비용 교체, Hansen 대체 |
| 새 receptor subtype | lukow2022 GABA-A α5 | 기존 channel과 함께 stack |
| **새 modality** | SV2A·FDG·TSPO·COX-1·Tau | **색맵 분리 필수** — SeeBrain UI 재설계 필요 |

SeeBrain 현재 uniform array가 "18 receptor" 가정. modality slot 분리는 [[pet-landscape-2024-2026]] Lesson 2 참고.

## 한계

- **Map별 라이선스 상이** — fetch 시 각 annotation의 `license` 필드 확인 필수. 일부 CC BY-NC-SA로 상업 배포 제약
- **좌표계 변환 resample은 손실** — MNI → fsaverage → MNI 라운드트립은 fidelity 떨어짐. 가능하면 한 공간에서 작업
- **Parcellation-level 평균은 sharp edge** — voxel-level이 아닌 parcel 평균 CSV만 제공하는 맵도 있음
- **Cerebellum 데이터 대부분 비어있음** — neuromaps도 reference region 문제 그대로 상속 (SV2A Tuncel 2024 같은 예외만)

## 우리 프로젝트에서의 쓰임

### 현재 (2026-04-20)
Hansen NIfTI를 직접 다운로드하는 Python 스크립트 사용. neuromaps 미사용.

### 권장 전환 경로
- `build-pet-voxels.py`에서 `urllib.request.urlretrieve(HANSEN_RAW + ...)` 부분을 `datasets.fetch_annotation(...)`으로 교체
- 이점: 맵 추가(Hansen D2 → malen2022, 새 α5 등)가 RECEPTOR_TRACERS dict에 한 줄
- 비용: neuromaps + nibabel 의존성 이미 빌드타임에 존재, Python 설치 크기만 증가

### 우선순위 actionable 맵
1. **malen2022-raclopride로 Hansen D2 교체** — low-hanging fruit, 4시간 작업
2. **lukow2022 α5, kim2020 COX-1, lois2018 TSPO** — 각자 새 channel로 추가
3. **finnema2016-ucbj vs Tuncel 2024 SV2A** — 후자가 더 큰 cohort + 절대 정량. Tuncel 우선

## 참고

- 리포: [netneurolab/neuromaps](https://github.com/netneurolab/neuromaps)
- 문서: [neuromaps docs](https://netneurolab.github.io/neuromaps/) / [listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html)
- 논문: [Markello RD et al. 2022 *Nat Methods*](https://www.nature.com/articles/s41592-022-01625-w)
- 내부: [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[pet-landscape-2024-2026]]
- 관련: [[julich-brain-atlas]] (별도 autoradiography 트랙) · [[openneuropet]] (BIDS 원천)
