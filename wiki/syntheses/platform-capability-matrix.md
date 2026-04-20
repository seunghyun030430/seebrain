---
type: synthesis
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.6
sources_count: 2
sources: [[reference-platforms]] [[similar-projects-landscape]]
filed_from_query: true
tags: [competitive-landscape, matrix, product-positioning, licensing]
---

# Reference Platform Capability Matrix

SeeBrain과 비슷한 외부 서비스들을 "멋져 보이는가"가 아니라, 실제 설계 판단에 필요한 축으로 다시 정리한다. 여기서 보는 축은 네 가지다: **parcellation 체계**, **connectivity 지원**, **cortical layer / histology 노출**, **데이터/콘텐츠 재사용성**.

> [!note] inferred
> 이 페이지는 각 서비스의 공식 소개/문서와 공개 설명을 바탕으로, SeeBrain 설계 판단에 맞게 재분류한 synthesis다. 특히 "재사용성"은 법률 자문이 아니라 제품/연구 개발 관점의 실무적 판정이다.

## 한눈에 보는 표

| 플랫폼 | parcellation 체계 | connectivity | layer / histology | 재사용성 판단 | SeeBrain 관점 |
|---|---|---|---|---|---|
| EBRAINS / siibra | 강함. Julich-Brain, 여러 parcellation과 reference space 지원 | 강함. region feature로 connectivity matrix 탐색 가능 | 강함. BigBrain, molecular/cellular/features 연계 | 중간. 툴은 공개 접근 가능하지만 데이터별 조건 상이 | 가장 직접적인 연구용 벤치마크 |
| BigBrain | 전통 atlas보다 reference brain 성격이 강함 | 약함. 자체 핵심은 connectivity보다 histology reference | 매우 강함. 20 μm 3D histology | 중간 이하. 비상업 재사용 중심으로 보는 편이 안전 | meso/micro 사실성의 핵심 근거 |
| Julich-Brain | 매우 강함. probabilistic cytoarchitectonic atlas | 중간 이상. EBRAINS 생태계에서 연결 데이터와 결합 | 강함. microstructure 기반 area 정의 | 중간. 접근은 넓지만 데이터 조건 확인 필요 | 실제 영역 정의의 과학적 기준점 |
| Allen Human Brain Atlas | 중간. anatomy + sampling site 기반 | 사람 뇌 atlas 자체는 connectivity 중심이 아님 | 중간 이상. histology + gene expression 강함 | 중간 이하. 비상업 연구/교육 활용에 우호적, 상업은 주의 | info panel의 분자 데이터 확장용 |
| BioDigital Human | 약함. 연구 atlas보다 교육용 구조 분류 | 약함 | 약함 | 낮음. 상용 SaaS/콘텐츠 플랫폼 | UX와 온보딩 참고용 |
| 3D Brain App | 약함. 29개 구조 중심 | 약함 | 약함 | 낮음. 교육 콘텐츠 재사용은 별도 허가 전제 | 교육용 설명 방식 참고 |
| BrainFacts 3D Brain | 약함. 구조 소개용 interactive map | 약함 | 약함 | 낮음. attribution 언급은 있으나 permission 흐름 존재 | 가벼운 public explainer 레퍼런스 |
| Scalable Brain Atlas | 중간. atlas 비교 허브로 유용 | 약함 | 약함 | 중간. atlas별로 상이 | atlas mapping UI 참고 |
| Connectome Workbench | 중간 이상. HCP surface/volume 중심 | 강함 | 약함 | 중간. 도구는 공개, 데이터는 출처별 조건 확인 | connectivity / overlay 상한선 참고 |
| BrainBrowser | 약함. viewer toolkit 성격 | 약함 | 약함 | 중간 | web neuro-viewer 구현 레퍼런스 |

## 플랫폼별 메모

### EBRAINS / siibra

- **parcellation**: 다양한 parcellation map과 template space를 탐색할 수 있다. 좌표 lookup과 probabilistic assignment까지 제공
- **connectivity**: region sidepanel에서 connectivity matrix feature를 직접 시각화하고 3D를 connection strength로 색칠할 수 있다
- **layer / histology**: BigBrain 및 cellular / molecular / functional / macrostructural feature가 연결된다
- **재사용성**: viewer 접근 자체는 열려 있으나, 연결된 dataset은 출처별 라이선스가 섞여 있다
- **SeeBrain 판단**: 기능을 그대로 복제하기보다, "atlas + feature graph + coordinate query" 구조를 배워야 한다

### BigBrain

- **parcellation**: 기본은 atlas라기보다 high-resolution reference brain이다
- **connectivity**: 핵심 기능은 아님
- **layer / histology**: 이 축에서는 사실상 최상위 참조점
- **재사용성**: 공개 접근은 좋지만, 파생물과 상업 재사용은 신중해야 한다
- **SeeBrain 판단**: `MesoView`와 future `Micro`의 과학적 근거로 매우 중요

### Julich-Brain

- **parcellation**: 확률적 cytoarchitectonic atlas라는 점에서 연구적 가치가 높다
- **connectivity**: atlas 자체보다 EBRAINS / siibra와 결합될 때 강해진다
- **layer / histology**: microstructure에 기반한 area 정의가 강점
- **재사용성**: 공개 research infrastructure의 일부이지만, 실제 데이터 임베드/재배포 전엔 개별 조건을 확인해야 한다
- **SeeBrain 판단**: "영역이 왜 여기까지인가"를 정당화하는 근거로 유력

### Allen Human Brain Atlas

- **parcellation**: 고전적 해부학 atlas보다는 anatomy + sampling site + expression map에 가깝다
- **connectivity**: 인간 atlas 기준의 핵심 selling point는 아니다
- **layer / histology**: 조직학과 유전자 발현을 같이 볼 수 있다는 점이 강함
- **재사용성**: 공개 리소스이지만 비상업 연구/교육 활용에 맞춰 보는 편이 안전하다
- **SeeBrain 판단**: info panel에 분자/유전자 층위를 추가할 때 가치가 크다

### BioDigital Human

- **parcellation**: 교육용 구조 분류
- **connectivity**: 거의 없음
- **layer / histology**: 없음에 가깝다
- **재사용성**: 플랫폼과 콘텐츠 모두 상용 서비스 성격
- **SeeBrain 판단**: 과학 근거보다 interaction design 참고용

### 3D Brain App / BrainFacts 3D Brain

- **parcellation**: 구조 중심 소개 수준
- **connectivity**: 없다시피 하다
- **layer / histology**: 사실상 없다
- **재사용성**: 교육 콘텐츠로 소비하는 데는 좋지만, 임베드/재배포는 따로 허가를 보는 편이 안전하다
- **SeeBrain 판단**: 설명 문체, 초심자용 탐색 흐름, 구조 선택 UX 참고용

### Scalable Brain Atlas / Connectome Workbench / BrainBrowser

- **Scalable Brain Atlas**: atlas 비교 허브. parcellation 매핑 아이디어에 도움
- **Connectome Workbench**: connectivity와 overlay 품질의 연구용 기준점
- **BrainBrowser**: 브라우저 기반 neuro viewer의 기술적 선례

## 설계 결론

SeeBrain이 직접 가져가야 하는 것은 세 층으로 나뉜다.

1. **과학 근거**
   - EBRAINS / siibra
   - BigBrain
   - Julich-Brain
   - Allen Human Brain Atlas

2. **표현 방식**
   - Connectome Workbench
   - Scalable Brain Atlas
   - BrainBrowser

3. **제품 경험**
   - BioDigital Human
   - 3D Brain App
   - BrainFacts 3D Brain

즉, SeeBrain은 교육용 앱의 표면만 닮으면 안 되고, 연구 atlas의 데이터 규율만 가져와도 부족하다. 가장 좋은 조합은:

> **EBRAINS/BigBrain의 근거 + Workbench의 데이터 태도 + BioDigital의 진입성**

## 바로 쓸 액션 아이템

1. `InfoPanel`은 BioDigital/BrainFacts처럼 쉽게 읽히되, 출처 층위는 Allen/Julich 수준으로 끌어올리기
2. `ConnectionLines`는 단순 선이 아니라 structural / functional evidence type을 분리하기
3. `MesoView`는 BigBrain/Julich 기반의 layer distinction을 도입하고, "균등 6층" 표현을 피하기
4. 장기적으로 atlas switch 또는 atlas provenance 표시를 넣어 "DK 기반인지, Julich 기반인지"를 명확히 하기

## 관련 페이지

- [[reference-platforms]]
- [[similar-projects-landscape]]
- [[external-data-sources]]
- [[overview]]
