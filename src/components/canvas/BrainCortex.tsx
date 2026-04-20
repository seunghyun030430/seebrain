import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useBrainStore } from '../../stores/brain-store';
import { resolveDkPick, isDkSynthesizedId, getDkIdForRegion } from '../../data/dk-to-region';
import { getReceptorTexture } from '../../utils/pet-voxels';
import { getChannelTexture, colormapToShaderId } from '../../utils/overlays';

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
  const activeReceptor = useBrainStore((s) => s.activeReceptor);
  const receptorData = useBrainStore((s) => s.receptorData);
  const petVoxels = useBrainStore((s) => s.petVoxels);
  const receptorMode = useBrainStore((s) => s.receptorMode);
  const activeOverlay = useBrainStore((s) => s.activeOverlay);
  const loadedOverlays = useBrainStore((s) => s.loadedOverlays);
  const overlayManifest = useBrainStore((s) => s.overlayManifest);
  const overlayThreshold = useBrainStore((s) => s.overlayThreshold);
  const explodeFactor = useBrainStore((s) => s.explodeFactor);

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
    // PET receptor heatmap — arrays of 34 per hemisphere. When inactive,
    // uHeatmapActive = 0 and the shader falls back to DK atlas colouring.
    mat.userData.uHeatmapLH = { value: new Float32Array(34) };
    mat.userData.uHeatmapRH = { value: new Float32Array(34) };
    mat.userData.uHeatmapMin = { value: 0 };
    mat.userData.uHeatmapMax = { value: 1 };
    mat.userData.uHeatmapActive = { value: 0 };
    // Voxel-mode (Phase 2/3 of /more-3d-detail roadmap). When uVoxelActive=1
    // the shader samples the bound 3D texture at each vertex's MNI mm
    // position and dequantizes to a z-score. Falls back to parcel-mode when
    // uVoxelActive=0 — the two modes are mutually exclusive at runtime.
    mat.userData.uVoxelTex = { value: null as THREE.Data3DTexture | null };
    mat.userData.uVoxelScale = { value: 1.0 };
    mat.userData.uVoxelOffset = { value: 0.0 };
    mat.userData.uVoxelMin = { value: -1.0 };
    mat.userData.uVoxelMax = { value: 1.0 };
    mat.userData.uVoxelActive = { value: 0 };
    // 0=viridis, 1=inferno, 2=plasma, 3=magma, 4=hot — drives multi-modality
    // colormap dispatch in the fragment shader. Receptor PET → viridis,
    // synaptic density (SV2A) → inferno, etc.
    mat.userData.uColormapId = { value: 0 };
    // Density threshold — vertices whose sampled density is below this
    // fraction of the active overlay's range go translucent so high-density
    // regions read as 3D volumetric blobs against a see-through cortex.
    mat.userData.uThreshold = { value: 0 };
    // Per-hemisphere explode offset (world-space X). Right hemisphere
    // shifts +X, left shifts -X. Scaled by uExplodeScale (SeeBrain units
    // = MNI mm / 10, so 1.0 here = ~10mm split).
    mat.userData.uExplode = { value: 0 };

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAtlasBlend = mat.userData.uAtlasBlend;
      shader.uniforms.uHoveredRegion = mat.userData.uHoveredRegion;
      shader.uniforms.uSelectedRegion = mat.userData.uSelectedRegion;
      shader.uniforms.uHeatmapLH = mat.userData.uHeatmapLH;
      shader.uniforms.uHeatmapRH = mat.userData.uHeatmapRH;
      shader.uniforms.uHeatmapMin = mat.userData.uHeatmapMin;
      shader.uniforms.uHeatmapMax = mat.userData.uHeatmapMax;
      shader.uniforms.uHeatmapActive = mat.userData.uHeatmapActive;
      shader.uniforms.uVoxelTex = mat.userData.uVoxelTex;
      shader.uniforms.uVoxelScale = mat.userData.uVoxelScale;
      shader.uniforms.uVoxelOffset = mat.userData.uVoxelOffset;
      shader.uniforms.uVoxelMin = mat.userData.uVoxelMin;
      shader.uniforms.uVoxelMax = mat.userData.uVoxelMax;
      shader.uniforms.uVoxelActive = mat.userData.uVoxelActive;
      shader.uniforms.uColormapId = mat.userData.uColormapId;
      shader.uniforms.uThreshold = mat.userData.uThreshold;
      shader.uniforms.uExplode = mat.userData.uExplode;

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
           uniform float uExplode;
           varying vec3 vRegionColor;
           varying float vSulc;
           varying float vRegionIdx;
           varying float vIsRight;
           varying vec3 vMni;`
        )
        .replace(
          '#include <color_vertex>',
          `vRegionColor = color.rgb;
           vSulc = color.a;
           vRegionIdx = _region;
           // Hemisphere flag: MNI +X = right, so a positive x-coordinate
           // identifies the right-hemisphere primitive.
           vIsRight = step(0.0001, position.x);
           // Pass MNI mm position to the fragment shader. vMni stays at
           // the un-exploded anatomical position so the voxel lookup hits
           // the correct MNI coordinate even when the vertex has been
           // translated by explode.
           vMni = position * 10.0;`
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = vec3(position);
           // Exploded-view: push right hemisphere +X, left -X. Scale 4.0
           // here (SeeBrain units are MNI mm / 10) gives up to ~40 mm
           // separation at slider max, enough to read interhemispheric
           // structure without losing spatial context.
           float hemiSign = (vIsRight > 0.5) ? 1.0 : -1.0;
           transformed.x += hemiSign * uExplode * 4.0;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uAtlasBlend;
           uniform float uHoveredRegion;
           uniform float uSelectedRegion;
           uniform float uHeatmapLH[34];
           uniform float uHeatmapRH[34];
           uniform float uHeatmapMin;
           uniform float uHeatmapMax;
           uniform float uHeatmapActive;
           uniform sampler3D uVoxelTex;
           uniform float uVoxelScale;
           uniform float uVoxelOffset;
           uniform float uVoxelMin;
           uniform float uVoxelMax;
           uniform float uVoxelActive;
           uniform int uColormapId;
           uniform float uThreshold;
           varying vec3 vRegionColor;
           varying float vSulc;
           varying float vRegionIdx;
           varying float vIsRight;
           varying vec3 vMni;

           // Per-modality colormap palette (3-stop linear approximations,
           // good enough for shader-side use; matplotlib-faithful tables
           // would need a 256x1 LUT texture which is overkill here).
           vec3 viridis(float t) {
             const vec3 c0 = vec3(0.267, 0.005, 0.329);
             const vec3 c1 = vec3(0.129, 0.567, 0.551);
             const vec3 c2 = vec3(0.993, 0.906, 0.144);
             return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
           }
           vec3 inferno(float t) {
             const vec3 c0 = vec3(0.001, 0.000, 0.014);   // near-black
             const vec3 c1 = vec3(0.730, 0.215, 0.330);   // red-magenta
             const vec3 c2 = vec3(0.988, 1.000, 0.645);   // pale yellow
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
             // simple black→red→yellow→white "hot" ramp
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
             return viridis(t);  // default
           }

           // MNI152 2mm voxel index from MNI mm. Inverse of the FSL/SPM
           // canonical affine [[-2,0,0,90],[0,2,0,-126],[0,0,2,-72],[0,0,0,1]]:
           //   i = (90 - mni_x) / 2,  j = (mni_y + 126) / 2,  k = (mni_z + 72) / 2
           // Then normalize to [0,1] using grid 91×109×91 with +0.5 voxel-centre.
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
           // ─ Base colour: DK atlas paint blended with tissue tone ─
           vec3 tinted = mix(diffuseColor.rgb, vRegionColor, uAtlasBlend);
           float shade = mix(1.25, 0.5, vSulc);
           vec3 baseCol = tinted * shade;

           // ─ PET heatmap overlay (Tier B) ─
           // structureIndex 0 (unknown) and 4 (corpuscallosum) aren't in the
           // Hansen CSV; we map the remaining 34 DK indices into a dense
           // 0..33 range here.
           int idx = int(floor(vRegionIdx + 0.5));
           int cIdx;
           if (idx <= 0 || idx == 4) cIdx = -1;
           else if (idx < 4)        cIdx = idx - 1;          // 1..3  → 0..2
           else                     cIdx = idx - 2;          // 5..35 → 3..33

           vec3 heatCol = baseCol;
           if (uVoxelActive > 0.5) {
             // Voxel mode: sample the 3D overlay at this vertex's MNI
             // position. GL returns the byte normalized to [0,1]; multiply by
             // 255 to recover the uint8 sample, then dequantize using the
             // shift-folded scale/offset prepared by the loader. Colormap
             // is selected via uColormapId (per-modality).
             vec3 uvw = mniToVoxelUVW(vMni);
             vec3 inGrid = step(vec3(0.0), uvw) * step(uvw, vec3(1.0));
             float inside = inGrid.x * inGrid.y * inGrid.z;
             float u8 = texture(uVoxelTex, uvw).r * 255.0;
             float zscore = u8 * uVoxelScale + uVoxelOffset;
             float range = max(uVoxelMax - uVoxelMin, 1e-5);
             float t = clamp((zscore - uVoxelMin) / range, 0.0, 1.0);
             vec3 mapped = applyColormap(uColormapId, t) * shade;
             // Outside the volume: gracefully fall back to baseCol (no overlay).
             heatCol = mix(baseCol, mix(baseCol, mapped, 0.88), inside);
             // Density threshold — fade alpha where t < uThreshold so
             // high-density regions stand out as opaque volumetric blobs
             // while the rest of cortex reads as translucent shell.
             if (uThreshold > 0.01) {
               float pass = smoothstep(uThreshold - 0.03,
                                       uThreshold + 0.03, t);
               diffuseColor.a *= mix(0.08, 1.0, pass * inside);
             }
           } else if (uHeatmapActive > 0.5 && cIdx >= 0 && cIdx < 34) {
             float density = vIsRight > 0.5
               ? uHeatmapRH[cIdx]
               : uHeatmapLH[cIdx];
             float range = max(uHeatmapMax - uHeatmapMin, 1e-5);
             float t = clamp((density - uHeatmapMin) / range, 0.0, 1.0);
             vec3 mapped = viridis(t) * shade;     // keep gyri/sulci shading
             heatCol = mix(baseCol, mapped, 0.88);
           }
           diffuseColor.rgb = heatCol;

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

  // Reverse direction: when the user selects a region from outside the
  // cortex mesh (search results, scenario activation, a connection click in
  // InfoPanel), map it back to a DK parcel so the shader highlight still
  // lights up.  Uses the DK_TO_REAL table in reverse via getDkIdForRegion.
  const dkNameToId = useMemo(() => {
    const m = new Map<string, number>();
    if (dkAtlas) for (const r of dkAtlas) m.set(r.name, r.id);
    return m;
  }, [dkAtlas]);

  useEffect(() => {
    if (!selectedRegion) return;                // clear case handled above
    if (dkNameToId.size === 0) return;          // atlas not loaded yet
    const idx = getDkIdForRegion(selectedRegion, dkNameToId);
    if (idx != null && idx !== selectedDkRegion) {
      setSelectedDkRegion(idx);
    }
  }, [selectedRegion, dkNameToId, selectedDkRegion, setSelectedDkRegion]);

  // Push PET receptor densities into the shader uniforms whenever the user
  // picks a different receptor (or data finishes loading). Active path
  // depends on receptorMode — parcel keeps the original 34-array, voxel
  // uploads a fresh 3D texture sliced from pet_voxels.bin.
  useEffect(() => {
    const u = pialMaterial.userData;
    if (!activeReceptor) {
      u.uHeatmapActive.value = 0;
      u.uVoxelActive.value = 0;
      return;
    }

    if (receptorMode === 'voxel') {
      // Voxel mode wins when active. Disable parcel uniforms, swap 3D tex.
      u.uHeatmapActive.value = 0;
      if (!petVoxels) {
        u.uVoxelActive.value = 0;
        return;
      }
      const ent = getReceptorTexture(petVoxels, activeReceptor);
      if (!ent) {
        u.uVoxelActive.value = 0;
        return;
      }
      // Dispose any previously uploaded texture to free GPU memory before
      // attaching the new one — receptor switches happen frequently.
      const prev = u.uVoxelTex.value as THREE.Data3DTexture | null;
      if (prev) prev.dispose();
      u.uVoxelTex.value = ent.texture;
      u.uVoxelScale.value = ent.scale;
      u.uVoxelOffset.value = ent.offset;
      u.uVoxelMin.value = ent.zscoreMin;
      u.uVoxelMax.value = ent.zscoreMax;
      u.uVoxelActive.value = 1;
      return;
    }

    // Parcel mode (legacy path).
    u.uVoxelActive.value = 0;
    if (!receptorData) {
      u.uHeatmapActive.value = 0;
      return;
    }
    const values = receptorData.cortex.values[activeReceptor];
    const range = receptorData.cortex.ranges[activeReceptor];
    if (!values || !range) {
      u.uHeatmapActive.value = 0;
      return;
    }
    (u.uHeatmapLH.value as Float32Array).set(values.lh);
    (u.uHeatmapRH.value as Float32Array).set(values.rh);
    u.uHeatmapMin.value = range.min;
    u.uHeatmapMax.value = range.max;
    u.uHeatmapActive.value = 1;
  }, [activeReceptor, receptorData, receptorMode, petVoxels, pialMaterial]);

  // New multi-overlay driver — wins over the legacy receptor path when
  // `activeOverlay` is set. Consumes the modality-aware overlay registry
  // so SV2A (inferno) / Hansen receptors (viridis) / future tau (hot)
  // all share one shader code path with a dynamic colormap dispatch.
  useEffect(() => {
    const u = pialMaterial.userData;
    if (!activeOverlay) return;          // legacy path will own uniforms
    const dataset = loadedOverlays.get(activeOverlay.overlayId);
    if (!dataset) return;
    const ent = getChannelTexture(dataset, activeOverlay.channelId);
    if (!ent) return;

    const prev = u.uVoxelTex.value as THREE.Data3DTexture | null;
    if (prev && prev !== ent.texture) prev.dispose();
    u.uVoxelTex.value = ent.texture;
    u.uVoxelScale.value = ent.scale;
    u.uVoxelOffset.value = ent.offset;
    u.uVoxelMin.value = ent.rangeMin;
    u.uVoxelMax.value = ent.rangeMax;
    u.uVoxelActive.value = 1;
    u.uHeatmapActive.value = 0;          // suppress legacy parcel branch

    // Pick the colormap from the manifest entry rather than the dataset
    // (manifest is the source of truth for modality presentation).
    const overlayEntry = overlayManifest?.overlays.find(
      (o) => o.id === activeOverlay.overlayId,
    );
    u.uColormapId.value = colormapToShaderId(
      overlayEntry?.colormap ?? dataset.meta.colormap ?? 'viridis',
    );
  }, [activeOverlay, loadedOverlays, overlayManifest, pialMaterial]);

  // Threshold + explode slider sync. Threshold goes to the fragment alpha
  // branch; explode goes to the vertex position branch. Material needs
  // `transparent: true` whenever threshold is active so the alpha writes
  // actually take effect (PBR default is opaque).
  useEffect(() => {
    const u = pialMaterial.userData;
    u.uThreshold.value = overlayThreshold;
    u.uExplode.value = explodeFactor;
    // Keep the existing xray/hidden opacity contract intact — only switch
    // on `transparent` when a threshold is requested AND the material is
    // currently at full opacity.
    if (overlayThreshold > 0.01 && pialMaterial.opacity > 0.99) {
      pialMaterial.transparent = true;
    }
    pialMaterial.needsUpdate = true;
  }, [overlayThreshold, explodeFactor, pialMaterial]);

  // Free the uploaded 3D texture when the cortex unmounts so we don't leak
  // GPU memory on hot-reload or scene tear-down.
  useEffect(() => () => {
    const tex = pialMaterial.userData.uVoxelTex.value as THREE.Data3DTexture | null;
    if (tex) tex.dispose();
  }, [pialMaterial]);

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
