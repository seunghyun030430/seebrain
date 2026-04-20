---
type: synthesis
aka: [neurotransmitter atlas, 신경전달물질 지도, receptor density]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 3
sources:
  - "[[overview]]"
  - "[[desikan-killiany-atlas]]"
  - "[[fsaverage6]]"
filed_from_query: true
---

# Neurotransmitter Influence 시각화 — 구현 전 조사

SeeBrain에 "학술적으로 알려진 모든 신경전달물질과 그 영향도를 한눈에" 기능 추가 전 리서치. 2026-04-17 에이전트 조사 + 리뷰.

## 한 줄 결론

**`Hansen 2022 PET receptor atlas`의 DK-parcellated CSV가 이미 공개**되어 있어, SeeBrain의 fsaverage6 + DK 인프라에 즉시 integrate 가능. 비전문가 친화 + 한국어 + 웹 viewer라는 조합은 지금까지 존재하지 않는 gap → novel 포지션.

## 1. 카탈로그 — 약 40개 "textbook canon"

### 1a. 작은 분자 — 빠른 시냅스 (amino acid)

| EN / KO            | 신호    | 출처                                 | 수용체                           | 한 줄 요약             |
| ------------------ | ----- | ---------------------------------- | ----------------------------- | ------------------ |
| Glutamate / 글루타메이트 | Excit | cortex pyramidal, thalamus         | NMDA, AMPA, kainate, mGluR1–8 | 피질 시냅스 ~80%의 주 흥분성 |
| GABA / 감마아미노뷰티르산   | Inhib | cortex interneurons, MSN, Purkinje | GABA-A, GABA-B                | 주 억제성. 손실 = 경련     |
| Glycine / 글라이신     | Inhib | 척수·뇌간·망막                           | GlyR, NMDA 보조활성자              | 뇌 아래 억제            |

### 1b. Monoamines — 느린 확산 조절

| EN / KO | 출처 | 투사 | 수용체 | 한 줄 요약 |
|---|---|---|---|---|
| Dopamine / 도파민 | VTA(A10), SNc(A9) | Mesolimbic→NAc, mesocortical→PFC, nigrostriatal | D1-D5 | 보상 예측 오류, 운동 개시 |
| Norepinephrine / 노르에피네프린 | LC(A6) | 전뇌 확산 | α1/2, β1–3 | 각성·경계 |
| Epinephrine / 에피네프린 | 연수 C1/C2 | 시상하부, 뇌간 | α/β | CNS 역할 미미 |
| Serotonin (5-HT) / 세로토닌 | 봉선핵 | 거의 전뇌 | 5-HT1–7 (14+ 서브) | 기분·수면·식욕 |
| Histamine / 히스타민 | 결절유두핵(TMN) | 피질·시상 | H1–4 | 각성 |

### 1c. Acetylcholine / 아세틸콜린

NBM(Ch4)→피질, 중격(Ch1-2)→해마, PPT/LDT→시상. 수용체: 니코틴성(nAChR α/β), 무스카린성(M1–5). 주의·기억·REM 스위치.

### 1d. 신경펩타이드 — 전체 100+, 주요 14

| EN / KO             | 출처             | 수용체        | 한 줄 요약        |
| ------------------- | -------------- | ---------- | ------------- |
| Substance P / 물질 P  | DRG, 선조체, 봉선   | NK1        | 통증 전달         |
| Enkephalin / 엔케팔린   | 선조체(D2), 뇌간·척수 | δ/μ-opioid | 내인성 진통        |
| β-endorphin / 베타엔돌핀 | 궁상핵 POMC       | μ-opioid   | 운동·통증 유발 진통   |
| Dynorphin / 다이놀핀    | 선조체(D1), 시상하부  | κ-opioid   | 불쾌감·스트레스 혐오   |
| CRH/CRF             | 실방핵·편도         | CRHR1/2    | HPA 축 개시, 불안  |
| Oxytocin / 옥시토신     | 실방핵·시삭상핵       | OXTR       | 사회결속, 분만      |
| Vasopressin / 바소프레신 | 실방·시삭상         | V1a/V1b/V2 | 삼투·사회기억       |
| Orexin / 오렉신        | 외측시상하부         | OX1/2      | 각성·보상. 결핍→기면  |
| NPY                 | 궁상핵, 피질 간신경세포  | Y1/2/5     | 식욕↑, 항불안      |
| CCK                 | 피질·변연          | CCK-A/B    | 포만, 불안(CCK-B) |
| Galanin             | LC, DRN, 시상하부  | GAL1-3     | 기분조절·신경보호     |
| Somatostatin        | SST+ 간신경세포     | SSTR1-5    | 수상돌기 억제       |
| VIP                 | VIP+ 간신경세포·SCN | VPAC1/2    | 탈억제 미세회로      |
| Neurotensin         | 시상하부, VTA      | NTSR1-3    | 도파민 조절        |
|                     |                |            |               |

### 1e. 가스전달체

| EN / KO | 출처 | 메커니즘 |
|---|---|---|
| NO / 산화질소 | nNOS+ 신경 (소뇌, 해마, 피질) | sGC → cGMP. LTP 역행 메신저 |
| CO / 일산화탄소 | Heme oxygenase-2 | sGC 활성화 (덜 확립) |
| H₂S / 황화수소 | CBS, CSE, 3-MST | 단백질 S-황화. NMDA 증강 (논쟁 중) |

### 1f. 퓨린성 / 엔도카나비노이드 / 미량 아민

- **ATP** (P2X/Y), **Adenosine** (A1–3, 수면압·카페인 타겟)
- **Anandamide (AEA)**, **2-AG** (CB1/CB2, 역행전달)
- **PEA / Tyramine / Tryptamine / Octopamine** (TAAR1)

**카탈로그 범위 주의**: 이 테이블은 "교재 수준 정식 인정"만. 전체 신경펩타이드는 100+ (relaxin-3, kisspeptin, MCH, PACAP, CART 등). UI에 "… 외 ~100+ 신경펩타이드" disclosure 필요.

## 2. "영향도" 매핑 — 데이터 소스

### ★ Hansen 2022 (neuromaps) — 최우선 추천

- **논문**: [Hansen et al. 2022, Nature Neuroscience](https://www.nature.com/articles/s41593-022-01186-3). N≈1,200 subjects, 9 transmitter systems, 19 receptors/transporters
- **리포**: [netneurolab/hansen_receptors](https://github.com/netneurolab/hansen_receptors) (원본 NIfTI MNI152)
- **이미 파셀레이티드된 CSV**: [netneurolab/hansen_gene-receptor `data/PET_receptors.csv`](https://github.com/netneurolab/hansen_gene-receptor) — **68 rows × 19 columns** (DK 피질). subcortex는 별도 15-region CSV
- **커버 receptor**: 5-HT1a/1b/2a/4/6/T, D1/D2/DAT, NET, VAChT, α4β2(니코틴), M1, GABA-A, NMDA, mGluR5, μ-opioid(MOR), CB1, H3
- **단위**: z-scored 상대 density (raw Bq/ml 아님)
- **용량**: CSV ~40KB
- **라이선스**: 각 map마다 CC BY / CC BY-NC-SA / CC0 / MIT 혼합. 인용 필수

### 2차 소스

- **Jülich Brain / EBRAINS** — 수용체 autoradiography. fmol/mg 정밀도 높지만 cytoarchitectonic 영역 (DK와 불일치)
- **Allen Human Brain Atlas + `abagen`** — microarray mRNA가 receptor subunit density의 proxy. Hansen 논문 자체가 PET vs mRNA ρ=0.3-0.7 보고 — 대체 아닌 보완
- **Allen Mouse Connectivity** — tract tracing, 생쥐 only. 인간은 HCP DTI로 대체되지만 "어떤 섬유가 어떤 transmitter냐"는 답 못 줌
- **교재 curated projection diagrams** — DA/NE/5-HT/ACh 대표 투사. JSON 수작업 가능, "정량 citable" 아님

### 2a. 2026 신규

[Hansen et al. 2026 — neuropeptide systems](https://www.nature.com/articles/s41593-026-02236-w) — neuromaps 방식의 **neuropeptide 확장**. Tier B 이후 참고.

## 3. 기존 툴 현황 (prior art)

| 툴 | 장점 | 약점 | 훔칠 것 |
|---|---|---|---|
| [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer) (Apache-2.0) | 다중 스케일, receptor fingerprint polar plot | 무거운 Angular+Neuroglancer, 전문가용 | **polar plot per-region 요약** |
| [Allen Brain Explorer 2](https://connectivity.brain-map.org/) | 부드러운 3D, projection 볼륨 렌더 | 마우스 only, receptor first 아님 | source→target 볼륨 glow |
| [Neurosynth](https://neurosynth.org/) | 메타분석 UI | 인지 용어만, transmitter 없음 | keyword → brain map 인터랙션 |
| neuromaps viewer | 연구자 표준 | 브라우저 네이티브 없음 | **SeeBrain이 최초 consumer-grade web viewer 가능** |
| BrainNet Viewer | 논문 graphic | MATLAB, 구식 UI | 참고 안 할 것 |

**갭**: 현재 그 어떤 툴도 "1-click + 비전문가 친화 + 한국어 + 웹"을 만족하지 않음. SeeBrain의 포지션.

## 4. 구현 경로 — Tier A → B 단계적

### Tier A (1-2일) — 교재 요약형 하이라이트 **← 즉시 착수**
- 신규 `src/data/neurotransmitters.ts` — 30-40개 transmitter 메타데이터
- Zustand `highlightedTransmitter: string | null`
- 기존 `brain-regions.ts`의 `neurotransmitters: string[]` 역매핑 → 해당 region 전부 하이라이트
- 신규 ControlPanel 섹션 "신경전달물질"
- 새 데이터 다운로드 없음, 학술 근거는 textbook 요약 (UI에 명시)

### Tier B (~1주) — PET receptor heatmap
- `hansen_gene-receptor/data/PET_receptors.csv` → `public/data/pet_receptors.json`
- 피질 DK parcel별 z-density로 vertex color override
- subcortex CSV로 thalamus/striatum 등도 heatmap
- 각 receptor에 citation footer
- 학술 근거: 진짜 PET 데이터. 단 "relative density" 명시 필요

### Tier C (2-4주) — 보류
Source→projection 애니메이션 (VTA→NAc 등). 수작업 JSON + Three.js 튜브/파티클. 비용 대비 가치 후순위.

## 학술 함정 체크리스트 (UI에 반드시 표시)

1. **"receptor density ≠ transmitter influence"**
   - PET은 radiotracer uptake 측정. 진짜 영향력 = projection 양 × receptor 분포 × 효과 강도
   - **완화**: UI에서 "production" (source nucleus, curated) ↔ "binding" (PET density, 측정) 두 evidence 클래스 분리
2. **PET = relative binding, absolute count 아님**
   - 라벨: "PET-derived relative density"
3. **DK는 laminar 구조 무시**
   - layer II/III vs V receptor gradient 손실. 피질 한 parcel이 하나의 수치로 요약
4. **Curated `neurotransmitters: string[]`의 거칠음**
   - cortical region 대부분 `['glutamate', 'GABA']`로 동일 → cortex 영역에 하이라이트는 의미 약함
   - **완화**: Tier A는 subcortical + brainstem + 특수 핵에만 하이라이트 적용

## SeeBrain 기존 자산 재활용

| 자산 | Tier A 용도 | Tier B 용도 |
|---|---|---|
| `brain-regions.ts` | `neurotransmitters` 역매핑 주체 | 보조 |
| `brain-store.ts` | `highlightedTransmitter` 추가 | `receptorDensity: Map` 추가 |
| `BrainCortex.tsx` shader | 건드리지 않음 | DK region density uniform array |
| `Subcortical.tsx` | region 하이라이트 로직 | 동일 + density heatmap |
| `BrainRegionMesh.tsx` | blob 하이라이트 | 동일 |
| `public/meshes/atlas.json` | 변경 없음 | subcortex 매핑 인덱스 |

## 참고 링크

- [Hansen 2022 Nature Neurosci](https://www.nature.com/articles/s41593-022-01186-3)
- [hansen_gene-receptor DK CSV](https://github.com/netneurolab/hansen_gene-receptor)
- [hansen_receptors NIfTI](https://github.com/netneurolab/hansen_receptors)
- [neuromaps tool](https://github.com/netneurolab/neuromaps) / [listofmaps](https://netneurolab.github.io/neuromaps/listofmaps.html)
- [Hansen 2026 neuropeptide](https://www.nature.com/articles/s41593-026-02236-w)
- [Jülich receptor atlas](https://julich-brain-atlas.de/atlas/neurotransmitter-receptors) / [siibra-explorer](https://github.com/FZJ-INM1-BDA/siibra-explorer)
- [Allen Human Brain Atlas](https://human.brain-map.org/) / [abagen](https://abagen.readthedocs.io/)
- [Basic Neurochemistry — Neuropeptides (NCBI)](https://www.ncbi.nlm.nih.gov/books/NBK28247/)

## 관련 내부

- [[overview]] — 현재 시스템 상태
- [[neurotransmitter-canon-40]] — SeeBrain용 canonical 40개 transmitter/modulator 정리
- [[desikan-killiany-atlas]] — Tier B의 parcel 단위
- [[fsaverage6]] — 피질 mesh
- [[asset-pipeline]] — Tier B에 subcortex density 추가 시 확장
