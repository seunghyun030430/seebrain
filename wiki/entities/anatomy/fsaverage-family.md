---
type: entity
aka: [fsaverage, FreeSurfer average subject family]
updated: 2026-04-17
tags: [template, cortex, freesurfer]
---

# fsaverage Family — 해상도 비교

FreeSurfer가 제공하는 표준 평균 뇌 시리즈. fsaverage7(=fsaverage) 기반으로 downsampling한 층위들이며, 모두 **vertex 순서가 호환**된다(lower는 higher의 subset).

## 해상도·용량·용도

| 이름 | verts/반구 | tris/반구 | 용도 |
|---|---|---|---|
| fsaverage3 | 642 | 1,280 | 프로토타입·연산 테스트. 뇌라기보단 추상 형태 |
| fsaverage4 | 2,562 | 5,120 | 저성능 디바이스. 이랑/고랑은 거의 뭉개짐 |
| fsaverage5 | 10,242 | 20,480 | 모바일. 주요 이랑 보임, 세부 부족 |
| **fsaverage6** | **40,962** | **81,920** | **웹 데스크톱 60fps 스윗스팟 (SeeBrain 채택)** |
| fsaverage = fsaverage7 | 163,842 | 327,680 | 수술 시뮬·정밀 분석. 웹에선 무거움 |

반구 기준. 전체 양반구는 ×2.

## vertex 순서 호환 의미

fsaverage5의 vertex i는 fsaverage6, fsaverage7에도 같은 해부학적 위치. 그래서:

- fsaverage6에서 계산한 per-vertex 통계를 fsaverage5로 그대로 downsample 가능
- DK annot의 vertex-label도 해상도 간 호환 (CBIG가 fsaverage5/6/7용 각각 배포)
- LOD 구현 시 "가까우면 fsaverage7, 멀면 fsaverage5" 교체가 아주 깔끔

## SeeBrain에서의 선택 근거

[[001-mesh-source|D001]]에 기록. 요약:

- fsaverage5는 주요 이랑은 보이지만 DK 경계가 jagged, "진짜 뇌" 느낌이 약함
- fsaverage7은 163k verts × 2반구 × float normals 등으로 GLB가 40MB+ → Meshopt 후에도 웹은 부담
- fsaverage6이 "해부학적으로 그럴듯 + 웹에서 60fps" 경계

모바일 대응이 필요해지면 fsaverage6과 fsaverage5 메쉬를 둘 다 포함하고 디바이스에 따라 swap하는 LOD 전략 가능. 현재는 단일 fsaverage6.

## 다운로드

- **nilearn OSF 미러** (`fetch_surf_fsaverage6`): [[external-data-sources#fsaverage6|OSF link]]
- **FreeSurfer 공식**: `$FREESURFER_HOME/subjects/fsaverage6/` — FreeSurfer 설치 필수
- **개별 GIfTI**: Niivue, BrainNetViewer 등 프로젝트가 각자 미러 보유

## 참고

- 공식: [FreeSurfer fsaverage wiki](https://surfer.nmr.mgh.harvard.edu/fswiki/FsAverage)
- [[fsaverage6|fsaverage6 상세]] — 우리가 쓰는 층
