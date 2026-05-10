import { useBrainStore } from '../../stores/brain-store';
import { TRACT_BUNDLE_BY_ID } from '../../data/tract-bundles';
import { getRegionById } from '../../data/brain-regions';
import { useIsMobile } from '../../hooks/useIsMobile';

/**
 * 사용자가 ControlPanel 에서 번들을 포커스 (`highlightedBundleId`) 했을 때
 * 우측에 뜨는 정보 패널.  region [InfoPanel](./InfoPanel.tsx) 과 같은 톤·
 * 위치·반응형 분기를 따른다 — 동시에 region 도 선택돼 있다면 region
 * InfoPanel 이 우선이고 이 패널은 그 옆/아래로 떨어지지 않게 mutually
 * exclusive 로 둔다 (selectedRegion 없을 때만 표시).
 */
export function BundleInfoPanel() {
  const highlightedBundleId = useBrainStore((s) => s.highlightedBundleId);
  const setHighlightedBundle = useBrainStore((s) => s.setHighlightedBundle);
  const selectRegion = useBrainStore((s) => s.selectRegion);
  const selectedRegion = useBrainStore((s) => s.selectedRegion);
  const isMobile = useIsMobile();

  if (!highlightedBundleId) return null;
  // region 패널이 열려있으면 양보 — UI 가 너무 빽빽해진다.
  if (selectedRegion) return null;
  const def = TRACT_BUNDLE_BY_ID[highlightedBundleId];
  if (!def) return null;

  const swatch = `rgb(${Math.round(def.color[0] * 255)}, ${Math.round(
    def.color[1] * 255,
  )}, ${Math.round(def.color[2] * 255)})`;

  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed',
        top: 'max(12px, env(safe-area-inset-top))',
        left: 64,
        right: 12,
        maxHeight: '62vh',
        overflowY: 'auto',
        background: 'rgba(10, 10, 30, 0.97)',
        borderRadius: 14,
        border: `1px solid ${swatch}55`,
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
        border: `1px solid ${swatch}40`,
        color: '#e0e0e0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 0,
        zIndex: 100,
      };

  return (
    <div style={panelStyle}>
      <div
        style={{
          padding: '20px 20px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          position: 'relative',
        }}
      >
        <button
          onClick={() => setHighlightedBundle(null)}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            color: '#888',
            cursor: 'pointer',
            borderRadius: 8,
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
          }}
        >
          ✕
        </button>
        <div
          style={{
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: 12,
            background: `${swatch}22`,
            color: swatch,
            fontSize: 11,
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          White matter · 백질 섬유다발
        </div>
        <h2
          style={{
            margin: 0,
            fontSize: 22,
            fontWeight: 700,
            color: '#fff',
            lineHeight: 1.2,
          }}
        >
          {def.nameEn}
          <span
            style={{
              color: 'rgba(232,236,245,0.5)',
              fontSize: 17,
              fontWeight: 600,
              marginLeft: 8,
            }}
          >
            ({def.id})
          </span>
        </h2>
        <div style={{ fontSize: 14, opacity: 0.8, marginTop: 3, color: '#e0e0e0' }}>
          {def.nameKo}
        </div>
      </div>

      {/* 출처 / 라이선스 */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontSize: 11, opacity: 0.55, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
          출처
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.55, opacity: 0.85 }}>
          HCP1065 Population-averaged Tractography Atlas
          <br />
          <span style={{ opacity: 0.65 }}>Yeh, F.-C. (2022) · 1,065 HCP 청년</span>
          <br />
          <span style={{ opacity: 0.65 }}>ICBM 2009a Nonlinear Asymmetric → MNI305 affine 적용</span>
        </div>
        <div style={{ fontSize: 10, opacity: 0.5, marginTop: 8 }}>
          CC BY-SA 4.0 · WU-Minn HCP open access
        </div>
      </div>

      {/* 연결 영역 */}
      <div style={{ padding: '14px 20px' }}>
        <div style={{ fontSize: 11, opacity: 0.55, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
          연결 영역 ({def.associatedRegionIds.length})
        </div>
        {def.associatedRegionIds.length === 0 ? (
          <div style={{ fontSize: 12, opacity: 0.65, lineHeight: 1.5 }}>
            거의 모든 피질 영역을 잇는 commissural 다발이라 특정 영역과
            의 연관을 단언하지 않습니다.
          </div>
        ) : (
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {def.associatedRegionIds.map((rid) => {
              const r = getRegionById(rid);
              return (
                <li
                  key={rid}
                  onClick={() => r && selectRegion(r)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    cursor: r ? 'pointer' : 'default',
                    color: r ? 'rgba(232,236,245,0.85)' : 'rgba(232,236,245,0.4)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>
                    {r ? r.nameKo : rid}
                    {r && (
                      <span style={{ opacity: 0.55, marginLeft: 6, fontSize: 11 }}>
                        {r.nameEn}
                      </span>
                    )}
                  </span>
                  {r?.abbreviation && (
                    <span style={{ opacity: 0.45, fontSize: 11 }}>{r.abbreviation}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div style={{ fontSize: 10, opacity: 0.4, marginTop: 10, lineHeight: 1.5 }}>
          영역명을 클릭하면 region 패널로 전환됩니다.
        </div>
      </div>
    </div>
  );
}
