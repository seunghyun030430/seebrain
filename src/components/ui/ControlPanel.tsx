import { useState } from 'react';
import { useBrainStore, type CortexMode } from '../../stores/brain-store';
import { LOBE_INFO, BRAIN_REGIONS } from '../../data/brain-regions';
import { TRACT_BUNDLES } from '../../data/tract-bundles';
import type { Lobe } from '../../data/brain-regions';
import { useIsMobile } from '../../hooks/useIsMobile';
import { NeurotransmitterPanel } from './NeurotransmitterPanel';
import { OverlayPanel } from './OverlayPanel';

/**
 * SeeBrain sidebar — tabbed layout.
 *
 * 탭 4개(해부·분자·이미징·시나리오)로 나누어 한 화면에 필요한 컨트롤만
 * 보이게 하고, 각 탭 내부 스크롤을 최소화. 헤더·검색·탭바·푸터는 항상
 * 고정, 탭 콘텐츠만 overflow-y auto.
 */

const CORTICAL_LOBES: Lobe[] = ['frontal', 'parietal', 'temporal', 'occipital', 'insular'];
const DEEP_LOBES: Lobe[] = ['subcortical', 'brainstem', 'cerebellum', 'white_matter'];

const SCENARIOS = [
  { id: 'vision', name: '시각', desc: '빛 → 망막 → LGN → V1 → V2 → V4/V5' },
  { id: 'language', name: '언어', desc: '소리 → A1 → Wernicke → Broca → M1' },
  { id: 'fear', name: '공포', desc: '시각 → FFA → 편도 → 시상하부' },
  { id: 'memory', name: '기억', desc: '피질 → 내후각 → 해마 → 피질' },
  { id: 'motor', name: '운동', desc: 'PFC → SMA → M1 → 척수' },
];

type TabId = 'anatomy' | 'molecules' | 'imaging' | 'scenarios';

const TABS: { id: TabId; label: string }[] = [
  { id: 'anatomy', label: '해부' },
  { id: 'molecules', label: '분자' },
  { id: 'imaging', label: '이미징' },
  { id: 'scenarios', label: '시나리오' },
];

// ── Theme ────────────────────────────────────────────────────────────
const C = {
  bg: 'rgba(10, 12, 22, 0.92)',
  border: 'rgba(255, 255, 255, 0.06)',
  borderStrong: 'rgba(255, 255, 255, 0.1)',
  textPrimary: '#e8ecf5',
  textSecondary: 'rgba(232, 236, 245, 0.58)',
  textMuted: 'rgba(232, 236, 245, 0.38)',
  accent: '#6aa6ff',
  accentSoft: 'rgba(106, 166, 255, 0.14)',
  danger: '#ff9090',
};

export function ControlPanel() {
  const tab = useBrainStore((s) => s.activeTab);
  const setTab = useBrainStore((s) => s.setActiveTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [copyToast, setCopyToast] = useState(false);
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyToast(true);
      setTimeout(() => setCopyToast(false), 1500);
    } catch {
      // clipboard API 거부 시 fallback
      const el = document.createElement('textarea');
      el.value = window.location.href;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopyToast(true);
      setTimeout(() => setCopyToast(false), 1500);
    }
  };

  const selectRegion = useBrainStore((s) => s.selectRegion);
  const searchResults =
    searchQuery.length > 0
      ? BRAIN_REGIONS.filter(
          (r) =>
            r.nameKo.includes(searchQuery) ||
            r.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.abbreviation.toLowerCase().includes(searchQuery.toLowerCase()),
        ).slice(0, 6)
      : [];

  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        maxHeight: 'calc(82vh - 50px)',
        display: 'flex',
        flexDirection: 'column',
        background: C.bg,
        backdropFilter: 'blur(18px)',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        border: `1px solid ${C.border}`,
        borderBottom: 'none',
        color: C.textPrimary,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        zIndex: 100,
        visibility: mobileOpen ? 'visible' : 'hidden',
        opacity: mobileOpen ? 1 : 0,
        pointerEvents: mobileOpen ? 'auto' : 'none',
        transform: mobileOpen ? 'translateY(0)' : 'translateY(12px)',
        transition: 'opacity 0.22s, transform 0.22s, visibility 0.22s',
        paddingBottom: 'env(safe-area-inset-bottom)',
        WebkitOverflowScrolling: 'touch',
      }
    : {
        position: 'absolute',
        top: 16,
        left: 16,
        width: 320,
        maxHeight: 'calc(100vh - 32px - 50px)',
        display: 'flex',
        flexDirection: 'column',
        background: C.bg,
        backdropFilter: 'blur(18px)',
        borderRadius: 16,
        border: `1px solid ${C.border}`,
        color: C.textPrimary,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        zIndex: 100,
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
      };

  return (
    <>
      {isMobile && (
        <>
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? '패널 닫기' : '패널 열기'}
            style={{
              position: 'fixed',
              top: 'max(12px, env(safe-area-inset-top))',
              left: 12,
              zIndex: 110,
              width: 42,
              height: 42,
              borderRadius: 12,
              border: `1px solid ${C.borderStrong}`,
              background: C.bg,
              backdropFilter: 'blur(14px)',
              color: C.textPrimary,
              fontSize: 17,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
          {mobileOpen && (
            <div
              onClick={() => setMobileOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.45)',
                zIndex: 99,
              }}
            />
          )}
        </>
      )}

      <div style={panelStyle}>
        {isMobile && (
          <div
            onClick={() => setMobileOpen(false)}
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '8px 0 4px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 38,
                height: 4,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.22)',
              }}
            />
          </div>
        )}

        {/* Header */}
        <div
          style={{
            padding: '18px 18px 14px',
            borderBottom: `1px solid ${C.border}`,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 19,
                fontWeight: 650,
                color: C.textPrimary,
                letterSpacing: '-0.01em',
              }}
            >
              <span style={{ color: C.accent }}>See</span>Brain
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>
              Human Brain Digital Twin
            </div>
          </div>
          <button
            onClick={copyShareLink}
            title="현재 상태 링크 복사"
            style={{
              padding: '6px 10px',
              fontSize: 11,
              fontWeight: 500,
              borderRadius: 7,
              border: `1px solid ${C.border}`,
              background: copyToast ? C.accentSoft : 'rgba(255,255,255,0.04)',
              color: copyToast ? C.accent : C.textSecondary,
              cursor: 'pointer',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            {copyToast ? '✓ 복사됨' : '🔗 공유'}
          </button>
        </div>

        {/* Search — always visible */}
        <div style={{ padding: '12px 18px', flexShrink: 0 }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="영역 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: 9,
                border: `1px solid ${C.border}`,
                background: 'rgba(255,255,255,0.04)',
                color: C.textPrimary,
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: C.textMuted,
                fontSize: 13,
                pointerEvents: 'none',
              }}
            >
              ⌕
            </div>
          </div>
          {searchResults.length > 0 && (
            <div
              style={{
                marginTop: 8,
                padding: 4,
                background: 'rgba(255,255,255,0.03)',
                borderRadius: 8,
                border: `1px solid ${C.border}`,
              }}
            >
              {searchResults.map((r) => (
                <div
                  key={r.id}
                  onClick={() => {
                    selectRegion(r);
                    setSearchQuery('');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.background =
                      'rgba(255,255,255,0.06)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                  }}
                >
                  <span
                    style={{
                      color: C.textPrimary,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginRight: 8,
                    }}
                  >
                    {r.nameEn}{' '}
                    <span style={{ color: C.textMuted }}>({r.abbreviation})</span>{' '}
                    <span style={{ color: C.textSecondary }}>{r.nameKo}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div
          style={{
            display: 'flex',
            padding: '0 12px',
            gap: 2,
            borderBottom: `1px solid ${C.border}`,
            flexShrink: 0,
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  flex: 1,
                  padding: '10px 4px 11px',
                  border: 'none',
                  background: 'transparent',
                  color: active ? C.textPrimary : C.textSecondary,
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'color 0.15s',
                }}
              >
                {t.label}
                {active && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 10,
                      right: 10,
                      bottom: -1,
                      height: 2,
                      borderRadius: 2,
                      background: C.accent,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab content — only this scrolls */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '14px 18px',
            minHeight: 0,
          }}
        >
          {tab === 'anatomy' && <AnatomyTab />}
          {tab === 'molecules' && (
            <SectionFrame label="신경전달물질">
              <NeurotransmitterPanel />
            </SectionFrame>
          )}
          {tab === 'imaging' && (
            <SectionFrame label="PET / 시냅스 오버레이">
              <OverlayPanel />
            </SectionFrame>
          )}
          {tab === 'scenarios' && <ScenariosTab />}
        </div>

      </div>
    </>
  );
}

// ── Tab: Anatomy ─────────────────────────────────────────────────────
function AnatomyTab() {
  const {
    visibleLobes,
    toggleLobe,
    showConnections,
    toggleConnections,
    showLabels,
    toggleLabels,
    cortexMode,
    setCortexMode,
    showWhiteMatter,
    toggleWhiteMatter,
    showRegionMarkers,
    toggleRegionMarkers,
    showTracts,
    toggleTracts,
    tractBundleVisibility,
    toggleTractBundle,
    highlightedBundleId,
    setHighlightedBundle,
    setHoveredBundle,
  } = useBrainStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SectionFrame label="피질 렌더링">
        <CortexModePill value={cortexMode} onChange={setCortexMode} />
        <div style={{ marginTop: 10 }}>
          <CheckRow
            label="백질 경계"
            value={showWhiteMatter}
            onToggle={toggleWhiteMatter}
          />
          <CheckRow
            label="신경섬유다발 (HCP1065)"
            value={showTracts}
            onToggle={toggleTracts}
          />
          {showTracts && (
            <div
              style={{
                marginTop: 4,
                marginLeft: 10,
                paddingLeft: 8,
                borderLeft: '1px solid rgba(232, 236, 245, 0.12)',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {TRACT_BUNDLES.map((b) => {
                const visible = tractBundleVisibility[b.id] ?? true;
                const focused = highlightedBundleId === b.id;
                const swatch = `rgb(${Math.round(b.color[0] * 255)}, ${Math.round(
                  b.color[1] * 255
                )}, ${Math.round(b.color[2] * 255)})`;
                return (
                  <div
                    key={b.id}
                    // 라벨 영역 클릭 → 포커스 토글 (관련 region 강조).
                    // 가시성 토글은 우측 점 컨트롤로 분리.
                    // 마우스 hover → 라벨 잠깐 프리뷰 (focus 까진 가지 않음).
                    onClick={() => setHighlightedBundle(focused ? null : b.id)}
                    onMouseEnter={() => setHoveredBundle(b.id)}
                    onMouseLeave={() => setHoveredBundle(null)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 6px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 11.5,
                      background: focused ? `${swatch}22` : 'transparent',
                      color: visible
                        ? 'rgba(232, 236, 245, 0.78)'
                        : 'rgba(232, 236, 245, 0.32)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 2,
                          background: swatch,
                          opacity: visible ? 1 : 0.3,
                          boxShadow: focused ? `0 0 8px ${swatch}` : 'none',
                        }}
                      />
                      <span>
                        {b.nameKo} <span style={{ opacity: 0.55 }}>{b.id}</span>
                      </span>
                    </span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTractBundle(b.id);
                      }}
                      title={visible ? '숨기기' : '표시'}
                      style={{
                        fontSize: 10,
                        opacity: 0.6,
                        padding: '0 4px',
                        cursor: 'pointer',
                      }}
                    >
                      {visible ? '●' : '○'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SectionFrame>

      <SectionFrame label="해부학 레이어">
        {CORTICAL_LOBES.map((lobe) => (
          <LobeRow
            key={lobe}
            info={LOBE_INFO[lobe]}
            isOn={visibleLobes.has(lobe)}
            count={BRAIN_REGIONS.filter((r) => r.lobe === lobe).length}
            onToggle={() => toggleLobe(lobe)}
          />
        ))}
        <Divider />
        {DEEP_LOBES.map((lobe) => (
          <LobeRow
            key={lobe}
            info={LOBE_INFO[lobe]}
            isOn={visibleLobes.has(lobe)}
            count={BRAIN_REGIONS.filter((r) => r.lobe === lobe).length}
            onToggle={() => toggleLobe(lobe)}
          />
        ))}
      </SectionFrame>

      <SectionFrame label="오버레이 · 상호작용">
        <CheckRow
          label="영역 마커"
          value={showRegionMarkers}
          onToggle={toggleRegionMarkers}
        />
        <CheckRow label="연결선" value={showConnections} onToggle={toggleConnections} />
        <CheckRow label="라벨" value={showLabels} onToggle={toggleLabels} />
        <div style={{ marginTop: 8 }}>
          <ExplodeSliderRow />
        </div>
      </SectionFrame>
    </div>
  );
}

// ── Tab: Scenarios ───────────────────────────────────────────────────
function ScenariosTab() {
  const {
    isSimulating,
    setSimulating,
    activeScenario,
    setActiveScenario,
    setRegionActivation,
    resetActivations,
  } = useBrainStore();

  const runScenario = (scenarioId: string) => {
    resetActivations();
    setActiveScenario(scenarioId);
    setSimulating(true);

    const pathways: Record<string, { regions: string[]; delays: number[] }> = {
      vision: {
        regions: ['thalamus_L', 'v1_L', 'v2_L', 'v3_L', 'v4_L', 'v5_L', 'it_L', 'fusiform_L'],
        delays: [0, 200, 400, 600, 600, 600, 800, 800],
      },
      language: {
        regions: ['auditory_L', 'wernicke_L', 'angular_L', 'broca_L', 'motor_L'],
        delays: [0, 300, 500, 800, 1100],
      },
      fear: {
        regions: ['v1_L', 'fusiform_L', 'amygdala_L', 'hypothalamus', 'acc_L', 'prefrontal_L'],
        delays: [0, 200, 350, 500, 500, 700],
      },
      memory: {
        regions: ['prefrontal_L', 'entorhinal_L', 'hippocampus_L', 'hippocampus_R', 'parahippocampal_L'],
        delays: [0, 300, 600, 800, 600],
      },
      motor: {
        regions: ['prefrontal_L', 'sma_L', 'premotor_L', 'motor_L', 'putamen_L', 'cerebellum_cortex_L'],
        delays: [0, 200, 400, 600, 300, 500],
      },
    };

    const pathway = pathways[scenarioId];
    if (!pathway) return;
    pathway.regions.forEach((regionId, i) => {
      setTimeout(() => {
        setRegionActivation(regionId, 0.9);
        setTimeout(() => setRegionActivation(regionId, 0.5), 800);
      }, pathway.delays[i]);
    });
    setTimeout(() => setSimulating(false), Math.max(...pathway.delays) + 2000);
  };

  return (
    <SectionFrame
      label="신호 전달 시나리오"
      trailing={
        isSimulating && <span style={{ fontSize: 10, color: C.accent }}>실행 중</span>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {SCENARIOS.map((s) => {
          const active = activeScenario === s.id;
          return (
            <button
              key={s.id}
              onClick={() => !isSimulating && runScenario(s.id)}
              disabled={isSimulating}
              style={{
                padding: '10px 12px',
                textAlign: 'left',
                borderRadius: 10,
                background: active ? C.accentSoft : 'rgba(255,255,255,0.03)',
                border: active ? `1px solid ${C.accent}66` : `1px solid ${C.border}`,
                color: C.textPrimary,
                cursor: isSimulating ? 'not-allowed' : 'pointer',
                opacity: isSimulating && !active ? 0.4 : 1,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                if (!isSimulating && !active)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    'rgba(255,255,255,0.06)';
              }}
              onMouseLeave={(e) => {
                if (!active)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    'rgba(255,255,255,0.03)';
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
              <div
                style={{
                  fontSize: 11,
                  color: C.textSecondary,
                  marginTop: 3,
                  lineHeight: 1.4,
                }}
              >
                {s.desc}
              </div>
            </button>
          );
        })}
      </div>
      {isSimulating && (
        <button
          onClick={resetActivations}
          style={{
            width: '100%',
            padding: 8,
            marginTop: 10,
            borderRadius: 8,
            border: '1px solid rgba(255,144,144,0.3)',
            background: 'rgba(255,144,144,0.08)',
            color: '#ffa0a0',
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          시뮬레이션 정지
        </button>
      )}
    </SectionFrame>
  );
}

// ── Building blocks ──────────────────────────────────────────────────

function SectionFrame({
  label,
  trailing,
  children,
}: {
  label: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: C.textSecondary,
          letterSpacing: '0.02em',
          marginBottom: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>{label}</span>
        {trailing}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Divider() {
  return (
    <div
      style={{
        height: 1,
        background: C.border,
        margin: '8px 4px',
      }}
    />
  );
}

function CortexModePill({
  value,
  onChange,
}: {
  value: CortexMode;
  onChange: (mode: CortexMode) => void;
}) {
  const options: { id: CortexMode; label: string }[] = [
    { id: 'solid', label: '솔리드' },
    { id: 'xray', label: '반투명' },
    { id: 'hidden', label: '숨김' },
  ];
  return (
    <div
      style={{
        display: 'flex',
        gap: 3,
        padding: 3,
        borderRadius: 9,
        background: 'rgba(255,255,255,0.04)',
        border: `1px solid ${C.border}`,
      }}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            style={{
              flex: 1,
              padding: '6px 0',
              borderRadius: 6,
              border: 'none',
              background: active ? C.accent : 'transparent',
              color: active ? '#081020' : C.textSecondary,
              fontSize: 11.5,
              fontWeight: active ? 650 : 500,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ExplodeSliderRow() {
  const explodeFactor = useBrainStore((s) => s.explodeFactor);
  const setExplodeFactor = useBrainStore((s) => s.setExplodeFactor);
  return (
    <div style={{ padding: '4px 2px', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          color: C.textPrimary,
        }}
      >
        <span>분해도</span>
        <span
          style={{
            fontSize: 11,
            color: explodeFactor === 0 ? C.textMuted : C.accent,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {explodeFactor === 0 ? '원위치' : `+${(explodeFactor * 100).toFixed(0)}%`}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.02}
        value={explodeFactor}
        onChange={(e) => setExplodeFactor(Number(e.target.value))}
        style={{ width: '100%', accentColor: C.accent }}
      />
    </div>
  );
}

function CheckRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '7px 6px',
        borderRadius: 7,
        cursor: 'pointer',
        fontSize: 12.5,
        color: value ? C.textPrimary : C.textSecondary,
        transition: 'color 0.15s',
      }}
    >
      <span>{label}</span>
      <div
        style={{
          width: 30,
          height: 17,
          borderRadius: 10,
          background: value ? C.accent : 'rgba(255,255,255,0.14)',
          padding: 2,
          transition: 'background 0.18s',
          display: 'flex',
          justifyContent: value ? 'flex-end' : 'flex-start',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 13,
            height: 13,
            borderRadius: 7,
            background: '#fff',
            boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
          }}
        />
      </div>
    </div>
  );
}

function LobeRow({
  info,
  isOn,
  count,
  onToggle,
}: {
  info: typeof LOBE_INFO[Lobe];
  isOn: boolean;
  count: number;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '6px 6px',
        borderRadius: 7,
        cursor: 'pointer',
        opacity: isOn ? 1 : 0.42,
        transition: 'opacity 0.18s',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'transparent';
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: 2,
          background: info.color,
          opacity: isOn ? 1 : 0.4,
          flexShrink: 0,
        }}
      />
      <span
        style={{
          fontSize: 12.5,
          flex: 1,
          color: C.textPrimary,
          display: 'flex',
          gap: 6,
          alignItems: 'baseline',
          overflow: 'hidden',
        }}
      >
        <span>{info.nameEn}</span>
        <span style={{ color: C.textSecondary, fontSize: 11.5 }}>{info.nameKo}</span>
      </span>
      <span style={{ fontSize: 10.5, color: C.textMuted, fontVariantNumeric: 'tabular-nums' }}>
        {count}
      </span>
    </div>
  );
}
