---
type: concept
aka: [coord systems, axis conventions, SCS, MNI RAS, fsaverage RAS]
updated: 2026-05-11
last_confirmed: 2026-05-11
confidence: 0.95
sources_count: 1
sources:
  - "[[hcp1065-tractography]]"
relations:
  uses:
    - "[[002-coordinate-convention]]"
tags: [coordinates, transforms]
---

# Coordinate Systems — 좌표계 정리

뇌 3D 프로젝트에서 가장 버그가 많은 영역. SeeBrain에서 다루는 좌표계 5종과, 그 사이 변환 공식을 여기 모은다.

> **SeeBrain reference frame = fsaverage6 RAS (= MNI305).**
> [[002-coordinate-convention|D002]] 의 2026-05-11 amendment 참조. 외부 자산
> 이 다른 frame 이면 ingest 단계에서 affine 으로 정합한 뒤 저장하고, 런타임
> 엔 모두 같은 frame 이라 가정한다. 시각적 차이는 ~1-2mm 수준이지만
> tractography 처럼 길게 뻗는 fiber 에선 보인다.

## 1. fsaverage RAS / MNI305 — SeeBrain의 reference frame

FreeSurfer fsaverage 시리즈가 사용하는 surface RAS.  fsaverage 가 MNI305
(Talairach 1988 기반) 위에 정렬돼 있어 사실상 MNI305 RAS 와 동일.

- +X = 오른쪽(right), 왼쪽은 −X
- +Y = 앞쪽(anterior), 뒤쪽은 −Y
- +Z = 위쪽(superior), 아래쪽은 −Z
- 원점 ≈ 전교련(AC) 근처
- 단위: mm

SeeBrain은 여기서 **mm를 10으로 나눠** scene 단위로 씀 (브라우저에서 ±7~8 범위).

## 1-bis. MNI152 RAS — 외부 자산이 자주 쓰는 frame

ICBM 2009a Nonlinear Asymmetric (= MNI152, 152명 평균).  HCP1065 tractography·
BIDS / fMRIPrep 결과물·대부분의 fMRI 분석 결과가 이 frame.

MNI305 (fsaverage) 와는 **~1-2mm 평행이동 + 미세 회전** 만큼 어긋남 (Eickhoff/
Lancaster 2007).  들이는 단계에서 inverse 적용:

```
M(MNI305 → MNI152) = [[ 0.9975, -0.0073,  0.0176, -0.0429],
                       [ 0.0146,  1.0009, -0.0024,  1.5496],
                       [-0.0130, -0.0093,  0.9971,  1.1840]]
```

`scripts/trk-to-tracts.mjs` 가 이 변환의 inverse 로 streamline 좌표를
fsaverage frame 으로 가져옴.

## 2. Brainstorm SCS — Subject Coordinate System

Brainstorm이 EEG/MEG 국소화에서 쓰는 좌표계. ICBM152 anatomy의 `tess_aseg.mat` 등 Brainstorm 파일은 이 좌표계에 있음.

- 원점 = 양쪽 preauricular point (귀 앞) 중점
- +X = 코(nasion) 방향 = 전방
- +Y = 왼쪽(LPA) 방향
- +Z = 위
- 단위: **미터**(m) — mm가 아님

SCS와 MNI RAS의 차이:
- **축 순서**: SCS (X=전방, Y=왼쪽, Z=위) vs MNI RAS (X=오른쪽, Y=전방, Z=위)
- **단위**: SCS 미터, MNI mm
- **원점**: SCS는 귀 중점, MNI는 AC (~2.75cm 앞 + ~4.15cm 위 차이)

### Brainstorm SCS → MNI 변환

`subjectimage_T1.mat`에 두 변환 행렬이 있음:

```
SCS: p_scs_mm = R_scs · v_voxel + T_scs       // voxel → SCS mm
NCS: p_mni_mm = R_ncs · v_voxel + T_ncs       // voxel → MNI mm  (NCS = "Normalized")
```

mesh는 SCS 미터로 저장. MNI로 보내려면:

```python
p_scs_mm = p_scs_m * 1000
v_voxel  = R_scs⁻¹ · (p_scs_mm - T_scs)
p_mni_mm = R_ncs · v_voxel + T_ncs
```

컴포지션:

```
M = R_ncs · R_scs⁻¹
T = T_ncs - M · T_scs
p_mni_mm = M · p_scs_mm + T
```

구현: `scripts/extract-subcortical.py:load_transforms()`.

### SCS 축 → MNI 축 (대략)

정확한 회전은 `R_scs` 행렬에 의존하지만 근사하면:
- SCS +X (전방) ≈ MNI +Y
- SCS +Y (왼쪽) ≈ MNI −X
- SCS +Z (위) = MNI +Z

## 3. FreeSurfer Tkr / Surface RAS

FreeSurfer 네이티브 `.pial`, `.white` 등은 "tkrvox2ras" 또는 "surface RAS"에 있음. fsaverage 의 경우 surface RAS = MNI305 RAS (위 §1).  GIfTI 좌표를 그대로 SeeBrain reference frame 으로 쓸 수 있는 이유.

## 4. Three.js / R3F 기본 컨벤션

Three.js 자체는 축에 의미를 강요하지 않음. 그러나 관례:
- +X = 오른쪽
- +Y = 위 (OrbitControls의 기본 "up" vector)
- +Z = 화면 바깥(viewer 쪽)
- Camera의 "forward" = −Z (local)

SeeBrain 이전 버전 (procedural 껍질 시절)은 `pos.setXYZ(i, x, z, -y)`로 좌표를 뒤섞어 Y=위, Z=뒤(=posterior)로 맞추고 있었음. 하지만 `brain-regions.ts`의 region 좌표는 MNI 직접이어서 **cortex와 region marker의 축이 서로 어긋나 있었음**. 리팩토링 전 버그였으나 procedural blob이 뭉뚝해서 눈에 띄지 않음.

## SeeBrain의 선택: fsaverage RAS Direct + Z-Up 카메라

[[002-coordinate-convention|D002]] 참고. 모든 데이터(cortex GLB, subcortical GLB, region 좌표, 들여온 외부 자산)를 **fsaverage6 RAS 로 통일** 사용, Three.js `camera.up = [0, 0, 1]`. 축 혼동 해소.

```tsx
<Canvas camera={{
  position: [-18, 14, 8],     // left-anterior-superior 3/4 view
  up: [0, 0, 1],              // Z = world up
  fov: 32,
}}>
```

이 때 카메라 position의 직관적 읽기:
- X = ±는 좌우
- Y = +는 전방(얼굴 쪽), −는 후방(뒤통수)
- Z = +는 위

## 자산별 frame 매트릭스 (2026-05-11 갱신)

런타임에 들어오는 모든 자산이 같은 frame 이라고 간주하기 위해, ingest 단계에서 변환을 끝내는 게 원칙.

| 자산 | 원본 frame | ingest 시 변환 | 어디서 |
|---|---|---|---|
| `public/meshes/brain.glb` cortex pial/white | fsaverage6 RAS = MNI305 | `×0.1` (mm → scene units) | `scripts/gifti-to-glb.mjs:scalePositions` |
| `data/brain-regions.ts` region 좌표 | "MNI152" 라벨이지만 cortex 와 매칭됨 → 사실상 fsaverage | `×0.1` | 큐레이션 시 cortex 위에 직접 찍음 |
| `public/meshes/atlas.json` (DK 36) | fsaverage6 vertex index | (인덱스 기반, 좌표 변환 없음) | `parse-annot.mjs` |
| Brainstorm SCS subcortical (meters) | SCS | SCS → MNI 매트릭스 + `×0.1` | `scripts/extract-subcortical.py` |
| HCP1065 tractography (`tracts.bin`) | ICBM 2009a (= MNI152) | MNI152→MNI305 affine + voxel→RAS + `×0.1` | `scripts/trk-to-tracts.mjs` |
| BIDS / fMRIPrep 산출 (예상) | MNI152 NLin 2009cAsym | MNI152→MNI305 affine + 자산별 단위 변환 | (TODO: 들일 때 작성) |
| Three.js camera/light | — | 그대로 fsaverage frame 에 배치 | — |

## 외부 자산 ingest 체크리스트

새 자산을 들일 때:

1. **Frame 확인**: 자산 메타·논문 supplementary·BIDS sidecar JSON 등에서 `space-XXX` 표기 확인
2. **MNI152 native 면**: Eickhoff/Lancaster inverse 적용 (위 §1-bis 매트릭스)
3. **fsaverage / MNI305 면**: 그대로
4. **다른 stereotaxic (예: Talairach 1988 직접)**: case-by-case, 출처 페이지에 어떤 변환을 썼는지 wiki 에 기록
5. **ingest 완료 후엔** 자산이 들어간 binary/json 의 메타에 "frame: fsaverage RAS" 임을 명시 (나중에 헷갈리지 않게)

## 참고

- MNI152 원문: [MNI152 coordinate system](https://www.lead-dbs.org/about-the-mni-spaces/)
- Brainstorm SCS: [Brainstorm Coordinate Systems](https://neuroimage.usc.edu/brainstorm/CoordinateSystems)
- 내부 관련: [[icbm152-brainstorm|ICBM152/Brainstorm]], [[002-coordinate-convention|D002]]
