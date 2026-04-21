import { useEffect, useRef, useState } from 'react';
import { BrainScene } from './components/canvas/BrainScene';
import { InfoPanel } from './components/ui/InfoPanel';
import { ControlPanel } from './components/ui/ControlPanel';
import { MesoOverlay } from './components/ui/MesoOverlay';
import { DkHoverLabel } from './components/ui/DkHoverLabel';
import { StatusBar } from './components/ui/StatusBar';
import { RelationGraphPage } from './components/ui/RelationGraphModal';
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
  // 최초 1회만 URL hash 복원 — 이후는 store 변경 → URL 쓰기 쪽 구독.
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

  // Store 변경 → URL hash 업데이트 (debounced). 모든 해당 state는 한 곳에서
  // 구독하고 scheduleWrite가 내부적으로 200ms debounce.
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

  // Guard: dk synthesized region ids(`dk:L:precentral`)은 BRAIN_REGIONS에
  // 없어 초기화에서 걸리지만, 외부 URL 복원 테스트 용도로 BRAIN_REGIONS
  // 참조를 유지만 해둔다.
  void BRAIN_REGIONS;

  const appView = useBrainStore((s) => s.appView);
  // 관계도 노드 → 3D 분자 모달 크로스링크. MoleculeModal이 관계도 페이지
  // 위에 portal로 뜨므로 상위에서 상태 보유.
  const [moleculeFor, setMoleculeFor] = useState<Neurotransmitter | null>(null);

  if (appView === 'relations') {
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

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <BrainScene />
      <ControlPanel />
      <InfoPanel />
      <MesoOverlay />
      <DkHoverLabel />
      <StatusBar />
    </div>
  );
}
