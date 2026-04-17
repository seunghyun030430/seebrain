import { BrainScene } from './components/canvas/BrainScene';
import { InfoPanel } from './components/ui/InfoPanel';
import { ControlPanel } from './components/ui/ControlPanel';
import { MesoOverlay } from './components/ui/MesoOverlay';
import { DkHoverLabel } from './components/ui/DkHoverLabel';

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <BrainScene />
      <ControlPanel />
      <InfoPanel />
      <MesoOverlay />
      <DkHoverLabel />
    </div>
  );
}
