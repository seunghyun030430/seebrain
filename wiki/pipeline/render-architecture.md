---
type: pipeline
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.85
sources_count: 2
sources:
  - "[[asset-pipeline]]"
  - "[[brain-shading-techniques]]"
relations:
  uses:
    - "[[asset-pipeline]]"
    - "[[coordinate-systems]]"
tags: [react, r3f, three, render]
---

# Render Architecture

Three.js / React Three Fiber 레이어에서 `brain.glb`를 어떻게 소비해 화면에 뇌를 그리는지.

## 컴포넌트 트리 (macro view)

```
<BrainScene>                        src/components/canvas/BrainScene.tsx
  <Canvas camera={{up:[0,0,1]}}>
    조명 × 6
    <Suspense>
      <SceneContent>
        {isMeso ? <MesoView /> : <BrainModel />}
        <ContactShadows>
        <EffectComposer><Bloom/></EffectComposer>
        <OrbitControls>
      </SceneContent>
    </Suspense>
  </Canvas>
</BrainScene>

<BrainModel>                        (SceneContent 안)
  <BrainCortex opacity atlasBlend/>         ← fsaverage6 피질
  <Subcortical/>                            ← Brainstorm 피질하
  {BRAIN_REGIONS.map(r =>
    <BrainRegionMesh region={r}/> )}         ← 나머지 region blob
  <ConnectionLines/>                         ← additive flux tube + streak
</BrainModel>
```

## `BrainCortex`

**파일**: `src/components/canvas/BrainCortex.tsx`

**역할**: 양반구 pial + (옵션) white matter 렌더. fsaverage6 해부학.

**로드**: `useGLTF('/meshes/brain.glb')` → scene 하위 `Cortex_Pial` / `Cortex_White` 노드에서 mesh primitive들을 꺼냄.

**재질**: 커스텀 `MeshPhysicalMaterial` + `onBeforeCompile`로 셰이더 주입. 상세 [[brain-shading-techniques|Brain Shading Techniques]].
- `COLOR_0.rgb` = DK 영역색
- `COLOR_0.a` = 정규화된 sulcal depth
- `uAtlasBlend` uniform으로 tissue ↔ 영역색 lerp
- fragment에서 `diffuseColor *= shade(vSulc)` — gyri 밝게, sulci 어둡게

**props**:
- `opacity: number` — 투명도 (macro=0.95, transparency 모드=0.18)
- `atlasBlend: number` — 0=tissue only, 1=full atlas color
- `showWhiteMatter: boolean` — 내부 white matter surface on/off

## `Subcortical`

**파일**: `src/components/canvas/Subcortical.tsx`

**역할**: 시상·해마·편도체·미상핵·조가비핵·창백핵·측좌핵·뇌간·소뇌 실제 메쉬 렌더 + 개별 클릭 픽킹.

**로드**: 같은 GLB의 `Subcortical` 노드 traverse. primitive마다:
- `userData.extras.structureLabel` / `extras.regionId` 읽기
- `COLOR_0`의 첫 vertex에서 대표 색 추출
- `MeshPhysicalMaterial` per-primitive (개별 opacity / emissive animation)

**동작**:
- 클릭 → `extras.regionId`로 `BRAIN_REGIONS.find`, Zustand `selectRegion`
- 호버 → `setHoveredRegion(id)` → cursor pointer + emissive 반응
- `regionActivations.get(id)` 값이 크면 pulse (시뮬레이션 모드)

**suppression 상수**: `SUBCORTICAL_REAL_MESH_IDS: Set<string>` — 이 ID들은 `BrainRegionMesh`가 skip (중복 blob 방지).

## `BrainRegionMesh` (남은 역할)

**파일**: `src/components/canvas/BrainRegionMesh.tsx`

피질 영역 + 실제 메쉬가 없는 피질하 소규모 핵(superior colliculus 등)에 대해 여전히 `createRegionPatch`로 procedural blob 생성. 단, 다음 조건에서 숨김:

1. `lobe` not in `visibleLobes` (lobe 필터)
2. `id` in `SUBCORTICAL_REAL_MESH_IDS` (실제 메쉬가 있음)
3. 피질 영역 (lobe이 frontal/parietal/temporal/occipital/insular) & not hovered/selected/connected — DK 색이 이미 cortex에 페인팅돼 있어 blob은 중복

렌더되면 투명 orb + 호버 시 label, 선택 시 ring.

## 좌표계

모두 **MNI RAS direct, scene 단위 = mm/10**. 축 swap 없음. 렌더 관점에서 Y=anterior, Z=superior를 그대로 사용. 상세 → [[coordinate-systems|Coordinate Systems]], [[002-coordinate-convention|D002]].

## 렌더 효과

- **Lighting**: 6개 광원 (key/fill/rim directional + top point + ambient + hemisphere). 상대 위치는 "+Y=anterior, +Z=up" 가정
- **ContactShadows**: Z=-7 평면 (뇌 아래쪽)에 흐릿한 그림자
- **Bloom**: luminanceThreshold=0.8로 보수적 — hover/select emissive만 살짝 빛남. 파티클·글로우 오버킬 없음
- **AutoRotate**: 끔 (전문 툴 느낌)

## 상태 연결 (Zustand)

모두 `src/stores/brain-store.ts`:

- `selectedRegion` → cortex/subcortical/BrainRegionMesh 모두가 hover·select 상태로 구독
- `viewScale` — 'macro' / 'meso'. 'meso'면 BrainModel → MesoView 교체
- `visibleLobes` — lobe 필터
- `transparencyMode` — cortex opacity/atlasBlend 변화
- `regionActivations: Map` — 시뮬레이션. Subcortical 컴포넌트가 emissive 펄스

## Cortex picking (구현 완료 2026-04-17)

피질 vertex마다 `_region` (소문자, GLTFLoader 변환) attribute에 DK structureIndex(0~35)가 저장돼 있음.

**흐름**:
1. `BrainCortex`의 `onPointerMove` / `onClick`이 raycaster의 `e.face.a` → `_region` attribute 조회 → DK idx
2. **Hover**: `setHoveredDkRegion(idx)` → shader uniform `uHoveredRegion` 업데이트 → 해당 vertex들 살짝 밝아짐
3. **Click**: `resolveDkPick(dkName, id, color, worldPos)` 호출 → 기존 `BrainRegion` (DK↔real 매핑 있으면 real, 없으면 synthesized) 생성 → `selectRegion(region)` + `setSelectedDkRegion(idx)`
4. shader uniform `uSelectedRegion` → 강한 하이라이트
5. Zustand의 `selectedRegion` 변화는 **InfoPanel**이 구독해서 상세 패널 렌더

**DK ↔ real region 매핑** (`src/data/dk-to-region.ts`):
- precentral ↔ motor_L/R, postcentral ↔ somatosensory_L/R, pericalcarine ↔ v1_L/R 등
- 매핑 안 된 DK는 `dk-meta.ts`의 한국어·기능·lobe·Brodmann으로 synthesized `BrainRegion` 생성
- Hemisphere는 pick의 world x 부호로 결정

**DkHoverLabel** — 호버 전용 overlay. `selectedRegion`이 있으면 숨김 (InfoPanel이 대신 맡음).

**함정**:
- GLTFLoader는 custom attribute를 lowercase로 변환 → `_REGION` → `_region`. 셰이더도 소문자로
- `vertexColors: false`라 `color`/`_region` attribute를 `onBeforeCompile`에서 수동 선언
- Uniform 업데이트는 `shader.uniforms.X = mat.userData.X` 공유 참조 + `.value` 갱신 (shader 재컴파일 없음)

## 알려진 한계

- **MesoView는 별도 좌표계**: 피질 6층 시각화는 locally centered 씬으로 돌아가며, macro와 같은 MNI 축 가정 안 함
- **Position quantize 미적용**: [[004-compression-plan|D004]] 참고. 현재 Meshopt 단독으로 7.49MB. Quantize까지 적용하려면 `<primitive object={scene}/>` 재구조화 필요
