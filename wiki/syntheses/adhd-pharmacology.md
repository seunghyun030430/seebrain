---
type: synthesis
aka: [ADHD pharmacology, ADHD 약물, stimulants, 주의력결핍 과잉행동장애 약리]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.82
sources_count: 3
sources:
  - "[[dopamine]]"
  - "[[norepinephrine]]"
  - "[[hansen-2022-pet-atlas]]"
relations:
  uses:
    - "[[dopamine-receptor]]"
    - "[[adrenergic-receptor]]"
    - "[[dopaminergic-neuron]]"
    - "[[noradrenergic-neuron]]"
  depends_on:
    - "[[neurotransmitter-canon-40]]"
tags: [clinical, pharmacology, catecholamine, adhd, psychiatry]
---

# ADHD 약물과 수용체 타깃 (ADHD Pharmacology)

ADHD 약물은 거의 전부가 **catecholamine 시스템**(dopamine + norepinephrine)을 건드린다. 도파민 수용체 5종 중 **D2만 두드러져 보이는 이유**, atomoxetine이 "NE 약"인데도 ADHD에 듣는 이유, guanfacine이 왜 α2A 선택성으로 설계됐는지가 한 회로로 설명된다: **PFC–striatum catecholamine tone의 inverted-U**.

## 한 줄 결론

- **Stimulants**(methylphenidate, amphetamine)는 transporter 수준(DAT/NET)에서 catecholamine tone을 올려 PFC와 striatum 모두를 끌어올린다.
- **Non-stimulants**(atomoxetine, guanfacine)는 **PFC 선택적**으로 작동한다 — PFC에는 DAT가 드물고 NE 시스템(NET·α2A)이 DA 정리·PFC network 유지를 맡기 때문.
- 수용체 "타깃"은 좁게는 3개 — **DAT, NET, α2A-adrenergic**. 나머지(D1, D2, VMAT2, TAAR1 등)는 downstream 또는 부수 경로.

## 1. 주요 약물과 분자 타깃

| 계열 | 약물 (상품명) | 1차 타깃 | 작용 방식 | 주 효과 부위 |
|---|---|---|---|---|
| **Stimulant** | Methylphenidate (Ritalin, Concerta) | **DAT > NET** | reuptake 차단 (경쟁적) | striatum, PFC |
| **Stimulant** | Amphetamine / Lisdexamfetamine (Adderall, Vyvanse) | DAT/NET + **VMAT2** + TAAR1 | reverse transport로 DA/NE **능동 방출** | striatum, PFC |
| **Non-stim SNRI** | Atomoxetine (Strattera) | **NET 선택적** | reuptake 차단 | **PFC** (DAT 적음 → NET이 DA도 청소) |
| **Non-stim α2A** | Guanfacine (Intuniv) | **α2A-adrenergic** post-synaptic | agonist | PFC pyramidal dendritic spine |
| **Non-stim α2** | Clonidine (Kapvay) | α2 (less selective) | agonist | PFC + sedating (α2B) |
| **Non-stim NRI** | Viloxazine (Qelbree) | NET + 5-HT modulation | reuptake 차단 | PFC |
| **Off-label** | Bupropion | DAT + NET (NDRI) | reuptake 차단 | PFC, striatum |
| **Off-label** | Modafinil | DAT (weak) + histamine 증강 | reuptake 차단 + H1 간접 | basal forebrain, PFC |

## 2. 왜 transporter가 수용체보다 중요한가

ADHD 약물은 대부분 **수용체 agonist/antagonist가 아니라 transporter inhibitor**다. 이유:

- **Tonic 레벨 조절이 목표** — 수용체 직접 자극은 phasic 신호를 뭉개버림. Transporter를 막으면 endogenous 방출 패턴은 유지하면서 extracellular tone만 올라감.
- **Inverted-U curve (Arnsten)** — PFC catecholamine은 "너무 낮아도 너무 높아도" 기능 저하. ADHD는 낮은 쪽, stress는 높은 쪽. Stimulant는 용량 의존적으로 optimum을 찾음.

예외는 **guanfacine**: 직접 α2A agonist. PFC pyramidal neuron의 spine에서 HCN channel을 닫아 network reverberation을 강화한다 (Arnsten lab의 working memory 회로 모델).

## 3. PFC vs striatum — 왜 "NE 약"이 DA도 올리는가

PFC에는 **DAT 발현이 매우 낮다**. 그래서 PFC의 DA 정리는 상당 부분 **NET이 담당**한다 (NET은 DA에도 친화도 있음). 결과:

- **Atomoxetine (NET 선택적)** → PFC의 NE **와 DA** 동시 상승 → striatum 영향은 미미 → **abuse potential 낮음**.
- **Methylphenidate (DAT 주)** → striatum DA 급상승 → reward/abuse liability 존재.
- 이 비대칭이 "atomoxetine은 PFC-specific catecholamine enhancer"라는 임상 슬로건의 분자적 근거.

## 4. 수용체 downstream — D1·D2·α2A의 역할 분담

약물이 transporter에 붙어도 최종 효과는 수용체에서 나온다.

- **α2A (post-synaptic, PFC dendritic spine)** — working memory network 유지. Guanfacine의 직접 타깃.
- **D1 (PFC)** — Arnsten의 optimal D1 이론. 너무 낮으면 signal-to-noise 저하, 너무 높으면 network collapse.
- **D2 (striatum MSN indirect pathway)** — response inhibition. [[medium-spiny-neuron|MSN]] D2-indirect가 약해지면 impulsivity.
- **D3·D4·D5** — ADHD 약리에서 임상적 비중 낮음. D4 polymorphism(7R)이 ADHD susceptibility 유전 연구에서 자주 언급되지만 **치료 타깃으로 쓰이는 약은 없음**.

이게 SeeBrain의 PET overlay에서 도파민이 **D1·D2만** 보이는 이유와 연결된다 ([[hansen-2022-pet-atlas]]): D3·D4·D5는 PET 리간드가 충분히 선택적이지 않거나 발현량이 낮아 in-vivo 정량이 어렵다.

## 5. 회로 서사 (SeeBrain 시각화와 연결)

ADHD 약물 설명은 아래 3개 축으로 묶이며, SeeBrain의 3D 뷰에 자연스럽게 매핑된다:

1. **VTA → PFC/NAc** ([[dopamine]] mesocortical / mesolimbic) — stimulant가 여기의 DA tone을 올림
2. **Locus coeruleus → PFC** ([[norepinephrine]] diffuse projection) — atomoxetine·guanfacine이 여기에 작용
3. **Substantia nigra → striatum** (nigrostriatal) — stimulant 과용량 시 운동성 부작용(tic) 경로

관련 neuron entity: [[dopaminergic-neuron]], [[noradrenergic-neuron]], [[medium-spiny-neuron]].

## 6. 학술 주의점

- **"ADHD = dopamine 부족"은 과단순화**. NE·α2A 경로가 치료적으로 더 선택적인 경우(특히 comorbid anxiety, tic, abuse risk)가 많다.
- **MPH vs AMP 차이**는 단순 potency가 아니라 **기전 차이** (reuptake 차단 vs 능동 방출). AMP는 VMAT2를 반전시켜 cytoplasmic DA까지 쏟아내므로 효과·부작용 프로파일이 다르다.
- **TAAR1 agonism** (amphetamine)은 새 ADHD 약 타깃 후보로 부상 중 (ulotaront 등, 2024~ pipeline) — 비-stimulant DA modulation.
- **PET로 ADHD를 보는 법**: DAT 리간드([¹¹C]altropane, [¹¹C]PE2I)로 striatum DAT density가 주 지표. D2([¹¹C]raclopride = [[syntheses/pet-landscape-2024-2026|malen-D2]])는 receptor side에서 보조.

## 우리 프로젝트에서의 쓰임

- **임상 narrative 후보**: "ADHD 약은 어디에 작용하는가" → VTA/LC/striatum/PFC 3축 하이라이트 시나리오
- **PET overlay 해설 보강**: Hansen D1·D2·NET·DAT 채널이 ADHD 문맥에서 각각 무엇을 의미하는지 설명 연결
- **수용체 패널 UX**: D3·D4·D5가 카탈로그에만 있고 overlay가 없는 이유를 사용자에게 설명하는 근거 문서

## 참고 (외부)

- [Arnsten AFT, 2009 — Stress signalling pathways that impair PFC structure and function](https://www.nature.com/articles/nrn2648)
- [Del Campo et al. 2011 — Roles of DA and NE in ADHD](https://pubmed.ncbi.nlm.nih.gov/21550021/)
- [Faraone SV, 2018 — The pharmacology of amphetamine and methylphenidate](https://www.sciencedirect.com/science/article/pii/S0149763418300502)
- [Hansen et al. 2022 — PET receptor atlas](https://www.nature.com/articles/s41593-022-01186-3)

## 관련 내부 페이지

- [[dopamine]] · [[norepinephrine]] · [[dopamine-receptor]] · [[adrenergic-receptor]]
- [[medium-spiny-neuron]] · [[dopaminergic-neuron]] · [[noradrenergic-neuron]]
- [[hansen-2022-pet-atlas]] · [[pet-landscape-2024-2026]]
- [[neurotransmitter-canon-40]] · [[receptor-family-canon]]
