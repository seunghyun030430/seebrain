---
type: concept
aka: [PET physics, positron emission tomography, BPND, coincidence detection, TOF, time of flight, attenuation correction, voxel-level overlay]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 9
sources:
  - "[[neurotransmitter-atlas-research]]"
  - "[[doc-system-overhaul-2026-04]]"
relations:
  uses:
    - "[[doc-system-overhaul-2026-04]]"
  depends_on: []
tags: [imaging, physics, methodology, neurochemistry, voxel-overlay]
---

# PET 측정 물리 — coincidence·attenuation·TOF·BPND

PET 데이터 한 픽셀의 receptor 밀도 숫자가 어떻게 만들어지는가. SeeBrain의 [Hansen 2022 PET overlay](../syntheses/neurotransmitter-atlas-research.md) 이해와 caveat 판단의 기반.

## 한 문단 요약

방사성 동위원소를 끼운 분자(tracer)가 뇌의 target receptor에 결합 → 동위원소 붕괴로 양전자 방출 → 주변 전자와 만나 소멸하면서 511 keV 감마선 한 쌍이 정확히 반대 방향으로 발사 → 링 모양 검출기가 두 광자 동시계측(coincidence) → 수만 개 LOR 모아 영상 재구성 → 시간-활성 곡선에서 binding potential(BPND) 산출. 보통 reference region 방식으로 receptor 거의 없는 영역(예: cerebellum)을 0점 기준 삼아 다른 영역의 BPND 정량.

## 핵심 사실

- **양전자 소멸은 항상 511 keV 광자 2개를 정확히 반대 방향으로** — 전자 정지질량 E=mc²가 511 keV, 운동량 보존
- **Coincidence window 6~12 ns** — "두 신호가 같은 양전자 출처인가" 필터일 뿐, 위치 결정 아님
- **TOF resolution 200~500 ps** — LOR 위 위치를 가우시안 확률 분포로 좁힘 (점으로 찍는 게 아님)
- **511 keV의 연부조직 HVL ≈ 7.2 cm** — 뇌 15cm 가로지르면 ~24% 통과. attenuation correction 필수
- **BPND = (V_T − V_ND) / V_ND** — 무차원. receptor density × affinity에 비례
- **Reference region 가정**: 그 영역에 target receptor 거의 없음. 흔히 cerebellum을 씀 — 소뇌 자체가 target일 땐 다른 길 필요

## 세부 내용

### 1. Tracer — 화학으로 분자 만들기

Target receptor에 잘 붙는 분자에 양전자 방출 동위원소를 한 원자 끼워 넣음. 화학적 성질은 그대로.

| 동위원소 | 반감기 | 특징 |
|---|---|---|
| ¹¹C | 20분 | 합성 시설이 스캐너 옆 필수. raclopride·WAY-100635·flumazenil 등 |
| ¹⁸F | 110분 | 다른 시설로 배달 가능. FDG·flutemetamol·florbetapir 등 |
| ¹⁵O | 2분 | 혈류·산소대사용 (water, gas) |
| ⁶⁸Ga | 67.8분 | generator로 생산. PSMA, DOTATATE 등 |

대표 receptor tracer:
- D2: [¹¹C]raclopride, [¹⁸F]fallypride
- D1: [¹¹C]SCH23390
- 5HT1a: [¹¹C]WAY-100635, [¹¹C]CUMI-101
- MOR: [¹¹C]carfentanil
- GABA-A: [¹¹C]flumazenil

### 2. 양전자 소멸 — 물리

¹¹C 핵에서 양전자 방출 → 0.5~2mm 비행 후 주변 전자와 만남 → 둘 다 사라지고 빛 에너지로 변환:

```
e⁺ + e⁻ → 2γ (각 511 keV, 정확히 반대 방향)
```

왜 511 keV? 전자 정지질량이 정확히 0.511 MeV. 두 입자 합쳐 1.022 MeV가 두 광자로 나뉨.

### 3. Coincidence detection — 검출

스캐너는 링 모양 scintillation crystal (LSO/LYSO 주류, 밀도 7.4 g/cm³, decay time 40ns):

```
     ●●●●●
   ●  뇌   ●  ← 결정이 511 keV 감마를 가시광 flash로 변환
  ●        ●     PMT/SiPM이 검출
   ●       ●
     ●●●●●
```

두 검출기가 6~12 ns 안에 동시 신호 → 같은 양전자 출처로 인정 → **Line of Response (LOR)** 결정.

| 신호 종류 | 처리 |
|---|---|
| True coincidence | 같은 양전자 출처 → 받아들임 |
| Random coincidence | 다른 양전자 출처가 우연히 동시 → 통계적 보정 |
| Scattered | 광자가 산란됐어도 동시계측됨 → 에너지 윈도우(예: 425-650 keV)로 일부 거름 |
| Single | 한 검출기만 신호 → 버림 |

### 4. Time-of-Flight (TOF)

두 신호 도착 시간차 Δt 정밀 측정 → 빛 속도 c=30 cm/ns 로 LOR 위 위치 추정:

$$\text{위치 가우시안 폭 (FWHM)} = \frac{c \cdot \Delta t}{2}$$

| TOF resolution | 위치 FWHM |
|---|---|
| 500 ps (현 임상 표준) | 7.5 cm |
| 200 ps (최신 디지털 brain PET) | 3 cm |
| 100 ps (연구용 한계) | 1.5 cm |

**중요**: TOF는 위치를 점으로 찍지 않고 가우시안 확률 분포를 LOR 위에 그림. 한 LOR이 7cm 폭 흐릿해도 수천 LOR이 같은 voxel 통과하면 reconstruction이 복원. **TOF의 진짜 효과는 spatial resolution이 아니라 SNR 향상** — 같은 영상을 더 짧은 시간/더 적은 dose로 얻음.

### 5. Attenuation — 511 keV의 진짜 강도

PET에서 가장 흔한 오해: "511 keV는 약하다". 사실 의료영상 광자 중 가장 에너지 큰 축.

| 광자 | 에너지 | 비고 |
|---|---|---|
| 가시광 | ~2 eV | |
| 의료 X-ray | 30-100 keV | mammography ~30, CT ~120 |
| SPECT (Tc-99m) | 140 keV | |
| **PET 511 keV** | **511 keV** | 의료영상 최상단 |

연부조직 흡수 (실측):
- 선형감쇠계수 μ ≈ **0.096 cm⁻¹**
- Half-Value Layer (HVL) ≈ **7.2 cm**
- 뇌 직경 15cm 통과 시: $I/I_0 = e^{-0.096 \times 15} \approx 0.24$ (24%)
- 두 광자 각자 ~7.5cm씩 통과 시 each ≈ 0.49 → 동시계측 확률 ≈ 24%

511 keV에서 **99.7%가 Compton scattering** — 광자가 흡수되는 게 아니라 방향만 꺾임. 그래서:

- **Attenuation correction (AC) 필수**: 보정 없으면 뇌 중심부가 어둡게 나옴
- 방법: 같이 찍은 CT 또는 MR로 voxel별 감쇠 지도 만들어 raw counts 보정
- 두개골 (bone): μ ≈ 0.18-0.21 cm⁻¹, 두께 0.5-1cm 정도라 영향 제한적

### 6. 영상 재구성

수만 개 LOR이 모이면 수학적으로 3D 활성 분포 복원:

| 알고리즘 | 특징 |
|---|---|
| FBP (Filtered Back Projection) | 옛 표준. 빠르지만 통계 비효율 |
| OSEM (Ordered Subset EM) | 현대 표준. 반복 계산, 노이즈 적음 |
| TOF-OSEM | TOF 정보 결합 |
| Bayesian (BSREM 등) | edge-preserving prior |

결과: 시간-voxel 4D 데이터 (보통 60-90분 dynamic, frame 초~분).

### 7. 정량화 — Binding Potential (BPND)

voxel 신호는 세 성분 합:

```
V_T (총 분포부피) = V_S (specific binding) + V_ND (non-displaceable)
                                  ↑                    ↑
                          진짜 receptor에 붙음    조직에 떠다님 + 비특이결합
```

수용체 밀도를 표현하는 표준 지표 **Binding Potential**:

$$BP_{ND} = \frac{V_T - V_{ND}}{V_{ND}} = \frac{V_S}{V_{ND}} \propto B_{avail} \times \frac{1}{K_d}$$

- 무차원 (비율)
- $B_{avail}$ = 점유 안 된 receptor 농도 (endogenous ligand가 점유한 부분 빼고)
- $K_d$ = tracer-receptor 해리상수 (낮을수록 친화도 높음)

### 8. V_ND 구하는 두 가지 길

**(A) 동맥 채혈 (gold standard)** — 스캔 중 손목 동맥에서 실시간 혈액 샘플링. tracer plasma 농도 input function. 정확하지만 침습적·고통스럽고 metabolite 측정도 필요.

**(B) Reference region 방식** — receptor 거의 없는 영역의 V_T가 곧 V_ND라고 가정. 동맥 채혈 안 함. 거의 모든 임상 receptor PET이 사용:

- **Lammertsma SRTM (1996)**: 4-parameter compartment 모델을 3개로 단순화. 비선형 fitting, voxel별 BPND. 표준
- **Logan reference (1996)**: 시간축 변환 후 직선 fitting. 매우 빠름. DVR = BPND + 1 산출

### 9. Reference region 가정 3개 + 깨질 때

가정:
1. Reference에 target receptor 거의 없음
2. Reference의 V_ND = target의 V_ND (조직 종류 비슷)
3. Blood volume 기여 무시 가능

가정 깨지는 사례:
- 옛날엔 cerebellum이 D2/MOR/5HT2a "거의 없다"고 가정했지만 사실 5-15% 있음 → 5HT 측정에서 ~15% bias (Pinborg 2017)
- Cerebellar gray matter vs white matter 차이 → 일부 연구는 **cerebellar white matter**만 reference로 사용
- 두개골 spillover → 5HT1a [¹⁸F]FCWAY는 cerebellum 대신 **centrum semiovale** (대뇌 백질) 권장

### 10. Cerebellum 자체의 receptor를 보고 싶을 때

소뇌가 reference면 자기 자신은 0으로 나옴. 측정 가능 옵션:

1. **동맥 채혈로 absolute quantification** — V_T 직접 산출 (소뇌 포함 모든 영역)
2. **다른 reference region**:
   - **Centrum semiovale** (대뇌 백질) — 두개골 spillover 적음, 5HT1a/시그마/amyloid PET에서 사용
   - **Cerebellar white matter** — 소뇌 안에서 회백질의 reference로 백질 사용
   - 일부 tracer는 occipital cortex나 brainstem
3. **Population-based input function** — 과거 환자들 동맥 데이터 평균을 input으로 재사용
4. **Pharmacological blocking** — 차단제 투여 후 baseline scan과 비교해 specific 부분 직접 분리
5. **Cerebellar subdivision** — vermis(충부) 빼고 hemisphere만 reference (Pinborg 2017이 5HT에 권장)

## 주요 한계 (caveats)

- **PET ≠ 절대 receptor 수**: BPND는 ratio. 절대값은 in vitro autoradiography 비교 필요
- **Endogenous 점유**: 살아있는 사람은 자기 transmitter가 일부 receptor 점유 → tracer는 "available"만 잼
- **Tracer 선택성**: 한 tracer가 다른 receptor에도 붙으면 신호 오염 (D2/D3 구분 어려움)
- **Spillover/partial volume**: 4-5mm 해상도라 작은 핵(VTA 등) 분리 못 함
- **Reference 가정 위반**: 위 cerebellum 사례
- **Tracer kinetics 가정**: SRTM은 1-tissue compartment 가정. tracer가 빠르면 깨짐

## 우리 프로젝트(SeeBrain)에서의 쓰임

### Tier B parcel mode (초기 구현, 2026-04-17)

- [build-pet-receptors.mjs](../../scripts/build-pet-receptors.mjs) — Hansen CSV → web JSON. 18 receptor × 34 cortex DK parcel + 14 subcortex paired + 1 brainstem
- 정밀도: cortex 영역당 ~32 cm² 평균 단일 색, subcortex 구조 전체 단일 색
- 장점: 작음 (35KB), 인터랙션 단순 (parcel별 평균 = 한 숫자)
- 한계: parcel boundary가 인위적 sharp edge 보임, subcortex 안의 분포 차이 안 보임

### Voxel mode (2026-04-20, 더 세밀한 3D 시각화)

`scripts/build-pet-voxels.py` + Three.js `Data3DTexture` 셰이더 구현:

1. **데이터 파이프** — Hansen NIfTI 직접 가져옴 → 18 receptor 각자 weighted z-score 평균 (Hansen `make_receptor_matrix.py` 로직 미러) → 2mm MNI152 grid (91×109×91) 재샘플 → uint8 양자화 → `public/data/pet_voxels.bin` 단일 binary (15.5 MB raw / ~5 MB gzip)
2. **로더** ([src/utils/pet-voxels.ts](../../src/utils/pet-voxels.ts)) — lazy fetch + per-receptor int8 채널 슬라이스 → `Data3DTexture` 업로드 (RedFormat, UnsignedByteType, LinearFilter). int8 → uint8 +128 shift는 dequantization offset에 fold해 셰이더는 multiply-add 한 번
3. **셰이더** ([BrainCortex.tsx](../../src/components/canvas/BrainCortex.tsx) + [Subcortical.tsx](../../src/components/canvas/Subcortical.tsx)) — vertex가 `vMni = position * 10.0` (mm/10 → mm) 전달, fragment에서 `mniToVoxelUVW`(FSL 2mm affine inverse)로 voxel UVW 계산, `sampler3D` 샘플 → uint8 × 255 × scale + offset = z-score → viridis. parcel mode 전환 가능 (mutually exclusive)
4. **Cerebellum gray-out** — `noPetData` flag (해당 piece의 regionId가 Hansen subcortex 매핑에 없을 때) → 셰이더에서 diffuse + emissive 모두 회색으로 강제. PET은 cerebellum을 reference 영역으로 쓰기 때문에 BPND ≈ 0 이라는 사실이 오해되지 않게

**정밀도 비교**:

| 모드 | Cortex 데이터 점 | Subcortex 표시 | 시각 효과 |
|---|---|---|---|
| Tier B parcel | DK 34/hemi (총 68) | 구조 1개당 단일 색 | sharp 영역 경계 |
| **Tier B voxel** | **2mm voxel** (~수십만/cortex) | **구조 안 vertex별 viridis** | **continuous gradient** |

raw 향상: 2mm vs 5cm = ~25× 위치 정밀도. 단 effective resolution은 PET smoothing 한계 ~6mm.

### 잔존 한계
- Cerebellum 보강: AHBA gene expression proxy로 가능하나 SUIT 28 lobule mesh 추가가 별도 sprint 필요. 현재는 회색 처리로 명시
- 절대 수량화는 여전히 BPND z-score (in vitro autoradiography 비교 필요)
- voxel 5 MB 추가 download (lazy, 첫 voxel mode 활성 시에만)

## 참고 링크

- [Lammertsma & Hume 1996 — SRTM (PubMed 9345505)](https://pubmed.ncbi.nlm.nih.gov/9345505/)
- [Logan et al. 1996 — DVR without blood (PubMed 8784228)](https://pubmed.ncbi.nlm.nih.gov/8784228/)
- [Turku PET Centre — Binding Potential](https://www.turkupetcentre.net/petanalysis/receptor_binding_potential.html)
- [Turku PET Centre — Reference region models](https://www.turkupetcentre.net/petanalysis/model_compartmental_ref.html)
- [Pinborg 2017 — Cerebellar heterogeneity 5HT (PMC5584698)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5584698/)
- [Wikipedia — PET](https://en.wikipedia.org/wiki/Positron_emission_tomography)
- [PET 65 years review — Springer 2024](https://link.springer.com/article/10.1007/s40766-024-00050-3)
- [Detectors in PET — PMC10082375](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082375/)
- [TOF PET update — PMC4287223](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4287223/)
- [White matter as alternative reference (Hirvonen 2009)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3059591/)
