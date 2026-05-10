import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { BrainRegion, Lobe } from '../data/brain-regions';
import type { OverlayManifest, OverlayDataset } from '../utils/overlays';
import type { RelationType } from '../data/transmitter-relations';
import type { StyleId } from '../utils/molecule-source';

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
  /** HCP1065 tractography master toggle.  실제 렌더링은 이 마스터가
   *  켜진 상태 + 각 번들의 visibility가 true 일 때만. */
  showTracts: boolean;
  /** 번들별 가시성. tracts.json 의 id 와 1:1.  명시되지 않은 번들은
   *  렌더링 시 true 로 간주한다 (새로 추가된 번들이 자동으로 보이도록). */
  tractBundleVisibility: Record<string, boolean>;
  /** 사용자가 패널에서 한 번들을 "포커스" 했을 때의 id.  region 선택보다
   *  우선되어 해당 번들만 부각, 다른 번들은 dim, 관련 region 마커도 글로우.
   *  null = 포커스 해제. 같은 번들 다시 클릭하면 토글로 해제. */
  highlightedBundleId: string | null;
  /** 패널에서 번들 row 위에 마우스를 올린 동안의 가벼운 프리뷰 상태.
   *  hover = 라벨만 잠깐 표시 + 살짝 두꺼워지는 정도 (focus 처럼 다른
   *  번들을 dim 시키진 않는다).  highlightedBundleId 와 별개. */
  hoveredBundleId: string | null;

  // Sidebar tab — lifted into the store so shareable URL hash can restore it.
  activeTab: 'anatomy' | 'molecules' | 'imaging' | 'scenarios';

  // ── Relation graph settings (persisted) ─────────────────────────
  // 노드 크기 배율, 링크 거리, 반발력, 관계 유형 필터.
  // localStorage에 저장되어 세션 경계를 넘어 유지된다.
  graphNodeScale: number;
  graphLinkDistance: number;
  graphCharge: number;
  graphEnabledTypes: RelationType[];
  /** 갤러리 타일(선택 노드 + 이웃 3D 미니 뷰어)의 스타일·높이. */
  galleryStyle: StyleId;
  galleryTileHeight: number;
  /** 관계도 "허브 뷰": 선택 노드 + 이웃을 그래프 위에 3D 타일로 오버레이.
   *  WebGL 컨텍스트 한계(≈16) 고려해 이웃은 8개로 제한. */
  graphHubMode: boolean;
  /** 선택된 프리셋 id (약물·질환 하이라이트). null = 해제. */
  graphPresetId: string | null;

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
  toggleTracts: () => void;
  toggleTractBundle: (id: string) => void;
  setAllTractBundles: (visible: boolean) => void;
  setHighlightedBundle: (id: string | null) => void;
  setHoveredBundle: (id: string | null) => void;
  setSimulating: (value: boolean) => void;
  setSimulationSpeed: (speed: number) => void;
  setActiveScenario: (scenario: string | null) => void;
  setRegionActivation: (id: string, level: number) => void;
  resetActivations: () => void;
  setActiveTab: (t: 'anatomy' | 'molecules' | 'imaging' | 'scenarios') => void;
  setGraphNodeScale: (v: number) => void;
  setGraphLinkDistance: (v: number) => void;
  setGraphCharge: (v: number) => void;
  setGraphEnabledTypes: (v: RelationType[]) => void;
  toggleGraphRelationType: (t: RelationType) => void;
  setGalleryStyle: (v: StyleId) => void;
  setGalleryTileHeight: (v: number) => void;
  setGraphHubMode: (v: boolean) => void;
  setGraphPresetId: (v: string | null) => void;
}

export const useBrainStore = create<BrainState>()(
  persist(
    (set) => ({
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
  showTracts: false,
  tractBundleVisibility: {},
  highlightedBundleId: null,
  hoveredBundleId: null,
  isSimulating: false,
  simulationSpeed: 1,
  activeScenario: null,
  regionActivations: new Map(),
  activeTab: 'anatomy',
  graphNodeScale: 1.0,
  graphLinkDistance: 80,
  graphCharge: -80,
  graphEnabledTypes: ['synthesis', 'metabolism', 'coRelease', 'oppose', 'receptor'],
  galleryStyle: 'ball-stick',
  galleryTileHeight: 170,
  graphHubMode: false,
  graphPresetId: null,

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
  toggleTracts: () => set((s) => ({ showTracts: !s.showTracts })),
  toggleTractBundle: (id) => set((s) => ({
    tractBundleVisibility: {
      ...s.tractBundleVisibility,
      // 명시 안 된 번들은 기본 true 로 간주 → 토글 시 false 로 떨어진다.
      [id]: !(s.tractBundleVisibility[id] ?? true),
    },
  })),
  setAllTractBundles: (visible) => set((s) => {
    const next: Record<string, boolean> = {};
    for (const k of Object.keys(s.tractBundleVisibility)) next[k] = visible;
    return { tractBundleVisibility: next };
  }),
  setHighlightedBundle: (id) =>
    set((s) => (s.highlightedBundleId === id ? s : { highlightedBundleId: id })),
  setHoveredBundle: (id) =>
    set((s) => (s.hoveredBundleId === id ? s : { hoveredBundleId: id })),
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
  setGraphNodeScale: (v) => set({ graphNodeScale: v }),
  setGraphLinkDistance: (v) => set({ graphLinkDistance: v }),
  setGraphCharge: (v) => set({ graphCharge: v }),
  setGraphEnabledTypes: (v) => set({ graphEnabledTypes: v }),
  toggleGraphRelationType: (t) =>
    set((s) => {
      const has = s.graphEnabledTypes.includes(t);
      return {
        graphEnabledTypes: has
          ? s.graphEnabledTypes.filter((x) => x !== t)
          : [...s.graphEnabledTypes, t],
      };
    }),
  setGalleryStyle: (v) => set({ galleryStyle: v }),
  setGalleryTileHeight: (v) => set({ galleryTileHeight: v }),
  setGraphHubMode: (v) => set({ graphHubMode: v }),
  setGraphPresetId: (v) => set({ graphPresetId: v }),
  }),
  {
    name: 'seebrain-prefs',
    storage: createJSONStorage(() => localStorage),
    // 런타임/대용량 상태(선택, 오버레이, 활성화맵)는 보존하지 않는다 —
    // Set/Map은 JSON 직렬화 깨지고 세션 넘어 의미도 없다. 사용자 설정만.
    partialize: (state) => ({
      cortexMode: state.cortexMode,
      showWhiteMatter: state.showWhiteMatter,
      showRegionMarkers: state.showRegionMarkers,
      showTracts: state.showTracts,
      tractBundleVisibility: state.tractBundleVisibility,
      showConnections: state.showConnections,
      showLabels: state.showLabels,
      explodeFactor: state.explodeFactor,
      activeTab: state.activeTab,
      graphNodeScale: state.graphNodeScale,
      graphLinkDistance: state.graphLinkDistance,
      graphCharge: state.graphCharge,
      graphEnabledTypes: state.graphEnabledTypes,
      galleryStyle: state.galleryStyle,
      galleryTileHeight: state.galleryTileHeight,
      graphHubMode: state.graphHubMode,
      graphPresetId: state.graphPresetId,
    }),
    version: 1,
  },
));
