---
type: synthesis
aka: [PET landscape 2024-2026, post-Hansen PET, neuroreceptor mapping latest]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 12
sources:
  - "[[neurotransmitter-atlas-research]]"
  - "[[pet-measurement-physics]]"
  - "[[reference-platforms]]"
  - "[[hansen-2022-pet-atlas]]"
  - "[[sv2a-atlas-tuncel-2024]]"
  - "[[neuromaps-toolbox]]"
  - "[[julich-brain-atlas]]"
  - "[[openneuropet]]"
filed_from_query: false
relations:
  uses:
    - "[[pet-measurement-physics]]"
    - "[[hansen-2022-pet-atlas]]"
    - "[[sv2a-atlas-tuncel-2024]]"
    - "[[neuromaps-toolbox]]"
    - "[[julich-brain-atlas]]"
    - "[[openneuropet]]"
  depends_on:
    - "[[neurotransmitter-atlas-research]]"
tags: [distilled, pet, atlas, landscape, 2024, 2025, 2026]
---

# PET 데이터 Landscape 2024-2026 — Hansen 이후

> 응축 기간: 2026-04-20 1차 web research · 출처 12종 (papers + repos + scanner specs)

[[hansen-2022-pet-atlas|Hansen 2022]]가 SeeBrain의 [[../scripts/build-pet-receptors|build-pet-receptors.mjs]] 와 [[../scripts/build-pet-voxels|build-pet-voxels.py]] 의 데이터 출처지만, 그 이후 2024-2026 사이 PET 데이터·하드웨어·방법론에 큰 변화가 있어 정리. 각 데이터셋 원천 지식은 개별 entity 페이지로 분해됨 — [[hansen-2022-pet-atlas]] · [[sv2a-atlas-tuncel-2024]] · [[neuromaps-toolbox]] · [[julich-brain-atlas]] · [[openneuropet]].

## Question

Hansen 2022 18 receptor × Cammoun scale033 데이터 외에 **현재 기준 더 좋거나 더 새로운 PET 자료**가 있는가? cerebellum 빈칸·낮은 N·~6mm effective resolution 한계를 극복할 자산이 존재하나? SeeBrain이 즉시 가져올 수 있는 게 뭐가 있나?

## Findings

### 1. neuromaps가 사실상 PET 데이터의 통합 허브 ([[neuromaps-toolbox]])

Hansen 2022 시점 19 맵 → 2024년 25+ 맵으로 확장. 통합 toolbox로 MNI152·fsaverage·fsLR·CIVET 변환 자동화.

Hansen 이후 추가된 주요 맵:
- `castrillon2023-cmrglc` — 글루코스 대사 (FDG 기반)
- **`malen2022-raclopride` — D2, N=156** (Hansen의 alakurtti N=7 대체 가능)
- `lukow2022-ro154513` — GABA-A α5 (수면·인지 특이)
- `finnema2016-ucbj` — 시냅스 밀도 N=76
- `kim2020-ps13` — COX-1 (신경염증)
- `lois2018-pbr28` — TSPO (microglia)
- 2024 PR: kappa-opioid 맵

→ SeeBrain은 neuromaps Python toolbox로 fetch해 build-pet-voxels.py에 추가 채널로 합칠 수 있음.

### 2. SV2A 시냅스 밀도 Atlas — Tuncel et al. 2024 ⭐ ([[sv2a-atlas-tuncel-2024]])

[J Neurosci 44(33) e1750232024](https://www.jneurosci.org/content/44/33/e1750232024). [다운로드: xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/).

**Hansen 한계 정면 돌파**:
- 33 healthy (17F/16M, median age 24)
- **HRRT scanner — 1.22 mm³ voxel** (Hansen 출처 대부분 4-5mm)
- DK 34 cortex + **8 subcortical 영역 (cerebellum 포함!)**
- **절대 정량화** (pmol/mL) — 사후 brain autoradiography 7명으로 calibration. Bmax = 497 fmol/mg, regression 식: VT = 3.56 + 0.03 × Bmax
- Cerebellum 시냅스 밀도 341 ± 55 pmol/mL — 측정값 존재!
- License: **CC BY-NC-SA 4.0** (Hansen과 동일, 추가 라이선스 이슈 없음)
- 형식: NIfTI MNI152 + GIfTI fsaverage 둘 다, ZIP 패키지

→ SeeBrain의 cerebellum gray-out 한계 해결 첫 후보. 단 SV2A는 receptor 밀도가 아니라 시냅스 vesicle 마커 — 별도 modality 라벨링 필요.

### 3. 신규 Tracer 클래스 (Hansen 19 receptor 외)

| Target | Tracer | 의의 | 데이터 출처 |
|---|---|---|---|
| **SV2A 시냅스** | [¹¹C]UCB-J, [¹⁸F]SynVesT-1 | 신경병리 1차 마커 — 50+ 임상 연구, 1700+ subject | Tuncel 2024 atlas |
| **Tau** | [¹⁸F]MK-6240, [¹⁸F]PI-2620, [¹⁸F]RO-948, [¹⁸F]GTP1 | Alzheimer·CBD·PSP 감별. 2024-2025 head-to-head 다수 | ADNI + 개별 논문 |
| **M4 muscarinic** | [¹¹C]MK-6884 | Alzheimer 콜린성 신호 | Tehe 2021 Sci Transl Med |
| **M1 muscarinic** | [¹¹C]LSN3172176 | Hansen에 이미 포함 | (already in) |
| **COX-1/2** | [¹¹C]PS13, [¹¹C]MC1 | 신경염증 (NSAID 효과 측정) | OpenNeuroPET 데이터셋 |
| **5HT2C, 5HT7** | 개발 중 | 우울·정신증 | 임상 활용 부족 |

### 4. 하드웨어 혁명 — NeuroEXPLORER (2024)

[Performance paper PMC11294061](https://pmc.ncbi.nlm.nih.gov/articles/PMC11294061/), [first results EJNMMI 2025](https://link.springer.com/article/10.1007/s00259-025-07605-4). **2024 SNMMI Image of the Year**.

- 뇌 전용 차세대 PET. Yale·UC Davis·United Imaging 공동
- **transverse resolution 1.64-2.51 mm** (현 임상 ~4-5mm). 2-3× 개선
- axial FOV 49.5 cm (HRRT 25cm의 2배)
- 7 healthy × 7 tracer 첫 결과: FDG·SynVesT-1·FPEB·Flubatine·PHNO·FE-PE2I·DASB
- 작은 핵(VTA·substantia nigra·raphe nuclei) 분리 가능

→ 의미: 향후 PET atlas의 effective resolution이 **6-8mm → ~3mm**로 향상될 가능성. SeeBrain의 voxel 셰이더 파이프는 그대로 새 데이터에 적용 가능.

### 5. Total-body PET (Quadra, uExplorer)

- Biograph Vision Quadra (Siemens, 106 cm) FDA clearance 2021
- uExplorer (UC Davis/UIH, 194 cm) 2018
- 뇌 receptor mapping 자체엔 NeuroEXPLORER가 우위지만, **혈장 input function 동시 측정** 등으로 absolute quantification 진입 장벽 낮춤

### 6. AI/ML PET 재구성

- Deep learning denoising: **5% radiotracer dose로 full-dose 영상 복원** ([Eur Radiol 2024](https://link.springer.com/article/10.1007/s00330-024-11225-1))
- Swin transformer: 6.25% low-dose, CNN 능가
- Direct parametric reconstruction: voxel-level kinetic modeling 1-step

→ 같은 dose로 더 좋은 SNR / 또는 같은 SNR로 더 적은 dose. 새 데이터셋이 빠르게 늘어날 환경.

### 7. Methodology 개선

- **절대 정량화 추세**: BPND z-score → pmol/mL Bmax (autoradiography calibration). SV2A atlas이 첫 대규모 사례
- **BIDS-PET 표준화** ([[openneuropet|OpenNeuroPET]]): NRU·NIMH·MGH·Stanford 컨소시엄. 메타데이터 + 처리 파이프라인 표준화. PET2BIDS 도구
- **Cerebellum reference 대체**: centrum semiovale (대뇌 백질), cerebellar white matter, population-based input function. 5HT 측정 시 Pinborg 2017이 권장한 cerebellar hemisphere only도 확산

### 8. Jülich Brain Atlas ([[julich-brain-atlas]], autoradiography, 별 트랙)

[Release 3.1 (2026-02)](https://ebrains.eu/news-and-events/2024/new-release-of-the-julich-brain-atlas-adds-52-new-maps). EBRAINS 인프라. **In vitro autoradiography**라 PET와 다른 modality — z-score 색맵 합치기 부적절. License CC BY-NC-SA. cerebellar nuclei 일부 포함.

## Files / entities touched (potential)

| 종류 | 항목 | 변경 |
|---|---|---|
| script | `scripts/build-pet-voxels.py` | 추가 채널 (SV2A·malen-D2·SynVesT) 옵션 추가 가능 |
| data | `public/data/sv2a_voxels.bin` | SV2A atlas → 별도 binary, 별도 modality 라벨 |
| ui | `src/components/ui/ReceptorPanel.tsx` | "수용체 PET" / "시냅스 PET" 카테고리 분리 |
| store | `src/stores/brain-store.ts` | overlay modality 슬롯 추가 |
| wiki | [[sv2a-atlas-tuncel-2024]] | ✅ 작성됨 (2026-04-20) |
| wiki | [[hansen-2022-pet-atlas]] · [[neuromaps-toolbox]] · [[julich-brain-atlas]] · [[openneuropet]] | ✅ 작성됨 (2026-04-20) |
| wiki | `concepts/pet-measurement-physics.md` | 절대 정량화·NeuroEXPLORER 섹션 보강 가능 |

## Lessons

1. **Hansen 2022는 시작점, 종착점 아님.** 2024-2026 사이 SV2A atlas + neuromaps 확장 + NeuroEXPLORER 데이터로 이미 큰 변화. SeeBrain은 새 자료를 흡수할 인프라(voxel 파이프, 모드 토글)가 갖춰져 있음 — 데이터만 받으면 됨.

2. **"수용체 밀도"는 더 큰 카테고리 안에 있다.** SV2A 시냅스, tau, 신경염증, 글루코스 대사 등 **다른 modality**가 receptor와 같은 viridis 색맵으로 합쳐지면 거짓 비교됨 — modality 라벨링 필수. SeeBrain은 modality 분리 인프라가 아직 없음 (현재 receptor만 가정).

3. **Cerebellum 데이터 부재는 영구 한계가 아니다.** SV2A atlas이 즉시 사용 가능한 cerebellum 정량 데이터를 제공. 이전 [[doc-system-overhaul-2026-04]]의 open question 1번이 "AHBA gene proxy"였지만 SV2A가 더 직접적·간단한 답.

4. **하드웨어가 데이터 품질의 hard limit.** Hansen 2022의 effective resolution ~6mm는 출처 PET이 ~4mm 임상 스캐너였기 때문. NeuroEXPLORER 1.6mm voxel × 향상된 SNR로 향후 atlas는 SeeBrain의 표시 한계(2mm voxel grid)에 더 다가갈 것. **voxel grid 자체를 1mm로 업그레이드**하는 게 미리 준비할 만한 작업.

5. **License 일관성이 중요.** Hansen·SV2A·Jülich 모두 CC BY-NC-SA 4.0. SeeBrain이 상업화 검토 시 PET 데이터 분리 또는 별도 라이선스 협상 필요. 현재 비영리 프로젝트라면 추가 이슈 없음.

6. **AI 재구성이 PET dataset 증가 가속화.** 같은 임상 dose로 더 큰 N의 atlas가 빠르게 등장할 환경. neuromaps 같은 통합 허브가 1-stop 데이터 source로 굳어질 가능성.

## Open questions

1. **SV2A atlas 즉시 통합 vs 보류** — 가장 actionable. 1일 작업으로 cerebellum 데이터 채울 수 있음. 단 modality 분리 UI 필요. 우선순위 결정 필요.
2. **Hansen D2 → malen2022-raclopride 교체** — N=7 → N=156로 신뢰도 큰 향상. neuromaps fetch 4시간. low-hanging fruit.
3. **신규 tracer 카탈로그 확장 (SynVesT-1, MK-6240, PS13)** — 각자 별도 atlas 필요. Hansen 파이프에 추가 가능
4. **NeuroEXPLORER 데이터 공개 시점 추적** — 현재 7명 첫 결과만, 정식 atlas는 시간 필요. SeeBrain은 voxel 파이프 그대로 활용 가능
5. **Modality 분리 인프라 구축** — receptor·시냅스·tau·메타볼리즘이 같은 UI에서 헷갈리지 않게. ReceptorPanel을 OverlayPanel로 일반화

## 관련

- [[neurotransmitter-atlas-research]] — Hansen 2022 도입 배경
- [[pet-measurement-physics]] — PET 측정 원리·BPND·voxel 정밀도
- [[doc-system-overhaul-2026-04]] — 이전 distill, cerebellum 보강 open question
- [[reference-platforms]] — 외부 atlas 카탈로그
- 외부: [neuromaps](https://netneurolab.github.io/neuromaps/), [SV2A atlas](https://xtra.nru.dk/SV2A-atlas/), [OpenNeuroPET](https://openneuropet.github.io/), [Jülich Brain Atlas](https://julich-brain-atlas.de/)
