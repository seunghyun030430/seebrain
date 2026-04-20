---
type: concept
aka: [curvature coloring, sulcal shading, binary curv]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 0
tags: [shader, rendering, visualization]
---

# Brain Shading Techniques

피질 표면 3D 시각화에서 "진짜 뇌처럼" 보이게 하는 표준 트릭들. SeeBrain이 현재 쓰는 기법과, 더 고도화할 수 있는 옵션.

## 1. Curvature-Coded Shading (현재 사용)

**이랑(gyri)은 밝게, 고랑(sulci)은 어둡게**. FreeView, PySurfer, Niivue 등 모든 neuroimaging 툴의 기본. 어두운 고랑이 그림자처럼 작용해 표면 굴곡이 즉시 읽힘.

### 데이터 소스
- **sulc (sulcal depth)**: fsaverage의 `?h.sulc` 파일. vertex별 float. 양수=고랑, 음수=이랑 (구현마다 부호 다름)
- **curv (mean curvature)**: `?h.curv`. convex 음수, concave 양수 관례가 일반적

둘 중 `sulc`가 부드러워 셰이드에 더 적합. SeeBrain은 `sulc`를 정규화해 `COLOR_0.a`에 저장.

### 셰이더 구현

```glsl
// vertex
varying float vSulc;
vSulc = color.a;      // COLOR_0.a = [0,1] normalized sulc

// fragment — gyri 밝고, sulci 어둡게
float shade = mix(1.25, 0.5, vSulc);   // vSulc=0 → 1.25, vSulc=1 → 0.5
diffuseColor.rgb = tinted * shade;
```

구현: `src/components/canvas/BrainCortex.tsx:pialMaterial`. [[003-vertex-color-packing|D003]]도 참고.

### 왜 효과적
- MeshPhysicalMaterial의 일반 Phong/PBR 셰이딩만으로는 sulcus가 얕아 보임 — 빛이 고랑 바닥에도 들어가므로
- vertex attribute 기반 multiplicative shade는 추가 geometry/light 없이 anatomically plausible한 음영 복원

## 2. Binary Curv (단색 회색)

많은 툴이 기본 모드로 쓰는 것: curvature 부호만 보고 이랑 = 연회색, 고랑 = 진회색. 정보 손실이 더 크지만 일관된 회색 톤으로 영역 색(DK)과 섞어 쓰기 쉬움.

```glsl
float shade = vSulc > 0.5 ? 0.55 : 1.0;
```

SeeBrain은 smooth gradient를 선택했으나 전환 가능.

## 3. Region Color Blending (현재 사용)

`COLOR_0.rgb`에 DK 영역 색, `COLOR_0.a`에 sulc 저장. 셰이더에서:

```glsl
vec3 tinted = mix(diffuseColor.rgb, vRegionColor, uAtlasBlend);
diffuseColor.rgb = tinted * shade;   // region color × curv shade
```

- `uAtlasBlend=0` → 단일 tissue 톤 (전통적 FreeSurfer 회색 뇌)
- `uAtlasBlend=1` → DK 영역 색 완전 반영
- 우리 default = 0.85 (정상 모드), 0.6 (transparency 모드)

## 4. Subsurface Scattering (미구현, 고려 중)

실제 뇌 표면은 혈관이 비치는 연한 분홍 반투명. `MeshPhysicalMaterial`의 `transmission` + `thickness` 로 가볍게 흉내 가능. 성능 부담이 커서 SeeBrain은 현재 `clearcoat`만 적용 (미세한 광택).

## 5. Inflated View (미구현)

같은 vertex 순서로 `?h.inflated` 표면을 로드하면 "풍선처럼 부풀려진" 표면 버전이 나옴 — 고랑 속 영역도 시각적으로 펼쳐져 보임. Pial ↔ Inflated는 vertex 위치만 다르고 topology 동일해서 morph animation이 자연스럽게 가능 (같은 index buffer 재사용).

fsaverage6 `infl_*.gii.gz`를 GLB에 추가하고, `morphTargets`로 등록하면 슬라이더 하나로 토글 가능. 다음 단계 후보.

## 6. Translucent Volume Mode (SeeBrain 전용)

투명 모드에서 cortex opacity = 0.18, 내부 subcortical 구조가 선명히 보이게. opacity 외에도 depthWrite 조정 필요 (투명 + 내부 layer 가림 방지). 현재는 단순히 `opacity` props로 토글.

## 7. Opacity 함정 — "살짝 투명"은 피할 것

closed surface mesh (소뇌·시상 등 자기 자신이 볼록·오목이 섞인 polygon set)에서:

- `transparent: true` + `opacity < 1` → Three.js가 depth-sort 경로로 진입. 같은 mesh 내부 앞/뒷면을 완벽히 정렬 못 해 **뒷면이 앞면 뒤로 비치는** self-occlusion 버그 발생
- `transparent: true` + `opacity 0.9~0.98`이 가장 위험. "거의 불투명"처럼 보이지만 실제로는 투명 경로
- **권장**: 완전 불투명이 필요하면 `1.0`, 투명이 필요하면 `0.1~0.4`. 중간값은 의도적으로 피함
- 대안: `depthWrite: true`로 강제해 self-occlusion은 고치되 순서 의존성 조심

이슈 예: 2026-04-17 Subcortical 컴포넌트가 `opacity=0.92`로 렌더되어 소뇌 내부가 비치는 버그. 일반 모드에서는 opacity 1.0으로 돌리고 transparency 토글 때만 낮추도록 수정 ([[log#2026-04-17 fix — subcortical 메쉬 반투명 self-occlusion 버그 수정|log]]).

## 참고

- FreeView 렌더링 디자인: [FreeSurfer — FreeView](https://surfer.nmr.mgh.harvard.edu/fswiki/FreeviewGuide)
- Niivue 셰이더 예제: [niivue/niivue mesh shaders](https://github.com/niivue/niivue)
- 내부 관련: [[003-vertex-color-packing|D003 Vertex Color Packing]], [[render-architecture|Render Architecture]]
