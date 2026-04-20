import { useState } from 'react';
import { useBrainStore, type CortexMode } from '../../stores/brain-store';
import { LOBE_INFO, BRAIN_REGIONS } from '../../data/brain-regions';
import type { Lobe } from '../../data/brain-regions';
import { useIsMobile } from '../../hooks/useIsMobile';
import { NeurotransmitterPanel } from './NeurotransmitterPanel';
import { ReceptorPanel } from './ReceptorPanel';
import { OverlayPanel } from './OverlayPanel';

/**
 * Cortical lobes that live on the cortex surface itself — controlled via
 * the DK atlas paint + region markers. Listed separately from the deep
 * anatomy so the tree reads "Cortex / Deep / Overlays".
 */
const CORTICAL_LOBES: Lobe[] = ['frontal', 'parietal', 'temporal', 'occipital', 'insular'];
const DEEP_LOBES: Lobe[] = ['subcortical', 'brainstem', 'cerebellum', 'white_matter'];

const SCENARIOS = [
  { id: 'vision', name: '시각 경로', desc: '빛 → 망막 → LGN → V1 → V2 → V4/V5', icon: '👁' },
  { id: 'language', name: '언어 경로', desc: '소리 → A1 → Wernicke → Broca → M1', icon: '🗣' },
  { id: 'fear', name: '공포 반응', desc: '시각 → FFA → Amygdala → Hypothalamus', icon: '😨' },
  { id: 'memory', name: '기억 형성', desc: '피질 → 내후각피질 → 해마 → 대뇌피질', icon: '🧠' },
  { id: 'motor', name: '운동 실행', desc: 'PFC → SMA → M1 → 척수 → 근육', icon: '🏃' },
];

export function ControlPanel() {
  const {
    visibleLobes, toggleLobe,
    showConnections, toggleConnections,
    showLabels, toggleLabels,
    cortexMode, setCortexMode,
    showWhiteMatter, toggleWhiteMatter,
    showRegionMarkers, toggleRegionMarkers,
    isSimulating, setSimulating,
    activeScenario, setActiveScenario,
    setRegionActivation, resetActivations,
  } = useBrainStore();

  const [searchQuery, setSearchQuery] = useState('');
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Search regions
  const searchResults = searchQuery.length > 0
    ? BRAIN_REGIONS.filter(r =>
        r.nameKo.includes(searchQuery) ||
        r.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.abbreviation.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 8)
    : [];

  const { selectRegion } = useBrainStore();

  // Run scenario simulation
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
        // Fade down after peak
        setTimeout(() => {
          setRegionActivation(regionId, 0.5);
        }, 800);
      }, pathway.delays[i]);
    });

    // Reset after animation
    setTimeout(() => {
      setSimulating(false);
    }, Math.max(...pathway.delays) + 2000);
  };

  // Mobile = bottom sheet that slides up when opened. Desktop = left
  // sidebar as before. Using absolute + transform so the Canvas isn't
  // reflowed when the panel opens/closes.
  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        maxHeight: '78vh',
        overflowY: 'auto',
        background: 'rgba(10, 10, 30, 0.98)',
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        border: '1px solid rgba(255,255,255,0.08)',
        borderBottom: 'none',
        color: '#e0e0e0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        zIndex: 100,
        // Use opacity + visibility instead of transform so an empty element
        // doesn't get translated by 0px of its own height.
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
        width: 280,
        maxHeight: 'calc(100vh - 32px)',
        overflowY: 'auto',
        background: 'rgba(10, 10, 30, 0.92)',
        backdropFilter: 'blur(12px)',
        borderRadius: 16,
        border: '1px solid rgba(255,255,255,0.08)',
        color: '#e0e0e0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        zIndex: 100,
      };

  const sectionStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
  };

  const sectionHeaderStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    color: '#888',
    marginBottom: 8,
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  };

  return (
    <>
      {/* Mobile: floating toggle button + dim backdrop when the drawer is open */}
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
              width: 44,
              height: 44,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(10, 10, 30, 0.82)',
              backdropFilter: 'blur(10px)',
              color: '#fff',
              fontSize: 18,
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
                background: 'rgba(0, 0, 0, 0.4)',
                zIndex: 99,
              }}
            />
          )}
        </>
      )}

      <div style={panelStyle}>
        {/* Mobile drag handle — visual cue that the sheet is scrollable/dismissable */}
        {isMobile && (
          <div
            onClick={() => setMobileOpen(false)}
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '8px 0 4px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.25)',
              }}
            />
          </div>
        )}

      {/* Title */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#fff' }}>
          <span style={{ color: '#88ccff' }}>See</span>Brain
        </h1>
        <div style={{ fontSize: 11, opacity: 0.4, marginTop: 2 }}>
          Human Brain Digital Twin
        </div>
      </div>

      {/* Search */}
      <div style={sectionStyle}>
        <input
          type="text"
          placeholder="영역 검색... (e.g. 해마, V1, Broca)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'rgba(255,255,255,0.05)',
            color: '#fff',
            fontSize: 13,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        {searchResults.length > 0 && (
          <div style={{ marginTop: 6 }}>
            {searchResults.map(r => (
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
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.08)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                }}
              >
                <span>{r.nameKo}</span>
                <span style={{ opacity: 0.4, fontSize: 10 }}>{r.abbreviation}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Anatomy tree — cortex mode + lobe groups */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <span>해부학 레이어</span>
        </div>

        {/* Cortex group ─────────────────────────────────────────── */}
        <TreeGroupHeader label="피질 (Cortex)" />
        <div style={{ padding: '2px 0 6px 14px' }}>
          <ThreeWayPill
            value={cortexMode}
            onChange={setCortexMode}
          />
          <CheckRow
            label="백질 경계 (White matter)"
            value={showWhiteMatter}
            onToggle={toggleWhiteMatter}
          />
          {CORTICAL_LOBES.map((lobe) => (
            <LobeRow
              key={lobe}
              lobe={lobe}
              info={LOBE_INFO[lobe]}
              isOn={visibleLobes.has(lobe)}
              count={BRAIN_REGIONS.filter((r) => r.lobe === lobe).length}
              onToggle={() => toggleLobe(lobe)}
            />
          ))}
        </div>

        {/* Deep structures group ──────────────────────────────────── */}
        <TreeGroupHeader label="피질하 · 깊이 (Deep)" />
        <div style={{ padding: '2px 0 6px 14px' }}>
          {DEEP_LOBES.map((lobe) => (
            <LobeRow
              key={lobe}
              lobe={lobe}
              info={LOBE_INFO[lobe]}
              isOn={visibleLobes.has(lobe)}
              count={BRAIN_REGIONS.filter((r) => r.lobe === lobe).length}
              onToggle={() => toggleLobe(lobe)}
            />
          ))}
        </div>

        {/* Overlays group ────────────────────────────────────────── */}
        <TreeGroupHeader label="오버레이" />
        <div style={{ padding: '2px 0 6px 14px' }}>
          <CheckRow
            label="Region 마커"
            value={showRegionMarkers}
            onToggle={toggleRegionMarkers}
          />
          <CheckRow
            label="연결선"
            value={showConnections}
            onToggle={toggleConnections}
          />
          <CheckRow
            label="라벨"
            value={showLabels}
            onToggle={toggleLabels}
          />
          <ExplodeSliderRow />
        </div>
      </div>

      {/* Neurotransmitter browser — Tier A (curated) */}
      <NeurotransmitterPanel />

      {/* PET overlay — multi-modality (Hansen receptor PET, malen-D2,
          Tuncel SV2A, future tau / neuroinflammation). */}
      <OverlayPanel />

      {/* Legacy parcel-mode receptor panel (DK 34, Hansen-only). Kept for
          comparison while the overlay system stabilizes. */}
      <ReceptorPanel />

      {/* Scenarios */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <span>신호 전달 시나리오</span>
          {isSimulating && (
            <span style={{ fontSize: 10, color: '#88ccff' }}>실행 중...</span>
          )}
        </div>
        {SCENARIOS.map(s => (
          <div
            key={s.id}
            onClick={() => !isSimulating && runScenario(s.id)}
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              marginBottom: 4,
              cursor: isSimulating ? 'not-allowed' : 'pointer',
              background: activeScenario === s.id
                ? 'rgba(136, 204, 255, 0.1)'
                : 'rgba(255,255,255,0.02)',
              border: activeScenario === s.id
                ? '1px solid rgba(136, 204, 255, 0.3)'
                : '1px solid transparent',
              transition: 'all 0.2s',
              opacity: isSimulating && activeScenario !== s.id ? 0.4 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isSimulating) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.06)';
            }}
            onMouseLeave={(e) => {
              if (activeScenario !== s.id) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.02)';
            }}
          >
            <div style={{ fontSize: 13 }}>
              <span style={{ marginRight: 6 }}>{s.icon}</span>
              {s.name}
            </div>
            <div style={{ fontSize: 10, opacity: 0.5, marginTop: 2, marginLeft: 22 }}>
              {s.desc}
            </div>
          </div>
        ))}
        {isSimulating && (
          <button
            onClick={resetActivations}
            style={{
              width: '100%', padding: '6px', marginTop: 4,
              borderRadius: 6, border: '1px solid rgba(255,100,100,0.3)',
              background: 'rgba(255,100,100,0.1)', color: '#ff8888',
              cursor: 'pointer', fontSize: 12,
            }}
          >
            시뮬레이션 정지
          </button>
        )}
      </div>

      {/* Stats */}
      <div style={{ padding: '12px 16px', fontSize: 10, opacity: 0.3 }}>
        {BRAIN_REGIONS.length} regions · MNI152 space · WebGL
      </div>
      </div>
    </>
  );
}

// ── Tree UI building blocks ──────────────────────────────────────────

function TreeGroupHeader({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: '#6f7aa0',
        marginTop: 8,
        marginBottom: 2,
        paddingLeft: 2,
      }}
    >
      {label}
    </div>
  );
}

function ThreeWayPill({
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
        gap: 4,
        padding: 3,
        borderRadius: 8,
        background: 'rgba(255,255,255,0.06)',
        marginBottom: 6,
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
              padding: '4px 0',
              borderRadius: 5,
              border: 'none',
              background: active ? '#88ccff' : 'transparent',
              color: active ? '#0a0a1a' : '#ccc',
              fontSize: 11,
              fontWeight: active ? 700 : 500,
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
    <div style={{
      padding: '4px 6px', display: 'flex', flexDirection: 'column', gap: 3,
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        fontSize: 12, opacity: 0.9,
      }}>
        <span>분해도 (펼치기)</span>
        <span style={{
          fontSize: 10, opacity: 0.6, fontVariantNumeric: 'tabular-nums',
        }}>
          {explodeFactor === 0 ? '원위치'
            : `+${(explodeFactor * 100).toFixed(0)}%`}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.02}
        value={explodeFactor}
        onChange={(e) => setExplodeFactor(Number(e.target.value))}
        style={{ width: '100%' }}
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
        padding: '4px 6px',
        borderRadius: 6,
        cursor: 'pointer',
        fontSize: 12,
        opacity: value ? 1 : 0.55,
        transition: 'opacity 0.15s',
      }}
    >
      <span>{label}</span>
      <div
        style={{
          width: 28,
          height: 16,
          borderRadius: 8,
          background: value ? '#88ccff' : 'rgba(255,255,255,0.15)',
          padding: 2,
          transition: 'background 0.2s',
          display: 'flex',
          justifyContent: value ? 'flex-end' : 'flex-start',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            background: '#fff',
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
  lobe: Lobe;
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
        gap: 8,
        padding: '4px 6px',
        borderRadius: 6,
        cursor: 'pointer',
        opacity: isOn ? 1 : 0.4,
        transition: 'all 0.2s',
      }}
    >
      <div
        style={{
          width: 10,
          height: 10,
          borderRadius: 3,
          background: info.color,
          opacity: isOn ? 1 : 0.3,
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 12, flex: 1 }}>{info.nameKo}</span>
      <span style={{ fontSize: 10, opacity: 0.4 }}>{count}</span>
    </div>
  );
}
