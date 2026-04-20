---
type: entity
aka: [SV2A atlas, Tuncel 2024, synaptic density atlas, UCB-J atlas, NRU SV2A]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 3
sources:
  - "[[pet-landscape-2024-2026]]"
  - "[[pet-measurement-physics]]"
relations:
  uses:
    - "[[pet-measurement-physics]]"
  depends_on: []
tags: [dataset, pet, synaptic-density, sv2a, atlas, tuncel, nru]
---

# SV2A Synaptic Density Atlas (Tuncel 2024) — 시냅스 밀도 아틀라스

Copenhagen [Neurobiology Research Unit (NRU)](https://xtra.nru.dk/)가 2024년 공개한 **시냅스 밀도 in vivo 아틀라스**. [¹¹C]UCB-J PET으로 측정한 **SV2A (Synaptic Vesicle Glycoprotein 2A)** 밀도를 33명 건강인에서 평균해 만들었다. **cerebellum 포함** + **절대 정량화(pmol/mL)** 두 조건을 동시에 만족하는 첫 대규모 healthy atlas — [[hansen-2022-pet-atlas|Hansen 2022]]의 cerebellum 빈칸 한계를 정면 돌파.

## 핵심 사실

- **논문**: [Tuncel H et al. (2024) *J Neurosci* 44(33):e1750232024](https://www.jneurosci.org/content/44/33/e1750232024)
- **다운로드**: [xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/) (ZIP)
- **Cohort**: **N=33 healthy** (17F/16M, median age 24)
- **Scanner**: **HRRT (High Resolution Research Tomograph)** — **1.22 mm³ voxel**. Hansen 출처 대부분 4-5 mm이므로 해상도 3× 향상
- **Tracer**: [¹¹C]UCB-J. **SV2A** 시냅스 소포체 단백질 결합. 시냅스 밀도 1차 마커 (receptor 아님)
- **커버 영역**: **DK 34 cortex** + **8 subcortical 영역 (cerebellum 포함!)** — 해마·편도·시상·선조체·담창구·brainstem·cerebellar cortex
- **절대 정량화**: **pmol/mL**. Bmax = 497 fmol/mg. **regression 식 VT = 3.56 + 0.03 × Bmax** — 7명 사후 뇌 in vitro autoradiography로 calibration
- **Cerebellum 값**: 341 ± 55 pmol/mL (측정값 존재 — reference region 문제 회피)
- **라이선스**: **CC BY-NC-SA 4.0** (Hansen과 동일, 추가 이슈 없음)
- **포맷**: **NIfTI MNI152** + **GIfTI fsaverage** 둘 다, ZIP 패키지
- **Modality**: **시냅스 밀도** — receptor density와 섞으면 거짓 비교됨. 별도 overlay 라벨 필수

## 왜 중요한가 — Hansen 한계 정면 돌파

| 문제 | Hansen 2022 | Tuncel SV2A 2024 |
|---|---|---|
| Cerebellum | reference region → 0 | **341 ± 55 pmol/mL 측정값** |
| 정량 단위 | z-score 상대값 | **pmol/mL 절대값** |
| 원본 해상도 | ~4-5 mm scanner | **1.22 mm³ HRRT voxel** |
| Calibration | autoradiography 비교 없음 | **7명 사후 뇌 regression** |
| Subject N | 중앙값 ~30/receptor | N=33 (single modality 집중) |

## 절대 정량화 절차 — autoradiography-anchored

1. 33명 HRRT PET → 혈장 input function 보정 → VT (distribution volume) voxel map
2. 7명 사후 뇌 샘플 → [³H]UCB-J in vitro autoradiography → Bmax (fmol/mg) 측정
3. Regression: **VT = 3.56 + 0.03 × Bmax** (R² 보고됨)
4. 역산: voxel VT → Bmax 절대값 → pmol/mL 밀도

이는 "BPND는 비율 지표, 절대 receptor 수 아님"이라는 [[pet-measurement-physics#주요-한계-caveats|PET physics 원칙적 한계]]를 **외부 gold standard로 보정**해 돌파한 사례.

## 제공 파일 (ZIP 내부 구조)

- `MNI152_NLIN_2009c/` — NIfTI 2mm grid, voxel 단위 Bmax map + standard deviation
- `fsaverage/` — GIfTI left/right hemisphere surface overlay
- `DK_parcellated.csv` / `subcortex.csv` — 34 cortex DK + 8 subcortex 평균값
- `README.md` + 라이선스

## SeeBrain 통합 경로 (아직 미구현 — [[pet-landscape-2024-2026]] Open Q1)

### 필요 변경

| 파일 | 변경 | 비용 |
|---|---|---|
| `scripts/build-pet-voxels.py` | SV2A NIfTI 다운로드 + 2mm resample + int8 양자화. Hansen 파이프 재사용 | ~1시간 |
| `public/data/sv2a_voxels.bin` | 신규 별도 binary (receptor와 stack 안 함) | ~5 MB |
| `src/stores/brain-store.ts` | `overlayModality: 'receptor' \| 'synaptic'` 슬롯 | 작음 |
| `src/components/ui/ReceptorPanel.tsx` | "수용체 PET" / "시냅스 PET" 탭 분리. 또는 `OverlayPanel`로 일반화 | 중간 |
| `src/components/canvas/*` | cerebellum gray-out 조건부 (SV2A 모드에선 해제) | 작음 |

### 주의 — Modality 분리 필수

같은 viridis 색맵을 SV2A와 receptor에 공통 사용하면 "5HT2a 높은 영역"과 "시냅스 밀도 높은 영역"이 동일 색으로 보여 오해. UI 분리 인프라 먼저.

## 한계

- **Median age 24** — 젊은 코호트 편향. 노화·질환 비교에 baseline으로만 써야
- **CC BY-NC-SA** — 상업 배포 시 별도 협상 필요 (현재 SeeBrain 비영리로 이슈 없음)
- **Single modality** — SV2A 시냅스 마커이지 뉴런 타입·transmitter 정보는 없음
- **Gray matter 편향** — UCB-J는 WM 신호 낮음. 백질 정량엔 부적합

## 우리 프로젝트에서의 쓰임

현재 미구현. [[pet-landscape-2024-2026]] Open Q1에 "즉시 통합 vs 보류" 결정 대기 중. 1일 작업으로 cerebellum 데이터 공백을 메울 수 있음. 단 modality 분리 UI 인프라가 전제 조건.

관련 결정 예상 ADR: "voxel overlay를 modality별로 분리 vs 단일 shader uniform에 tag 붙이기" — 미작성.

## 참고

- 논문: [Tuncel H et al. 2024 *J Neurosci*](https://www.jneurosci.org/content/44/33/e1750232024)
- 다운로드: [xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/)
- Tracer 배경: [Finnema SJ et al. 2016 *Sci Transl Med*](https://www.science.org/doi/10.1126/scitranslmed.aaf6667) ([¹¹C]UCB-J 첫 in vivo 인간 사용)
- SV2A 리뷰: [Heurling K et al. 2019 *Neuroimage*](https://doi.org/10.1016/j.neuroimage.2019.02.056)
- 내부: [[hansen-2022-pet-atlas]] · [[pet-measurement-physics]] · [[pet-landscape-2024-2026]]
- 관련 데이터셋: [[neuromaps-toolbox]] (finnema2016-ucbj도 catalog에 존재, 다른 N=76 코호트)
