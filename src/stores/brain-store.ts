import { create } from 'zustand';
import type { BrainRegion, Lobe } from '../data/brain-regions';
import type { PetVoxelDataset } from '../utils/pet-voxels';
import type { OverlayManifest, OverlayDataset } from '../utils/overlays';

export type ViewScale = 'macro' | 'meso' | 'micro';

/**
 * Cortex rendering state. `hidden` unmounts the cortex entirely so the
 * raycaster passes through and the user can click the subcortical
 * structures directly — the headline use case that `xray` didn't solve
 * because the translucent cortex still intercepted pointer events.
 */
export type CortexMode = 'solid' | 'xray' | 'hidden';

/** One Desikan-Killiany parcel entry — mirror of atlas.json cortex.regions[i]. */
export interface DkRegion {
  id: number;           // structureIndex 0..35
  name: string;         // DK label (e.g. "precentral")
  color: [number, number, number];   // 0..255
}

/** Shape of /data/pet_receptors.json — produced by scripts/build-pet-receptors.mjs. */
export interface ReceptorData {
  receptors: Array<{
    id: string;
    nameEn: string;
    transmitter: string;
    type: 'receptor' | 'transporter';
  }>;
  cortex: {
    dkNames: string[];
    structureIndices: number[];   // our atlas.json indices aligned to dkNames
    values: Record<string, { lh: number[]; rh: number[] }>;
    ranges: Record<string, { min: number; max: number }>;
    units: string;
    regionCount: number;
  };
  subcortex: {
    structures: string[];
    regionIds: Array<string | null>;
    values: Record<string, number[]>;
    ranges: Record<string, { min: number; max: number }>;
    units: string;
  };
  citations: {
    primary: { text: string; doi: string; url: string };
    data: { text: string; url: string };
    caveats: string[];
  };
  builtAt: string;
}

interface BrainState {
  // Selection
  selectedRegion: BrainRegion | null;
  hoveredRegion: string | null;

  // Desikan-Killiany cortex picking (raycaster → _REGION attribute)
  dkAtlas: DkRegion[] | null;           // loaded from /meshes/atlas.json
  hoveredDkRegion: number | null;       // structureIndex or null
  selectedDkRegion: number | null;

  /** Transmitter "influence" overlay: when set, every BrainRegion whose
   *  `neurotransmitters[]` contains this id gets a visual boost on its
   *  subcortical mesh / blob.  Null = no overlay. */
  highlightedTransmitter: string | null;

  /** PET receptor density overlay (Tier B — Hansen et al. 2022). Setting an
   *  id swaps the cortex paint from the DK atlas colour map to a
   *  continuous heatmap of that receptor's z-scored density. `null` keeps
   *  the default atlas paint. Loaded lazily on first demand. */
  activeReceptor: string | null;
  receptorData: ReceptorData | null;

  /** Voxel-level Hansen 2022 PET data (Phase 1: pipeline; Phase 2/3 wire to
   *  shaders). When `receptorMode === 'voxel'` the cortex/subcortex shaders
   *  sample a 3D texture at each vertex's MNI position instead of using the
   *  parcel-averaged value, giving smooth continuous density.
   *  @deprecated kept temporarily for legacy parcel/voxel toggle path —
   *  the new multi-overlay code uses `overlayManifest` + `loadedOverlays`. */
  petVoxels: PetVoxelDataset | null;
  receptorMode: 'parcel' | 'voxel';

  /** Multi-modality overlay system (Hansen receptor PET, malen-D2,
   *  Tuncel SV2A, future tau / neuroinflammation). Drives the shader's
   *  voxel-mode pipeline. Each overlay has its own colormap and may or
   *  may not cover the cerebellum. */
  overlayManifest: OverlayManifest | null;
  loadedOverlays: Map<string, OverlayDataset>;
  activeOverlay: { overlayId: string; channelId: string } | null;

  /** Density threshold for the active overlay (0..1, normalized across the
   *  channel's rangeMin..rangeMax). 0 → show everything fully opaque;
   *  > 0 → voxels below threshold fade toward translucent so high-density
   *  regions stand out as 3D volumetric "blobs". */
  overlayThreshold: number;

  /** Exploded-view factor (0..1). 0 keeps anatomy intact; > 0 pushes
   *  hemispheres apart and subcortical pieces outward from the brain
   *  centroid so users can inspect structures without occlusion. */
  explodeFactor: number;

  // Layers visibility
  visibleLobes: Set<Lobe>;
  opacity: Record<string, number>; // regionId -> opacity

  // View
  viewScale: ViewScale;
  mesoRegion: BrainRegion | null; // The region being viewed at meso level
  showConnections: boolean;
  showLabels: boolean;
  /** @deprecated retained for back-compat read paths; prefer cortexMode */
  transparencyMode: boolean;
  cortexMode: CortexMode;
  showWhiteMatter: boolean;
  showRegionMarkers: boolean;

  // Simulation
  isSimulating: boolean;
  simulationSpeed: number;
  activeScenario: string | null;
  regionActivations: Map<string, number>; // regionId -> activation level

  // Actions
  selectRegion: (region: BrainRegion | null) => void;
  setHoveredRegion: (id: string | null) => void;
  setDkAtlas: (atlas: DkRegion[]) => void;
  setHoveredDkRegion: (idx: number | null) => void;
  setSelectedDkRegion: (idx: number | null) => void;
  setHighlightedTransmitter: (id: string | null) => void;
  setReceptorData: (data: ReceptorData) => void;
  setActiveReceptor: (id: string | null) => void;
  setPetVoxels: (data: PetVoxelDataset) => void;
  setReceptorMode: (mode: 'parcel' | 'voxel') => void;
  setOverlayManifest: (m: OverlayManifest) => void;
  cacheOverlay: (id: string, data: OverlayDataset) => void;
  setActiveOverlay: (a: { overlayId: string; channelId: string } | null) => void;
  setOverlayThreshold: (v: number) => void;
  setExplodeFactor: (v: number) => void;
  toggleLobe: (lobe: Lobe) => void;
  setViewScale: (scale: ViewScale) => void;
  enterMesoView: (region: BrainRegion) => void;
  exitMesoView: () => void;
  toggleConnections: () => void;
  toggleLabels: () => void;
  /** @deprecated — cycles between solid/xray/hidden for back-compat */
  toggleTransparency: () => void;
  setCortexMode: (mode: CortexMode) => void;
  toggleWhiteMatter: () => void;
  toggleRegionMarkers: () => void;
  setSimulating: (value: boolean) => void;
  setSimulationSpeed: (speed: number) => void;
  setActiveScenario: (scenario: string | null) => void;
  setRegionActivation: (id: string, level: number) => void;
  resetActivations: () => void;
}

export const useBrainStore = create<BrainState>((set) => ({
  selectedRegion: null,
  hoveredRegion: null,
  dkAtlas: null,
  hoveredDkRegion: null,
  selectedDkRegion: null,
  highlightedTransmitter: null,
  activeReceptor: null,
  receptorData: null,
  petVoxels: null,
  receptorMode: 'parcel',
  overlayManifest: null,
  loadedOverlays: new Map(),
  activeOverlay: null,
  overlayThreshold: 0,
  explodeFactor: 0,
  visibleLobes: new Set<Lobe>(['frontal', 'parietal', 'temporal', 'occipital', 'insular', 'subcortical', 'brainstem', 'cerebellum', 'white_matter']),
  opacity: {},
  viewScale: 'macro',
  mesoRegion: null,
  showConnections: false,
  showLabels: true,
  transparencyMode: false,
  cortexMode: 'solid',
  showWhiteMatter: false,
  showRegionMarkers: true,
  isSimulating: false,
  simulationSpeed: 1,
  activeScenario: null,
  regionActivations: new Map(),

  selectRegion: (region) => set({ selectedRegion: region }),
  setHoveredRegion: (id) => set({ hoveredRegion: id }),
  setDkAtlas: (atlas) => set({ dkAtlas: atlas }),
  setHoveredDkRegion: (idx) =>
    set((s) => (s.hoveredDkRegion === idx ? s : { hoveredDkRegion: idx })),
  setSelectedDkRegion: (idx) =>
    set((s) => (s.selectedDkRegion === idx ? s : { selectedDkRegion: idx })),
  setHighlightedTransmitter: (id) =>
    set((s) => (s.highlightedTransmitter === id ? s : { highlightedTransmitter: id })),
  setReceptorData: (data) => set({ receptorData: data }),
  setActiveReceptor: (id) =>
    set((s) => (s.activeReceptor === id ? s : { activeReceptor: id })),
  setPetVoxels: (data) => set({ petVoxels: data }),
  setReceptorMode: (mode) =>
    set((s) => (s.receptorMode === mode ? s : { receptorMode: mode })),
  setOverlayManifest: (m) => set({ overlayManifest: m }),
  cacheOverlay: (id, data) =>
    set((s) => {
      const next = new Map(s.loadedOverlays);
      next.set(id, data);
      return { loadedOverlays: next };
    }),
  setActiveOverlay: (a) =>
    set((s) => {
      if (a == null && s.activeOverlay == null) return s;
      if (a && s.activeOverlay &&
          a.overlayId === s.activeOverlay.overlayId &&
          a.channelId === s.activeOverlay.channelId) return s;
      // Reset threshold when overlay changes — each overlay has its own
      // range, so the normalized value doesn't carry meaning across switches.
      return { activeOverlay: a, overlayThreshold: 0 };
    }),
  setOverlayThreshold: (v) =>
    set((s) => {
      const clamped = Math.max(0, Math.min(1, v));
      return s.overlayThreshold === clamped ? s : { overlayThreshold: clamped };
    }),
  setExplodeFactor: (v) =>
    set((s) => {
      const clamped = Math.max(0, Math.min(1, v));
      return s.explodeFactor === clamped ? s : { explodeFactor: clamped };
    }),

  toggleLobe: (lobe) => set((state) => {
    const next = new Set(state.visibleLobes);
    if (next.has(lobe)) next.delete(lobe);
    else next.add(lobe);
    return { visibleLobes: next };
  }),

  setViewScale: (scale) => set({ viewScale: scale }),
  enterMesoView: (region) => set({ viewScale: 'meso', mesoRegion: region, selectedRegion: region }),
  exitMesoView: () => set({ viewScale: 'macro', mesoRegion: null }),
  toggleConnections: () => set((s) => ({ showConnections: !s.showConnections })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleTransparency: () => set((s) => {
    // Back-compat: cycles solid → xray → hidden → solid.
    const next: CortexMode =
      s.cortexMode === 'solid' ? 'xray' : s.cortexMode === 'xray' ? 'hidden' : 'solid';
    return { cortexMode: next, transparencyMode: next === 'xray' };
  }),
  setCortexMode: (mode) =>
    set({ cortexMode: mode, transparencyMode: mode === 'xray' }),
  toggleWhiteMatter: () => set((s) => ({ showWhiteMatter: !s.showWhiteMatter })),
  toggleRegionMarkers: () => set((s) => ({ showRegionMarkers: !s.showRegionMarkers })),
  setSimulating: (value) => set({ isSimulating: value }),
  setSimulationSpeed: (speed) => set({ simulationSpeed: speed }),
  setActiveScenario: (scenario) => set({ activeScenario: scenario }),

  setRegionActivation: (id, level) => set((state) => {
    const next = new Map(state.regionActivations);
    next.set(id, Math.max(0, Math.min(1, level)));
    return { regionActivations: next };
  }),

  resetActivations: () => set({ regionActivations: new Map(), isSimulating: false, activeScenario: null }),
}));
