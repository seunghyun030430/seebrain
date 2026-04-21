---
type: entity
aka: [ICBM152, ICBM152_2023b, Brainstorm ASEG, Brainstorm default anatomy]
updated: 2026-04-21
tags: [template, subcortical, atlas]
---

# ICBM152 / Brainstorm ASEG — 피질하 메쉬 출처

Brainstorm 프로젝트(USC Neuroimage)가 배포하는 **ICBM152 2023b** anatomy zip에 들어있는 사전 tessellation 파일들. MNI ICBM152 템플릿 볼륨에서 FreeSurfer ASEG 피질하 구조를 추출하여 미리 메쉬로 만들어 놓음. **SeeBrain의 피질하·뇌간·소뇌 메쉬 출처**.

## 핵심 사실

- **배포 파일**: `ICBM152_2023b.zip` (82MB). 단일 Brainstorm subject 디렉토리
- **다운로드 URL**: `https://neuroimage.usc.edu/bst/getupdate.php?t=ICBM152_2023b`
- **내부 포맷**: MATLAB v5 `.mat` 파일들 (Brainstorm subject 포맷)
- **핵심 파일**: `tess_aseg.mat` — 우리가 쓰는 피질하 tessellation
- **좌표계**: Brainstorm SCS (Subject Coordinate System). 원점은 양쪽 preauricular 중점. [[coordinate-systems|좌표 변환 필요]]
- **라이선스**: Brainstorm GPL v3 + 소스 데이터(ICBM152 / FreeSurfer) 각자의 라이선스

## zip 내용

| 파일 | 용도 |
|---|---|
| `brainstormsubject.mat` | subject 메타 |
| `subjectimage_T1.mat` | T1 볼륨 (193×229×193 uint8) + **SCS·MNI 변환 정보** |
| `subjectimage_*_volatlas.mat` | 다수의 볼륨 아틀라스 (DKT, Destrieux, ASEG 등) |
| `tess_aseg.mat` | **피질하 17구조 통합 메쉬** (84,228 verts / 168,392 tris). 우리가 사용 |
| `tess_cortex_pial_high.mat` | 고해상도 피질 (fsaverage 수준). 우리는 fsaverage6을 OSF에서 따로 받아 이건 미사용 |
| `tess_cortex_pialcereb_low.mat` | 저해상도 피질 + 소뇌 합본 |
| `tess_head.mat`, `tess_innerskull.mat`, `tess_outerskull.mat` | 머리 외피, 두개골 |

## `tess_aseg.mat` 구조

```
Vertices : float64[84228, 3]   // meters, in Brainstorm SCS
Faces    : int32[168392, 3]    // 1-indexed (MATLAB 관례)
Atlas[2] : MATLAB struct array
  [0] Name="User scouts"  Scouts=[]          // 비어있음
  [1] Name="Structures"   Scouts=17개         // 우리가 쓰는 것
```

각 `Scout` (구조):
- `Label: string` — `"Thalamus L"` 등
- `Vertices: int[]` — 이 구조에 속하는 vertex 인덱스 목록 (1-indexed)
- `Color: [r, g, b] float [0,1]` — 표준 neuroimaging 색상
- `Region: string` — `"LU"` (Left), `"RU"` (Right), `"UU"` (Unpaired)

## 17개 포함 구조

| 이름 | verts | 색 (0-1) | 우리 region ID 매핑 |
|---|---|---|---|
| Accumbens L/R | 722 / 854 | (1.00, 0.65, 0.00) | (none) |
| Amygdala L/R | 1498 / 1532 | (0.40, 1.00, 1.00) | amygdala_L/R |
| Brainstem (원본은 미분할) | 9996 | (0.47, 0.62, 0.69) | build 단계에서 `diencephalon / midbrain / pons / medulla` 근사 분할 |
| Caudate L/R | 3284 / 3456 | (0.48, 0.73, 0.86) | caudate_L/R |
| Cerebellum L/R | 17878 / 18114 | (0.90, 0.58, 0.13) | cerebellum_cortex_L/R |
| Hippocampus L/R | 4138 / 4028 | (0.86, 0.85, 0.08) | hippocampus_L/R |
| Pallidum L/R | 1732 / 1714 | (0.05, 0.19, 1.00) | (none) |
| Putamen L/R | 3536 / 3560 | (0.93, 0.05, 0.69) | putamen_L/R |
| Thalamus L/R | 4210 / 3976 | (0.00, 0.46, 0.05) | thalamus_L/R |

매핑은 `scripts/gifti-to-glb.mjs`의 `SUBCORTICAL_ID_MAP`.

**주의**:
- Brainstorm 원본 brainstem은 여전히 **한 덩어리**다.
- SeeBrain은 `scripts/gifti-to-glb.mjs`에서 **MNI Z slab clipping + cap** (`-0.8 / -1.8 / -4.8`, scene units = mm/10)으로 gross segment를 근사 분할해 `diencephalon / midbrain / pons / medulla` primitive를 만든다.
- 즉, **새 atlas를 도입한 게 아니라 coarse anatomical approximation** 이다. colliculus·PAG·LC 같은 세부 핵 분리는 여전히 별도 mesh가 없다.

## 좌표 변환

파일에 이미 저장된 것은 SCS 미터 단위. 우리 씬은 MNI mm/10. 변환 공식은 `subjectimage_T1.mat`의 `SCS` / `NCS` 필드에서 읽어 컴포지션.

```
SCS(m) → SCS(mm): × 1000
SCS(mm) → voxel: R_scs⁻¹ · (p - T_scs)
voxel → MNI(mm): R_ncs · v + T_ncs
```

상세는 [[coordinate-systems#brainstorm-scs--mni-변환|Coordinate Systems]]. 구현은 `scripts/extract-subcortical.py`.

## 우리 프로젝트에서의 쓰임

- 다운로드: [[external-data-sources#brainstorm-icbm152|외부 소스]]
- 추출: Python `scripts/extract-subcortical.py` — scipy로 .mat 읽고, SCS→MNI 변환, 17개 구조를 per-region slice로 나눠 `tmp/subcortical.json` 덤프
- GLB 병합: Node `scripts/gifti-to-glb.mjs`가 읽어 `brain.glb`의 `Subcortical` 노드에 primitive별 추가
- 렌더: [[render-architecture#subcortical|Subcortical]] 컴포넌트가 primitive별 mesh로 분리 렌더

## 참고

- Brainstorm 공식 문서: [Default Anatomy Tutorial](https://neuroimage.usc.edu/brainstorm/Tutorials/DefaultAnatomy)
- SCS 정의: [Brainstorm Coordinate Systems](https://neuroimage.usc.edu/brainstorm/CoordinateSystems)
- ICBM152 원본: [Montreal Neurological Institute 152 asymmetric](https://nist.mni.mcgill.ca/icbm152-nonlinear-atlases-version-2009/)
- 내부 관련: [[coordinate-systems|Coordinate Systems]], [[asset-pipeline|Asset Pipeline]]
