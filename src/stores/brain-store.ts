import { create } from 'zustand';
import type { BrainRegion, Lobe } from '../data/brain-regions';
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

  // Sidebar tab — lifted into the store so shareable URL hash can restore it.
  activeTab: 'anatomy' | 'molecules' | 'imaging' | 'scenarios';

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
  setActiveTab: (t: 'anatomy' | 'molecules' | 'imaging' | 'scenarios') => void;
}

export const useBrainStore = create<BrainState>((set) => ({
  selectedRegion: null,
  hoveredRegion: null,
  dkAtlas: null,
  hoveredDkRegion: null,
  selectedDkRegion: null,
  highlightedTransmitter: null,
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
  activeTab: 'anatomy',

  selectRegion: (region) => set({ selectedRegion: region }),
  setHoveredRegion: (id) => set({ hoveredRegion: id }),
  setDkAtlas: (atlas) => set({ dkAtlas: atlas }),
  setHoveredDkRegion: (idx) =>
    set((s) => (s.hoveredDkRegion === idx ? s : { hoveredDkRegion: idx })),
  setSelectedDkRegion: (idx) =>
    set((s) => (s.selectedDkRegion === idx ? s : { selectedDkRegion: idx })),
  setHighlightedTransmitter: (id) =>
    set((s) => (s.highlightedTransmitter === id ? s : { highlightedTransmitter: id })),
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
  setActiveTab: (t) => set({ activeTab: t }),
}));
