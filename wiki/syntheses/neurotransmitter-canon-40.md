---
type: synthesis
aka: [40 neurotransmitters, transmitter canon, neurotransmitter wiki, 주요 신경전달물질 40]
sources:
  - "[[neurotransmitter-atlas-research]]"
  - "[[overview]]"
  - "[[desikan-killiany-atlas]]"
  - "[[fsaverage6]]"
related:
  - "[[reference-platforms]]"
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 4
filed_from_query: true
---

# 주요 신경전달물질 40 — 최신 학술 팩트 위키

`[[neurotransmitter-atlas-research]]`를 바탕으로, SeeBrain에서 우선 지원할 만한 **40개 canonical transmitter/modulator**를 한 페이지에 정리한 카탈로그다. 고전적 빠른 시냅스 전달물질, monoamine, acetylcholine, 주요 neuropeptide, gasotransmitter, purinergic, endocannabinoid, trace amine, melatonin까지 포함한다.

> [!note] inferred
> **"정확히 40개"는 학계 표준 숫자가 아니라 SeeBrain용 큐레이션 숫자**다. 이유는 두 가지다: (1) UI/atlas에 넣기 좋은 폭을 유지해야 하고, (2) 현재 문헌은 "고전적 neurotransmitter"와 "neuromodulator / neuropeptide / hormone-like messenger"의 경계를 엄밀히 하나로 통일하지 않는다.

## 한 줄 요약

2026년 4월 기준, 인간 뇌 whole-brain atlas 관점에서 보면 **고전적 transmitter 쪽은 Hansen et al. 2022 PET receptor atlas**, **neuropeptide 쪽은 Ceballos et al. 2026 neuropeptide receptor atlas**가 핵심 축이다. 따라서 SeeBrain은 "전달물질 자체"와 "수용체 분포 / 영향 근거"를 분리해 보여주는 것이 학술적으로 가장 정직하다.

## 2026 업데이트 메모

- **2022**: [Hansen et al. 2022](https://www.nature.com/articles/s41593-022-01186-3) 가 **19개 receptor / transporter, 9개 transmitter system, 1,238명 healthy participants** 기반 PET atlas를 공개했다. SeeBrain의 Tier B heatmap에 가장 직접적으로 연결된다.
- **2026-03**: [Ceballos et al. 2026](https://www.nature.com/articles/s41593-026-02236-w) 가 **38개 neuropeptide receptor gene, 14개 peptide family, 455개 whole-brain region** 기반 atlas를 제시했다. neuropeptide 계열을 이제 "그림 설명"이 아니라 atlas candidate로 다룰 수 있다.
- **2024-01-02**: [TAAR1 구조 논문](https://pubmed.ncbi.nlm.nih.gov/38168118/) 으로 trace amine 계열의 분자적 타당성이 더 단단해졌지만, **임상 효능은 아직 mixed**다. [2024 living systematic review](https://pubmed.ncbi.nlm.nih.gov/39036710/) 기준 TAAR1 agonist는 promising하지만 아직 확정적 표준 치료는 아니다.
- **2025-05**: [Kisspeptin fiber/receptor 지도 연구](https://pubmed.ncbi.nlm.nih.gov/40065551/) 는 kisspeptin을 생식 축에만 묶기 어렵고, state control / sensory processing과도 연결된다는 점을 강화했다.
- **2025-07-24**: [MCH review](https://pubmed.ncbi.nlm.nih.gov/40806293/) 는 MCH를 단순 식욕 peptide가 아니라 reward-motivated behavior와 emotional regulation의 핵심 hypothalamic peptide로 재정리한다.

## 해석 규칙

- **Atlas A**: 사람 뇌에서 이미 공개된 PET receptor / transporter atlas와 직접 연결 가능
- **Atlas B**: 2026 neuropeptide receptor atlas 또는 강한 회로/분포 문헌이 있어 다음 단계 후보
- **Atlas C**: SeeBrain에서는 우선 curated 설명형으로 두는 편이 안전

또한 다음 경고를 항상 붙인다:

1. **receptor density ≠ transmitter influence**
2. **PET 값은 absolute count가 아니라 relative binding / relative density**
3. **한 region 1값은 layer-specific gradient를 잃는다**

## Canonical 40

표의 첫 열은 개별 원천 지식 entity 페이지로 연결된다.

### 1. 빠른 시냅스 전달물질

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[glutamate|Glutamate]] / 글루타메이트 | 피질 pyramidal neuron, 시상 relay | AMPA, NMDA, Kainate, mGluR | 인간 대뇌의 주 흥분성 transmitter | A |
| [[gaba|GABA]] / 감마아미노뷰티르산 | 피질 interneuron, MSN, Purkinje | GABA-A, GABA-B | 인간 대뇌의 주 억제성 transmitter | A |
| [[glycine|Glycine]] / 글라이신 | 척수, 뇌간, 망막 | GlyR, NMDA co-agonist site | 하부 CNS 억제와 NMDA 보조활성에 중요 | C |

### 2. Monoamine

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[dopamine|Dopamine]] / 도파민 | VTA, SNc, arcuate nucleus | D1-like, D2-like | 보상 예측 오류, 동기, 운동 개시 | A |
| [[norepinephrine|Norepinephrine]] / 노르에피네프린 | locus coeruleus | alpha1/2, beta1-3 | 각성, vigilance, stress gain control | A |
| [[epinephrine|Epinephrine]] / 에피네프린 | medullary C1/C2 group | alpha/beta adrenergic | CNS 내 존재는 적고 human cortex atlas value는 낮음 | C |
| [[serotonin|Serotonin]] / 세로토닌 | raphe nuclei | 5-HT1-7 | 기분, 수면, 식욕, sensory gating | A |
| [[histamine|Histamine]] / 히스타민 | tuberomammillary nucleus | H1-4 | 각성 유지와 arousal switching | A |

### 3. Cholinergic

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[acetylcholine|Acetylcholine]] / 아세틸콜린 | NBM, septal nuclei, PPT/LDT, striatal interneuron | nAChR, M1-5 | attention, memory encoding, REM switching의 핵심 | A |

### 4. Major Neuropeptide

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[substance-p|Substance P]] / 물질 P | DRG, striatum, raphe | NK1 | pain transmission과 neuroinflammation 대표 peptide | B |
| [[enkephalin|Enkephalin]] / 엔케팔린 | striatal D2 MSN, brainstem, spinal cord | delta-opioid, mu-opioid | endogenous analgesia, stress buffering | B |
| [[beta-endorphin|beta-Endorphin]] / 베타엔돌핀 | arcuate POMC neuron | mu-opioid | reward-linked analgesia와 stress regulation | B |
| [[dynorphin|Dynorphin]] / 다이놀핀 | striatal D1 MSN, hypothalamus | kappa-opioid | aversion, stress dysphoria, dopamine brake | B |
| [[crh|CRH / CRF]] / 부신피질자극호르몬방출호르몬 | PVN, amygdala | CRHR1, CRHR2 | HPA axis 시작점. 불안/스트레스 회로의 기준축 | B |
| [[oxytocin|Oxytocin]] / 옥시토신 | PVN, SON | OXTR | social salience, parturition, lactation, limbic modulation | B |
| [[vasopressin|Vasopressin]] / 바소프레신 | PVN, SON | V1a, V1b, V2 | osmotic control + social memory + stress modulation | B |
| [[orexin|Orexin]] / 오렉신 | lateral/perifornical hypothalamus | OX1R, OX2R | wake stability. 결핍은 narcolepsy와 직결 | B |
| [[npy|NPY]] / 신경펩타이드 Y | arcuate nucleus, cortical interneuron | Y1, Y2, Y5 | feeding drive, stress resilience, anxiolysis 축 | B |
| [[cck|CCK]] / 콜레시스토키닌 | cortex, hippocampus, limbic circuits | CCK-A, CCK-B | satiety, memory modulation, anxiety coupling | B |
| [[somatostatin|Somatostatin]] / 소마토스타틴 | SST+ interneuron, hypothalamus | SSTR1-5 | dendritic inhibition과 cortical microcircuit tuning | B |
| [[vip|VIP]] / 혈관활성장펩타이드 | VIP+ interneuron, SCN | VPAC1, VPAC2 | disinhibition microcircuit + circadian phase control | B |
| [[galanin|Galanin]] / 갈라닌 | LC, raphe, hypothalamus | GAL1-3 | monoamine co-transmission, mood, neuroprotection | B |
| [[neurotensin|Neurotensin]] / 뉴로텐신 | hypothalamus, VTA | NTSR1-3 | dopamine system gating과 analgesia | B |
| [[pacap|PACAP]] / 뇌하수체아데닐산고리화효소활성화폴리펩타이드 | hypothalamus, parabrachial, cortical stress circuits | PAC1, VPAC1, VPAC2 | endocrine stress limb와 behavioral stress limb를 분리해 설명하는 데 중요 | B |
| [[mch|MCH]] / 멜라닌응축호르몬 | lateral hypothalamus | MCHR1 | feeding peptide를 넘어 reward-motivated behavior와 memory까지 연결 | B |
| [[kisspeptin|Kisspeptin]] / 키스펩틴 | arcuate, RP3V, extra-hypothalamic fibers | KISS1R | reproduction 핵심이지만 2025 연구로 state control/감각 처리까지 확장 | B |
| [[neurokinin-b|Neurokinin B]] / 뉴로키닌 B | arcuate KNDy neuron | NK3R | GnRH pulse generation과 hypothalamic rhythm control의 핵심 | B |
| [[cart|CART]] / 코카인-암페타민조절전사체 펩타이드 | hypothalamus, accumbens-linked circuits | receptor 미확정 | reward, feeding, stress resilience 후보 peptide | C |

### 5. Gasotransmitter

| EN / KO | 주 source | 대표 receptor / mechanism | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[nitric-oxide|Nitric Oxide]] / 산화질소 | nNOS+ neuron | sGC -> cGMP | 역행 신호와 synaptic plasticity의 대표 가스전달체 | C |
| [[carbon-monoxide|Carbon Monoxide]] / 일산화탄소 | heme oxygenase-2 | sGC, ion channel modulation | CNS messenger로 제안되지만 human atlas 근거는 약함 | C |
| [[hydrogen-sulfide|Hydrogen Sulfide]] / 황화수소 | CBS, CSE, 3-MST | S-sulfhydration, NMDA modulation | neuroprotection과 inflammation modulation 후보지만 정의는 아직 논쟁적 | C |

### 6. Purinergic

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[atp|ATP]] / 아데노신삼인산 | 다수 시냅스의 co-release | P2X, P2Y | fast co-transmission과 glia-neuron signaling 핵심 | C |
| [[adenosine|Adenosine]] / 아데노신 | extracellular ATP breakdown | A1, A2A, A2B, A3 | sleep pressure와 fatigue signal의 대표 분자. 카페인 표적 | C |

### 7. Endocannabinoid

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[anandamide|Anandamide]] / 아난다마이드 (AEA) | postsynaptic on-demand synthesis | CB1, CB2, TRPV1 관련 | tonic mood/pain modulation에 강하고 stress literature가 풍부 | A |
| [[two-ag|2-AG]] / 2-아라키도노일글리세롤 | postsynaptic DAGL pathway | CB1 > CB2 | 주된 retrograde endocannabinoid. DSI/DSE 표준 분자 | A |

### 8. Trace Amine

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[beta-phenethylamine|beta-Phenethylamine]] / 페닐에틸아민 (PEA) | low-abundance endogenous amine | TAAR1 | monoamine tone 조절의 endogenous ligand | C |
| [[tyramine|Tyramine]] / 타이라민 | low-abundance endogenous amine | TAAR1 | TAAR1 활성의 대표 endogenous amine 중 하나 | C |
| [[tryptamine|Tryptamine]] / 트립타민 | low-abundance endogenous amine | TAAR1 | serotonergic/trace amine 축의 bridge 분자 | C |
| [[octopamine|Octopamine]] / 옥토파민 | mammalian brain에서는 매우 미량 | TAAR1 관련 | 포유류 CNS에서는 minor. 교육용 카탈로그로만 채택 | C |

### 9. 기타 주요 조절분자

| EN / KO | 주 source | 대표 receptor | 핵심 팩트 | Atlas |
|---|---|---|---|---|
| [[melatonin|Melatonin]] / 멜라토닌 | pineal gland | MT1, MT2 | circadian entrainment과 night signal의 기준 분자 | C |

## SeeBrain 적용 우선순위

### 바로 atlas에 얹을 1차 후보

- **Glutamate, GABA, dopamine, norepinephrine, serotonin, histamine, acetylcholine**
- **Anandamide / 2-AG** 는 직접 분자 atlas라기보다 **CB1** 중심 receptor atlas를 통해 간접 표현
- **Opioid 계열 peptide** 는 MOR/KOR PET와 peptide 서술을 분리해 연결

### 다음 단계 후보

- **Oxytocin, vasopressin, orexin, NPY, CCK, VIP, PACAP, MCH, kisspeptin**
- 이유: 2026 neuropeptide receptor atlas 이후 "막연한 기능 요약"을 넘어서 **공간 분포 근거**를 붙일 수 있음

### 설명형으로만 두는 편이 안전한 항목

- **Epinephrine, CO, H2S, octopamine, CART, melatonin**
- 이유: human brain parcel atlas와 일대일로 안정적으로 매칭하기 아직 어렵거나, CNS 내 transmitter로서의 비중이 상대적으로 작다

## 제외한 후보들

이번 40에는 넣지 않았지만 후속 후보로 남겨둘 가치가 큰 것들:

- **Relaxin-3**
- **CGRP**
- **MCH와 짝으로 보는 orexin co-systems의 세부 subtype**
- **Angiotensin II / GLP-1 같은 brain-gut/endocrine interface peptide**

## 위키용 표기 원칙

- 한국어를 제목·본문 기본값으로 두고, 영어는 검색용 alias처럼 병기
- `transmitter`와 `receptor density`를 같은 레이어로 서술하지 말 것
- UI에서는 **"생산 source"**, **"주 receptor"**, **"atlas 근거 등급"** 세 칸을 분리할 것

## 참고 링크

- [Hansen et al. 2022 — PET receptor atlas](https://www.nature.com/articles/s41593-022-01186-3)
- [Ceballos et al. 2026 — neuropeptide receptor atlas](https://www.nature.com/articles/s41593-026-02236-w)
- [Molecular basis of human TAAR1 activation (2024)](https://pubmed.ncbi.nlm.nih.gov/38168118/)
- [TAAR1 agonism for psychosis: living systematic review (2024)](https://pubmed.ncbi.nlm.nih.gov/39036710/)
- [Kisspeptin fiber and receptor distribution analysis (2025)](https://pubmed.ncbi.nlm.nih.gov/40065551/)
- [Melanin-Concentrating Hormone review (2025)](https://pubmed.ncbi.nlm.nih.gov/40806293/)
- [PACAP controls endocrine and behavioral stress responses via separate circuits (2023)](https://pubmed.ncbi.nlm.nih.gov/37881538/)
- [PACAP regulates stress responses via CRF neurons in PVN (2024)](https://pubmed.ncbi.nlm.nih.gov/39472527/)
- [CCK review in CNS and neurodegeneration (2024)](https://pubmed.ncbi.nlm.nih.gov/38346453/)
- [MT1/MT2 melatonin receptor localization review (2024)](https://pubmed.ncbi.nlm.nih.gov/38606787/)

## 관련 내부

- [[neurotransmitter-atlas-research]] — 구현 관점 리서치 메모
- [[overview]] — 현재 렌더/데이터 파이프라인 상태
- [[desikan-killiany-atlas]] — parcel 단위 atlas 연동 기준
