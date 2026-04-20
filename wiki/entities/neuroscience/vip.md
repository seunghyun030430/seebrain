---
type: entity
aka: [VIP, vasoactive intestinal peptide, 혈관활성장펩타이드, 혈관활성장폴리펩타이드]
updated: 2026-04-21
last_confirmed: 2026-04-21
confidence: 0.9
sources_count: 6
tags: [neurotransmitter, neuropeptide, circadian, disinhibition, peptide]
sources:
  - "[[neurotransmitter-canon-40]]"
  - "[[neurotransmitter-atlas-research]]"
  - "[[pacap]]"
  - "[[vip-receptor]]"
  - "[[vip-interneuron]]"
relations:
  uses: ["[[vip-receptor]]"]
  depends_on: ["[[gaba]]"]
---

# 혈관활성장펩타이드 (VIP, Vasoactive Intestinal Peptide)

1970년 Sami Said & Viktor Mutt이 돼지 십이지장에서 강력한 vasodilator peptide로 분리하면서 이름 붙여진 28 아미노산 neuropeptide. 이름은 "장 혈관활성"이지만, 실제 SeeBrain 문맥에서 중요한 것은 (1) **피질 disinhibition microcircuit의 분자 라벨**, (2) **시교차상핵(SCN)의 circadian 동기화 hub peptide**라는 두 축이다. 빠른 시냅스 전달물질이 ms 단위로 회로를 끄고 켠다면, VIP는 peptide modulator로서 **초~분 단위로 회로 상태(state)를 재설정**한다.

## 화학적 특성과 구조

- **분자 계열**: secretin / glucagon / VIP superfamily peptide. 같은 패밀리에 [[pacap|PACAP]], secretin, GLP-1, GLP-2, GHRH, GIP, glucagon이 속한다.
- **구조 핵심**: **28 aa peptide, C-terminal amide**. 2차 구조는 **N말 β-turn 2개 + C말 α-helix 2개 (mobile hinge 연결)**. helix가 receptor ECD에 먼저 docking하고 N말이 TM core를 활성화하는 *two-step binding*.
- **유전자/전구체**: *VIP* 유전자, human 6q24 위치, 7 exon ~9 kb. **preproVIP**는 signal peptide 절단 후 **PHM-27 (human, peptide histidine-methionine)** + **VIP**를 같은 전구체에서 *공동 생성*한다. PHM은 다른 포유류의 **PHI (peptide histidine-isoleucine)**에 대응하는 인간형.
- **저장과 방출**: **LDCV (large dense-core vesicle)** peptide. 고빈도 burst / Ca²⁺ 상승 시 방출. classical fast transmitter와 달리 soma·dendrite·axon 어디서든 extrasynaptic volume transmission.
- **분해와 반감기**: 혈장 반감기 ~1–2 분. 세포외 neutral endopeptidase (neprilysin)·DPP-IV 등 peptidase로 분해. CNS에서는 국소 peptidase가 범위를 제한.

## 핵심 사실

- **주 source**: **cortical VIP+ GABAergic interneuron (CGE-derived, L2/3 대부분), SCN 복측 core, enteric nervous system, 부교감 신경**
- **대표 수용체**: **VPAC1, VPAC2** (class B GPCR, Gαs → cAMP/PKA). PACAP도 같은 VPAC 수용체를 ≈equal affinity(Kd~1 nM)로 결합하므로 ligand overlap 주의
- **주 역할**: (1) cortical microcircuit disinhibition, (2) SCN master clock synchronization·light entrainment, (3) vasodilation, (4) pancreatic insulin 분비 (VPAC2), (5) immune modulation (pleiotropic anti-inflammatory), (6) neuroprotection
- **공존**: 피질 VIP interneuron은 [[gaba|GABA]]가 주 고속 전달물질이고 VIP는 peptide co-transmitter. 일부는 **calretinin (CR)** / CCK / ChAT co-expression.

## 주요 회로와 분포

### 1. 대뇌 피질 — disinhibition microcircuit

[[vip-interneuron|VIP 인터뉴런]]은 caudal ganglionic eminence (CGE) 유래 GABA 뉴런으로, 5-HT3aR 계보에 속한다. **주로 같은 피질의 [[somatostatin-interneuron|SST 인터뉴런]]을 억제**해 pyramidal 세포의 원위 수상돌기 억제를 풀어주는 *disinhibition* 모티프를 구성한다. 2025 연구([J Neurosci 2025](https://www.jneurosci.org/content/45/13/e0949242025), [bioRxiv 2025-02](https://www.biorxiv.org/content/10.1101/2025.02.26.640383v1.full))는 이 motif가 **VIP subtype × SST subtype 쌍별로 특화**되어 있음을 보였다. VIP 세포 자체는 top-down cortex·basal forebrain ACh·raphe 5-HT 입력을 받아 **보상·처벌·주의 신호에 공통적으로 활성화**되는 saliency gate로 작동한다 ([Cortex-wide response mode 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9683790/)).

### 2. 시교차상핵 (SCN) — circadian master clock

SCN은 **복측 core (VIP + GRP 발현)**와 **배측 shell ([[vasopressin|AVP]] 발현)**로 구분된다. **VIP–VPAC2 축이 SCN 내부의 페이스메이킹 허브**로, (1) 망막에서 온 광 입력을 받아 entrainment를 매개하고, (2) 세포 자율 clock 간 위상 동기화를 유지한다 ([Nature Commun 2020](https://www.nature.com/articles/s41467-020-17110-x)). VPAC2 노크아웃은 SCN 위상 비동기화와 행동 리듬 붕괴를 낳는다. 2024 리뷰([Front Neural Circuits 2024](https://www.frontiersin.org/journals/neural-circuits/articles/10.3389/fncir.2024.1385908/full))는 **VIP 뉴런 하위집단(hub)이 rhythm을 전파**하는 network 기전을 강조.

### 3. 말초 / 자율 신경계

- **혈관 평활근 이완** (원래 발견 맥락) — NO와 병용되어 비아드레날린성 비콜린성(NANC) vasodilator
- **소화관 평활근 이완, 분비 자극** — enteric neuron에서 co-release
- **기관지 확장** — 기관지 smooth muscle VPAC 경유
- **췌장 β 세포 insulin 분비 자극** — VPAC2 경유 ([Front Endocrinol 2022](https://www.frontiersin.org/journals/endocrinology/articles/10.3389/fendo.2022.984198/full))
- **면역계** — T cell·macrophage VPAC 발현, Th1 → Th2 전환과 regulatory T cell 유도로 항염증

## 학술 주의점

- **"VIP"는 ambiguous.** peptide 자체 / VIP-cre 세포 타입 라벨 / VIP 유전자 발현이 모두 같은 약어로 불린다. 논문 읽을 때 *분자 vs cell-type label*을 구분해야 한다.
- **VIP와 PACAP는 VPAC1/VPAC2에서 사실상 같은 리간드처럼 작동**한다 (Kd 비슷). PACAP에는 추가로 PACAP-selective **PAC1** 수용체가 있어 구별된다. 따라서 VPAC 신호만 보면 "VIP 효과"와 "PACAP 효과"를 분리하기 어렵다 — antagonist 또는 조건부 KO 필요.
- **빠른 transmitter가 아니다.** VIP 효과는 cAMP·CREB 경로를 거쳐 수십 초–수 분 규모. 회로 반응 시간 스케일을 혼동하면 해석이 엉킨다.
- **Hansen 2022 PET atlas에는 VPAC 수용체가 포함되지 않는다.** neuropeptide 계열은 [Ceballos 2026 neuropeptide receptor atlas](https://www.nature.com/articles/s41593-026-02236-w)가 첫 whole-brain 축이다.

## 임상 / 약리

- **VIPoma (Verner–Morrison 증후군)**: 췌장 internal source가 VIP 과분비 → 수양성 설사·저칼륨·무염산. 말초 병리지만 VIP 기능의 in vivo phenotype로 자주 인용.
- **수면장애**: VPAC2 변이가 advanced sleep phase disorder와 연결된 사례 보고. SCN에서의 VIP-VPAC2 축 붕괴가 기전.
- **자폐/발달**: 피질 VIP interneuron은 초기 발달기 critical period 조절에 관여. 유전적 VIP 결핍 모델에서 사회 행동·발성 이상.
- **알츠하이머**: VIP·PACAP 수준 감소와 pleiotropic neuroprotective 역할 때문에 초기 neuropeptide 치료 후보로 반복 제안.
- **우울/불안**: SCN VIP 기능 저하 → circadian 분열 → 정동 장애와 간접 연결. 직접 약물 개발은 peptide delivery 문제로 아직 초기.
- **대사**: VPAC2 agonist (BAY 55-9837 등)가 type 2 diabetes에서 인슐린 분비 촉진 후보로 연구됨.

## 관련 수용체

- [[vip-receptor]] — VPAC1 / VPAC2 상세
- [[pacap-receptor]] — PAC1 + 공유하는 VPAC (ligand overlap 문서)

## 관련 뉴런

- [[vip-interneuron]] — 피질 disinhibition 주체
- [[somatostatin-interneuron]] — VIP의 주 target
- [[parvalbumin-interneuron]] — 일부 VIP subtype이 추가 target

## 우리 프로젝트에서의 쓰임

- **meso 스케일 교육 자산**: 피질 6층 단면 뷰([src/components/canvas/MesoView.tsx](../../src/components/canvas/MesoView.tsx))에서 L2/3 disinhibition motif를 그리는 canonical 예시. VIP → SST → Pyramidal dendrite 3-노드 narrative.
- **circadian narrative 축**: macro 뷰에서 시상하부 highlight 시, 복측 SCN core = VIP / 배측 shell = AVP 대비로 설명. [[melatonin]]은 SCN 출력 물질, VIP는 SCN 내부 synchronizer — 계층 구분 포인트.
- **peptide overlay 후보**: Tier B. Hansen atlas에는 없지만 [Ceballos 2026](https://www.nature.com/articles/s41593-026-02236-w) neuropeptide receptor atlas가 VPAC1/VPAC2를 포함하므로 향후 overlay 가능.
- **관련 비교축**: [[somatostatin]], [[gaba]], [[pacap]], [[melatonin]], [[vasopressin]]

## 참고

### 1차/핵심 출처

- [OMIM 192320 — VASOACTIVE INTESTINAL PEPTIDE; VIP](https://www.omim.org/entry/192320)
- [Human preproVIP는 PHM-27 포함 (Nature 1983, Itoh 외)](https://www.nature.com/articles/304547a0) — 전구체 구조 원전
- [The VPAC1 receptor: class B GPCR prototype (PMC 2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3499705/)
- [VPAC receptors 구조·약리 리뷰 (PMC 2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3415636/)

### 회로·기능

- [VIP–VPAC2 축이 SCN pacemaking hub (Nature Commun 2020)](https://www.nature.com/articles/s41467-020-17110-x)
- [SCN circadian synchrony functional connectome (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11661124/)
- [SCN circadian & olfactory system review (Front 2024)](https://www.frontiersin.org/journals/neural-circuits/articles/10.3389/fncir.2024.1385908/full)
- [VIP-to-SST motif plasticity (J Neurosci 2025)](https://www.jneurosci.org/content/45/13/e0949242025)
- [Distinct VIP → SST subcircuits (bioRxiv 2025-02)](https://www.biorxiv.org/content/10.1101/2025.02.26.640383v1.full)
- [Cortex-wide VIP reward/punishment response (PMC 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9683790/)

### 생리·질환

- [VIP immune functions (PMC 2014)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3883350/)
- [VPAC2와 T2D (Front Endocrinol 2022)](https://www.frontiersin.org/journals/endocrinology/articles/10.3389/fendo.2022.984198/full)
- [Central neuropeptides modulating astrocytes (2025 review)](https://pubmed.ncbi.nlm.nih.gov/40536717/)

### 내부 교차

- [[neurotransmitter-canon-40]]
- [[neurochemical-entity-schema]]
