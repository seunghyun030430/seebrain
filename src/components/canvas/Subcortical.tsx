import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BRAIN_REGIONS, type Lobe } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';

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

      out.push({
        geometry,
        label,
        regionId,
        color,
      });
    });

    return out;
  }, [gltf]);

  // Compute per-piece heatmap colour when a receptor is active. Uses the
  // per-receptor min/max range from pet_receptors.json so each receptor
  // normalises independently (raw PET units vary wildly across tracers).
  const heatmapColorByIndex = useMemo(() => {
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
  }, [activeReceptor, receptorData, pieces, subcortexRowByRegionId]);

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
   *  means fall back to the anatomical `piece.color`. */
  heatmapColor: THREE.Color | null;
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

  if (!isVisible) return null;

  return (
    <mesh
      ref={meshRef}
      geometry={piece.geometry}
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
    >
      <meshPhysicalMaterial
        // When a PET receptor is active, swap the structure's anatomical
        // colour for the Viridis-mapped density. Emissive stays tied to the
        // heatmap colour so the glow doesn't clash with the surface.
        color={heatmapColor ?? piece.color}
        emissive={heatmapColor ?? piece.color}
        emissiveIntensity={0.12}
        roughness={0.55}
        metalness={0.02}
        clearcoat={0.25}
        clearcoatRoughness={0.55}
        transparent={opacity < 0.99}
        opacity={opacity}
        // Triangle winding is fixed at build time (extract-subcortical.py
        // swaps face indices so Three.js sees CCW outward-facing tris), so
        // FrontSide culling works correctly.
        side={THREE.FrontSide}
      />
    </mesh>
  );
}
