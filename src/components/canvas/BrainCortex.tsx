import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useBrainStore } from '../../stores/brain-store';
import { resolveDkPick, isDkSynthesizedId } from '../../data/dk-to-region';

type BrainGLTF = GLTF & {
  nodes: Record<string, THREE.Mesh>;
};

/**
 * Real anatomical cortical surface — FreeSurfer fsaverage6 template +
 * Desikan-Killiany per-vertex parcellation baked into `_REGION`.
 *
 * Data pipeline:
 *   GIfTI (pial + white + sulc) + DK annot + subcortical.json
 *   → scripts/gifti-to-glb.mjs
 *   → public/meshes/brain.glb  (Meshopt compressed, 7.5MB)
 *
 * Coordinate frame: MNI152 direct (X=right, Y=anterior, Z=superior), scaled /10.
 *
 * Each cortex primitive carries:
 *   POSITION, NORMAL                              — anatomy
 *   COLOR_0.rgb = DK region color, .a = sulc depth — paint + shading
 *   _REGION  (float 0..35)                        — DK structure index per vertex
 *
 * Picking: pointer events hit-test a triangle; we read `_REGION` at the
 * first vertex and push the structure index into the Zustand store.
 * The shader reads uHoveredRegion / uSelectedRegion uniforms and brightens
 * matching vertices without needing a second geometry.
 */
interface Props {
  showWhiteMatter?: boolean;
  opacity?: number;
  /** 0 = unified tissue color, 1 = full DK atlas region colors */
  atlasBlend?: number;
}

export function BrainCortex({
  showWhiteMatter = false,
  opacity = 0.92,
  atlasBlend = 0.85,
}: Props) {
  // 3rd arg `useMeshopt = true` registers MeshoptDecoder on the underlying
  // GLTFLoader so EXT_meshopt_compression can be decoded.
  const gltf = useGLTF('/meshes/brain.glb', false, true) as unknown as BrainGLTF;
  const pialRef = useRef<THREE.Group>(null);

  const setHoveredDkRegion = useBrainStore((s) => s.setHoveredDkRegion);
  const setSelectedDkRegion = useBrainStore((s) => s.setSelectedDkRegion);
  const hoveredDkRegion = useBrainStore((s) => s.hoveredDkRegion);
  const selectedDkRegion = useBrainStore((s) => s.selectedDkRegion);
  const dkAtlas = useBrainStore((s) => s.dkAtlas);
  const selectRegion = useBrainStore((s) => s.selectRegion);
  const selectedRegion = useBrainStore((s) => s.selectedRegion);

  // Pial material — tissue tones + DK region color painted per-vertex,
  // modulated by sulcal depth so gyri read brighter than sulci. Region
  // highlight driven by two integer-valued uniforms compared against the
  // per-vertex `_REGION` attribute.
  const pialMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#b59888'),
      emissive: new THREE.Color('#1a0c08'),
      emissiveIntensity: 0.12,
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.7,
      transparent: opacity < 0.99,
      opacity,
      side: THREE.FrontSide,
    });

    mat.userData.uAtlasBlend = { value: atlasBlend };
    mat.userData.uHoveredRegion = { value: -1 };
    mat.userData.uSelectedRegion = { value: -1 };

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAtlasBlend = mat.userData.uAtlasBlend;
      shader.uniforms.uHoveredRegion = mat.userData.uHoveredRegion;
      shader.uniforms.uSelectedRegion = mat.userData.uSelectedRegion;

      // COLOR_0.rgb carries the DK atlas color, COLOR_0.a carries
      // normalized sulcal depth. _REGION is a custom per-vertex float
      // (structureIndex 0..35) used for picking-highlight.
      // We declare `color` and `_REGION` ourselves (vertexColors:false on
      // the material means Three.js won't auto-declare `color`).
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           attribute vec4 color;
           attribute float _region;
           varying vec3 vRegionColor;
           varying float vSulc;
           varying float vRegionIdx;`
        )
        .replace(
          '#include <color_vertex>',
          `vRegionColor = color.rgb;
           vSulc = color.a;
           vRegionIdx = _region;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uAtlasBlend;
           uniform float uHoveredRegion;
           uniform float uSelectedRegion;
           varying vec3 vRegionColor;
           varying float vSulc;
           varying float vRegionIdx;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           // Blend base tissue color with the DK region color
           vec3 tinted = mix(diffuseColor.rgb, vRegionColor, uAtlasBlend);
           // Curvature-coded shading: gyri bright, sulci dark (classic FS look)
           float shade = mix(1.25, 0.5, vSulc);
           diffuseColor.rgb = tinted * shade;

           // Region-picking highlights — compare against integer-valued
           // uniforms; -1 means "no match". Uses tolerance 0.5 so float
           // comparison is safe against rounding.
           float hoverMatch = step(0.0, uHoveredRegion) *
             (1.0 - step(0.5, abs(vRegionIdx - uHoveredRegion)));
           float selMatch = step(0.0, uSelectedRegion) *
             (1.0 - step(0.5, abs(vRegionIdx - uSelectedRegion)));

           // Hovered region: noticeable brightness lift + subtle warm wash
           diffuseColor.rgb = mix(
             diffuseColor.rgb,
             diffuseColor.rgb * 1.9 + vec3(0.18, 0.15, 0.10),
             hoverMatch * 0.65
           );
           // Selected region: strong highlight — emissive-like glow + desaturated top
           diffuseColor.rgb = mix(
             diffuseColor.rgb,
             diffuseColor.rgb * 2.4 + vec3(0.35, 0.32, 0.28),
             selMatch
           );`
        );
    };

    return mat;
  }, [opacity, atlasBlend]);

  // Keep the shader uniforms in sync with the Zustand selection state.
  // Writing through userData (not React state) avoids re-compiling the shader
  // every pointer move — only the uniform value changes.
  useEffect(() => {
    pialMaterial.userData.uHoveredRegion.value =
      hoveredDkRegion ?? -1;
  }, [hoveredDkRegion, pialMaterial]);

  useEffect(() => {
    pialMaterial.userData.uSelectedRegion.value =
      selectedDkRegion ?? -1;
  }, [selectedDkRegion, pialMaterial]);

  // When the InfoPanel close button (or other UI) clears `selectedRegion`,
  // drop the cortex highlight too so the surface returns to neutral.
  useEffect(() => {
    if (!selectedRegion && selectedDkRegion != null) {
      setSelectedDkRegion(null);
    }
  }, [selectedRegion, selectedDkRegion, setSelectedDkRegion]);

  const whiteMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e8e0d0'),
      emissive: new THREE.Color('#1a1812'),
      emissiveIntensity: 0.15,
      roughness: 0.75,
      metalness: 0.0,
      transparent: false,
      opacity: 1.0,
      side: THREE.FrontSide,
      // Push the white-matter boundary slightly back in the depth buffer so
      // it never wins the depth test against the pial surface in places
      // where the two surfaces lie within a fraction of a mm (medial wall,
      // corpus callosum strip). Without this the two meshes flicker pixel
      // by pixel — the "자글거림" the user saw.
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
  }, []);

  // Collect ONLY the cortex primitives from the loaded scene. Previously the
  // traversal used `else pial.push(...)` as the fallback, which swept the
  // Subcortical node's 17 meshes into the pial list too — those ended up
  // being rendered both here and in <Subcortical>, producing identical
  // overlapping geometry that z-fought as soon as the camera moved.
  const { pialGeoms, whiteGeoms } = useMemo(() => {
    const pial: THREE.BufferGeometry[] = [];
    const white: THREE.BufferGeometry[] = [];
    gltf.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const parentName = obj.parent?.name ?? '';
      if (parentName === 'Cortex_Pial') pial.push(obj.geometry);
      else if (parentName === 'Cortex_White') white.push(obj.geometry);
      // Anything else (Subcortical, future nodes) is ignored here.
    });
    return { pialGeoms: pial, whiteGeoms: white };
  }, [gltf]);

  // Very subtle breathing animation — signals "live" without being distracting
  useFrame((state) => {
    if (!pialRef.current) return;
    const t = state.clock.elapsedTime;
    const s = 1 + Math.sin(t * 0.4) * 0.0015;
    pialRef.current.scale.setScalar(s);
  });

  /**
   * Read the DK structure index at the first vertex of the intersected face.
   * fsaverage triangles are small enough (<2mm edges) that using vertex-a is
   * indistinguishable from the exact hit point — no barycentric interpolation
   * needed for picking.  Accepts pointer OR click events uniformly.
   */
  const dkFromEvent = (
    e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>
  ): number | null => {
    if (!e.face) return null;
    const geom = (e.object as THREE.Mesh).geometry;
    // GLTFLoader lowercases custom glTF attributes; `_REGION` arrives as `_region`
    const attr = geom.getAttribute('_region') as THREE.BufferAttribute | undefined;
    if (!attr) return null;
    const idx = Math.round(attr.getX(e.face.a));
    // 0 = "unknown" (medial wall) — treat as no-pick
    if (idx <= 0) return null;
    return idx;
  };

  const handleClick = (
    e: ThreeEvent<MouseEvent>,
    dkIdx: number,
  ): void => {
    // Look up DK metadata to hand to the InfoPanel path
    const entry = dkAtlas?.find((r) => r.id === dkIdx);
    if (!entry) {
      // Atlas not loaded yet; fall back to shader-only highlight
      setSelectedDkRegion(dkIdx);
      return;
    }
    const worldPos: [number, number, number] = [e.point.x, e.point.y, e.point.z];
    const region = resolveDkPick(entry.name, entry.id, entry.color, worldPos);

    // Toggle: clicking the already-selected DK region deselects everything
    if (
      selectedDkRegion === dkIdx &&
      selectedRegion &&
      (selectedRegion.id === region.id || isDkSynthesizedId(selectedRegion.id))
    ) {
      setSelectedDkRegion(null);
      selectRegion(null);
      return;
    }
    setSelectedDkRegion(dkIdx);
    selectRegion(region);
  };

  return (
    <group>
      <group ref={pialRef}>
        {pialGeoms.map((geom, i) => (
          <mesh
            key={`pial-${i}`}
            geometry={geom}
            material={pialMaterial}
            renderOrder={2}
            onPointerMove={(e) => {
              e.stopPropagation();
              setHoveredDkRegion(dkFromEvent(e));
            }}
            onPointerOut={() => {
              setHoveredDkRegion(null);
              document.body.style.cursor = 'auto';
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onClick={(e) => {
              e.stopPropagation();
              const idx = dkFromEvent(e);
              if (idx == null) return;
              handleClick(e, idx);
            }}
          />
        ))}
      </group>

      {showWhiteMatter &&
        whiteGeoms.map((geom, i) => (
          <mesh
            key={`white-${i}`}
            geometry={geom}
            material={whiteMaterial}
            renderOrder={1}
          />
        ))}
    </group>
  );
}

useGLTF.preload('/meshes/brain.glb', false, true);
