---
type: entity
aka: [OpenNeuroPET, BIDS-PET, PET2BIDS, NRU PET consortium]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.8
sources_count: 2
sources: []
relations:
  uses: []
  depends_on: []
tags: [dataset, standard, bids, pet, consortium, openneuro]
---

# OpenNeuroPET — PET BIDS 표준화 컨소시엄과 데이터 저장소

[OpenNeuro](https://openneuro.org/) 공개 데이터 플랫폼의 PET 전용 branch로, 허브는 [openneuropet.github.io](https://openneuropet.github.io/)에서 관리된다. 핵심 역할은 두 가지다:

1. **BIDS (Brain Imaging Data Structure)를 PET 영상으로 확장한 표준 "BIDS-PET" 정의·유지**
2. **그 표준을 따르는 raw PET 연구 데이터셋을 무료로 호스팅**

Hansen 2022·SV2A atlas 같은 "집계·정규화가 끝난 완성된 지도"가 아니라, **그 지도들이 만들어지기 전 단계의 원천 raw 데이터**와 **그 원천을 기계가독 형태로 배포하는 표준**이 OpenNeuroPET이 다루는 대상이다.

## 배경 — 왜 PET은 BIDS가 필요했나

MRI 분야는 2016년부터 BIDS 표준을 통해 구조·기능·확산 영상의 디렉토리 구조·파일명·메타데이터 필드를 합의해 왔다. PET은 같은 시기까지 다음과 같은 이질성 때문에 데이터 공유가 어려웠다:

- **벤더별 DICOM 헤더 차이** — Siemens·GE·Philips·Hamamatsu·United Imaging이 각자 다른 field 배치
- **Blood 데이터의 구조화 부재** — plasma/whole blood/metabolite 농도가 lab-specific Excel 파일로 배포
- **Frame timing 암묵화** — 동적 PET의 frame 시작·duration이 reconstruction 소프트웨어 내부에만 존재
- **Reconstruction 메타데이터 누락** — OSEM 반복 수·PSF 커널·TOF 유무·attenuation 방법이 논문 본문에만 기술
- **Tracer 정보 비표준** — injected dose, molar activity, specific radioactivity, tracer 화학명이 일관된 자리에 없음

이 상태로는 같은 수용체를 두 lab에서 잰 데이터를 합쳐도 재현성이 보장되지 않는다. OpenNeuroPET은 이 문제를 해결하기 위해 2018-2020년에 걸쳐 **NRU (Copenhagen) · NIMH · MGH · Stanford · Aarhus** 등 컨소시엄이 모여 BIDS 확장을 만들었다.

## BIDS-PET 스펙이 표준화한 것

- `sub-*/pet/*_pet.nii.gz` — 재구성된 4D PET volume 
- `*_pet.json` sidecar — tracer·radionuclide·MolarActivity·InjectedRadioactivity·InjectedMass·InjectedVolume·SpecificRadioactivity·ModeOfAdministration 등 구조화 필드
- `*_recording-*_blood.tsv` — frame별 plasma/whole blood/metabolite-corrected 농도, 컬럼 규칙 통일
- `*_events.tsv` — 태스크·자극·약물 투여 이벤트
- `FrameTimesStart` / `FrameDuration` — 동적 PET 필수 필드
- `ReconMethodName` / `ReconFilterType` / `ReconFilterSize` / `AttenuationCorrection` — 재구성 파라미터

정식 스펙: [BIDS-PET specification](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/positron-emission-tomography.html). 2020년 BIDS 1.5에 병합되어 이후 안정 버전의 일부가 되었다.

## PET2BIDS 도구

벤더 raw 출력에서 BIDS-PET로 자동 변환하는 커맨드라인 도구. [openneuropet/PET2BIDS](https://github.com/openneuropet/PET2BIDS) 리포에서 유지되며 Python과 MATLAB 두 구현이 병행된다. Siemens ECAT / GE DICOM / Hamamatsu / 기타 포맷을 입력받아 NIfTI + JSON sidecar + blood TSV 세트를 출력한다.

## 데이터 호스팅

OpenNeuro 플랫폼에 PET modality로 태그된 데이터셋이 2026년 4월 기준 수십 건 공개되어 있다. 대표 예:

- `ds001421` — [¹¹C]DASB 5-HTT across age (NRU, Beliveau 데이터의 raw 버전)
- `ds001420` — [¹¹C]Cimbi-36 5-HT2A (NRU)
- `ds002790` — [¹⁸F]FDG TLE (측두엽 간질 환자 코호트)
- `ds003543` — [¹¹C]UCB-J SV2A aging (Yale)
- `ds004869` — [¹¹C]PBR28 TSPO multiple sclerosis

전체 목록: [openneuro.org/search/modality/pet](https://openneuro.org/search/modality/pet). 데이터 라이선스는 각 데이터셋마다 다르지만 CC0 또는 CC BY가 가장 흔하다.

## 에코시스템에서의 위치

```
Scanner raw (DICOM/ECAT/proprietary)
      ↓  PET2BIDS
BIDS-PET 데이터셋 (OpenNeuro에 업로드·호스팅)
      ↓  subject 집계·MNI warp·z-score
연구별 atlas (Hansen 2022, Tuncel 2024 SV2A, ...)
      ↓  메타데이터화·변환 엔진
neuromaps catalog
```

OpenNeuroPET은 이 사슬의 **가장 상류**에 위치한다. 하류의 통합 atlas들이 재현 가능한 것은 상류가 표준화된 덕분이다.

## 거버넌스와 커뮤니티

- **조직**: 정식 법인이 아니라 연구자 연합. NRU(Gitte Moos Knudsen, Melanie Ganz, Cyril Pernet 등) 주도, NIMH·Stanford·MGH에서 contributor 다수
- **Governance**: BIDS 프로세스 따름. 새 필드·확장은 GitHub PR로 제안되고 community vote로 merge
- **업데이트 리듬**: 연간 1-2회 maintenance release, 주요 기능은 연 1회 메이저 업데이트
- **교육 자료**: OHBM annual meeting, OpenNeuroPET workshop에서 튜토리얼 정기 제공

## 한계

1. **Raw PET 처리 비용** — 60-90분 동적 PET × N명은 CPU·GPU·스토리지 부담이 크다. raw를 쓰려면 kinetic modeling 파이프라인(TPM, PMOD, PNEURO 등)을 갖춘 환경이 전제
2. **컨버전의 완전성 의존** — PET2BIDS는 벤더 헤더의 메타데이터를 최대한 보존하지만, 원 DICOM이 필드를 빼먹은 경우 사용자가 수동 채움 필요
3. **업로드 문턱** — 데이터 공개에는 기관 IRB 승인·subject 재동의·de-identification이 필요. 공개 데이터셋 수가 MRI보다 느리게 증가
4. **BIDS-PET 변경 따라가기** — 스펙이 살아있는 문서라 오래된 변환기가 최신 필드를 못 맞출 수 있음
5. **용량** — BIDS-PET 데이터셋 한 건이 보통 수십 GB - 수백 GB, 다운로드·저장 비용 상당

## 영향

BIDS-PET 이전에는 PET 메타분석·대규모 집계가 거의 불가능했다. 2020년 이후 이 표준이 확산되면서:

- Hansen 2022가 40+ 연구를 통합할 수 있던 배경이 BIDS-PET 이전 데이터라도 일관된 재구성 스크립트로 converge 가능해진 결과
- AI 기반 low-dose PET 재구성 연구가 대규모 훈련 데이터 확보에 활용 (표준 필드 덕에 cross-site 학습 가능)
- 임상 trial에서 영상 바이오마커 재현성 요구가 높아지며 제약사도 BIDS-PET을 따르는 사례 증가

## 참고

- 허브: [openneuropet.github.io](https://openneuropet.github.io/)
- 데이터 저장소: [OpenNeuro PET modality](https://openneuro.org/search/modality/pet)
- 스펙: [BIDS-PET specification](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/positron-emission-tomography.html)
- 변환 도구: [openneuropet/PET2BIDS](https://github.com/openneuropet/PET2BIDS)
- 선언 논문: Knudsen GM, Ganz M, Appelhoff S, et al. (2020). Guidelines for the content and format of PET brain data in publications and archives: A consensus paper. *Journal of Cerebral Blood Flow & Metabolism* 40(8):1576-1585. [doi](https://journals.sagepub.com/doi/10.1177/0271678X20905433)
- BIDS 메인: [bids.neuroimaging.io](https://bids.neuroimaging.io/)
- 관련 entity: [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[neuromaps-toolbox]]
