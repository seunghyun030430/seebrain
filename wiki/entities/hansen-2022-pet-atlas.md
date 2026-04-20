---
type: entity
aka: [Hansen 2022, Hansen receptor atlas, hansen_receptors, 19-receptor PET map]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 4
sources:
  - "[[pet-measurement-physics]]"
relations:
  uses: []
  depends_on: []
tags: [dataset, pet, receptor, atlas, hansen]
---

# Hansen 2022 PET Receptor Atlas (Hansen 수용체 아틀라스)

캐나다 McGill 대학 Justine Hansen과 Bratislav Misic 연구실이 2022년 *Nature Neuroscience*에 공개한 **인간 뇌의 19개 수용체·트랜스포터 PET 밀도 지도**. 수십 개 전임 PET 연구를 한 좌표계(MNI152)로 재정렬·표준화해, **9개 신경전달물질계 × 약 1,200 subjects**를 하나의 공통 프레임에 통합한 최초의 종합 atlas이다. PET receptor mapping 분야의 de-facto 표준 재료가 되어, 이후 수많은 2차 연구(gene–receptor 상관, functional connectivity–receptor 교차, 질환군 차이)가 이 데이터를 재사용하고 있다.

## 개요와 배경

PET(양전자 방출 단층촬영)으로 측정한 단일 수용체 지도는 2000년대부터 꾸준히 축적되었으나, 연구마다 **다른 스캐너·다른 코호트·다른 reference region·다른 parcellation**을 썼기 때문에 직접 비교가 어려웠다. Hansen 등은 전 세계 40여 실험실의 공개 또는 요청 가능한 tracer map을 모아:

1. 원본 voxel 단위 NIfTI를 MNI152 공통 좌표계로 통일
2. tracer마다 non-zero brain voxel에 대해 z-score 정규화
3. 같은 수용체를 여러 tracer로 잰 경우 subject 수 N을 가중치로 가중평균
4. Cammoun scale033 파셀레이션 및 Desikan-Killiany 변환본을 부산물로 배포

이 과정을 거쳐 생긴 **하나의 표준화된 다중수용체 상대 밀도 텐서**가 Hansen 2022 atlas의 핵심이다. 라이선스 혼합(map 출처별 CC BY / CC BY-NC-SA / CC0 / MIT)과 개별 논문 인용 의무를 제외하면 학술 목적 공개 자산이다.

## 집계된 19개 수용체·트랜스포터 (9 transmitter system)

| 시스템 | 분자 | 대표 tracer |
|---|---|---|
| Serotonin | 5-HT1A, 5-HT1B, 5-HT2A, 5-HT4, 5-HT6, 5-HTT | [¹¹C]WAY-100635, [¹¹C]P943, [¹¹C]Cimbi-36, [¹¹C]SB207145, [¹¹C]GSK215083, [¹¹C]DASB |
| Dopamine | D1, D2, DAT | [¹¹C]SCH23390, [¹⁸F]FLB-457, [¹²³I]FP-CIT (SPECT) |
| Norepinephrine | NET | [¹¹C]MRB |
| Acetylcholine (nicotinic) | α4β2 | [¹⁸F]flubatine |
| Acetylcholine (muscarinic) | M1 | [¹¹C]LSN-3172176 |
| Acetylcholine (vesicular transporter) | VAChT | [¹⁸F]FEOBV |
| Glutamate | mGluR5 | [¹¹C]ABP688 |
| GABA | GABA-A (benzodiazepine site) | [¹¹C]flumazenil |
| Histamine | H3 | [¹¹C]CBAN |
| Cannabinoid | CB1 | [¹¹C]OMAR |
| Opioid | μ-opioid (MOR) | [¹¹C]carfentanil |

각 tracer의 subject 수 N은 4명(VAChT Tuominen)부터 204명(MOR Kantonen)까지 편차가 크다. D1(N=13), H3(N=8), VAChT(N=4+5+18)는 특히 통계력이 약하고, 이후 2024년 neuromaps 확장에서 더 큰 N 연구로 보완되는 움직임이 있다.

## 데이터 포맷과 배포

- **NIfTI voxel map** — 각 tracer에 대해 별도 `.nii(.gz)` 파일, 파일명 컨벤션은 `{receptor}_{tracer}_hc{N}_{author}` 예: `5HT1a_way_hc36_savli.nii` ([hansen_receptors 리포](https://github.com/netneurolab/hansen_receptors))
- **파셀레이션 CSV** — Cammoun scale033 기반이지만 같은 저자 그룹이 Desikan-Killiany 변환본도 배포. 68 cortex DK rows × 18 receptors + 15-region subcortex ([hansen_gene-receptor 리포](https://github.com/netneurolab/hansen_gene-receptor))
- **단위** — voxel/parcel 모두 **z-score 상대 밀도**. 원본 Bq/mL 정량값 아님
- **공간** — MNI152 (주로 1mm 또는 2mm grid)

## 공간 해상도와 "effective resolution"

원본 NIfTI는 1-2mm grid지만 **effective spatial resolution은 약 6mm**로 간주된다. 이유는:

1. 대부분 원본 PET 스캐너의 intrinsic resolution이 4-5mm
2. voxel 단위 분석을 위해 8-10mm FWHM Gaussian smoothing을 거의 항상 적용
3. 여러 subject 평균 시 registration error가 추가로 누적

따라서 Hansen atlas에서 수 mm 스케일의 작은 핵(VTA, raphe nuclei, locus coeruleus)을 분리해 보는 것은 불가능하고, parcel 평균이 가장 안정적인 해석 단위이다.

## Cerebellum 부재

대부분의 PET receptor 연구가 **소뇌를 reference region**(해당 receptor가 거의 없다는 가정으로 binding potential의 0점)으로 쓰기 때문에, Hansen atlas에서 cerebellum voxel은 대체로 값 0 또는 비어있다. 이는 측정 실패가 아니라 원리적 한계이며, 5HT·opioid 일부 연구에서 cerebellar hemisphere의 실제 receptor 존재가 보고되면서 reference 가정 자체가 약한 결함이 된다. 이후 Tuncel 2024 SV2A atlas가 동맥 채혈 + autoradiography 보정으로 cerebellum 절대 정량화의 첫 대규모 사례를 제시했다.

## 집계 방법론의 특이점

- **z-score 정규화** — 각 tracer 내부에서만 z-score. 따라서 tracer 간 "절대 비교"는 불가 (한 영역에서 "5HT1a가 D2보다 많다"는 식의 해석은 z-score만으로 정당화되지 않음)
- **가중 평균 시 subject 중심** — 여러 tracer로 잰 수용체(예: 5HT1B는 Savli N=22 + Gallezot N=65)는 subject N 가중평균. tracer 자체의 친화도 차이는 무시
- **endogenous occupancy 고려 없음** — 살아있는 사람의 receptor는 자기 transmitter가 일부 점유하고 있어 PET이 측정하는 건 "점유 안 된 available receptor". atlas 값은 이 미점유분의 상대량

## 한계 (dataset-intrinsic)

1. **소규모 N** — D1(N=13), H3(N=8), VAChT(N≈9-18/cohort) 등 일부 tracer는 개인간 변이가 크다
2. **약 6mm effective resolution** — 작은 brainstem·thalamic 핵 분리 불가
3. **상대값(z-score)만 제공** — 절대 pmol/mL 수준의 정량은 in vitro autoradiography 비교가 별도 필요
4. **Cerebellum 공백** — reference region 가정의 원리적 결과
5. **Tracer selectivity spillover** — D2/D3 분리 어려움, 5HT2a tracer가 5HT2c에도 약결합, GABA-A 벤조다이아제핀 site가 α1 subunit에 치우침 등
6. **라이선스 혼합** — map마다 CC BY / CC BY-NC-SA / CC0 / MIT 섞여 있어 재배포 시 개별 map 조건 확인 필수

## 후속 연구와 교체 흐름

Hansen 2022 이후 수년간 **특정 수용체에서 더 큰 N·더 높은 해상도 데이터**가 단독 atlas 또는 neuromaps catalog 항목으로 공개되었다. 대표적으로:

- **D2** — [malen2022-raclopride](https://netneurolab.github.io/neuromaps/) N=156, Hansen의 alakurtti(N=7) 대체 가능
- **SV2A 시냅스 밀도** — Tuncel 2024 N=33, HRRT 1.22mm voxel, 절대 pmol/mL
- **GABA-A α5 subunit** — Lukow 2022 [¹¹C]Ro15-4513, Hansen의 α1-중심 flumazenil과 상보적
- **TSPO (microglia), COX-1 (신경염증)** — Lois 2018, Kim 2020

따라서 Hansen 2022는 "역사적 통합 스냅샷"의 성격이 강해지고 있으며, 장기적으로는 [[neuromaps-toolbox|neuromaps]]가 더 넓은 catalog로 승계하는 추세다.

## 참고

- 논문: Hansen JY, Shafiei G, Markello RD, Smart K, Cox SML, Nørgaard M, Beliveau V, Wu Y, Gallezot JD, Aumont É, Servaes S, Scala SG, DuBois JM, Wainstein G, Bezgin G, Funck T, Schmitz TW, Spreng RN, Galovic M, Koepp MJ, Duncan JS, Coles JP, Fryer TD, Aigbirhio FI, McGinnity CJ, Hammers A, Soucy JP, Baillet S, Guimond S, Hietala J, Bédard MA, Leyton M, Kobayashi E, Rosa-Neto P, Ganz M, Knudsen GM, Palomero-Gallagher N, Shine JM, Carson RE, Tuominen L, Dagher A, Misic B. (2022). Mapping neurotransmitter systems to the structural and functional organization of the human neocortex. *Nature Neuroscience* 25(11):1569–1581. [doi:10.1038/s41593-022-01186-3](https://doi.org/10.1038/s41593-022-01186-3)
- 원본 NIfTI: [netneurolab/hansen_receptors](https://github.com/netneurolab/hansen_receptors)
- 파셀레이티드 CSV: [netneurolab/hansen_gene-receptor](https://github.com/netneurolab/hansen_gene-receptor)
- 통합 catalog: [[neuromaps-toolbox]]에서 Hansen 포함 post-2022 확장 포함
- 측정 물리: [[pet-measurement-physics]] — 왜 z-score이고 cerebellum이 비는지의 원리
- 관련 데이터셋: [[sv2a-atlas-tuncel-2024]] · [[julich-brain-atlas]] · [[openneuropet]]
