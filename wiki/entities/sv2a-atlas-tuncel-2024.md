---
type: entity
aka: [SV2A atlas, Tuncel 2024, synaptic density atlas, UCB-J atlas, NRU SV2A]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.9
sources_count: 3
sources:
  - "[[pet-measurement-physics]]"
relations:
  uses: []
  depends_on: []
tags: [dataset, pet, synaptic-density, sv2a, atlas, tuncel, nru]
---

# SV2A Synaptic Density Atlas (Tuncel 2024) — 시냅스 밀도 아틀라스

덴마크 코펜하겐 [Neurobiology Research Unit (NRU)](https://nru.dk/)의 Hasan Tuncel, Melanie Ganz, Gitte Moos Knudsen 그룹이 2024년 *Journal of Neuroscience*에 공개한 **건강한 성인 뇌의 시냅스 밀도 in vivo 지도**. **SV2A (Synaptic Vesicle Glycoprotein 2A)**는 뇌 거의 모든 시냅스 소포체 막에 존재하는 막단백질로, 시냅스 수의 안정적인 proxy로 여겨진다. [¹¹C]UCB-J PET tracer로 33명의 뇌에서 측정해 평균한 이 atlas는, 수용체(receptor) 밀도가 아니라 **시냅스 자체의 밀도**를 건강인에서 **절대 단위(pmol/mL)**로 보고한 최초의 대규모 지도라는 점에서 의의가 있다.

## 개요와 의의

종래의 PET receptor atlas(예: Hansen 2022)는 (1) 상대 z-score만 제공하고 (2) cerebellum을 reference region으로 비워두며 (3) 여러 스캐너/코호트의 혼합체였다. Tuncel 등은 이 세 한계를 동시에 돌파했다:

1. **절대 정량화** — 7명의 사후 뇌를 [³H]UCB-J in vitro autoradiography로 Bmax(fmol/mg)를 측정하고, 같은 ligand로 얻은 in vivo V_T와 regression fit을 만들어 voxel 단위로 pmol/mL 환산
2. **Cerebellum 측정값 제공** — UCB-J는 소뇌에서 결합이 뚜렷하여 reference region 가정을 쓰지 않고 동맥 채혈 input function으로 절대 V_T 도출. cerebellar cortex 시냅스 밀도 341 ± 55 pmol/mL 보고
3. **단일 스캐너·단일 프로토콜** — 33명 전원을 HRRT로 동일 프로토콜 스캔하여 코호트간 이질성 제거

## 코호트와 스캐너

- **Subjects**: 33명 건강인 (여 17 / 남 16), 중앙연령 24세
- **Scanner**: HRRT (High Resolution Research Tomograph) — 뇌 전용 고해상도 기기, **1.22 mm³ voxel size**. 일반 임상 스캐너(4-5 mm)보다 3× 가까운 분해능
- **Tracer**: [¹¹C]UCB-J. SV2A에 결합하는 levetiracetam 계열 분자. 2014년 Yale에서 첫 in vivo 인간 사용 확립 ([Finnema et al. 2016](https://www.science.org/doi/10.1126/scitranslmed.aaf6667))
- **스캔 프로토콜**: 90분 동적 PET + 동맥 채혈로 혈장 metabolite 보정 input function

## Absolute quantification 방법

1. 33명 HRRT 동적 PET → 1TCM 또는 2TCM 모델로 voxel 단위 V_T (distribution volume) 추정
2. 7명 사후 뇌 sample → [³H]UCB-J in vitro autoradiography로 Bmax 절대 측정 (fmol/mg protein)
3. 두 집합 사이에 회귀식 수립: **V_T = 3.56 + 0.03 × Bmax**
4. 역산: 각 voxel의 V_T → Bmax 절대값 (fmol/mg) → 시냅스 밀도 pmol/mL로 환산
5. 보고된 평균 Bmax ≈ 497 fmol/mg, 영역별 pmol/mL 값

이 방식은 **in vivo PET과 in vitro gold standard를 같은 ligand로 교차 보정**한 드문 사례로, PET BPND가 본질적으로 비율(ratio)에 머무는 한계를 외부 anchor로 넘어섰다.

## 커버 영역

- **피질** — Desikan-Killiany 34 영역 (좌·우)
- **피질하** — 8개 구조: 시상, 선조체(caudate, putamen), 담창구, 해마, 편도체, brainstem, **cerebellar cortex**

cerebellum 포함은 이 atlas의 가장 눈에 띄는 특징이다. 대부분의 종래 PET receptor atlas는 cerebellum이 reference region으로 쓰여 값이 비어 있었다.

## 제공 파일

ZIP 패키지([xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/)) 내부:

- `MNI152_NLIN_2009c/` — voxel 단위 Bmax map (NIfTI 2mm grid) + standard deviation map
- `fsaverage/` — 좌·우 반구 surface overlay (GIfTI)
- `DK_parcellated.csv` — 34 cortex 영역 평균값
- `subcortex.csv` — 8 subcortex 구조 평균값
- `README.md`, 라이선스, 메타데이터

## 라이선스

- **CC BY-NC-SA 4.0** — 출처 표시 + 비상업 + 동일조건변경허락
- 인용 의무: Tuncel 2024 J Neurosci 논문

## 한계

1. **Young-adult 편향** — 중앙연령 24세. 노화·질환 baseline으로 쓰려면 독립 코호트 필요
2. **단일 modality** — SV2A는 시냅스 수 proxy이지만 흥분성/억제성, 시냅스 강도, transmitter 종류를 구분하지 않음
3. **백질 신호 낮음** — UCB-J는 회백질 편향. 백질 정량엔 부적합
4. **사후-생체 회귀의 가정** — 사후 조직 변화(수분·autolysis)에 따른 Bmax 추정 오차가 in vivo V_T로 전파될 수 있음
5. **N=7 autoradiography 표본** — calibration anchor가 소표본이라 regression 기울기의 신뢰구간이 수 % 수준으로 잡힘

## SV2A 분자 자체

SV2A는 약 12 transmembrane 도메인을 가진 시냅스 소포체 막단백질로, 모든 소포체에 거의 균일하게 분포한다. 항간질약 levetiracetam(Keppra)의 표적 단백질로 먼저 주목받았고, 시냅스 표지자로서는 [¹¹C]UCB-J PET이 개발된 2014년 이후 Alzheimer·depression·epilepsy·schizophrenia에서 시냅스 손실을 정량하는 1차 마커가 되었다. 2020년대 들어 수십 개 임상 연구에서 누적 subject 1700+를 통해 다양한 신경정신 질환의 시냅스 병리가 UCB-J PET으로 보고되고 있다.

## 관련 atlas와 비교

| 항목 | Hansen 2022 | Tuncel 2024 SV2A |
|---|---|---|
| 측정 대상 | 19 receptor/transporter | 시냅스 밀도 (SV2A) |
| 단위 | z-score 상대값 | pmol/mL 절대값 |
| Calibration | 없음 | 사후 autoradiography |
| 원본 해상도 | ~4-5 mm scanner | 1.22 mm³ HRRT |
| Cerebellum | 비어 있음 | 341 ± 55 pmol/mL |
| 코호트 | 40+ 연구 혼합 | N=33 단일 |
| 라이선스 | map별 혼합 | CC BY-NC-SA 4.0 |

[¹¹C]UCB-J PET의 다른 공개 cohort로는 Yale의 [finnema2016-ucbj N=76](https://netneurolab.github.io/neuromaps/listofmaps.html) 등이 [[neuromaps-toolbox|neuromaps]] 카탈로그에 있으나, 이들은 상대값이거나 단일 스캐너가 아닌 경우가 많아 Tuncel 2024가 현재까지 절대 정량 + cerebellum 포함 기준으로는 가장 완결된 자료다.

## 참고

- 논문: Tuncel H, Boellaard R, Coello C, Courault P, Lammertsma AA, Ganz M, Knudsen GM. (2024). A standardized absolute quantification of the brain synaptic density using [¹¹C]UCB-J PET. *Journal of Neuroscience* 44(33):e1750232024. [doi link](https://www.jneurosci.org/content/44/33/e1750232024)
- 다운로드: [xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/)
- Tracer 개발: Finnema SJ, Nabulsi NB, Eid T, et al. (2016). Imaging synaptic density in the living human brain. *Science Translational Medicine* 8(348):348ra96. [doi](https://www.science.org/doi/10.1126/scitranslmed.aaf6667)
- SV2A 분자·영상 리뷰: Heurling K, Ashton NJ, Leuzy A, et al. (2019). Synaptic vesicle protein 2A as a potential biomarker in synaptopathies. *Neuroimage* 192:97-110
- 관련 entity: [[hansen-2022-pet-atlas]] · [[neuromaps-toolbox]] · [[pet-measurement-physics]]
