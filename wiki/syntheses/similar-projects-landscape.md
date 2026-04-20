---
type: synthesis
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 2
sources: [[reference-platforms]] [[overview]]
filed_from_query: true
tags: [competitive-landscape, product-positioning, research-atlas]
---

# SeeBrain와 유사한 프로젝트 / 서비스 Landscape

SeeBrain과 닮은 대상을 조사할 때는 단순히 "3D 뇌 앱"을 찾는 것으로는 부족하다. 더 중요한 축은 다음 다섯 가지다: **실제 인간 뇌 기반인지**, **표준 좌표계/atlas를 쓰는지**, **macro에서 meso로 내려가는지**, **connectivity를 다루는지**, **교육용인지 연구용인지**.

## 한 문단 요약

현재 공개 서비스 중 SeeBrain과 가장 가까운 쪽은 **EBRAINS / siibra + BigBrain + Julich-Brain** 축이다. 이들은 실제 인간 뇌 atlas, multiscale reference, cytoarchitectonic 정보, 웹 기반 3D 탐색을 제공한다. 반면 **BioDigital Human, 3D Brain, BrainFacts**는 탐색 UX와 교육용 설명은 강하지만 연구급 atlas 정밀도는 약하다. 따라서 SeeBrain의 가장 자연스러운 포지션은 **EBRAINS의 과학성**과 **BioDigital 계열의 접근성** 사이, 즉 "연구-grade atlas 근거를 유지한 대중 친화적 실시간 3D 뇌 탐색기"다.

## 1. 가장 유사한 그룹 — 연구용 멀티스케일 atlas

### EBRAINS / siibra explorer

가장 직접적인 비교 대상. 이유는:

- multilevel human brain atlas를 웹에서 탐색
- BigBrain, Julich-Brain, parcellation, connectivity를 한 프레임 안에 통합
- 브라우저 viewer와 Python workflow를 함께 제공

SeeBrain과의 차이:

- EBRAINS는 atlas infrastructure와 research workflow가 중심
- SeeBrain은 현재 더 가볍고, 제품형 탐색 UX에 가까움

배울 점:

- atlas 선택 / region 검색 / reference space 관리 방식
- connectivity를 "보이는 선"이 아니라 데이터 계층으로 다루는 태도

### BigBrain / Julich-Brain

이 둘은 SeeBrain의 철학과 가장 잘 맞는 학술 기반이다.

- BigBrain: microscopic-resolution human brain reference
- Julich-Brain: probabilistic cytoarchitectonic atlas

SeeBrain과의 관계:

- `MesoView`의 cortical layer 표현 근거
- region 설명을 "대략적인 기능 요약"에서 "실제 미세구조 기반 설명"으로 끌어올릴 수 있는 기반

제약:

- 데이터와 atlas는 강하지만, 일반 사용자가 곧바로 이해하기 쉬운 인터랙션은 상대적으로 약함

### Allen Human Brain Atlas

Allen은 anatomy 자체보다 **anatomy + gene expression** 결합이 강하다.

- 3D viewer와 API가 있음
- 해부학을 분자 데이터와 엮는 데 유리

SeeBrain과의 차이:

- SeeBrain은 geometry/atlas/zoom experience가 중심
- Allen은 transcriptomic / genomic exploration이 중심

배울 점:

- region을 클릭했을 때 정보 패널이 어디까지 확장될 수 있는지에 대한 상한선

## 2. 제품 UX 측면 비교군 — 교육 / 대중 서비스

### BioDigital Human

전신 anatomy 플랫폼이지만 UX적으로는 매우 강력한 비교군.

강점:

- 첫 진입이 쉽다
- 3D 인터랙션이 부드럽다
- 교육, 병원, 환자 커뮤니케이션에 맞게 구성되어 있다

약점:

- 뇌 연구자 관점의 atlas 엄밀성, layer 구조, MNI-level 논리까지는 가지 않는다

SeeBrain에 주는 시사점:

- 연구자용 근거를 유지하면서도 온보딩은 훨씬 쉬워질 수 있다

### 3D Brain App / BrainFacts 3D Brain

둘 다 "입문용 brain explorer" 계열이다.

강점:

- click → structure 설명 흐름이 명확
- 교육 콘텐츠로 쓰기 편하다

약점:

- 구조 수가 적고, parcellation / atlas / coordinate rigor는 약하다
- macro에서 meso로 내려가는 semantic zoom이 없다

SeeBrain에 주는 시사점:

- 현재 프로젝트가 갖는 가장 큰 차별점은 "교육용 단순 brain map"에서 멈추지 않는다는 점

## 3. 엔진/도구 관점 비교군 — atlas 탐색과 구현 레퍼런스

### Scalable Brain Atlas

- 여러 atlas를 비교하는 허브 성격이 강함
- immersive 3D product라기보다 atlas browser

SeeBrain이 참고할 부분:

- atlas 간 대응 관계를 가볍게 보여주는 방식

### BrainBrowser

- web-native surface/volume viewer toolkit
- "브라우저에서 neuro data를 본다"는 기술적 선례

SeeBrain이 참고할 부분:

- web-first neuro visualization 아키텍처

### Connectome Workbench

- HCP 데이터를 다루는 연구 도구의 기준점
- surface와 volume을 함께 다루는 방식이 성숙해 있음

SeeBrain이 참고할 부분:

- 나중에 connectivity, myelin, task/fMRI, cortical surface overlays를 붙일 때의 상한선

### TheHumanBrain.info / BrainSlicer

- MNI 표준 공간에서 구조와 단면을 해석하는 고전적 atlas 도구

SeeBrain이 참고할 부분:

- stereotaxic interpretation을 더 직접적으로 노출하는 UI 가능성

## 4. 인접하지만 다른 영역

### BrainMaps / WEBKNOSSOS

둘 다 대규모 고해상도 brain data 탐색에 강하다.

- BrainMaps: virtual microscopy / ultra-high-resolution image archive
- WEBKNOSSOS: connectomics / annotation / connectome viewer

SeeBrain과의 거리:

- 현재 macro/meso 중심인 SeeBrain과는 바로 같은 카테고리는 아님
- 하지만 `Micro` 단계로 가면 매우 중요한 참조점

### BrainPainter

- atlas 위에 biomarker 값을 올리는 도구
- region activation, pathology propagation, overlay design 참고용으로 좋다

## 5. SeeBrain의 현재 포지션

현재 SeeBrain은 아래 공간에 위치한다.

| 축 | SeeBrain 현재 위치 |
|---|---|
| 해부학 정확도 | 교육용 앱보다 높고, EBRAINS보다는 낮음 |
| 웹 3D 탐색성 | 연구 atlas보다 가볍고 빠른 편 |
| 멀티스케일 | macro와 meso를 명시적으로 전면화 |
| 데이터 근거 | MNI / fsaverage / DK / BigBrain 계열로 확장 가능 |
| 사용자층 | 연구자, 학생, 일반 사용자의 중간 |

즉, SeeBrain은 단순 대중 앱도 아니고, 순수 atlas infrastructure도 아니다. 가장 자연스러운 설명은:

> **실제 인간 뇌 atlas를 기반으로 한, 한국어 우선의 멀티스케일 3D brain explorer**

## 6. 차별화 포인트

SeeBrain이 이미 갖고 있거나 강화할 만한 차별점:

1. **한국어 우선**
2. **macro → meso → micro semantic zoom**
3. **MNI/atlas 기준을 가진 웹 기반 실시간 3D**
4. **교육과 연구 사이를 잇는 제품 포지션**

## 7. 다음에 조사할 것

이 landscape만으로는 아직 부족하다. 다음 조사 항목이 이어져야 한다.

1. 각 경쟁/참조 서비스의 **parcellation 체계**
2. 각 서비스의 **connectivity 표현 방식**
3. 각 서비스의 **cortical layer 또는 histology 노출 수준**
4. 각 서비스의 **데이터 라이선스 / 임베드 가능성**
5. SeeBrain 관점의 **채택 / 비채택 UI 패턴**

## 관련 페이지

- [[reference-platforms]]
- [[platform-capability-matrix]]
- [[overview]]
- [[external-data-sources]]
- [[desikan-killiany-atlas]]
- [[coordinate-systems]]
