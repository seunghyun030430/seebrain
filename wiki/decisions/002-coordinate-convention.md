---
type: decision
id: D002
status: amended
date: 2026-04-17
updated: 2026-05-11
last_confirmed: 2026-05-11
confidence: 0.92
sources_count: 3
sources:
  - "[[coordinate-systems]]"
  - "[[overview]]"
  - "[[hcp1065-tractography]]"
relations:
  uses:
    - "[[coordinate-systems]]"
    - "[[hcp1065-tractography]]"
tags: [coordinates, mni, decision]
---

# D002 · Coordinate Convention — MNI Direct + Z-Up

## 상황

이전 버전 SeeBrain은 두 좌표계가 공존하여 혼란스러웠음:
- `brain-regions.ts`의 region 좌표: MNI152 직접 사용 (X=우, Y=전방, Z=상방)
- `brain-geometry.ts` procedural mesh: 내부는 (X=lateral, Y=AP, Z=SI) 썼지만 출력 시 `pos.setXYZ(i, x, z, -y)`로 축 섞어 Three.js 기본 Y=up 관례에 맞춤 → Three.js Y=superior, Z=posterior

결과: 피질 shell과 region marker가 서로 어긋난 축에 있었음. procedural 블롭이 뭉툭해서 버그가 드러나지 않았을 뿐.

## 결정

전체 시스템을 **MNI RAS 직접**으로 통일. 모든 mesh·모든 region·camera·light·controls가 동일한 frame에서 동작.

```
X = 오른쪽 (+right, -left)
Y = 앞쪽  (+anterior, -posterior)
Z = 위쪽  (+superior, -inferior)
단위: mm / 10
```

Three.js의 "up" vector를 Z로 강제:
```tsx
<Canvas camera={{ position: [-18, 14, 8], up: [0, 0, 1] }}>
```

## 대안들

| 대안 | 장점 | 단점 | 결론 |
|---|---|---|---|
| 기존 유지 (procedural 축 변환) | 최소 변경 | region/mesh 축 불일치 버그 남음 | 기각 |
| Three.js Y-up, 입력 시 MNI → (X, Z, -Y) 변환 | 렌더 컨벤션 정석 | 모든 region 좌표 재변환 필요. 사용자의 기존 MNI 데이터와 불일치 | 기각 |
| **MNI direct + camera.up=Z** | MNI 데이터 바로 읽을 수 있음. 신경과학자 친화 | OrbitControls 기본과 약간 어긋나지만 `up` 설정으로 해결 | **채택** |

## 영향 & 검증

### 변경 지점

| 위치 | 변경 |
|---|---|
| `BrainScene.tsx` | `camera.up=[0,0,1]`, position `[-18, 14, 8]` (L-A-S 3/4 뷰) |
| `BrainScene.tsx` | `ContactShadows` position `[0,0,-7]` (Z=below) |
| `BrainScene.tsx` | 조명 위치 재배치 (Y=anterior 직관 기준) |
| `BrainRegionMesh.tsx` | selection ring 회전 제거 (XY 평면 기본) |
| `BrainRegionMesh.tsx` | label Z offset (Y가 아니라 Z가 위) |
| `brain-geometry.ts` | procedural output은 deprecated; 지금은 region patch에만 사용되며 원래 Y-up 컨벤션 유지 |

### 검증 방법

- prefrontal_L `[-2.6, 1.9, 3.0]` → x=-26mm left ✓, y=+19mm anterior ✓, z=+30mm superior ✓
- V1_L `[-1.1, -5.25, 0.75]` → 후두부 (Y 음수) ✓
- thalamus_L `[-0.75, -1.1, 0.4]` → 중심 약간 후방 ✓
- Subcortical mesh extent: X∈[-6,6], Y∈[-9,3], Z∈[-8,3] — 피질 내부에 정렬 ✓

## 주의사항

- `MesoView` (피질 6층 단면)는 **자기만의 로컬 좌표계**를 쓴다 — 선택된 region 주변에 6층을 수직으로 쌓는 장면이라 별도 로직. 여기서는 Y-up 가정이 유지됨
- 새 컴포넌트 추가 시 "우리 convention = MNI direct, camera.up Z"임을 기억할 것. [[coordinate-systems|Coordinate Systems]]에 체크리스트 있음

## 참고

- [[coordinate-systems|Coordinate Systems]]
- [[render-architecture|Render Architecture]]

---

## 보정 (2026-05-11) — fsaverage6 = MNI305, MNI152 자산은 affine 으로 합치기

원래 결정문은 **"전체가 MNI152 RAS"** 라고 단언했지만 실제로는 그렇지 않다.

### 진짜 좌표계

| 자산 | 실제 frame | 출처 |
|---|---|---|
| `public/meshes/brain.glb` cortex pial/white | **MNI305 / fsaverage6 RAS** | FreeSurfer fsaverage6 GIfTI 그대로 (`gifti-to-glb.mjs`, MM_TO_SCENE=1/10 만 적용) |
| `data/brain-regions.ts` region 좌표 | "MNI152" 라벨로 작성됐지만 실 사용은 cortex frame 과 매칭 — fsaverage RAS 와 거의 호환 | 직접 큐레이션 |
| `public/meshes/atlas.json` (DK 36) | fsaverage6 vertex 인덱스 기반 | parse-annot.mjs |
| HCP1065 tractography (`tracts.bin`) | **ICBM 2009a Nonlinear Asymmetric (= MNI152)** | Yeh 2022 |

### 왜 이렇게 됐나

1. CLAUDE.md 와 본 결정문이 fsaverage6 RAS 와 MNI152 RAS 를 동일한 것으로 본다는 이유: **차이가 ~1-2mm 평행이동 + 미세 회전 수준**이라 procedural blob marker 단계에선 안 보였다. `decisions/002` 작성 당시엔 cortex 외곽이 부드럽고 region marker 도 둥글어서 mismatch 가 시각적으로 드러나지 않음.

2. HCP1065 tractography 가 들어오면서 길게 뻗는 streamline (특히 IFOF·ILF) 의 끝점이 cortex 앞·옆 경계를 살짝 넘어가는 현상이 등장 → 시스템적 offset 이 시각화됨.

### 적용한 보정

`scripts/trk-to-tracts.mjs` 의 streamline 변환 단계에 **MNI152 → MNI305** affine 을 적용 (Eickhoff/Lancaster 2007 의 inverse). 평행이동 ≈ Y −1.55mm, Z −1.17mm + 미세 회전.  결과적으로 fiber 좌표는 fsaverage frame 으로 맞춰 들어와 cortex 와 정합.

```
M(MNI305 → MNI152) = [[ 0.9975, -0.0073,  0.0176, -0.0429],
                       [ 0.0146,  1.0009, -0.0024,  1.5496],
                       [-0.0130, -0.0093,  0.9971,  1.1840]]
```

### 향후 외부 자산을 들일 때 체크리스트

| 자산 출처 | frame | 어떻게 합칠 것인가 |
|---|---|---|
| FreeSurfer fsaverage 계열 (.annot, GIfTI) | MNI305 | 그대로 |
| BIDS / fMRIPrep 결과물 (`*_space-MNI152NLin2009cAsym`) | MNI152 ICBM 2009a | 변환 단계에서 MNI152→MNI305 affine 적용 |
| MNI152 ICBM 2009c (HCP) | 거의 동일 (≤1mm) | affine 적용 (위와 같음) |
| Talairach 1988 / SPM normalized "MNI" | 종종 MNI305 또는 모호 | 출처 명시·case-by-case |

**원칙**: cortex(fsaverage6) 가 reference frame 이다. 외부 자산이 다른 frame 이면 **들이는 단계에서** affine 으로 정합한 뒤 저장. 런타임에는 모든 자산이 같은 frame 이라고 간주.

### 영향

- **CLAUDE.md** 의 "MNI152 direct" 표현은 엄밀하지 않으니 신규 컨트리뷰터에게 설명 시 fsaverage RAS 가 truth 임을 강조할 것
- 본 보정은 [[hcp1065-tractography|HCP1065 Tractography Atlas]] 페이지에 반영

