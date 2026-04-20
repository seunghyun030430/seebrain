---
type: entity
aka: [fsaverage6, FreeSurfer average subject 6]
updated: 2026-04-17
tags: [template, cortex, freesurfer]
---

# fsaverage6 — FreeSurfer 피질 템플릿

FreeSurfer가 배포하는 평균 뇌(average subject) 표면 템플릿 시리즈 중 중간 해상도. **우리 SeeBrain의 피질 메쉬 출처**.

## 핵심 사실

- **해상도**: 반구당 40,962 vertices / 81,920 triangles
- **좌표계**: MNI152 정렬 — MNI RAS mm. 축은 표준 X=우, Y=전방, Z=상방
- **좌우 반구 분리**: 독립된 두 메쉬 (`lh.*`, `rh.*`). 종열(longitudinal fissure)은 구조적으로 갈라져 있음
- **vertex 순서**: fsaverage 시리즈 간 호환 — fsaverage6의 vertex i는 fsaverage7에도 같은 해부학적 위치 (upsampling만 추가)
- **라이선스**: FreeSurfer software license — 비상업 연구/교육 자유 사용. 상업 이용시 라이선스 재확인 필요

## fsaverage 시리즈 비교

| 이름 | verts/반구 | 쓰임 |
|---|---|---|
| fsaverage3 | 642 | 토이·테스트용 |
| fsaverage4 | 2,562 | 저해상도 시각화 |
| fsaverage5 | 10,242 | 모바일·저사양 GPU |
| **fsaverage6** | **40,962** | **웹 60fps. SeeBrain의 선택** |
| fsaverage / fsaverage7 | 163,842 | 수술 시뮬레이션급. 모바일은 부담 |

참고 [[fsaverage-family|fsaverage Family]].

## 제공되는 표면/스칼라

단일 subject 디렉토리(`$FREESURFER_HOME/subjects/fsaverage6/`)에:

- **surf/lh.pial, rh.pial** — 겉껍질 (gray matter 외부 경계)
- **surf/lh.white, rh.white** — gray/white 경계
- **surf/lh.inflated, rh.inflated** — 이랑 펼친 모양. 투영 시각화용
- **surf/lh.sphere, rh.sphere** — 구면 파라미터화
- **surf/lh.flat, rh.flat** — 2D 평면 펼침
- **surf/lh.sulc, rh.sulc** — sulcal depth (float per-vertex)
- **surf/lh.curv, rh.curv** — mean curvature
- **surf/lh.thickness, rh.thickness** — 피질 두께
- **surf/lh.area, rh.area** — 표면적

우리는 pial, white, sulc를 씀. curv는 현재 미사용(계산해 둔 attribute이지만 셰이더에서는 sulc만 사용).

## 우리 프로젝트에서의 쓰임

- 다운로드 소스: [[external-data-sources#fsaverage6|OSF nilearn 미러]]
- 파일 형식: 원본은 FreeSurfer 네이티브 바이너리이나, OSF 미러는 [[gifti-format|GIfTI]]로 이미 변환된 패키지 (`*.gii.gz`)
- 빌드 시 [[asset-pipeline|Asset Pipeline]]의 `scripts/gifti-to-glb.mjs`가 소비
- 씬에서는 [[render-architecture#braincortex|BrainCortex]] 컴포넌트가 로드

## 아틀라스 호환

fsaverage6는 FreeSurfer의 모든 표준 cortical parcellation과 호환:

- **Desikan-Killiany (aparc)** — 36 영역 × 2반구. [[desikan-killiany-atlas|우리가 쓰는 것]]
- **DKT (aparc.DKTatlas40)** — DK의 변종. 일부 영역 경계 재정의
- **Destrieux (aparc.a2009s)** — 74 영역 × 2반구. 더 세밀
- **Schaefer 100/400/1000** — 기능적 파셀레이션

현재 DK만 사용. 더 세밀한 파셀레이션이 필요해지면 `lh.aparc.a2009s.annot`을 같은 파이프라인에서 추가 가능.

## 참고

- 공식: [FreeSurfer fsaverage wiki](https://surfer.nmr.mgh.harvard.edu/fswiki/FsAverage)
- nilearn 인터페이스: [nilearn.datasets.fetch_surf_fsaverage](https://nilearn.github.io/dev/modules/generated/nilearn.datasets.fetch_surf_fsaverage.html)
- 내부 관련: [[desikan-killiany-atlas|Desikan-Killiany Atlas]], [[coordinate-systems|Coordinate Systems]]
