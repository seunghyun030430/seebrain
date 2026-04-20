import { useBrainStore } from '../../stores/brain-store';
import { getRegionById, LOBE_INFO } from '../../data/brain-regions';
import { useIsMobile } from '../../hooks/useIsMobile';

export function InfoPanel() {
  const { selectedRegion, selectRegion, regionActivations } = useBrainStore();
  const isMobile = useIsMobile();

  if (!selectedRegion) return null;

  const lobeInfo = LOBE_INFO[selectedRegion.lobe];
  const activation = regionActivations.get(selectedRegion.id) ?? selectedRegion.defaultActivity;

  // Mobile: full-width sheet anchored to the top below the safe-area so the
  // cortex is still visible at the bottom. Desktop: floating right panel.
  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed',
        top: 'max(12px, env(safe-area-inset-top))',
        left: 64,              // leave room for the ☰ toggle
        right: 12,
        maxHeight: '62vh',
        overflowY: 'auto',
        background: 'rgba(10, 10, 30, 0.97)',
        borderRadius: 14,
        border: `1px solid ${selectedRegion.color}55`,
        color: '#e0e0e0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 0,
        zIndex: 100,
        WebkitOverflowScrolling: 'touch',
      }
    : {
        position: 'absolute',
        top: 16,
        right: 16,
        width: 340,
        maxHeight: 'calc(100vh - 32px)',
        overflowY: 'auto',
        background: 'rgba(10, 10, 30, 0.92)',
        backdropFilter: 'blur(12px)',
        borderRadius: 16,
        border: `1px solid ${selectedRegion.color}40`,
        color: '#e0e0e0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 0,
        zIndex: 100,
      };

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        position: 'relative',
      }}>
        <button
          onClick={() => selectRegion(null)}
          style={{
            position: 'absolute', top: 12, right: 12,
            background: 'rgba(255,255,255,0.1)',
            border: 'none', color: '#888', cursor: 'pointer',
            borderRadius: 8, width: 28, height: 28,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16,
          }}
        >
          ✕
        </button>
        <div style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 12,
          background: `${lobeInfo.color}20`,
          color: lobeInfo.color,
          fontSize: 11,
          fontWeight: 600,
          marginBottom: 8,
        }}>
          {lobeInfo.nameEn} · {lobeInfo.nameKo}
        </div>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
          {selectedRegion.nameEn}
          <span style={{ color: 'rgba(232,236,245,0.5)', fontSize: 17, fontWeight: 600, marginLeft: 8 }}>
            ({selectedRegion.abbreviation})
          </span>
        </h2>
        <div style={{ fontSize: 14, opacity: 0.8, marginTop: 3, color: '#e0e0e0' }}>
          {selectedRegion.nameKo}
        </div>
        {selectedRegion.hemisphere !== 'C' && (
          <span style={{
            fontSize: 11, opacity: 0.5,
            marginTop: 4, display: 'inline-block',
          }}>
            {selectedRegion.hemisphere === 'L' ? '좌반구' : '우반구'}
          </span>
        )}
      </div>

      {/* Activation meter */}
      <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 6 }}>활성화 수준</div>
        <div style={{
          height: 6, borderRadius: 3,
          background: 'rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}>
          <div style={{
            height: '100%',
            width: `${activation * 100}%`,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${selectedRegion.color}88, ${selectedRegion.color})`,
            transition: 'width 0.3s',
          }} />
        </div>
        <div style={{ fontSize: 11, opacity: 0.4, marginTop: 4 }}>
          {(activation * 100).toFixed(0)}% · 뉴런 밀도: {selectedRegion.neuronDensity}K/mm³
        </div>
      </div>

      {/* Functions */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#aaa', marginBottom: 8 }}>주요 기능</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {selectedRegion.functions.map((fn, i) => (
            <span key={i} style={{
              padding: '3px 10px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.06)',
              fontSize: 12,
              color: '#ccc',
            }}>
              {fn}
            </span>
          ))}
        </div>
      </div>

      {/* Connections */}
      {selectedRegion.connections.length > 0 && (
        <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#aaa', marginBottom: 8 }}>
            신경 연결 ({selectedRegion.connections.length})
          </div>
          {selectedRegion.connections.map((conn, i) => {
            const target = getRegionById(conn.targetId);
            if (!target) return null;
            return (
              <div
                key={i}
                onClick={() => selectRegion(target)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.03)',
                  marginBottom: 4,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.08)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)';
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: '#ddd' }}>{target.nameKo}</div>
                  <div style={{ fontSize: 10, opacity: 0.5 }}>
                    {conn.tractName} · {conn.type === 'structural' ? '구조적' : '기능적'}
                  </div>
                </div>
                <div style={{
                  width: 40, height: 4, borderRadius: 2,
                  background: 'rgba(255,255,255,0.1)',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${conn.strength * 100}%`,
                    background: conn.type === 'structural' ? '#88ccff' : '#ffaa44',
                    borderRadius: 2,
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Neurotransmitters */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#aaa', marginBottom: 8 }}>신경전달물질</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {selectedRegion.neurotransmitters.map((nt, i) => {
            const ntColors: Record<string, string> = {
              dopamine: '#ff6b6b',
              serotonin: '#ffd93d',
              GABA: '#6bcb77',
              glutamate: '#4d96ff',
              acetylcholine: '#ff922b',
              norepinephrine: '#cc5de8',
              endorphin: '#ff8787',
              melatonin: '#748ffc',
            };
            return (
              <span key={i} style={{
                padding: '3px 10px',
                borderRadius: 12,
                background: `${ntColors[nt] || '#888'}20`,
                color: ntColors[nt] || '#888',
                fontSize: 11,
                fontWeight: 500,
              }}>
                {nt}
              </span>
            );
          })}
        </div>
      </div>

      {/* Brodmann Areas */}
      {selectedRegion.brodmannAreas.length > 0 && (
        <div style={{ padding: '14px 20px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#aaa', marginBottom: 6 }}>브로드만 영역</div>
          <div style={{ fontSize: 12, opacity: 0.6 }}>
            BA {selectedRegion.brodmannAreas.join(', ')}
          </div>
        </div>
      )}
    </div>
  );
}
