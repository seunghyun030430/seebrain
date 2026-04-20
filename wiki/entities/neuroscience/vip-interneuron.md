---
type: entity
aka: [VIP interneuron, VIP+ GABAergic neuron, VIP cell, 피질 VIP 인터뉴런]
updated: 2026-04-21
last_confirmed: 2026-04-21
confidence: 0.9
sources_count: 6
tags: [neuron, interneuron, disinhibition, cortex, CGE, 5HT3aR]
sources:
  - "[[vip]]"
  - "[[vip-receptor]]"
  - "[[somatostatin-interneuron]]"
  - "[[gabaergic-interneuron]]"
  - "[[neuron-type-canon]]"
relations:
  uses: ["[[gaba]]", "[[vip]]"]
  depends_on: ["[[somatostatin-interneuron]]"]
---

# VIP 인터뉴런 (VIP Interneuron)

피질 GABA 뉴런 3대 계열(PV / SST / **VIP**) 중 하나. 다른 두 계열이 **medial ganglionic eminence (MGE)**에서 나오는 것과 달리, **VIP 뉴런은 caudal ganglionic eminence (CGE)**에서 발생하고 **5-HT3aR 계보**에 속한다. 피질 GABA 세포의 ≈10–15% (CGE-derived 계보의 대부분). "다른 억제 뉴런을 억제해서 pyramidal 세포를 간접 탈억제한다"는 단 한 문장으로 교과서적 disinhibition motif를 설명하는 주인공이다.

## 핵심 사실

- **빠른 전달물질**: [[gaba|GABA]]
- **peptide co-transmitter**: [[vip|VIP]] (필수), 일부는 CCK·ChAT·NPY co-expression
- **계보 / 발생**: CGE 유래, 5-HT3aR 계보
- **주 위치**: 피질 전반, 특히 **L2/3 농축**. hippocampus·amygdala·striatum에도 존재
- **주 morphology**: bipolar / bitufted
- **주 역할**: **disinhibition** (SST·일부 PV를 억제)
- **state marker**: ACh·5-HT·top-down cortex 입력 → reward / punishment / arousal / saliency에 공통 활성화

## 회로 포지션 — "억제를 억제한다"

### Canonical 3-노드 모티프 (L2/3 피질)

```text
 Top-down cortex, ACh, 5-HT ─► VIP ──⊣ SST ──⊣ Pyramidal dendrite
                                      │
                                      └──⊣ PV (weaker) ──⊣ Pyramidal soma
```

`──⊣` 은 GABAergic inhibition.

VIP 뉴런이 활성화되면 → SST 세포가 조용해짐 → pyramidal 세포의 원위 수상돌기 억제가 풀려 **dendritic integration·plasticity gate가 열린다**. 동시에 PV를 약하게 억제해 soma 발화도 촉진. 이 때문에 VIP 뉴런을 "cortical gain / plasticity gate"라고도 부른다.

### 2025 최신 — subtype × subtype 특화

2025년 연구들은 단일 VIP → SST 관계가 아니라 **VIP subtype × SST subtype 쌍별로 연결·단기 가소성이 다르다**는 점을 드러냈다:

- [J Neurosci 2025 (Mossner 외)](https://www.jneurosci.org/content/45/13/e0949242025): **sensory area별**로 VIP → SST short-term plasticity가 차등화
- [bioRxiv 2025-02](https://www.biorxiv.org/content/10.1101/2025.02.26.640383v1.full): **VIP subpopulation이 특정 SST subtype을 선택적 target** → "VIP-SST disinhibitory subcircuits"
- [J Physiol 2026 (Preuss 외)](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP288309): L5 PV와 L5 VIP 모두 L5 SST에 수렴, translaminar L2/3 VIP → L5 SST 연결이 강함
- [Sci Rep 2025](https://www.nature.com/articles/s41598-025-28227-8): expectation suppression에서 SST는 기대 입력에 feature-specific dendritic inhibition, VIP는 unexpected 입력에 disinhibition을 담당해 반대 역할

### Inhibitory vs disinhibitory — 항상 disinhibition만은 아님

VIP는 전통적으로 disinhibitory로 단순화되지만, [Front Cell Neurosci 2022 review](https://www.frontiersin.org/journals/cellular-neuroscience/articles/10.3389/fncel.2022.811484/full)는 피질 영역 간 VIP가 **direct inhibitory motif**도 같이 가져 neocortical area 간 communication을 양방향으로 조절한다고 정리. "항상 탈억제"는 과도한 단순화.

## 분자 마커 / 이질성

- **5-HT3aR⁺**: CGE-derived 전체 계열의 공통 마커
- **Calretinin (CR)⁺**: 피질 VIP 뉴런의 상당 부분. 쥐 V1 L2/3 기준 CR 세포의 ~35%가 VIP⁺ ([PMC 4067953](https://pmc.ncbi.nlm.nih.gov/articles/PMC4067953/))
- **CCK co-expression**: CR⁺ 세포 중 CCK⁺는 소수 — CCK 단독 basket cell 계열과 구별해야
- **ChAT co-expression**: 일부 VIP 뉴런은 bipolar cholinergic
- **NPY co-expression**: 소수
- **dynamic spine subpopulation**: [Nature Commun Biol 2022](https://www.nature.com/articles/s41003-022-03278-z) — VIP⁺ 내부에 가소성 높은 spine을 가진 특수 subpopulation 존재

## 기능 맥락

### 주의·각성·saliency gate

VIP 뉴런은 대뇌 피질 전체에서 **reward와 punishment 양쪽에 공통 활성화**되는 saliency signal을 전달한다 ([PMC 9683790](https://pmc.ncbi.nlm.nih.gov/articles/PMC9683790/)). 이 때문에 "피질 전반에 깔린 arousal/attention gate" 역할로 해석.

### 학습·가소성

SST 세포의 dendritic inhibition을 풀어주므로, associative learning·fear conditioning·motor skill 학습에서 critical period gate로 작동. ACh·5-HT 입력이 VIP를 활성화 → SST 억제 해제 → pyramidal dendrite가 입력을 통합·강화.

### 감각 처리

[eLife 2020 — mouse V1](https://elifesciences.org/articles/55130): VIP 뉴런은 **약하지만 특이적인 자극**에 대한 pyramidal 응답을 선택적으로 증폭. 강한 자극에는 상대적으로 덜 작용 → "signal amplification under low drive" 모델.

### 발달

VIP 뉴런 성숙은 critical period 개시·종료와 관련된다는 보고. 유전적 VIP 결핍 / VIP 뉴런 기능 이상 모델은 사회 행동·발성 이상을 보이며 자폐 스펙트럼 연구에서 자주 다룬다.

## 학술 주의점

- **"VIP-cre 라인"의 이질성**: VIP-IRES-cre는 전체 VIP 뉴런 분류에 유용하지만, 내부에 여러 subtype (CR+/CR-, CCK+/CCK-, ChAT+/ChAT-)을 함께 포함. 실험 결과를 "VIP 뉴런의 기능"으로 일반화할 때 조심.
- **"disinhibition = 흥분 촉진"이라는 자동 변환 금지**. 실제 net effect는 SST subtype·영역·task 맥락에 따라 gain up 또는 down 모두 가능.
- **영장류·인간 피질에서는 데이터가 상대적으로 빈약**. 대부분 mouse cortex 연구에 기초 — 번역에 주의.

## 우리 프로젝트에서의 쓰임

- **meso 뷰 canonical narrative**: [src/components/canvas/MesoView.tsx](../../src/components/canvas/MesoView.tsx)의 L2/3 단면에서 VIP → SST → Pyramidal 3-노드 motif를 기본 교수 시나리오로. "어떻게 피질이 주의 신호로 gain을 열고 닫는가"를 한 프레임에 담는다.
- **neurotransmitter panel 연결**: [src/components/ui/NeurotransmitterPanel.tsx](../../src/components/ui/NeurotransmitterPanel.tsx)에서 VIP peptide가 선택되면 VIP interneuron이 발현된 영역 (피질 광범위) + SCN을 하이라이트.
- **관련 비교축**: [[somatostatin-interneuron]], [[parvalbumin-interneuron]], [[gabaergic-interneuron]], [[pyramidal-neuron]]

## 참고

### 종합 리뷰

- [Inhibitory vs disinhibitory VIP motif in neocortex (Front Cell Neurosci 2022)](https://www.frontiersin.org/journals/cellular-neuroscience/articles/10.3389/fncel.2022.811484/full)
- [Common principles of VIP/CR disinhibitory circuits across cortical areas (PMC 2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7296096/)
- [Cortical GABAergic interneurons: cellular properties to circuits (PMC 2016)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4980915/)

### 최신 (2024–2026)

- [J Neurosci 2025 — VIP→SST short-term plasticity across sensory areas](https://www.jneurosci.org/content/45/13/e0949242025)
- [bioRxiv 2025-02 — specialized VIP-SST subcircuits](https://www.biorxiv.org/content/10.1101/2025.02.26.640383v1.full)
- [J Physiol 2026 — L5 SST inhibitory motifs](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP288309)
- [Sci Rep 2025 — SST/VIP opposite roles in expectation suppression](https://www.nature.com/articles/s41598-025-28227-8)

### 기능 / 분자 마커

- [Cortex-wide VIP response to reward/punishment (PMC 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9683790/)
- [VIP in V1 amplifies weak specific stimuli (eLife 2020)](https://elifesciences.org/articles/55130)
- [Calretinin interneuron review (PMC 2014)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4067953/)
- [Dynamic spine VIP subpopulation (Nat Commun Biol 2022)](https://www.nature.com/articles/s42003-022-03278-z)

### 내부

- [[neuron-type-canon]]
- [[neurotransmitter-canon-40]]
