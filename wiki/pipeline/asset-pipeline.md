---
type: pipeline
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.92
sources_count: 3
sources:
  - "[[fsaverage6]]"
  - "[[icbm152-brainstorm]]"
  - "[[desikan-killiany-atlas]]"
relations:
  uses:
    - "[[gifti-format]]"
    - "[[freesurfer-annot-format]]"
  depends_on:
    - "[[external-data-sources]]"
tags: [build, assets, pipeline]
---

# Asset Pipeline — Raw 데이터 → `brain.glb`

SeeBrain의 모든 해부학 메쉬는 두 단계 스크립트로 만들어진다. 원천은 `tmp/`에, 출력은 `public/meshes/`에.

## 전체 흐름

```
┌─────────────────────────────────────────┐
│ tmp/fsaverage6/*.gii.gz   (OSF 미러)     │
│ tmp/lh.aparc.annot        (CBIG)        │
│ tmp/rh.aparc.annot        (CBIG)        │
│ tmp/icbm152/*.mat         (Brainstorm)  │
└─────────────────────────────────────────┘
                  │
                  │ python3 scripts/extract-subcortical.py
                  ▼
           tmp/subcortical.json  (8MB)
                  │
                  │ node scripts/gifti-to-glb.mjs
                  ▼
┌─────────────────────────────────────────┐
│ public/meshes/brain.glb    (15.78 MB)   │
│ public/meshes/atlas.json                │
└─────────────────────────────────────────┘
```

## 1단계 — Python: `extract-subcortical.py`

**역할**: Brainstorm `.mat`을 Node에서 읽기 어려우므로 Python으로 한 번 파싱하고 JSON으로 출력.

**입력**:
- `tmp/icbm152/tess_aseg.mat` — 피질하 tessellation (84,228 verts, MATLAB v5)
- `tmp/icbm152/subjectimage_T1.mat` — SCS·NCS 변환 행렬

**처리**:
1. scipy.io로 두 mat 파일 로드
2. `SCS.R / SCS.T` 와 `NCS.R / NCS.T` 합성 → `M, T` (SCS mm → MNI mm 단일 affine)
3. vertex 좌표 변환: SCS meters → SCS mm → MNI mm
4. `Atlas[1].Scouts` 반복:
   - 각 구조의 vertex index 집합 추출
   - 해당 구조의 vertex 3개 모두 포함하는 face만 필터
   - 로컬 인덱스 재매핑 (0부터)
5. 모든 구조를 flat 하나의 `vertices` + `faces` 버퍼로 concat, 각 구조의 `(vertexStart, vertexCount, faceStart, faceCount)` 메타 보관

**출력** (`tmp/subcortical.json`):
```json
{
  "scale": "mm-MNI",
  "vertexCount": N,
  "faceCount": M,
  "vertices": [x0, y0, z0, x1, y1, z1, ...],
  "faces":    [v0a, v0b, v0c, v1a, ...],
  "regions": [
    { "name": "Thalamus L", "color": [r,g,b],
      "vertexStart": 0, "vertexCount": 4210,
      "faceStart": 0, "faceCount": 8416 }, ...
  ]
}
```

좌표계 배경 → [[coordinate-systems|Coordinate Systems]].

## 2단계 — Node: `gifti-to-glb.mjs`

**역할**: fsaverage6 GIfTI + DK annot + Python subcortical.json → 단일 `brain.glb`.

**주요 단계**:

1. **GIfTI 로드** ([[gifti-format|GIfTI 포맷 주의]])
   - `pial_left.gii.gz`, `pial_right.gii.gz` (피질 겉표면)
   - `white_left.gii.gz`, `white_right.gii.gz` (gray/white 경계)
   - `sulc_left.gii.gz`, `sulc_right.gii.gz` (per-vertex 깊이)

2. **DK annot 로드** ([[freesurfer-annot-format|annot 포맷]])
   - `lh.aparc.annot`, `rh.aparc.annot` → vertex별 RGBA-packed 라벨 + 36-entry CTAB

3. **정점 속성 빌드** (`buildColorAttribute`)
   - 각 vertex에 대해:
     - `r, g, b = DK 영역 RGB / 255`
     - `a = (sulc - sulcMin) / (sulcMax - sulcMin)` (반구별 정규화)
   - → `COLOR_0` VEC4 float32

4. **Region index 속성** (`buildRegionAttribute`)
   - vertex별 DK structureIndex (0–35) → `_REGION` SCALAR
   - 미구현인 cortex picking에서 쓸 예정 ([[overview#다음-단계-후보|후속 계획]])

5. **Subcortical primitive 생성** (for each `regions[]`)
   - face slice + 로컬 vertex 재인덱싱
   - 균일색 COLOR_0 (DK와 구별하려고 `a=0`을 넣어 셰이더가 non-cortical임을 알게)
   - `prim.setExtras({ regionId, structureLabel })`로 Zustand region ID를 메쉬에 매달아 놓음

6. **GLB 쓰기** (`@gltf-transform/core`)
   - 구조:
     ```
     Scene "Brain"
     ├── Node "Cortex_Pial"  → Mesh { lh_pial, rh_pial }
     ├── Node "Cortex_White" → Mesh { lh_white, rh_white }
     └── Node "Subcortical"  → Mesh { Thalamus_L, Thalamus_R, ... (17 prims) }
     ```

7. **atlas.json 사이드카**
   - DK 36 엔트리 + 피질하 17 엔트리의 메타 (이름·색·region ID)
   - UI가 필요시 읽음 (아직 `BrainCortex`/`Subcortical`에서 소비 안 함)

## 재생성 절차

```bash
# 1) 원천 파일들이 tmp/에 있는지 확인
ls tmp/fsaverage6/*.gii.gz
ls tmp/lh.aparc.annot tmp/rh.aparc.annot
ls tmp/icbm152/tess_aseg.mat

# 2) Python 단계
python3 scripts/extract-subcortical.py

# 3) Node 단계
node scripts/gifti-to-glb.mjs

# 결과
ls -la public/meshes/brain.glb public/meshes/atlas.json
```

Node 22 이상 필요 (`@gltf-transform/*`). 프로젝트에 Node 16이 섞여 있으므로 파이프 실행 시 `/Users/seunghyun/.nvm/versions/node/v22.14.0/bin/node` 지정 또는 nvm 활성화.

## 원천 다운로드 스크립트 (없음, 수동)

`tmp/` 내용은 현재 **수동 다운로드**. 재현성을 위해 [[external-data-sources|외부 소스 페이지]]에 URL 보존. 자동화하려면 `scripts/fetch-raw.sh` 같은 걸 추가 가능.

## 파일별 역할 요약

| 경로 | 역할 |
|---|---|
| `scripts/parse-annot.mjs` | FreeSurfer `.annot` 파서 (재사용 가능 모듈) |
| `scripts/extract-subcortical.py` | Brainstorm `.mat` → `tmp/subcortical.json` |
| `scripts/gifti-to-glb.mjs` | 모든 원천 → `public/meshes/brain.glb`, `atlas.json` |
| `scripts/inspect-glb.mjs` | 디버그용 — GLB의 vertex 범위 덤프 |
| `scripts/screenshot.mjs` | playwright 기반 시각 회귀 스크린샷 |

## 관련

- [[render-architecture|Render Architecture]]
- [[coordinate-systems|Coordinate Systems]]
- [[external-data-sources|External Data Sources]]
