---
type: decision
id: D002
status: accepted
date: 2026-04-17
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.97
sources_count: 2
sources:
  - "[[coordinate-systems]]"
  - "[[overview]]"
relations:
  uses:
    - "[[coordinate-systems]]"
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
