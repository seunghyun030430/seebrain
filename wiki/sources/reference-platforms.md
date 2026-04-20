---
type: source
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.75
sources_count: 0
relations:
  uses: []
tags: [competitive-landscape, atlas, viewer, education]
---

# Reference Platforms — 유사 프로젝트 / 서비스 카탈로그

SeeBrain과 비교할 만한 외부 프로젝트, 서비스, 툴을 모은 카탈로그. 목적은 "뭐가 존재하나"를 빠르게 훑는 것. 해석과 포지셔닝은 [[similar-projects-landscape]]에서 한다.

## 연구용 멀티스케일 atlas 플랫폼

### EBRAINS / siibra explorer

- 웹 기반 interactive atlas viewer
- BigBrain, Julich-Brain, connectivity, parcellation 탐색 지원
- 브라우저와 Python API를 함께 제공
- 링크:
  - [Interactive Atlas Viewer docs](https://interactive-viewer.readthedocs.io/en/latest/)
  - [Multilevel Human Brain Atlas](https://www.humanbrainproject.eu/en/collaborate-hbp/innovation-industry/technology-catalogue/multilevel-human-brain-atlas/)

### BigBrain

- 인간 뇌의 초고해상도 3D histology reference
- cortical layers, cytoarchitectonic maps, nuclei 탐색 가능
- 링크:
  - [BigBrain Maps & Models](https://bigbrainproject.org/maps-and-models.html)
  - [BigBrain Project](https://bigbrainproject.org/)

### Julich-Brain

- probabilistic cytoarchitectonic atlas
- BigBrain / EBRAINS와 강하게 연결됨
- 링크:
  - [Julich Brain Atlas](https://julich-brain-atlas.de/)
  - [JulichBrain Viewer](https://www.julich-brain.org/)

### Allen Human Brain Atlas

- human brain anatomy + gene expression atlas
- Brain Explorer 3-D viewer 제공
- 링크:
  - [Allen Human Brain Atlas](https://human.brain-map.org/about.html)
  - [Human Brain Atlas API](https://brain-map.org/support/documentation/human-brain-atlas-api)

## 교육 / 대중 지향 3D brain 서비스

### BioDigital Human

- 전신 해부학 중심의 상용 3D 플랫폼
- anatomy, disease, treatment education에 강함
- 링크:
  - [BioDigital Human](https://www.biodigital.com/)

### 3D Brain App (DNALC)

- 29개 brain structure를 중심으로 한 교육용 앱
- 기능, 손상, 정신질환 설명 제공
- 링크:
  - [3D Brain App](https://dnalc.cshl.edu/resources/products/3d-brain-app.html)

### BrainFacts 3D Brain

- 대중 교육용 interactive brain map
- 회전 가능한 3D brain map 제공
- 링크:
  - [Brain Anatomy & Function](https://www.brainfacts.org/brain-anatomy-and-function)

## atlas 탐색 / 시각화 도구

### Scalable Brain Atlas

- 다양한 종과 atlas를 웹에서 비교 탐색
- lightweight atlas hub 성격
- 링크:
  - [Scalable Brain Atlas](https://scalablebrainatlas.incf.org/)

### TheHumanBrain.info / BrainSlicer

- MNI space에서 구조를 보고 절단면을 탐색
- cortical/subcortical segmentation, slice navigation 지원
- 링크:
  - [BrainSlicer](https://www.thehumanbrain.info/brain/brain_slicer.php)
  - [MNI atlas site](https://mniatlas.thehumanbrain.info/)

### Connectome Workbench

- HCP 계열 surface/volume/connectome 시각화 도구
- 연구용 neuroimaging data inspection에 강함
- 링크:
  - [Connectome Workbench](https://www.humanconnectome.org/software/connectome-workbench.html)

### BrainBrowser

- web-native neurological visualization toolkit
- volume viewer + surface viewer 제공
- 링크:
  - [BrainBrowser](https://brainbrowser.cbrain.mcgill.ca/info/visualization-web/)

## 인접 영역 도구

### BrainMaps

- 대용량 고해상도 atlas / virtual microscopy
- 링크:
  - [BrainMaps](https://www.brainmaps.co/)

### WEBKNOSSOS

- connectomics / massive 3D microscopy viewer
- micro scale annotation과 connectome viewer에 강함
- 링크:
  - [WEBKNOSSOS Connectomics](https://home.webknossos.org/use-cases/connectomics)

### BrainPainter

- 구조/biomarker value를 atlas 위에 시각화하는 툴
- region-level overlay reference로 유용
- 링크:
  - [BrainPainter paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC7853665/)

## 우리 프로젝트에서의 쓰임

- 제품 벤치마크: BioDigital, 3D Brain, BrainFacts
- atlas / data reference: EBRAINS, BigBrain, Julich, Allen
- 구현 레퍼런스: BrainBrowser, Workbench, Scalable Brain Atlas
- micro / connectomics 확장 참고: WEBKNOSSOS, BrainMaps
