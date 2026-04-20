---
type: entity
aka: [Hansen 2022, Hansen receptor atlas, hansen_receptors, 19-receptor PET map]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 4
sources:
  - "[[neurotransmitter-atlas-research]]"
  - "[[pet-measurement-physics]]"
  - "[[pet-landscape-2024-2026]]"
relations:
  uses:
    - "[[pet-measurement-physics]]"
    - "[[desikan-killiany-atlas]]"
  depends_on: []
tags: [dataset, pet, receptor, atlas, hansen]
---

# Hansen 2022 PET Receptor Atlas (Hansen 수용체 아틀라스)

SeeBrain 현 PET overlay의 1차 데이터 출처. [Hansen et al. 2022 *Nature Neuroscience*](https://www.nature.com/articles/s41593-022-01186-3)가 기존 공개 PET 스터디들을 한 프레임으로 모아 **9개 신경전달물질 · 19개 수용체/트랜스포터**의 density map을 MNI152에 통합한 최초의 종합 atlas. 전 세계 40+ 랩이 기여한 **N ≈ 1,200 subjects** 데이터.

## 핵심 사실

- **통합 범위**: 19 receptor/transporter (5HT1a·5HT1b·5HT2a·5HT4·5HT6·5HTT·α4β2·CB1·D1·D2·DAT·GABA-A·H3·M1·mGluR5·MOR·NET·VAChT + [[build-pet-voxels]]은 이 중 18개 사용, spreng N=3 VAChT 제외)
- **집계 방식**: tracer마다 z-score across non-zero brain voxel → 같은 receptor의 여러 tracer는 subject N으로 weighted average. 따라서 결과는 **상대 density** (raw Bq/ml 아님)
- **공간 해상도**: 원본 NIfTI MNI152 (대부분 1mm 또는 2mm grid). **Effective resolution ~6mm** — 출처 스캐너 대부분 ~4-5mm에 Gaussian smoothing 추가
- **파셀레이트 CSV**: Cammoun scale033 기반이지만 repo가 DK 변환본도 배포 — **68 cortex DK rows × 18 receptors** + 별도 15-region subcortex CSV
- **Cerebellum 없음**: 거의 모든 tracer가 소뇌를 reference region (BPND ≈ 0)으로 썼기 때문에 데이터 자체가 비어있음
- **라이선스**: map별로 혼합 — CC BY / CC BY-NC-SA / CC0 / MIT. 각 receptor 원 논문 인용 필수

## 데이터 출처 (2 repos)

| Repo | 파일 | 용도 |
|---|---|---|
| [netneurolab/hansen_receptors](https://github.com/netneurolab/hansen_receptors) | `data/PET_nifti_images/*.nii(.gz)` | voxel pipeline (원본) |
| [netneurolab/hansen_gene-receptor](https://github.com/netneurolab/hansen_gene-receptor) | `data/PET_receptors.csv`, `PET_receptors_subcortex.csv` | parcel pipeline (z-score) |

NIfTI 파일명 컨벤션: `{receptor}_{tracer}_hc{N}_{author}.nii(.gz)` (예: `5HT1a_way_hc36_savli.nii` = 5HT1a, [¹¹C]WAY-100635, 36 healthy, Savli lab).

## 18 receptor 구성 (SeeBrain 사용)

```
5HT1a  [¹¹C]WAY-100635         hc36  Savli
5HT1b  [¹¹C]P943               hc22+65  Savli·Gallezot
5HT2a  [¹¹C]Cimbi-36           hc29  Beliveau
5HT4   [¹¹C]SB207145           hc59  Beliveau
5HT6   [¹¹C]GSK215083          hc30  Radhakrishnan
5HTT   [¹¹C]DASB               hc100  Beliveau
A4B2   [¹⁸F]flubatine          hc30  Hillmer
CB1    [¹¹C]OMAR               hc77  Normandin
D1     [¹¹C]SCH23390           hc13  Kaller
D2     [¹⁸F]FLB-457            hc37+55  Smith·Sandiego   *N 작음*
DAT    [¹²³I]FP-CIT (SPECT)    hc174  Dukart
GABAa  [¹¹C]flumazenil         hc16  Nørgaard
H3     [¹¹C]CBAN               hc8  Gallezot              *N 매우 작음*
M1     [¹¹C]LSN-3172176        hc24  Naganawa
mGluR5 [¹¹C]ABP688             hc22+28+73  Rosaneto·Dubois·Smart
MOR    [¹¹C]carfentanil        hc204  Kantonen
NET    [¹¹C]MRB                hc77  Ding
VAChT  [¹⁸F]FEOBV              hc4+5+18  Tuominen·Bédard·Aghourian   *N 작음*
```

## 한계 (→ [[pet-landscape-2024-2026]]에서 극복 자산 정리)

1. **Cerebellum 빈칸** — reference region 가정 때문에 0. [[sv2a-atlas-tuncel-2024|SV2A atlas (Tuncel 2024)]]가 cerebellum 절대 정량 대체 후보
2. **Small N 항목** — D1(N=13), H3(N=8), VAChT(N=4+5+18), D2(N=7 alakurtti — SeeBrain은 smith+sandiego 조합만 사용). [[neuromaps-toolbox|neuromaps]] `malen2022-raclopride` D2 N=156로 교체 가능
3. **~6mm effective resolution** — 작은 핵(VTA·raphe·LC) 분리 불가
4. **z-score 상대값** — 절대 pmol/mL 아님. 영역 간 순위만 신뢰. Hansen 이후 SV2A atlas이 autoradiography calibration으로 절대 수량화 선례 세움
5. **Tracer selectivity spillover** — D2/D3 분리 어려움, 5HT2a tracer가 5HT2c에도 약결합 등

## 우리 프로젝트에서의 쓰임

### Parcel 모드 (Tier B, 2026-04-17)
- [scripts/build-pet-receptors.mjs](../../scripts/build-pet-receptors.mjs) — hansen_gene-receptor CSV → `public/data/pet_receptors.json` (~35 KB)
- DK cortex 34/hemi (68 rows) + subcortex 14 + brainstem 1
- [[pet-measurement-physics#우리-프로젝트seebrain에서의-쓰임|parcel → vertex color]]

### Voxel 모드 (2026-04-20)
- [scripts/build-pet-voxels.py](../../scripts/build-pet-voxels.py) — hansen_receptors NIfTI → 2mm MNI152 grid (91×109×91) × 18 채널 → uint8 quantize → `public/data/pet_voxels.bin` (~15.5 MB raw / ~5 MB gzip)
- Three.js `Data3DTexture` 셰이더 샘플링
- Meta: `pet_voxels_meta.json` — affine·scale·offset·citation

### Gray-out 정책
Cerebellum·해당 데이터 없는 subcortex piece는 [[render-architecture#braincortex|셰이더]]에서 `noPetData` flag로 회색 강제. "측정 0"과 "데이터 없음"이 시각적으로 구분.

## 참고

- 논문: Hansen JY et al. (2022). Mapping neurotransmitter systems to the structural and functional organization of the human neocortex. *Nat Neurosci* 25(11):1569-1581
- 코드: [hansen_receptors](https://github.com/netneurolab/hansen_receptors), [hansen_gene-receptor](https://github.com/netneurolab/hansen_gene-receptor)
- 내부: [[pet-measurement-physics]] · [[neurotransmitter-atlas-research]] · [[pet-landscape-2024-2026]]
- 관련 데이터셋: [[sv2a-atlas-tuncel-2024]] · [[neuromaps-toolbox]] · [[julich-brain-atlas]]
