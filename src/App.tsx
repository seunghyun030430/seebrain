import { useEffect, useRef, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';
import { BrainScene } from './components/canvas/BrainScene';
import { InfoPanel } from './components/ui/InfoPanel';
import { BundleInfoPanel } from './components/ui/BundleInfoPanel';
import { ControlPanel } from './components/ui/ControlPanel';
import { MesoOverlay } from './components/ui/MesoOverlay';
import { DkHoverLabel } from './components/ui/DkHoverLabel';
import { StatusBar } from './components/ui/StatusBar';
import { RelationGraphPage } from './components/ui/RelationGraphPage';
import { MoleculeModal } from './components/ui/MoleculeModal';
import { useBrainStore } from './stores/brain-store';
import type { Lobe } from './data/brain-regions';
import { BRAIN_REGIONS } from './data/brain-regions';
import type { Neurotransmitter } from './data/neurotransmitters';
import { readInitialFromUrl, scheduleWrite } from './utils/share-url';

const ALL_LOBES: Lobe[] = [
  'frontal', 'parietal', 'temporal', 'occipital', 'insular',
  'subcortical', 'brainstem', 'cerebellum', 'white_matter',
];

export default function App() {
  // URL 복원은 `/` 라우트 안에서만 의미 있으므로 BrainView 쪽에서 수행.
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<BrainView />} />
        <Route path="/relations" element={<RelationsView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function BrainView() {
  const didInitFromUrl = useRef(false);

  useEffect(() => {
    if (didInitFromUrl.current) return;
    didInitFromUrl.current = true;
    const { patch, selectedRegion } = readInitialFromUrl();
    const s = useBrainStore.getState();
    if (patch.cortexMode) s.setCortexMode(patch.cortexMode);
    if (patch.showWhiteMatter !== undefined && patch.showWhiteMatter !== s.showWhiteMatter) s.toggleWhiteMatter();
    if (patch.showRegionMarkers !== undefined && patch.showRegionMarkers !== s.showRegionMarkers) s.toggleRegionMarkers();
    if (patch.showConnections !== undefined && patch.showConnections !== s.showConnections) s.toggleConnections();
    if (patch.showLabels !== undefined && patch.showLabels !== s.showLabels) s.toggleLabels();
    if (patch.explodeFactor !== undefined) s.setExplodeFactor(patch.explodeFactor);
    if (selectedRegion) s.selectRegion(selectedRegion);
    if (patch.highlightedTransmitter) s.setHighlightedTransmitter(patch.highlightedTransmitter);
    if (patch.activeOverlay) s.setActiveOverlay(patch.activeOverlay);
    if (patch.overlayThreshold !== undefined) s.setOverlayThreshold(patch.overlayThreshold);
    if (patch.hiddenLobes) {
      for (const lobe of patch.hiddenLobes) {
        if (s.visibleLobes.has(lobe)) s.toggleLobe(lobe);
      }
    }
    if (patch.activeTab) s.setActiveTab(patch.activeTab);
  }, []);

  // Store 변경 → URL hash 업데이트 (debounced).
  useEffect(() => {
    const unsub = useBrainStore.subscribe((st) => {
      if (!didInitFromUrl.current) return;
      const hiddenLobes = ALL_LOBES.filter((l) => !st.visibleLobes.has(l));
      scheduleWrite({
        cortexMode: st.cortexMode,
        showWhiteMatter: st.showWhiteMatter,
        showRegionMarkers: st.showRegionMarkers,
        showConnections: st.showConnections,
        showLabels: st.showLabels,
        explodeFactor: st.explodeFactor,
        selectedRegionId: st.selectedRegion?.id ?? null,
        highlightedTransmitter: st.highlightedTransmitter,
        activeOverlay: st.activeOverlay,
        overlayThreshold: st.overlayThreshold,
        hiddenLobes,
        activeTab: st.activeTab,
      });
    });
    return unsub;
  }, []);

  void BRAIN_REGIONS;

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <BrainScene />
      <ControlPanel />
      <InfoPanel />
      <BundleInfoPanel />
      <MesoOverlay />
      <DkHoverLabel />
      <StatusBar />
    </div>
  );
}

function RelationsView() {
  // 관계도 노드 → 3D 분자 모달 크로스링크. MoleculeModal이 페이지 위에
  // portal로 뜨므로 상위에서 상태 보유.
  const [moleculeFor, setMoleculeFor] = useState<Neurotransmitter | null>(null);
  useNavigate(); // react-router 초기화 확인 — 하위 컴포넌트에서 navigate 사용.
  return (
    <>
      <RelationGraphPage onPickTransmitter={setMoleculeFor} />
      <MoleculeModal
        nt={moleculeFor}
        onClose={() => setMoleculeFor(null)}
      />
    </>
  );
}
