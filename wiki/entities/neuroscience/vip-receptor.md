---
type: entity
aka: [VPAC1, VPAC2, VIP receptor, VIPR1, VIPR2, VIP 수용체]
updated: 2026-04-21
last_confirmed: 2026-04-21
confidence: 0.9
sources_count: 5
tags: [receptor, gpcr, class-b, vip, pacap]
sources:
  - "[[vip]]"
  - "[[pacap]]"
  - "[[receptor-family-canon]]"
  - "[[neurotransmitter-canon-40]]"
relations:
  uses: ["[[vip]]", "[[pacap]]"]
  depends_on: []
---

# VIP 수용체 패밀리 (VPAC1 / VPAC2)

[[vip|VIP]]와 [[pacap|PACAP]] 양쪽에 **거의 동일한 친화도(Kd ≈ 1 nM)로 결합하는 class B secretin-family GPCR**. 이 "리간드 중첩"이 VIP/PACAP 약리학의 핵심 특징이다. PACAP에는 추가로 PACAP-selective **PAC1** 수용체(→ [[pacap-receptor]])가 존재하므로, PAC1 vs VPAC 분리는 곧 "PACAP 전용 vs 공통" 경로 분리와 같다.

## 분류와 구조

- **계열**: class B (secretin-like) GPCR. 같은 계열에 glucagon, GLP-1, GLP-2, GHRH, secretin, PTH, CRH, calcitonin 수용체.
- **유전자**: *VIPR1* (VPAC1, 3p22), *VIPR2* (VPAC2, 7q36). 인간에서 7 TM domain, N말 긴 extracellular domain (ECD).
- **결합 모드 (two-step)**: (1) peptide의 C말 α-helix가 ECD에 high-affinity docking → (2) peptide N말이 TM core를 swing-in 하면서 활성화. 최근 cryo-EM 구조가 이 모델을 확정.
- **G protein coupling**: 주로 **Gαs → adenylyl cyclase → cAMP → PKA → CREB**. 조건에 따라 Gq/PLC, β-arrestin bias도 보고.
- **리간드 선택성**: VIP와 PACAP-27/38 모두 VPAC1·VPAC2에 high affinity. PHM/PHI는 낮은 affinity의 부분 agonist 로 작동. 선택적 agonist로는 `[Lys¹⁵,Arg¹⁶,Leu²⁷]VIP(1-7)/GRF(8-27)`(VPAC1-선택), **BAY 55-9837**(VPAC2-선택), PACAP(6-38)(VPAC/PAC1 antagonist).

## 하위형 비교

| 특징 | **VPAC1** | **VPAC2** |
| --- | --- | --- |
| 유전자 | VIPR1 (3p22) | VIPR2 (7q36) |
| 선택적 agonist | `[K¹⁵,R¹⁶,L²⁷]VIP` | **BAY 55-9837**, Ro 25-1553 |
| 주 CNS 발현 | **대뇌 피질, 해마** | **SCN (high), 시상, 해마, 뇌간, 척수, DRG** |
| 주 말초 발현 | 간·폐·장·면역세포·T cell | 췌장 β세포·심장·골격근·혈관 평활근·부신 |
| 대표 기능 | 면역 조절, 간 glucose 생성, glucagon 분비 | **SCN pacemaking·insulin 분비·vasodilation** |
| 임상 관심 | 류마티스 관절염·염증 | 당뇨 (β세포 agonist), 수면 phase 장애 |

두 수용체는 구조적으로 ~50% sequence identity를 공유한다.

## 신호 전달

1. **cAMP / PKA / CREB** — 유전자 발현 (특히 SCN에서 *Per1, Per2, Bmal1* circadian clock gene 유도)
2. **EPAC / Rap1** — cAMP sensor 경로, 피질 neuron 흥분성 조절
3. **PI3K-Akt** — neuroprotective signaling (세포 사멸 억제)
4. **β-arrestin** — desensitization·internalization, biased agonism 가능성

SCN 측에서는 cAMP → PKA → **CREB 인산화 → *Per* 유전자 리셋** 경로가 "VIP 펄스가 위상 변경을 일으킨다"의 분자 기전이다 ([PMC 1367307](https://pmc.ncbi.nlm.nih.gov/articles/PMC1367307/)).

## 분포 — SeeBrain macro 뷰 관점

- **VPAC2**: 시교차상핵(SCN) 복측 core, 시상, 해마, 뇌간, 척수에 집중. SeeBrain에서 "생체시계" narrative를 그릴 때 1차 마커.
- **VPAC1**: 피질 (cortex 전반)과 해마에 분포. 말초 면역/소화기에서 major. 피질 disinhibition motif 설명에 병치.
- **PAC1**은 PACAP-선택이지만 피질·편도체·해마에서 함께 발현되어 stress/memory narrative에서 PACAP 고유 경로를 담당 (→ [[pacap-receptor]]).

## 핵심 사실

- **리간드 중첩**: VIP·PACAP 둘 다 VPAC1/VPAC2를 ≈동일 친화도로 활성화 → "VIP-only" 약리 실험은 antagonist 또는 조건부 KO 없이는 PACAP 경로와 구분 불가
- **class B GPCR**: ECD-first two-step binding 모델. cryo-EM 구조로 확정
- **신호**: 주 Gαs → cAMP/PKA → CREB. SCN clock gene 전사 유도가 대표 downstream
- **임상 타깃**: VPAC2 agonist → T2D (insulin 분비), SCN/sleep disorder. VPAC1 antagonist → 염증 (연구 단계)
- **Hansen 2022 PET atlas에 부재** — 아직 CNS PET tracer가 실용 수준이 아님. Ceballos 2026 neuropeptide receptor atlas에 *VIPR1/VIPR2* 포함

## 학술 주의점

- VPAC1/VPAC2 구분은 mRNA·selective agonist로만 가능. 항체 selectivity는 여전히 의심스러움.
- β-arrestin biased agonism은 VPAC에서 문서화가 약함 — GLP-1R 계에 비해 연구 부족.
- VIP와 PACAP의 구조적 유사성 때문에 가족-level cross-reactivity가 빈번 — "VIP 효과"를 "VPAC 효과"로 환원하되 "VIP 고유 source"를 분리해 생각.

## 우리 프로젝트에서의 쓰임

- [[vip]]와 [[pacap]] 페이지의 공통 허브로 작동. 사용자가 "VIP의 수용체" / "PACAP의 수용체"를 물을 때 ligand overlap을 명확히 설명.
- 미래 Ceballos 2026 neuropeptide atlas overlay가 붙으면 VPAC1·VPAC2 density map을 macro 뷰에서 보여줄 수 있음.
- related set: [[pacap-receptor]], [[vip-interneuron]], [[crh-receptor]]

## 참고

### 1차 / 구조

- [VPAC receptors: structure, pharmacology & accessory proteins (PMC 2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3415636/)
- [VPAC1 receptor: class B GPCR prototype (PMC 2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3499705/)
- [VIP receptor family ligand specificity (pancreapedia)](https://pancreapedia.org/molecules/vip-receptors)
- [VPAC2 expression overview (ScienceDirect)](https://www.sciencedirect.com/topics/medicine-and-dentistry/vasoactive-intestinal-polypeptide-receptor-2)

### 신호·회로

- [VPAC2 cAMP/PKA → clock gene modeling (PMC 1367307)](https://pmc.ncbi.nlm.nih.gov/articles/PMC1367307/)
- [VIP–VPAC2 SCN pacemaking hub (Nature Commun 2020)](https://www.nature.com/articles/s41467-020-17110-x)
- [VPAC2와 PER1/PER2 공간시간 패턴 (2019)](https://pubmed.ncbi.nlm.nih.gov/31211910/)

### 치료

- [VPAC2 agonist와 T2D (Front Endocrinol 2022)](https://www.frontiersin.org/journals/endocrinology/articles/10.3389/fendo.2022.984198/full)

### 내부

- [[receptor-family-canon]]
- [[neurotransmitter-canon-40]]
