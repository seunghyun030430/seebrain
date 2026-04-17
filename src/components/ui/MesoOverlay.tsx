import { useBrainStore } from '../../stores/brain-store';

export function MesoOverlay() {
  const { viewScale, mesoRegion, exitMesoView } = useBrainStore();

  if (viewScale !== 'meso' || !mesoRegion) return null;

  return (
    <>
      {/* Back to Macro button */}
      <button
        onClick={exitMesoView}
        style={{
          position: 'absolute',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(10, 10, 30, 0.85)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(100, 150, 255, 0.3)',
          borderRadius: 12,
          color: '#fff',
          padding: '10px 24px',
          fontSize: 13,
          fontFamily: 'system-ui, sans-serif',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 100,
          transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => {
          (e.target as HTMLElement).style.borderColor = 'rgba(100, 150, 255, 0.7)';
          (e.target as HTMLElement).style.background = 'rgba(20, 20, 50, 0.95)';
        }}
        onMouseLeave={(e) => {
          (e.target as HTMLElement).style.borderColor = 'rgba(100, 150, 255, 0.3)';
          (e.target as HTMLElement).style.background = 'rgba(10, 10, 30, 0.85)';
        }}
      >
        <span style={{ fontSize: 16 }}>←</span>
        <span>
          <span style={{ opacity: 0.5, fontSize: 11 }}>Macro View</span>
          <span style={{ margin: '0 8px', opacity: 0.3 }}>|</span>
          <span style={{ fontWeight: 600 }}>
            {mesoRegion.nameKo}
          </span>
          <span style={{ opacity: 0.5, marginLeft: 6, fontSize: 11 }}>
            피질 단면
          </span>
        </span>
      </button>

      {/* View scale badge */}
      <div
        style={{
          position: 'absolute',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(10, 10, 30, 0.7)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(100, 150, 255, 0.15)',
          borderRadius: 8,
          color: '#8899cc',
          padding: '6px 16px',
          fontSize: 11,
          fontFamily: 'system-ui, sans-serif',
          zIndex: 100,
          letterSpacing: 1,
          textTransform: 'uppercase',
        }}
      >
        Meso Scale · 피질 6층 · Double-click layer for detail
      </div>
    </>
  );
}
