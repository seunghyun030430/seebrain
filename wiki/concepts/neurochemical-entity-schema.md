---
type: concept
aka: [neurochemical schema, transmitter schema, receptor schema, neuron schema]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 3
tags: [schema, neurotransmitter, receptor, neuron]
sources:
  - "[[neurotransmitter-canon-40]]"
  - "[[receptor-family-canon]]"
  - "[[neuron-type-canon]]"
---

# Neurochemical Entity Schema

SeeBrain에서 신경전달물질, 수용체, 뉴런 문서를 서로 연결하고, 나중에 코드의 정적 데이터 파일로도 내릴 수 있게 하기 위한 공용 스키마다.

## 왜 필요한가

- 지금은 위키 문서가 먼저 늘어나고 있다
- 이후 `src/data/` 계열 파일이 늘어나면 문서와 코드가 어긋나기 쉽다
- 따라서 **문서 엔티티 -> 코드 엔티티**로 옮길 때 공통 필드 집합이 있어야 한다

## 1. Transmitter 스키마

권장 필드:

```yaml
id: string
nameKo: string
nameEn: string
aka: string[]
class: amino_acid | monoamine | acetylcholine | neuropeptide | gasotransmitter | purinergic | endocannabinoid | trace_amine | other
chemicalFamily: string
structureSummary: string
precursorOrSynthesis: string
storageReleaseMode: string
degradationOrClearance: string
primarySources: string[]
receptorFamilies: string[]
relatedNeurons: string[]
atlasTier: A | B | C
```

현재 문서 대응:

- 화학 정보: 각 transmitter entity의 `## 화학적 특성과 구조`
- receptor 연결: `## 관련 수용체`
- neuron 연결: `## 관련 뉴런`

## 2. Receptor 스키마

권장 필드:

```yaml
id: string
nameKo: string
nameEn: string
aka: string[]
receptorClass: ion_channel | gpcr | mixed | other
ligands: string[]
subtypes: string[]
signalingSummary: string
timescale: fast | slow | mixed
relatedTransmitters: string[]
relatedNeurons: string[]
```

예시 후보 코드 파일:

```ts
src/data/receptors.ts
```

## 3. Neuron 스키마

권장 필드:

```yaml
id: string
nameKo: string
nameEn: string
aka: string[]
neuronClass: projection | interneuron | peptide_neuron | relay | modulatory
primaryTransmitters: string[]
markerGenesOrPeptides: string[]
mainRegions: string[]
morphologySummary: string
mainFunctions: string[]
relatedReceptors: string[]
```

예시 후보 코드 파일:

```ts
src/data/neurons.ts
```

## 문서와 코드의 매핑 원칙

- 위키 문서는 서술형 원천 지식
- 코드 파일은 렌더/UI에 필요한 정규화된 최소 필드 집합
- 코드에는 짧은 문자열과 stable id를 두고, 긴 설명은 위키에 남긴다

## 링크 규칙

- transmitter -> receptor는 family 단위 링크를 우선
- transmitter -> neuron은 세포형/핵 단위 링크를 우선
- receptor -> ligand / neuron, neuron -> transmitter / receptor는 모두 역링크 가능하게 유지

## 관련 내부

- [[neurotransmitter-canon-40]]
- [[receptor-family-canon]]
- [[neuron-type-canon]]
