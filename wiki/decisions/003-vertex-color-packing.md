---
type: decision
id: D003
status: accepted
date: 2026-04-17
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 2
sources:
  - "[[brain-shading-techniques]]"
  - "[[asset-pipeline]]"
relations:
  uses:
    - "[[brain-shading-techniques]]"
tags: [shader, vertex-attributes, decision]
---

# D003 · Vertex Color Packing — DK Color + Sulc Depth in `COLOR_0`

## 상황

피질 렌더에서 두 가지 정보가 per-vertex로 필요:
1. **영역 식별** — DK 36 영역별 고유 색 (pro 툴 feel)
2. **해부학적 셰이드** — sulcal depth 기반 음영 (이랑 밝고 고랑 어둡게)

glTF 표준 attribute만으로 두 데이터 모두 vertex 레벨에서 전송하고, 셰이더가 이를 해석해 자연스러운 결과를 내야 한다.

## 결정

**단일 `COLOR_0` VEC4 float32 채널에 패킹**:

```
COLOR_0.r = DK 영역 R / 255
COLOR_0.g = DK 영역 G / 255
COLOR_0.b = DK 영역 B / 255
COLOR_0.a = (sulc - sulcMin) / (sulcMax - sulcMin)   // [0,1]
```

셰이더에서:

```glsl
// vertex
varying vec3 vRegionColor;
varying float vSulc;
vRegionColor = color.rgb;
vSulc = color.a;

// fragment
vec3 tinted = mix(diffuseColor.rgb, vRegionColor, uAtlasBlend);
float shade = mix(1.25, 0.5, vSulc);   // gyri 밝게, sulci 어둡게
diffuseColor.rgb = tinted * shade;
```

## 대안들

| 대안 | 장점 | 단점 | 결론 |
|---|---|---|---|
| Texture 기반 (atlas as color map) | UV unwrapping 가능, 고해상도 | fsaverage는 UV 없음. spherical parameterization 필요 | 기각 — 복잡 |
| 두 attribute 분리 (`COLOR_0`, `_SULC`) | 의미적으로 깔끔, 양자화 독립 | custom attribute는 glTF 로더 특수 처리 필요 | 기각 — 단일 VEC4가 간단 |
| **COLOR_0.rgba 패킹** | 표준 glTF 경로, vertex 크기 효율적, 셰이더 1개 attribute 읽음 | alpha는 원래 투명도로 해석됨 (vertexColors 설정 주의) | **채택** |

## 함정

**vertexColors: false + 수동 `attribute vec4 color`**. Three.js의 `MeshPhysicalMaterial`에 `vertexColors: true`를 켜면 COLOR_0를 자동으로 읽지만 `color.rgb`를 `diffuseColor`에 곱해버려 우리 커스텀 로직이 꼬인다. 따라서:

- material 생성 시 `vertexColors: false` 유지 (기본값)
- `onBeforeCompile`에서 `attribute vec4 color` 선언 직접 주입
- `#include <color_vertex>` 후크에서 `vRegionColor`·`vSulc` 세팅
- `#include <color_fragment>` 후크에서 최종 diffuseColor 수정

구현: `src/components/canvas/BrainCortex.tsx:pialMaterial`.

## 피질하 구조에서의 처리

Subcortical primitive도 같은 `COLOR_0`을 쓰지만:
- `rgb` = 구조 고유색 (Brainstorm LUT에서)
- `a = 0` — sulc 없음 표시

shader 공유는 하지 않고 별도 단순 material (`MeshPhysicalMaterial` default) 사용. Subcortical에는 sulc 페인팅이 필요 없음.

## `_REGION` 커스텀 attribute (Cortex picking에 사용 중, 2026-04-17 완료)

COLOR_0와 **별개**로 각 vertex에 DK structureIndex(0–35)를 float SCALAR로 저장:

```
_REGION: float32[N]   // DK structure index per vertex
```

**주의**: GLTFLoader가 custom attribute 이름을 **소문자로 변환**한다. 셰이더/JS 코드 모두 `_region` (소문자)으로 접근해야 함. `geometry.attributes._region` + `attribute float _region;` in shader.

**사용 방식**:
1. JS: `onClick` / `onPointerMove`에서 raycaster의 `e.face.a` (첫 vertex index)로 `_region` attribute 조회 → DK structureIndex 획득 → Zustand 상태 업데이트
2. Shader: `vRegionIdx = _region;` varying으로 fragment에 전달, `uHoveredRegion` / `uSelectedRegion` uniform과 비교해 매칭 vertex만 brightness 증가

구현 위치: `src/components/canvas/BrainCortex.tsx` 내부. 상세 [[render-architecture#cortex-picking-구현-완료-2026-04-17|Render Architecture]].

## 참고

- [[brain-shading-techniques|Brain Shading Techniques]]
- [[render-architecture|Render Architecture]]
