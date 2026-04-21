import { useMemo, useState } from 'react';
import { useBrainStore } from '../../stores/brain-store';
import { BRAIN_REGIONS } from '../../data/brain-regions';
import {
  NEUROTRANSMITTERS,
  TRANSMITTER_CLASS_ORDER,
  TRANSMITTER_CLASS_KO,
  TRANSMITTER_CLASS_COLOR,
  getTransmitterById,
  type Neurotransmitter,
} from '../../data/neurotransmitters';
import { PROJECTIONS } from '../../data/projections';
import { useNavigate } from 'react-router-dom';
import { MoleculeModal } from './MoleculeModal';

/**
 * Inline panel that slots into ControlPanel under the anatomy tree.
 * Select a transmitter → every BrainRegion whose `neurotransmitters[]`
 * contains that id lights up (subcortical meshes + procedural blobs).
 * Cortex is left alone in Tier A — its curated neurotransmitter strings
 * are `['glutamate', 'GABA']` for virtually every parcel, so highlighting
 * would paint the whole cortex and say nothing.
 */
export function NeurotransmitterPanel() {
  const highlighted = useBrainStore((s) => s.highlightedTransmitter);
  const setHighlighted = useBrainStore((s) => s.setHighlightedTransmitter);

  // Build "regions per transmitter id" once per mount — cheap (40 × 80).
  const regionCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of BRAIN_REGIONS) {
      for (const ntId of r.neurotransmitters) {
        map.set(ntId, (map.get(ntId) ?? 0) + 1);
      }
    }
    return map;
  }, []);

  // Collapsible class groups — all classes default open; user can hide
  // neuropeptides etc. to keep the list short.
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const cls of TRANSMITTER_CLASS_ORDER) init[cls] = true;
    return init;
  });

  const active = highlighted ? getTransmitterById(highlighted) : undefined;

  // 3D 분자 뷰 모달 — row의 🧪 버튼 클릭 시 set.
  const [moleculeFor, setMoleculeFor] = useState<Neurotransmitter | null>(null);
  const navigate = useNavigate();

  return (
    <div>
      {/* 헤더(섹션 타이틀)은 부모 탭 shell에서 제공 — 여기선 관계도 + clear 액션. */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
          gap: 8,
        }}
      >
        <button
          onClick={() => navigate('/relations')}
          style={{
            background: 'rgba(116, 143, 252, 0.14)',
            border: '1px solid rgba(116, 143, 252, 0.45)',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 10,
            padding: '3px 10px',
            borderRadius: 5,
          }}
        >
          🔗 관계도
        </button>
        {highlighted && (
          <button
            onClick={() => setHighlighted(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#ff9090',
              cursor: 'pointer',
              fontSize: 10,
              padding: 0,
            }}
          >
            선택 해제
          </button>
        )}
      </div>

      {/* Caveat line — mitigates "receptor density ≠ influence" confusion */}
      <div
        style={{
          fontSize: 10.5,
          color: 'rgba(232, 236, 245, 0.45)',
          marginBottom: 10,
          lineHeight: 1.45,
        }}
      >
        교과서 기반 curated 매핑. 정량적 PET 근거는 후속 작업 (Hansen 2022).
      </div>

      {/* Active transmitter summary */}
      {active && (
        <ActiveSummary
          nt={active}
          count={regionCount.get(active.id) ?? 0}
          onOpenMolecule={() => setMoleculeFor(active)}
        />
      )}

      {/* Class-grouped list */}
      {TRANSMITTER_CLASS_ORDER.map((cls) => {
        const group = NEUROTRANSMITTERS.filter((nt) => nt.class === cls);
        if (group.length === 0) return null;
        const isOpen = open[cls];
        return (
          <div key={cls} style={{ marginBottom: 6 }}>
            <div
              onClick={() => setOpen((o) => ({ ...o, [cls]: !o[cls] }))}
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: TRANSMITTER_CLASS_COLOR[cls],
                cursor: 'pointer',
                padding: '4px 2px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
              }}
            >
              <span>{TRANSMITTER_CLASS_KO[cls]}</span>
              <span style={{ opacity: 0.5, fontSize: 9 }}>
                {isOpen ? '▾' : '▸'} {group.length}
              </span>
            </div>
            {isOpen && (
              <div style={{ paddingLeft: 8 }}>
                {group.map((nt) => (
                  <TransmitterRow
                    key={nt.id}
                    nt={nt}
                    count={regionCount.get(nt.id) ?? 0}
                    active={highlighted === nt.id}
                    onClick={() =>
                      setHighlighted(highlighted === nt.id ? null : nt.id)
                    }
                    onOpenMolecule={() => setMoleculeFor(nt)}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}

      <MoleculeModal nt={moleculeFor} onClose={() => setMoleculeFor(null)} />
    </div>
  );
}

function TransmitterRow({
  nt,
  count,
  active,
  onClick,
  onOpenMolecule,
}: {
  nt: Neurotransmitter;
  count: number;
  active: boolean;
  onClick: () => void;
  onOpenMolecule: () => void;
}) {
  const color = TRANSMITTER_CLASS_COLOR[nt.class];
  const hasRegions = count > 0;
  return (
    <div
      onClick={hasRegions ? onClick : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '3px 6px',
        borderRadius: 5,
        cursor: hasRegions ? 'pointer' : 'default',
        opacity: hasRegions ? 1 : 0.35,
        background: active ? `${color}22` : 'transparent',
        border: active ? `1px solid ${color}` : '1px solid transparent',
        transition: 'all 0.15s',
      }}
      onMouseEnter={(e) => {
        if (hasRegions && !active)
          (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)';
      }}
      onMouseLeave={(e) => {
        if (hasRegions && !active)
          (e.currentTarget as HTMLDivElement).style.background = 'transparent';
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: 2,
          background: color,
          flexShrink: 0,
        }}
      />
      <span
        style={{
          fontSize: 11,
          flex: 1,
          color: active ? '#fff' : '#ddd',
          display: 'flex',
          gap: 5,
          alignItems: 'baseline',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
        }}
      >
        <span style={{ fontWeight: 600 }}>{nt.nameEn}</span>
        <span style={{ opacity: 0.7, fontSize: 10.5 }}>{nt.nameKo}</span>
      </span>
      {(nt.pubchemCid || nt.pdbId) && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenMolecule();
          }}
          title="3D 분자 구조 보기"
          aria-label="3D 분자 구조"
          style={{
            border: 'none',
            background: 'transparent',
            padding: '0 4px',
            fontSize: 12,
            cursor: 'pointer',
            opacity: 0.55,
            color: '#ddd',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.opacity = '1';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.opacity = '0.55';
          }}
        >
          🧪
        </button>
      )}
      <span
        style={{
          fontSize: 10,
          opacity: active ? 0.9 : 0.45,
          color: active ? color : undefined,
        }}
      >
        {count}
      </span>
    </div>
  );
}

function ActiveSummary({
  nt,
  count,
  onOpenMolecule,
}: {
  nt: Neurotransmitter;
  count: number;
  onOpenMolecule: () => void;
}) {
  const color = TRANSMITTER_CLASS_COLOR[nt.class];
  const paths = PROJECTIONS.filter((p) => p.transmitter === nt.id);
  return (
    <div
      style={{
        background: `${color}14`,
        border: `1px solid ${color}55`,
        borderRadius: 8,
        padding: '8px 10px',
        marginBottom: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 6,
          marginBottom: 3,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
          {nt.nameEn}
        </span>
        <span style={{ fontSize: 11, opacity: 0.65, color: '#ddd' }}>{nt.nameKo}</span>
      </div>
      <div
        style={{
          fontSize: 10,
          opacity: 0.7,
          marginBottom: 6,
          lineHeight: 1.4,
        }}
      >
        {nt.summary}
      </div>
      <div
        style={{
          display: 'flex',
          gap: 8,
          fontSize: 10,
          opacity: 0.6,
          alignItems: 'center',
        }}
      >
        <span>🔵 신호: {signLabel(nt.sign)}</span>
        <span>📍 {count}개 region</span>
        {(nt.pubchemCid || nt.pdbId) && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenMolecule();
            }}
            style={{
              marginLeft: 'auto',
              border: `1px solid ${color}55`,
              background: `${color}18`,
              color: '#fff',
              fontSize: 10,
              padding: '2px 8px',
              borderRadius: 4,
              cursor: 'pointer',
            }}
          >
            🧪 3D 구조
          </button>
        )}
      </div>
      {nt.sources.length > 0 && (
        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 4 }}>
          <span style={{ opacity: 0.5 }}>출처: </span>
          {nt.sources.slice(0, 2).join(', ')}
          {nt.sources.length > 2 && ` 외 ${nt.sources.length - 2}곳`}
        </div>
      )}
      {paths.length > 0 && (
        <div
          style={{
            marginTop: 6,
            paddingTop: 6,
            borderTop: `1px dashed ${color}33`,
            fontSize: 10,
            opacity: 0.8,
          }}
        >
          <div style={{ opacity: 0.55, marginBottom: 3 }}>
            3D에 표시된 투사 경로 {paths.length}개
          </div>
          {paths.map((p) => (
            <div
              key={p.id}
              style={{ display: 'flex', gap: 6, lineHeight: 1.5 }}
            >
              <span style={{ color }}>●</span>
              <span style={{ color: '#ddd' }}>{p.nameKo}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function signLabel(sign: Neurotransmitter['sign']): string {
  switch (sign) {
    case 'excitatory':
      return '흥분성';
    case 'inhibitory':
      return '억제성';
    case 'modulatory':
      return '조절성';
    case 'mixed':
      return '혼합';
  }
}
