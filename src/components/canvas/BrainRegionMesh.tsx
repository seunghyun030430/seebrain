import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BrainRegion } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';
import { createRegionPatch } from '../../utils/brain-geometry';
import { visualExplodedPosition } from '../../utils/explode';
import { FacingLabel } from './FacingLabel';
import { SUBCORTICAL_REAL_MESH_IDS } from './Subcortical';
import { regionsForBundle } from '../../data/tract-bundles';

interface Props {
  region: BrainRegion;
}

export function BrainRegionMesh({ region }: Props) {
  const meshRef = useRef<THREE.Mesh>(null);

  const {
    selectedRegion, selectRegion, setHoveredRegion,
    hoveredRegion, visibleLobes, transparencyMode,
    regionActivations, showLabels, enterMesoView,
    highlightedTransmitter,
    highlightedBundleId,
    explodeFactor,
  } = useBrainStore();

  const isSelected = selectedRegion?.id === region.id;
  const isHovered = hoveredRegion === region.id;
  const isVisible = visibleLobes.has(region.lobe);
  const activation = regionActivations.get(region.id) ?? region.defaultActivity;
  // Is this region connected to selected?
  const isConnected = selectedRegion?.connections.some(c => c.targetId === region.id) ?? false;
  // Does this region use the currently-highlighted transmitter?
  const usesTransmitter = !!(
    highlightedTransmitter &&
    region.neurotransmitters.includes(highlightedTransmitter)
  );
  const anyTransmitterHighlighted = highlightedTransmitter !== null;
  // 사용자가 패널에서 번들을 포커스하면, 그 번들이 anatomically 잇는 region
  // 들이 글로우한다. transmitter 강조와 비슷한 동선 — 단지 트리거가
  // 다를 뿐.  highlightedBundleId 가 null 이면 effects 모두 0.
  const inFocusedBundle = useMemo(
    () => (highlightedBundleId ? regionsForBundle(highlightedBundleId).has(region.id) : false),
    [highlightedBundleId, region.id],
  );

  const seed = useMemo(() => {
    let h = 0;
    for (let i = 0; i < region.id.length; i++) h = ((h << 5) - h + region.id.charCodeAt(i)) | 0;
    return h;
  }, [region.id]);

  const geometry = useMemo(() => createRegionPatch(region.position, region.size, seed), [region.position, region.size, seed]);

  // 분해도 변위 — 피질 region은 반구 rigid ±X 슬라이드를, 피질하/뇌간/소뇌는
  // radial push를 따른다 (utils/explode.ts). ConnectionLines/ProjectionPaths도
  // 동일 공식이라 marker·연결선·projection이 모두 같은 앵커로 벌어진다.
  const displayPos = useMemo(
    () => visualExplodedPosition(region.position, region.lobe, explodeFactor),
    [region.position, region.lobe, explodeFactor],
  );

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshPhysicalMaterial;
    const t = state.clock.elapsedTime;

    // Emissive intensity: bundle focus > transmitter overlay > activation > idle.
    let targetEmissive: number;
    if (inFocusedBundle) {
      // 번들 포커스 펄스 — transmitter 보다 약간 느리고 따뜻하게.
      targetEmissive = 0.65 + Math.sin(t * 1.8) * 0.18;
    } else if (usesTransmitter) {
      // Gentle breathing pulse — slower than activation pulse so the eye
      // can distinguish "this region uses transmitter X" from "active now".
      targetEmissive = 0.55 + Math.sin(t * 2.2) * 0.15;
    } else if (activation > 0.5) {
      targetEmissive = activation * (0.8 + Math.sin(t * 4) * 0.2);
    } else {
      targetEmissive = activation * 0.4 + 0.1;
    }
    mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.1;

    // Scale on hover/select
    const targetScale = isHovered ? 1.06 : isSelected ? 1.04 : 1;
    const s = meshRef.current.scale.x + (targetScale - meshRef.current.scale.x) * 0.15;
    meshRef.current.scale.setScalar(s);
  });

  if (!isVisible) return null;
  // Regions with a real anatomical mesh (thalamus, hippocampus, cerebellum
  // etc.) are rendered by <Subcortical/> — suppress the blob marker.
  if (SUBCORTICAL_REAL_MESH_IDS.has(region.id)) return null;

  const baseColor = new THREE.Color(region.color);
  const emissiveColor = new THREE.Color(region.color);

  // Cortical regions are now painted directly onto the cortex mesh via the
  // Desikan-Killiany vertex coloring, so the floating marker blob is hidden
  // by default and only appears on hover/select. Subcortical/brainstem/
  // cerebellum structures aren't in the fsaverage cortex mesh, so they need
  // to stay visible to represent internal anatomy.
  const isDeepStructure =
    region.lobe === 'subcortical' ||
    region.lobe === 'brainstem' ||
    region.lobe === 'cerebellum';

  let opacity: number;
  let shouldRender = true;

  if (inFocusedBundle) {
    // Bundle 포커스: 해당 번들이 잇는 region 들을 transmitter 와 비슷한 톤으로
    // 글로우.  cortical blob 는 평소엔 숨지만 여기선 켜진다.
    opacity = isDeepStructure ? 0.92 : 0.45;
  } else if (usesTransmitter) {
    // Transmitter overlay takes priority over idle visibility rules so
    // cortical regions (normally hidden) pop when they use the highlighted
    // transmitter.  Subcortical regions get an even stronger boost. Cortical
    // blobs stay quieter so the projection tubes + particles (Tier C) can
    // be read without a cloud of marker spheres covering the paths.
    opacity = isDeepStructure ? 0.92 : 0.3;
  } else if (transparencyMode) {
    if (isSelected) opacity = 0.95;
    else if (isConnected) opacity = 0.55;
    else if (isDeepStructure) opacity = 0.7;
    else opacity = 0.08;
  } else if (isSelected) {
    opacity = 0.9;
  } else if (isHovered) {
    opacity = 0.7;
  } else if (isConnected) {
    opacity = 0.5;
  } else if (isDeepStructure) {
    opacity = 0.7;
  } else {
    // Cortical region: already drawn on the cortex surface. Don't render
    // the floating blob when idle — keeps the view clean and scientific.
    shouldRender = false;
    opacity = 0;
  }

  // Dim regions that don't use the highlighted transmitter (deep structures
  // only — cortical idle already returns null).
  if (anyTransmitterHighlighted && !usesTransmitter && isDeepStructure &&
      !isSelected && !isHovered && !isConnected) {
    opacity = 0.18;
  }

  // showLabels가 켜져 있으면 idle cortical 마커가 숨겨진 상태에서도 라벨은
  // 표시되어야 한다 (라벨 전용 group). 그 외에는 종래대로 shouldRender가
  // false면 아예 렌더하지 않는다.
  if (!shouldRender) {
    if (!showLabels) return null;
    return (
      <group position={displayPos}>
        <FacingLabel
          anchor={[0, 0, Math.max(...region.size) * 0.5 + 0.3]}
          color={region.color}
          nameEn={region.nameEn}
          nameKo={region.nameKo}
          abbreviation={region.abbreviation}
        />
      </group>
    );
  }

  return (
    <group position={displayPos}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        onClick={(e) => {
          e.stopPropagation();
          selectRegion(isSelected ? null : region);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          enterMesoView(region);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredRegion(region.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredRegion(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshPhysicalMaterial
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={activation * 0.4 + 0.15}
          transparent
          opacity={opacity}
          roughness={0.35}
          metalness={0.05}
          clearcoat={0.3}
          clearcoatRoughness={0.4}
          side={THREE.FrontSide}
          depthWrite={opacity > 0.5}
        />
      </mesh>

      {/* Selection ring — lies in the XY plane, visible from above (Z = up) */}
      {isSelected && (
        <mesh>
          <ringGeometry args={[
            Math.max(...region.size) * 0.55,
            Math.max(...region.size) * 0.6,
            32
          ]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 라벨: 토글이 켜져 있거나 hover/select 상태면 표시. */}
      {(showLabels || isHovered || isSelected) && (
        <FacingLabel
          anchor={[0, 0, Math.max(...region.size) * 0.5 + 0.3]}
          color={region.color}
          nameEn={region.nameEn}
          nameKo={region.nameKo}
          abbreviation={region.abbreviation}
          emphasized={isHovered || isSelected}
        />
      )}
    </group>
  );
}
