---
type: entity
aka: [OpenNeuroPET, BIDS-PET, PET2BIDS, NRU PET consortium]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.8
sources_count: 2
sources:
  - "[[pet-landscape-2024-2026]]"
relations:
  uses: []
  depends_on: []
tags: [dataset, standard, bids, pet, consortium, openneuro]
---

# OpenNeuroPET — PET BIDS 표준화 컨소시엄

[OpenNeuro](https://openneuro.org/)의 PET 특화 branch. [openneuropet.github.io](https://openneuropet.github.io/)가 허브. **BIDS (Brain Imaging Data Structure)를 PET로 확장**한 표준을 만들고, 이를 따르는 raw PET 데이터셋·파이프라인을 공개 호스팅. Hansen/SV2A처럼 "완성된 atlas"가 아니라 **그 위 레벨 — raw 데이터 원천과 처리 표준**이다.

## 핵심 사실

- **허브**: [openneuropet.github.io](https://openneuropet.github.io/)
- **저장소**: [OpenNeuro](https://openneuro.org/) — BIDS 준수 데이터셋 무료 공개 호스팅, 도즈·metabolite·혈장 input function 포함 raw PET
- **컨소시엄 멤버**: [NRU (Copenhagen)](https://nru.dk/) · NIMH · MGH · Stanford 등
- **표준**: [BIDS-PET spec](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/positron-emission-tomography.html) — 2020 승인, 이후 지속 확장
- **핵심 도구**: [PET2BIDS](https://github.com/openneuropet/PET2BIDS) — Siemens·GE·Philips 벤더 포맷 → BIDS 변환 (Python + MATLAB)
- **라이선스**: 개별 데이터셋마다 상이 (CC0·CC BY 많음, 일부 CC BY-NC)

## BIDS-PET이 표준화한 것

| 항목 | 표준화 전 | 표준화 후 |
|---|---|---|
| DICOM 헤더 | 벤더별 상이 | `*_pet.json` sidecar (tracer·injected dose·time·scanner) |
| Blood data | lab-specific Excel | `*_blood.tsv` + schema (plasma/whole blood/metabolite) |
| Frame timing | reconstruction 출력 내부 | `FrameTimesStart` / `FrameDuration` 명시 |
| Reconstruction | 미기술 | `ReconMethodName`, `ReconFilterType` 필드 |
| Tracer 정보 | 논문 본문만 | `TracerName`, `TracerRadionuclide`, `MolarActivity`, `SpecificRadioactivity` |
| Metadata 전체 | 재현 불가 | **전체 파이프라인 machine-readable** |

## Hansen·SV2A와의 관계 — 한 층 위

```
OpenNeuroPET (raw BIDS 데이터 + 변환 도구)
       ↓ 이걸 입력으로
Hansen 2022 · Tuncel 2024 · 각 연구 atlas (집계·z-score·MNI-register)
       ↓ 이걸 입력으로
neuromaps (통합 fetch 인프라)
       ↓ 이걸 입력으로
SeeBrain (웹 viewer)
```

SeeBrain이 직접 OpenNeuroPET 쓸 일은 드물지만, **새 tracer atlas를 직접 만들 때 1차 데이터 원천**이 됨. Hansen·Tuncel은 이미 집계된 결과물.

## 주요 호스팅 데이터셋 (2026-04 기준 일부)

OpenNeuro에 공개된 PET 데이터셋 예:

- **`ds001421`** — [¹¹C]DASB 5-HTT, 연령 효과 (NRU)
- **`ds001420`** — [¹¹C]Cimbi-36 5-HT2a (NRU)
- **`ds002790`** — [¹⁸F]FDG, TLE (측두엽 간질)
- **`ds003543`** — [¹¹C]UCB-J SV2A, aging (Yale)
- **`ds004869`** — [¹¹C]PBR28 TSPO, multiple sclerosis
- (수십 개 추가, 상시 증가)

검색: [openneuro.org/search/modality/pet](https://openneuro.org/search/modality/pet).

## 표준화가 SeeBrain에 시사하는 것

1. **Atlas 재현성 확보** — Hansen이 여러 스터디를 통합할 수 있던 전제는 각 연구가 BIDS를 따랐기 때문. 앞으로 추가되는 atlas는 BIDS-PET 표준을 당연히 따름
2. **AI 재구성 데이터 확산** — BIDS 표준 덕에 low-dose 딥러닝 연구가 대규모 cohort 훈련 가능. 향후 5년 내 N=1000+ single-study atlas 여러 개 등장 예상
3. **Modality metadata 분리** — BIDS가 receptor 종류/tracer/단위를 기계 가독 필드로 강제. SeeBrain UI의 "modality 라벨"도 BIDS 필드와 1:1 매핑 가능

## 한계 — SeeBrain 맥락

- **raw 데이터 처리 비용 큼** — 60-90분 dynamic PET × N명 × 재구성 = CPU/GPU 많이 요구. SeeBrain이 직접 다룰 level 아님
- **집계된 atlas가 더 actionable** — Hansen·Tuncel이 이미 처리한 결과물을 쓰는 게 합리적
- **멤버십·contribution 경로** — 데이터 업로드는 기관 IRB 필요. SeeBrain은 소비자 포지션

## SeeBrain에서의 쓰임

### 현재
직접 미사용. 간접적으로 Hansen·Tuncel 배포 파이프의 상류에 존재.

### 잠재 활용
- **참고 문서 링크**: UI "PET 데이터란" 교육 페이지에 BIDS 표준 언급 (교육 가치)
- **신규 tracer atlas 자체 제작 시**: OpenNeuro 데이터셋 + Hansen 스타일 집계 스크립트 조합으로 SeeBrain 고유 atlas 가능 (리소스 많이 필요)

## 참고

- 허브: [openneuropet.github.io](https://openneuropet.github.io/)
- 저장소: [OpenNeuro PET](https://openneuro.org/search/modality/pet)
- 스펙: [BIDS-PET](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/positron-emission-tomography.html)
- 도구: [PET2BIDS](https://github.com/openneuropet/PET2BIDS)
- 논문: [Knudsen GM et al. 2020 *J Cereb Blood Flow Metab*](https://journals.sagepub.com/doi/10.1177/0271678X20905433) — BIDS-PET 선언
- 내부: [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[neuromaps-toolbox]] · [[pet-landscape-2024-2026]]
