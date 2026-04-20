import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BRAIN_REGIONS, type Lobe } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';
import { getReceptorTexture, type ReceptorVoxelTexture } from '../../utils/pet-voxels';
import { getChannelTexture, colormapToShaderId } from '../../utils/overlays';

type BrainGLTF = GLTF & { scene: THREE.Group };

/**
 * Region IDs whose anatomy is now drawn by a real mesh — the procedural
 * BrainRegionMesh blobs for these should be suppressed.
 */
/**
 * The Brainstorm `Brainstem` mesh is a single volume covering midbrain,
 * pons, medulla, and all their sub-nuclei.  Suppress every brainstem-lobe
 * region blob so we don't overlay a disco-ball of tiny spheres on top of
 * the real mesh.  (Spinal cord regions are also suppressed — they lie
 * below the brain and are not part of the 3D atlas.)
 */
const BRAINSTEM_REGION_IDS = [
  'pons', 'medulla',
  'sup_colliculus', 'inf_colliculus', 'red_nucleus', 'pag',
  'tectum', 'tegmentum', 'cerebral_peduncle',
  'locus_coeruleus', 'raphe', 'vta',
];

export const SUBCORTICAL_REAL_MESH_IDS = new Set<string>([
  'thalamus_L', 'thalamus_R',
  'hippocampus_L', 'hippocampus_R',
  'amygdala_L', 'amygdala_R',
  'caudate_L', 'caudate_R',
  'putamen_L', 'putamen_R',
  'globus_pallidus_L', 'globus_pallidus_R',
  'nucleus_accumbens_L', 'nucleus_accumbens_R',
  // The cerebellum tessellation is the full cerebellar surface, including
  // the vermis (the central worm-shaped ridge) and deep nuclei. Suppress
  // the procedural blobs for every cerebellar region so we don't poke a
  // sphere through the real mesh.
  'cerebellum_cortex_L', 'cerebellum_cortex_R',
  'cerebellum_nuclei_L', 'cerebellum_nuclei_R',
  'vermis',
  ...BRAINSTEM_REGION_IDS,
]);

interface SubcorticalPiece {
  geometry: THREE.BufferGeometry;
  label: string;          // Brainstorm structure name (e.g. "Thalamus L")
  regionId: string | null;
  color: THREE.Color;
  /** Bounding-box centre in SeeBrain's scaled MNI (mm/10) frame. Used for
   *  exploded-view translation — each piece is pushed outward along this
   *  vector (normalized) × explodeFactor. */
  center: THREE.Vector3;
}

/**
 * Renders the real subcortical meshes (thalamus, hippocampus, amygdala,
 * caudate, putamen, pallidum, accumbens, brainstem, cerebellum) extracted
 * from Brainstorm's ICBM152_2023b ASEG tessellation.
 *
 * These are registered in the scene at full MNI resolution and serve two
 * purposes:
 *   1. Anatomical accuracy — no more sphere blobs for internal structures.
 *   2. Hit-testing — each primitive carries a regionId in its extras, so
 *      clicking dispatches the correct Zustand selection.
 */
export function Subcortical() {
  const gltf = useGLTF('/meshes/brain.glb', false, true) as unknown as BrainGLTF;

  const {
    selectedRegion,
    hoveredRegion,
    selectRegion,
    setHoveredRegion,
    visibleLobes,
    transparencyMode,
    regionActivations,
    highlightedTransmitter,
    activeReceptor,
    receptorData,
    receptorMode,
    petVoxels,
    activeOverlay,
    loadedOverlays,
    overlayManifest,
    overlayThreshold,
    explodeFactor,
  } = useBrainStore();

  // regionId → Hansen subcortex row index. Rebuilt when receptorData arrives.
  const subcortexRowByRegionId = useMemo(() => {
    const m = new Map<string, number>();
    if (!receptorData) return m;
    receptorData.subcortex.regionIds.forEach((id, i) => {
      if (id) m.set(id, i);
    });
    return m;
  }, [receptorData]);

  const pieces = useMemo<SubcorticalPiece[]>(() => {
    const out: SubcorticalPiece[] = [];
    const subcorticalNode = gltf.scene.getObjectByName('Subcortical');
    if (!subcorticalNode) return out;

    subcorticalNode.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      // GLTFLoader places primitive `extras` on either the mesh or the
      // geometry's userData depending on version — check both.
      const meshExtras = (obj.userData ?? {}) as Record<string, unknown>;
      const geomExtras =
        (obj.geometry as { userData?: Record<string, unknown> }).userData ?? {};
      const label =
        (meshExtras.structureLabel as string | undefined) ??
        (geomExtras.structureLabel as string | undefined) ??
        obj.name ??
        'Unknown';
      const regionId =
        ((meshExtras.regionId as string | null | undefined) ??
          (geomExtras.regionId as string | null | undefined)) ||
        null;

      // Primary vertex color carries region color — read first vertex as a
      // representative (every vertex in a subcortical primitive shares the
      // same RGB).
      const colorAttr = obj.geometry.getAttribute('color');
      let color = new THREE.Color('#cccccc');
      if (colorAttr && colorAttr.itemSize >= 3) {
        color = new THREE.Color(
          colorAttr.getX(0),
          colorAttr.getY(0),
          colorAttr.getZ(0)
        );
      }

      // Clone + recompute vertex normals. Meshopt's FILTER/QUANTIZE path
      // trades a tiny normal accuracy loss for smaller files, which on the
      // convoluted cerebellum + brainstem surfaces shows up as noisy black
      // speckles under PBR lighting. Recomputing from positions locally
      // restores the smooth look at a small one-time CPU cost.
      const geometry = obj.geometry.clone();
      geometry.computeVertexNormals();

      // Compute centre in local coordinates for exploded-view translation.
      geometry.computeBoundingBox();
      const center = new THREE.Vector3();
      if (geometry.boundingBox) geometry.boundingBox.getCenter(center);

      out.push({
        geometry,
        label,
        regionId,
        color,
        center,
      });
    });

    return out;
  }, [gltf]);

  // Compute per-piece heatmap colour when a receptor is active. Uses the
  // per-receptor min/max range from pet_receptors.json so each receptor
  // normalises independently (raw PET units vary wildly across tracers).
  const heatmapColorByIndex = useMemo(() => {
    // Voxel mode owns coloring per-fragment in the shader; producing a
    // per-piece parcel colour here would conflict (the shader would mix
    // viridis on top of viridis = no visible change).
    if (receptorMode === 'voxel') return null;
    if (!activeReceptor || !receptorData) return null;
    const values = receptorData.subcortex.values[activeReceptor];
    const range = receptorData.subcortex.ranges[activeReceptor];
    if (!values || !range) return null;
    const span = Math.max(range.max - range.min, 1e-5);

    const colors = new Map<number, THREE.Color>();
    pieces.forEach((p, i) => {
      if (!p.regionId) return;
      const row = subcortexRowByRegionId.get(p.regionId);
      if (row == null) return;
      const t = Math.min(1, Math.max(0, (values[row] - range.min) / span));
      colors.set(i, viridisColor(t));
    });
    return colors;
  }, [receptorMode, activeReceptor, receptorData, pieces, subcortexRowByRegionId]);

  // Phase 3 (voxel): per-receptor 3D texture for continuous in-mesh sampling.
  // Legacy path — only allocated when the multi-overlay path is INACTIVE
  // and the user is on the legacy receptorMode === 'voxel'.
  const voxelTexEntry = useMemo(() => {
    if (activeOverlay) return null;
    if (receptorMode !== 'voxel') return null;
    if (!activeReceptor || !petVoxels) return null;
    return getReceptorTexture(petVoxels, activeReceptor);
  }, [activeOverlay, receptorMode, activeReceptor, petVoxels]);

  // Multi-overlay path — wins when activeOverlay is set. Same shape as the
  // legacy entry so SubcorticalMesh consumes either uniformly.
  const overlayTexEntry = useMemo(() => {
    if (!activeOverlay) return null;
    const dataset = loadedOverlays.get(activeOverlay.overlayId);
    if (!dataset) return null;
    const ent = getChannelTexture(dataset, activeOverlay.channelId);
    if (!ent) return null;
    return ent;
  }, [activeOverlay, loadedOverlays]);

  // Per-overlay metadata used to pick colormap + cerebellum coverage.
  const overlayInfo = useMemo(() => {
    if (!activeOverlay) return null;
    const entry = overlayManifest?.overlays.find(
      (o) => o.id === activeOverlay.overlayId,
    );
    if (!entry) return null;
    return {
      colormapId: colormapToShaderId(entry.colormap),
      cerebellumCovered: entry.coverage.cerebellum,
    };
  }, [activeOverlay, overlayManifest]);

  // Free textures when source changes (effect cleanup).
  useEffect(() => {
    return () => {
      if (voxelTexEntry) voxelTexEntry.texture.dispose();
    };
  }, [voxelTexEntry]);
  useEffect(() => {
    return () => {
      if (overlayTexEntry) overlayTexEntry.texture.dispose();
    };
  }, [overlayTexEntry]);

  return (
    <group>
      {pieces.map((p, i) => {
        const region = p.regionId
          ? BRAIN_REGIONS.find((r) => r.id === p.regionId)
          : undefined;
        // Tier A and Tier B are mutually exclusive — receptor heatmap wins
        // because it carries real measured data. Tier A breathing pulse is
        // suppressed while a receptor is active.
        const usesTransmitter = !!(
          !activeReceptor &&
          highlightedTransmitter &&
          region?.neurotransmitters.includes(highlightedTransmitter)
        );
        const heatColor = heatmapColorByIndex?.get(i) ?? null;
        // Cerebellum gray-out logic — depends on whether the *active*
        // overlay covers cerebellum (SV2A does, Hansen receptor PET does
        // not). When the new overlay system is active, use its coverage
        // flag; otherwise fall back to the legacy "regionId not in
        // Hansen subcortex map" check.
        const isCerebellum = (p.regionId ?? '').startsWith('cerebellum');
        const noPetData = activeOverlay
          ? (isCerebellum && overlayInfo?.cerebellumCovered === false)
          : (activeReceptor !== null && p.regionId !== null &&
             !subcortexRowByRegionId.has(p.regionId));

        // Multi-overlay tex wins; legacy voxel mode is the fallback.
        const tex = overlayTexEntry ??
          (receptorMode === 'voxel' ? voxelTexEntry : null);

        // Exploded-view translation — push each piece outward along its
        // own centre vector (normalized). Scale 4.0 matches the cortex
        // hemisphere split so the whole brain opens up uniformly.
        const dir = p.center.clone();
        if (dir.lengthSq() > 1e-6) dir.normalize();
        const explodeOffset: [number, number, number] = [
          dir.x * explodeFactor * 4.0,
          dir.y * explodeFactor * 4.0,
          dir.z * explodeFactor * 4.0,
        ];

        return (
          <SubcorticalMesh
            key={i}
            piece={p}
            isSelected={p.regionId !== null && selectedRegion?.id === p.regionId}
            isHovered={p.regionId !== null && hoveredRegion === p.regionId}
            usesTransmitter={usesTransmitter}
            anyTransmitterHighlighted={
              !activeReceptor && highlightedTransmitter !== null
            }
            heatmapColor={heatColor}
            voxelTex={tex}
            colormapId={overlayInfo?.colormapId ?? 0}
            threshold={overlayThreshold}
            explodeOffset={explodeOffset}
            noPetData={noPetData}
            visibleLobes={visibleLobes}
            transparencyMode={transparencyMode}
            regionActivations={regionActivations}
            onSelect={() => {
              if (!p.regionId) return;
              const r = BRAIN_REGIONS.find((x) => x.id === p.regionId);
              if (r) selectRegion(r);
            }}
            onHover={(state) => {
              if (!p.regionId) return;
              setHoveredRegion(state ? p.regionId : null);
            }}
          />
        );
      })}
    </group>
  );
}

/** Viridis colormap, TS mirror of the shader approximation in BrainCortex. */
function viridisColor(t: number): THREE.Color {
  const c0 = [0.267, 0.005, 0.329];
  const c1 = [0.129, 0.567, 0.551];
  const c2 = [0.993, 0.906, 0.144];
  const mix = (a: number[], b: number[], u: number) =>
    a.map((x, i) => x * (1 - u) + b[i] * u);
  const rgb = t < 0.5 ? mix(c0, c1, t * 2) : mix(c1, c2, (t - 0.5) * 2);
  return new THREE.Color(rgb[0], rgb[1], rgb[2]);
}

interface MeshProps {
  piece: SubcorticalPiece;
  isSelected: boolean;
  isHovered: boolean;
  /** This region is known to use the currently-highlighted transmitter. */
  usesTransmitter: boolean;
  /** Some transmitter overlay is active (used to dim non-matching regions). */
  anyTransmitterHighlighted: boolean;
  /** Viridis colour for this structure if a PET receptor is active. null
   *  means fall back to the anatomical `piece.color`. Used in parcel mode. */
  heatmapColor: THREE.Color | null;
  /** Voxel-mode 3D texture entry (shared across pieces). null means voxel
   *  mode inactive — use heatmapColor / piece.color instead. The shape is
   *  intentionally compatible with both the legacy ReceptorVoxelTexture
   *  and the new overlays.ChannelTexture. */
  voxelTex:
    | ReceptorVoxelTexture
    | { texture: THREE.Data3DTexture; scale: number; offset: number;
        rangeMin?: number; rangeMax?: number; zscoreMin?: number; zscoreMax?: number }
    | null;
  /** Numeric colormap id for the shader (0=viridis 1=inferno …). Driven by
   *  the active overlay's modality. */
  colormapId: number;
  /** Density threshold 0..1 (normalized across the active overlay's range).
   *  Above threshold: opaque, below: translucent. 0 = no thresholding. */
  threshold: number;
  /** Exploded-view translation in scaled MNI units. [0,0,0] = in-place. */
  explodeOffset: [number, number, number];
  /** PET overlay is active but this piece has no Hansen coverage (e.g.
   *  cerebellum). Force a neutral gray so the absence is visible. */
  noPetData: boolean;
  visibleLobes: Set<string>;
  transparencyMode: boolean;
  regionActivations: Map<string, number>;
  onSelect: () => void;
  onHover: (state: boolean) => void;
}

function SubcorticalMesh({
  piece,
  isSelected,
  isHovered,
  usesTransmitter,
  anyTransmitterHighlighted,
  heatmapColor,
  voxelTex,
  colormapId,
  threshold,
  explodeOffset,
  noPetData,
  visibleLobes,
  transparencyMode,
  regionActivations,
  onSelect,
  onHover,
}: MeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const region = piece.regionId
    ? BRAIN_REGIONS.find((r) => r.id === piece.regionId)
    : undefined;

  // Lobe visibility gate. Pieces without a `regionId` default to subcortical
  // so the "피질하 구조" lobe toggle still applies. In practice every
  // Brainstorm structure we ship is now mapped (thalamus, caudate, putamen,
  // pallidum, accumbens, hippocampus, amygdala on both hemispheres, plus
  // brainstem and cerebellum) — this fallback only covers edge cases if
  // the pipeline ever emits an unmapped primitive.
  const inferredLobe: Lobe = region?.lobe ?? 'subcortical';
  const isVisible = visibleLobes.has(inferredLobe);

  // Subcortical meshes are **always fully opaque**. Any `opacity < 1.0`
  // flips `transparent: true`, which sends the mesh through Three.js's
  // alpha-blend path; that path does NOT depth-sort triangles inside a single
  // mesh, so convoluted surfaces like cerebellum + brainstem end up showing
  // their own back-faces through the front. The "transparency mode" toggle
  // is implemented by fading the **cortex**, not these — which makes the
  // subcortical structures appear "through" a translucent cortex as a natural
  // x-ray effect.
  const opacity = 1.0;
  void transparencyMode; // intentionally unused: cortex handles the fade

  const activation = region
    ? regionActivations.get(region.id) ?? region.defaultActivity
    : 0;

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshPhysicalMaterial;
    const t = state.clock.elapsedTime;

    // Highlight via emissive intensity only — no scale animation. A scaled
    // mesh crosses into adjacent subcortical volumes (thalamus vs caudate,
    // brainstem vs cerebellum, etc.) and the overlap produces z-fighting
    // speckle. Mirrors the cortex approach (shader-only brightness boost).
    let targetEmissive: number;
    if (isSelected) {
      // Steady warm glow, no pulse — matches the cortex selection feel.
      targetEmissive = 0.6;
    } else if (isHovered) {
      targetEmissive = 0.32;
    } else if (usesTransmitter) {
      // Gentle breathing pulse so the user's eye catches the highlighted set.
      targetEmissive = 0.45 + Math.sin(t * 2.4) * 0.12;
    } else if (activation > 0.5) {
      targetEmissive = activation * (0.55 + Math.sin(t * 4) * 0.15);
    } else {
      targetEmissive = activation * 0.3 + 0.08;
    }
    mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.12;

    // Dim regions that DON'T use the currently-highlighted transmitter —
    // makes the matching set pop against a muted background.
    const targetOpacity =
      anyTransmitterHighlighted && !usesTransmitter && !isSelected && !isHovered
        ? 0.22
        : opacity;
    mat.opacity += (targetOpacity - mat.opacity) * 0.15;
    mat.transparent = mat.opacity < 0.99;
  });

  // Build the material imperatively once per geometry so we can attach a
  // sampler3D uniform for voxel-mode PET sampling. The material instance is
  // stable across receptor / mode changes — color & emissive are mutated
  // through `useEffect` below to avoid GPU program churn (Three.js would
  // otherwise rebuild the shader every receptor toggle).
  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: piece.color,
      emissive: piece.color,
      emissiveIntensity: 0.12,
      roughness: 0.55,
      metalness: 0.02,
      clearcoat: 0.25,
      clearcoatRoughness: 0.55,
      transparent: false,
      opacity: 1.0,
      // Triangle winding is fixed at build time (extract-subcortical.py
      // swaps face indices so Three.js sees CCW outward-facing tris), so
      // FrontSide culling works correctly.
      side: THREE.FrontSide,
    });

    mat.userData.uVoxelTex = { value: null as THREE.Data3DTexture | null };
    mat.userData.uVoxelScale = { value: 1.0 };
    mat.userData.uVoxelOffset = { value: 0.0 };
    mat.userData.uVoxelMin = { value: -1.0 };
    mat.userData.uVoxelMax = { value: 1.0 };
    mat.userData.uVoxelActive = { value: 0 };
    mat.userData.uNoPetData = { value: 0 };
    mat.userData.uColormapId = { value: 0 };
    mat.userData.uThreshold = { value: 0 };

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uVoxelTex = mat.userData.uVoxelTex;
      shader.uniforms.uVoxelScale = mat.userData.uVoxelScale;
      shader.uniforms.uVoxelOffset = mat.userData.uVoxelOffset;
      shader.uniforms.uVoxelMin = mat.userData.uVoxelMin;
      shader.uniforms.uVoxelMax = mat.userData.uVoxelMax;
      shader.uniforms.uVoxelActive = mat.userData.uVoxelActive;
      shader.uniforms.uNoPetData = mat.userData.uNoPetData;
      shader.uniforms.uColormapId = mat.userData.uColormapId;
      shader.uniforms.uThreshold = mat.userData.uThreshold;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vMni;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           // SeeBrain stores positions in mm/10 (MNI direct convention) — un-
           // scale here to feed the Hansen volume's affine in mm.
           vMni = position * 10.0;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform sampler3D uVoxelTex;
           uniform float uVoxelScale;
           uniform float uVoxelOffset;
           uniform float uVoxelMin;
           uniform float uVoxelMax;
           uniform float uVoxelActive;
           uniform float uNoPetData;
           uniform int uColormapId;
           uniform float uThreshold;
           varying vec3 vMni;

           vec3 viridis(float t) {
             const vec3 c0 = vec3(0.267, 0.005, 0.329);
             const vec3 c1 = vec3(0.129, 0.567, 0.551);
             const vec3 c2 = vec3(0.993, 0.906, 0.144);
             return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
           }
           vec3 inferno(float t) {
             const vec3 c0 = vec3(0.001, 0.000, 0.014);
             const vec3 c1 = vec3(0.730, 0.215, 0.330);
             const vec3 c2 = vec3(0.988, 1.000, 0.645);
             return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
           }
           vec3 plasma(float t) {
             const vec3 c0 = vec3(0.050, 0.030, 0.530);
             const vec3 c1 = vec3(0.798, 0.280, 0.470);
             const vec3 c2 = vec3(0.940, 0.975, 0.131);
             return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
           }
           vec3 magma(float t) {
             const vec3 c0 = vec3(0.001, 0.000, 0.014);
             const vec3 c1 = vec3(0.715, 0.215, 0.475);
             const vec3 c2 = vec3(0.987, 0.991, 0.749);
             return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
           }
           vec3 hotmap(float t) {
             vec3 c = vec3(0.0);
             c.r = clamp(t * 3.0, 0.0, 1.0);
             c.g = clamp(t * 3.0 - 1.0, 0.0, 1.0);
             c.b = clamp(t * 3.0 - 2.0, 0.0, 1.0);
             return c;
           }
           vec3 applyColormap(int id, float t) {
             if (id == 1) return inferno(t);
             if (id == 2) return plasma(t);
             if (id == 3) return magma(t);
             if (id == 4) return hotmap(t);
             return viridis(t);
           }

           // FSL/SPM canonical 2mm MNI152 affine inverse (matches BrainCortex).
           vec3 mniToVoxelUVW(vec3 mni) {
             vec3 ijk = vec3(
               (90.0  - mni.x) * 0.5,
               (mni.y + 126.0) * 0.5,
               (mni.z + 72.0)  * 0.5
             );
             return (ijk + 0.5) / vec3(91.0, 109.0, 91.0);
           }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           if (uNoPetData > 0.5) {
             // PET overlay active but this piece has no Hansen coverage:
             // neutral gray so the user reads "data missing" not "low".
             diffuseColor.rgb = vec3(0.32, 0.32, 0.34);
           } else if (uVoxelActive > 0.5) {
             vec3 uvw = mniToVoxelUVW(vMni);
             vec3 inGrid = step(vec3(0.0), uvw) * step(uvw, vec3(1.0));
             float inside = inGrid.x * inGrid.y * inGrid.z;
             float u8 = texture(uVoxelTex, uvw).r * 255.0;
             float zscore = u8 * uVoxelScale + uVoxelOffset;
             float range = max(uVoxelMax - uVoxelMin, 1e-5);
             float t = clamp((zscore - uVoxelMin) / range, 0.0, 1.0);
             vec3 mapped = applyColormap(uColormapId, t);
             diffuseColor.rgb = mix(diffuseColor.rgb, mapped, inside * 0.92);
             // Density threshold — translucent where t < threshold, so
             // e.g. putamen stands out as a solid D2 hotspot while the
             // rest of the subcortical structure fades to mostly-invisible.
             if (uThreshold > 0.01) {
               float pass = smoothstep(uThreshold - 0.03,
                                       uThreshold + 0.03, t);
               diffuseColor.a *= mix(0.1, 1.0, pass * inside);
             }
           }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           // Suppress the per-piece emissive glow when PET is providing the
           // colour signal — otherwise the anatomical-color emissive washes
           // out the viridis. Keep a faint base so the highlight pulse below
           // (driven by emissiveIntensity) still reads.
           if (uNoPetData > 0.5 || uVoxelActive > 0.5) {
             totalEmissiveRadiance = vec3(0.04);
           }`
        );
    };

    return mat;
  }, [piece.color]);

  // Diffuse base when in parcel mode swaps to the heatmap viridis colour;
  // voxel/noPetData modes have the shader paint diffuse so the JS color is
  // a neutral fallback only used outside the volume.
  useEffect(() => {
    if (heatmapColor) {
      material.color.copy(heatmapColor);
      material.emissive.copy(heatmapColor);
    } else {
      material.color.copy(piece.color);
      material.emissive.copy(piece.color);
    }
  }, [heatmapColor, piece.color, material]);

  // Sync per-piece voxel uniforms when shared texture or noPetData flips.
  // voxelTex shape covers both the legacy ReceptorVoxelTexture
  // (zscoreMin/zscoreMax fields) and the new overlays.ChannelTexture
  // (rangeMin/rangeMax fields) — read whichever pair is present.
  useEffect(() => {
    const u = material.userData;
    u.uNoPetData.value = noPetData ? 1 : 0;
    u.uColormapId.value = colormapId;
    u.uThreshold.value = threshold;
    // Enable alpha-blending when threshold is active. Subcortical meshes
    // are normally fully opaque; flipping transparent makes the threshold
    // alpha writes visible.
    if (threshold > 0.01 && material.opacity > 0.99) {
      material.transparent = true;
      material.needsUpdate = true;
    }
    if (voxelTex) {
      const min =
        ('rangeMin' in voxelTex ? voxelTex.rangeMin : undefined) ??
        ('zscoreMin' in voxelTex ? voxelTex.zscoreMin : undefined) ??
        -1;
      const max =
        ('rangeMax' in voxelTex ? voxelTex.rangeMax : undefined) ??
        ('zscoreMax' in voxelTex ? voxelTex.zscoreMax : undefined) ??
        1;
      u.uVoxelTex.value = voxelTex.texture;
      u.uVoxelScale.value = voxelTex.scale;
      u.uVoxelOffset.value = voxelTex.offset;
      u.uVoxelMin.value = min;
      u.uVoxelMax.value = max;
      u.uVoxelActive.value = noPetData ? 0 : 1;
    } else {
      u.uVoxelActive.value = 0;
    }
  }, [voxelTex, noPetData, colormapId, threshold, material]);

  if (!isVisible) return null;

  return (
    <mesh
      ref={meshRef}
      geometry={piece.geometry}
      material={material}
      position={explodeOffset}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(false);
        document.body.style.cursor = 'auto';
      }}
    />
  );
}
