import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import type { BrainRegion } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';
import { createRegionPatch } from '../../utils/brain-geometry';
import { SUBCORTICAL_REAL_MESH_IDS } from './Subcortical';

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

  const seed = useMemo(() => {
    let h = 0;
    for (let i = 0; i < region.id.length; i++) h = ((h << 5) - h + region.id.charCodeAt(i)) | 0;
    return h;
  }, [region.id]);

  const geometry = useMemo(() => createRegionPatch(region.position, region.size, seed), [region.position, region.size, seed]);

  // Exploded-view offset — push the procedural blob outward along its own
  // position vector so it separates from the rest of the brain at the same
  // scale as cortex/subcortex (matches the 4.0 factor used there).
  const displayPos = useMemo(() => {
    if (explodeFactor === 0) return region.position;
    const [x, y, z] = region.position;
    const len = Math.hypot(x, y, z);
    if (len < 1e-6) return region.position;
    const scale = 1 + (explodeFactor * 4.0) / len;
    return [x * scale, y * scale, z * scale] as [number, number, number];
  }, [region.position, explodeFactor]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshPhysicalMaterial;
    const t = state.clock.elapsedTime;

    // Emissive intensity: transmitter overlay > activation pulse > idle.
    let targetEmissive: number;
    if (usesTransmitter) {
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

  if (usesTransmitter) {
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
        <RegionLabel region={region} />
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
        <RegionLabel region={region} emphasized={isHovered || isSelected} />
      )}
    </group>
  );
}

function RegionLabel({
  region,
  emphasized = false,
}: {
  region: BrainRegion;
  emphasized?: boolean;
}) {
  return (
    <Html
      center
      distanceFactor={15}
      style={{ pointerEvents: 'none', userSelect: 'none' }}
      position={[0, 0, Math.max(...region.size) * 0.5 + 0.3]}
    >
      <div style={{
        background: emphasized ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.55)',
        color: '#fff',
        padding: emphasized ? '5px 12px' : '3px 8px',
        borderRadius: 8,
        fontSize: emphasized ? 12 : 10,
        fontFamily: 'system-ui, sans-serif',
        whiteSpace: 'nowrap',
        border: `${emphasized ? 1.5 : 1}px solid ${region.color}`,
        boxShadow: emphasized ? `0 0 12px ${region.color}44` : 'none',
        lineHeight: 1.2,
      }}>
        <span style={{ fontWeight: emphasized ? 700 : 600 }}>
          {region.nameEn}
        </span>
        <span style={{ opacity: 0.65, marginLeft: 5 }}>
          ({region.nameKo})
        </span>
      </div>
    </Html>
  );
}
