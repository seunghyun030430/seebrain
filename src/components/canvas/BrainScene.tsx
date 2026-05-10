import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { BRAIN_REGIONS } from '../../data/brain-regions';
import { BrainRegionMesh } from './BrainRegionMesh';
import { BrainCortex } from './BrainCortex';
import { Subcortical } from './Subcortical';
import { ConnectionLines } from './ConnectionLines';
import { MesoView } from './MesoView';
import { ProjectionPaths } from './ProjectionPaths';
import { TractBundles } from './TractBundles';
import { useBrainStore } from '../../stores/brain-store';

/**
 * Coordinate frame across the whole app:
 *   X = right (lateral)
 *   Y = anterior  (+Y points toward the viewer's front of face)
 *   Z = superior  (+Z is up)
 * Units are scaled MNI152 millimeters (÷10).  The cortical GLB, the region
 * positions, and the camera all share this frame — no axis swaps.
 */

function BrainModel() {
  const cortexMode = useBrainStore((s) => s.cortexMode);
  const showWhiteMatter = useBrainStore((s) => s.showWhiteMatter);
  const showRegionMarkers = useBrainStore((s) => s.showRegionMarkers);

  return (
    <group>
      {cortexMode !== 'hidden' && (
        <BrainCortex
          // solid: fully opaque. xray: translucent cortex lets inner
          // structures show through.  hidden: handled above — unmounted so
          // raycaster lets the user click through to subcortical meshes.
          opacity={cortexMode === 'xray' ? 0.18 : 1.0}
          atlasBlend={cortexMode === 'xray' ? 0.6 : 0.85}
          showWhiteMatter={showWhiteMatter}
        />
      )}
      <Subcortical />

      {showRegionMarkers &&
        BRAIN_REGIONS.map((region) => (
          <BrainRegionMesh key={region.id} region={region} />
        ))}

      <ConnectionLines />
      <ProjectionPaths />
      <TractBundles />
    </group>
  );
}

function SceneContent() {
  const { viewScale, mesoRegion } = useBrainStore();

  const isMeso = viewScale === 'meso' && mesoRegion !== null;

  return (
    <>
      {/* Key light — from upper-anterior right */}
      <directionalLight position={[6, 10, 12]} intensity={1.4} color="#e8ecff" />
      {/* Fill — from left-below */}
      <directionalLight position={[-8, -4, 4]} intensity={0.55} color="#ffd4c4" />
      {/* Rim — from behind */}
      <directionalLight position={[0, -14, 2]} intensity={0.35} color="#a0b8ff" />
      {/* Top accent */}
      <pointLight position={[0, 0, 18]} intensity={0.6} color="#c8d4ff" />
      <ambientLight intensity={0.45} color="#2a3048" />
      <hemisphereLight color="#5478b4" groundColor="#301818" intensity={0.4} />

      {isMeso ? <MesoView region={mesoRegion} /> : <BrainModel />}

      {/* Floor reflection — remember Z is up, so floor sits at -Z */}
      <ContactShadows
        position={[0, 0, -7]}
        rotation={[0, 0, 0]}
        opacity={0.18}
        scale={32}
        blur={3.5}
        far={14}
        color="#0e0e24"
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.8}
          luminanceSmoothing={0.9}
          intensity={0.25}
          mipmapBlur
        />
      </EffectComposer>

      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={isMeso ? 5 : 10}
        maxDistance={isMeso ? 22 : 48}
        autoRotate={false}
        dampingFactor={0.05}
        enableDamping
        target={[0, 0, 0]}
      />
    </>
  );
}

export function BrainScene() {
  const { selectRegion, viewScale } = useBrainStore();

  return (
    <Canvas
      camera={{
        // Anterolateral 3/4 view — the classic neuroanatomical atlas angle
        position: [-18, 14, 8],
        up: [0, 0, 1],
        fov: 32,
        near: 0.1,
        far: 200,
      }}
      // Cap DPR at 2 — retina iPhones report 3, which triples the fragment
      // shader workload on an already-busy PBR+custom-shader pass. Floor at
      // 1 for low-end devices. Three.js docs: `dpr={[1, 2]}` picks the
      // device's actual ratio clamped to this range.
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      style={{
        background: 'linear-gradient(180deg, #050510 0%, #08081a 45%, #0a0a20 100%)',
        position: 'absolute',
        inset: 0,
        touchAction: 'none',  // let OrbitControls own all pointer/touch events
      }}
      onPointerMissed={() => {
        if (viewScale === 'macro') selectRegion(null);
      }}
    >
      <color attach="background" args={['#06061a']} />
      <Suspense fallback={null}>
        <SceneContent />
      </Suspense>
    </Canvas>
  );
}
