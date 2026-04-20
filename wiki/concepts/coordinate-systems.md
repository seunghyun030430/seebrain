---
type: concept
aka: [coord systems, axis conventions, SCS, MNI RAS]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.95
sources_count: 0
tags: [coordinates, transforms]
---

# Coordinate Systems — 좌표계 정리

뇌 3D 프로젝트에서 가장 버그가 많은 영역. SeeBrain에서 다루는 좌표계 4종과, 그 사이 변환 공식을 여기 모은다.

## 1. MNI152 RAS — SeeBrain의 표준

**Right / Anterior / Superior**. 대부분의 neuroimaging 템플릿 표준.

- +X = 오른쪽(right), 왼쪽은 −X
- +Y = 앞쪽(anterior), 뒤쪽은 −Y
- +Z = 위쪽(superior), 아래쪽은 −Z
- 원점 ≈ 전교련(anterior commissure, AC)
- 단위: mm

SeeBrain은 여기서 **mm를 10으로 나눠** scene 단위로 씀 (브라우저에서 ±7 범위).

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

FreeSurfer 네이티브 `.pial`, `.white` 등은 "tkrvox2ras" 또는 "surface RAS"에 있음. fsaverage의 경우 surface RAS가 사실상 MNI RAS와 같음 (fsaverage 자체가 MNI152 정렬이므로). 그래서 우리가 받은 [[gifti-format|GIfTI]] 좌표는 바로 MNI mm으로 취급 가능.

## 4. Three.js / R3F 기본 컨벤션

Three.js 자체는 축에 의미를 강요하지 않음. 그러나 관례:
- +X = 오른쪽
- +Y = 위 (OrbitControls의 기본 "up" vector)
- +Z = 화면 바깥(viewer 쪽)
- Camera의 "forward" = −Z (local)

SeeBrain 이전 버전 (procedural 껍질 시절)은 `pos.setXYZ(i, x, z, -y)`로 좌표를 뒤섞어 Y=위, Z=뒤(=posterior)로 맞추고 있었음. 하지만 `brain-regions.ts`의 region 좌표는 MNI 직접이어서 **cortex와 region marker의 축이 서로 어긋나 있었음**. 리팩토링 전 버그였으나 procedural blob이 뭉뚝해서 눈에 띄지 않음.

## SeeBrain의 선택: MNI Direct + Z-Up 카메라

[[002-coordinate-convention|D002]] 참고. 모든 데이터(cortex GLB, subcortical GLB, region 좌표)를 **MNI RAS 그대로** 사용, Three.js `camera.up = [0, 0, 1]`. 축 혼동 해소.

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

## 구현 체크리스트

파이프라인에서 좌표 변환이 필요한 지점:

| 입력 | 출력 | 어디서 |
|---|---|---|
| fsaverage6 GIfTI (MNI mm) | scene units (mm/10) | `scripts/gifti-to-glb.mjs:scalePositions` — `×0.1` |
| Brainstorm SCS (meters) | MNI mm | `scripts/extract-subcortical.py` — 위 공식 |
| subcortical.json MNI mm | scene units | `scripts/gifti-to-glb.mjs:loadSubcortical` — `×0.1` |
| Three.js camera/light | — | 그대로 MNI direct로 배치 |

## 참고

- MNI152 원문: [MNI152 coordinate system](https://www.lead-dbs.org/about-the-mni-spaces/)
- Brainstorm SCS: [Brainstorm Coordinate Systems](https://neuroimage.usc.edu/brainstorm/CoordinateSystems)
- 내부 관련: [[icbm152-brainstorm|ICBM152/Brainstorm]], [[002-coordinate-convention|D002]]
