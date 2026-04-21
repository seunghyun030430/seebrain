import { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, {
  type ForceGraphMethods,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d';
import { BRAIN_REGIONS } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';
import { MoleculeTile } from './MoleculeTile';
import { sourceFor, type StyleId } from '../../utils/molecule-source';
import {
  NEUROTRANSMITTERS,
  TRANSMITTER_CLASS_COLOR,
  TRANSMITTER_CLASS_KO,
  type Neurotransmitter,
} from '../../data/neurotransmitters';
import {
  RELATIONS,
  RELATION_COLOR,
  RELATION_LABEL,
  isDirected,
  type RelationType,
  type TransmitterRelation,
} from '../../data/transmitter-relations';

// linkLabel에서 source→target 키로 원본 relation 객체를 즉시 찾기 위한 인덱스.
// RELATIONS가 정적이라 모듈 로드 시 1회만 구축하면 된다.
const RELATIONS_BY_KEY = new Map<string, TransmitterRelation>(
  RELATIONS.map((r) => [`${r.source}→${r.target}`, r]),
);
import { useIsMobile } from '../../hooks/useIsMobile';

/**
 * Standalone page that plots the curated interaction graph across
 * neurotransmitters + precursors. Node color = class, node size =
 * regions referencing it. Edge color = relation type.
 *
 * Mounted when `appView === 'relations'`; the 뒤로 button flips the
 * store back to `'brain'`. `onPickTransmitter` bubbles a click up so
 * the parent can cross-link to the 3D 분자 modal.
 */

interface NodeDatum extends NodeObject {
  id: string;
  nt: Neurotransmitter;
  /** Regions referencing this transmitter — drives node size. */
  regionCount: number;
}

interface LinkDatum extends LinkObject {
  source: string;
  target: string;
  type: RelationType;
  note: string;
}

interface Props {
  /** Node click → open 3D molecule modal for this transmitter. */
  onPickTransmitter?: (nt: Neurotransmitter) => void;
}

export function RelationGraphPage({ onPickTransmitter }: Props) {
  const isMobile = useIsMobile();
  const setAppView = useBrainStore((s) => s.setAppView);
  const onClose = () => setAppView('brain');
  const fgRef = useRef<ForceGraphMethods<NodeDatum, LinkDatum> | undefined>(
    undefined,
  );

  // 슬라이더·필터 값은 store에 있고 localStorage로 영속 — 여기선 구독만.
  const nodeScale = useBrainStore((s) => s.graphNodeScale);
  const setNodeScale = useBrainStore((s) => s.setGraphNodeScale);
  const linkDistance = useBrainStore((s) => s.graphLinkDistance);
  const setLinkDistance = useBrainStore((s) => s.setGraphLinkDistance);
  const charge = useBrainStore((s) => s.graphCharge);
  const setCharge = useBrainStore((s) => s.setGraphCharge);
  const graphEnabledTypes = useBrainStore((s) => s.graphEnabledTypes);
  const toggleGraphRelationType = useBrainStore((s) => s.toggleGraphRelationType);
  const enabledTypes = useMemo(
    () => new Set(graphEnabledTypes),
    [graphEnabledTypes],
  );

  const [selected, setSelected] = useState<NodeDatum | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const { nodes, links } = useMemo(() => {
    const regionCount = new Map<string, number>();
    for (const r of BRAIN_REGIONS) {
      for (const id of r.neurotransmitters) {
        regionCount.set(id, (regionCount.get(id) ?? 0) + 1);
      }
    }
    // Build an id set and only keep edges whose endpoints both resolve —
    // defends against curation typos in transmitter-relations.ts.
    const byId = new Map(NEUROTRANSMITTERS.map((nt) => [nt.id, nt]));
    const nodeList: NodeDatum[] = NEUROTRANSMITTERS.map((nt) => ({
      id: nt.id,
      nt,
      regionCount: regionCount.get(nt.id) ?? 0,
    }));
    const linkList: LinkDatum[] = RELATIONS.filter(
      (r) => byId.has(r.source) && byId.has(r.target),
    ).map((r) => ({
      source: r.source,
      target: r.target,
      type: r.type,
      note: r.note,
    }));
    return { nodes: nodeList, links: linkList };
  }, []);

  const visibleLinks = useMemo(
    () => links.filter((l) => enabledTypes.has(l.type)),
    [links, enabledTypes],
  );

  const graphData = useMemo(
    () => ({ nodes, links: visibleLinks }),
    [nodes, visibleLinks],
  );

  // Fit graph on mount and after filter changes. The d3 simulation takes a
  // couple seconds to settle; retry a few times so the camera ends up
  // framing the final layout, not a transient one.
  useEffect(() => {
    const timers = [500, 1500, 3000].map((ms) =>
      setTimeout(() => fgRef.current?.zoomToFit(400, 60), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [enabledTypes]);

  // Force 파라미터 실시간 반영 — 슬라이더 조정 시 시뮬레이션을 살짝
  // 재가열(reheat)해 새 평형으로 수렴하게 한다.
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    type ForceFn = { distance?: (d: number) => unknown; strength?: (s: number) => unknown };
    const linkForce = fg.d3Force?.('link') as ForceFn | undefined;
    const chargeForce = fg.d3Force?.('charge') as ForceFn | undefined;
    linkForce?.distance?.(linkDistance);
    chargeForce?.strength?.(charge);
    fg.d3ReheatSimulation?.();
  }, [linkDistance, charge]);

  // Esc → 뇌 페이지로 복귀.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: 'rgb(8,10,14)',
        color: '#e8ecf5',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          color: '#e8ecf5',
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
              신경전달물질 관계도
            </div>
            <div style={{ fontSize: 10, opacity: 0.55, marginTop: 2 }}>
              {nodes.length}개 전달물질 · {links.length}개 관계 (curated)
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="뇌 뷰로 돌아가기"
            style={{
              border: '1px solid rgba(255,255,255,0.15)',
              background: 'rgba(255,255,255,0.06)',
              color: '#eee',
              padding: '5px 12px',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              lineHeight: 1,
            }}
          >
            ← 뇌 뷰
          </button>
        </header>

        {/* Type filter chips */}
        <div
          style={{
            padding: '8px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 10, opacity: 0.45, marginRight: 4 }}>
            관계 유형
          </span>
          {(Object.keys(RELATION_LABEL) as RelationType[]).map((t) => {
            const on = enabledTypes.has(t);
            return (
              <button
                key={t}
                onClick={() => toggleGraphRelationType(t)}
                style={{
                  padding: '3px 9px',
                  fontSize: 10,
                  borderRadius: 12,
                  border: on
                    ? `1px solid ${RELATION_COLOR[t]}`
                    : '1px solid rgba(255,255,255,0.12)',
                  background: on ? `${RELATION_COLOR[t]}22` : 'transparent',
                  color: on ? '#fff' : '#888',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: RELATION_COLOR[t],
                    opacity: on ? 1 : 0.4,
                  }}
                />
                {RELATION_LABEL[t]}
              </button>
            );
          })}
        </div>

        {/* Graph + side panel */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
          <GraphCanvas
            fgRef={fgRef}
            data={graphData}
            nodeScale={nodeScale}
            onSelectNode={setSelected}
            selectedId={selected?.id ?? null}
          />

          {/* 설정 패널 토글 + 3 슬라이더 */}
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              zIndex: 5,
              fontSize: 10,
            }}
          >
            <button
              onClick={() => setShowSettings((v) => !v)}
              style={{
                padding: '4px 10px',
                fontSize: 10,
                borderRadius: 5,
                border: '1px solid rgba(255,255,255,0.15)',
                background: showSettings
                  ? 'rgba(120,180,255,0.18)'
                  : 'rgba(20,24,34,0.85)',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              ⚙ 설정
            </button>
            {showSettings && (
              <div
                style={{
                  marginTop: 6,
                  padding: 10,
                  width: 220,
                  background: 'rgba(20,24,34,0.95)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <SliderRow
                  label="노드 크기"
                  value={nodeScale}
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  format={(v) => `${v.toFixed(1)}×`}
                  onChange={setNodeScale}
                />
                <SliderRow
                  label="연결 거리"
                  value={linkDistance}
                  min={20}
                  max={200}
                  step={5}
                  format={(v) => `${v}`}
                  onChange={setLinkDistance}
                />
                <SliderRow
                  label="반발력"
                  value={-charge}
                  min={10}
                  max={300}
                  step={10}
                  format={(v) => `${v}`}
                  onChange={(v) => setCharge(-v)}
                />
                <button
                  onClick={() => fgRef.current?.zoomToFit(400, 60)}
                  style={{
                    padding: '4px 8px',
                    fontSize: 10,
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.12)',
                    background: 'rgba(255,255,255,0.04)',
                    color: '#ddd',
                    cursor: 'pointer',
                  }}
                >
                  화면에 맞춤
                </button>
              </div>
            )}
          </div>
          {!isMobile && selected && (
            <SidePanel
              node={selected}
              onClose={() => setSelected(null)}
              onOpenMolecule={(nt) => {
                if (onPickTransmitter) onPickTransmitter(nt);
              }}
            />
          )}
        </div>

        {/* Mobile bottom sheet for selection */}
        {isMobile && selected && (
          <MobileBottomSheet
            node={selected}
            onClose={() => setSelected(null)}
            onOpenMolecule={() => {
              if (onPickTransmitter) onPickTransmitter(selected.nt);
            }}
          />
        )}

        {/* Legend (class colours) */}
        <footer
          style={{
            padding: '6px 16px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            fontSize: 9,
            opacity: 0.8,
            color: '#e8ecf5',
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <span style={{ opacity: 0.55 }}>클래스</span>
          {(Object.keys(TRANSMITTER_CLASS_COLOR) as Array<
            keyof typeof TRANSMITTER_CLASS_COLOR
          >).map((cls) => (
            <span
              key={cls}
              style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: TRANSMITTER_CLASS_COLOR[cls],
                }}
              />
              {TRANSMITTER_CLASS_KO[cls]}
            </span>
          ))}
        </footer>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function GraphCanvas({
  fgRef,
  data,
  nodeScale,
  onSelectNode,
  selectedId,
}: {
  fgRef: React.MutableRefObject<
    ForceGraphMethods<NodeDatum, LinkDatum> | undefined
  >;
  data: { nodes: NodeDatum[]; links: LinkDatum[] };
  nodeScale: number;
  onSelectNode: (n: NodeDatum | null) => void;
  selectedId: string | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 800, h: 600 });

  // ForceGraph2D needs explicit pixel width/height; observe the container.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Highlight neighbours of the selected node.
  const { highlightNodes, highlightLinks } = useMemo(() => {
    const hn = new Set<string>();
    const hl = new Set<LinkDatum>();
    if (selectedId) {
      hn.add(selectedId);
      for (const l of data.links) {
        const s = typeof l.source === 'object' ? (l.source as NodeDatum).id : l.source;
        const t = typeof l.target === 'object' ? (l.target as NodeDatum).id : l.target;
        if (s === selectedId || t === selectedId) {
          hl.add(l);
          hn.add(s as string);
          hn.add(t as string);
        }
      }
    }
    return { highlightNodes: hn, highlightLinks: hl };
  }, [selectedId, data.links]);

  return (
    <div ref={containerRef} style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <ForceGraph2D<NodeDatum, LinkDatum>
        ref={fgRef}
        width={size.w}
        height={size.h}
        graphData={data}
        backgroundColor="rgb(12,14,20)"
        nodeRelSize={8 * nodeScale}
        nodeVal={(n) => 2 + Math.min(n.regionCount, 40) * 0.2}
        d3VelocityDecay={0.35}
        cooldownTime={2500}
        d3AlphaDecay={0.03}
        enableNodeDrag={true}
        nodeLabel={(n) => {
          // react-force-graph는 label을 innerHTML로 넣으므로 inline style로
          // 감싸서 다크테마에서도 또렷하게 보이도록 직접 색을 지정한다
          // (기본 tooltip은 흰 배경이라 다크모드에서 가독성 깨짐).
          return (
            `<div style="` +
            `color:#fff;background:rgba(20,24,34,0.95);` +
            `padding:6px 10px;border-radius:6px;` +
            `border:1px solid rgba(255,255,255,0.18);` +
            `font-size:11px;line-height:1.5;` +
            `font-family:ui-sans-serif,system-ui,sans-serif;` +
            `box-shadow:0 4px 14px rgba(0,0,0,0.4);">` +
            `<b>${n.nt.nameEn}</b> <span style="opacity:0.6">${n.nt.nameKo}</span><br/>` +
            `<span style="opacity:0.7">${TRANSMITTER_CLASS_KO[n.nt.class]} · ${n.regionCount}개 region</span>` +
            `</div>`
          );
        }}
        linkLabel={(l) => {
          // 합성/대사 엣지는 효소·기전·화학식까지 노출해 교과서 수준의
          // 정보를 한 툴팁에 담는다. 그 외 관계(공동방출/길항/수용체)는
          // 간단한 note만.
          // ForceGraph는 시뮬레이션 후 source/target을 노드 객체로 대체하므로
          // id 양쪽 형태를 모두 수용.
          const sid = typeof l.source === 'object' ? (l.source as NodeDatum).id : l.source;
          const tid = typeof l.target === 'object' ? (l.target as NodeDatum).id : l.target;
          const r = RELATIONS_BY_KEY.get(`${sid}→${tid}`);
          const enzyme = r?.enzyme;
          const mechanism = r?.mechanism;
          const equation = r?.equation;
          return (
            `<div style="` +
            `color:#fff;background:rgba(20,24,34,0.95);` +
            `padding:8px 12px;border-radius:6px;` +
            `border:1px solid rgba(255,255,255,0.18);` +
            `font-size:11px;line-height:1.55;max-width:360px;` +
            `font-family:ui-sans-serif,system-ui,sans-serif;` +
            `box-shadow:0 4px 14px rgba(0,0,0,0.4);">` +
            `<b style="color:${RELATION_COLOR[l.type]}">${RELATION_LABEL[l.type]}</b>` +
            ` <span style="opacity:0.6">· ${l.note}</span>` +
            (enzyme
              ? `<div style="margin-top:4px"><span style="opacity:0.55">효소 </span><b>${enzyme}</b></div>`
              : '') +
            (mechanism
              ? `<div><span style="opacity:0.55">기전 </span>${mechanism}</div>`
              : '') +
            (equation
              ? `<div style="margin-top:4px;padding:4px 6px;background:rgba(255,255,255,0.06);border-radius:4px;font-family:ui-monospace,SFMono-Regular,monospace;font-size:10.5px">${equation}</div>`
              : '') +
            `</div>`
          );
        }}
        nodeCanvasObjectMode={() => 'after'}
        nodeCanvasObject={(n, ctx, scale) => {
          if (scale < 1.3) return; // label only when zoomed in
          const label = n.nt.nameEn;
          const fontSize = 10 / scale;
          ctx.font = `${fontSize}px ui-sans-serif, system-ui, sans-serif`;
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          const r =
            8 * nodeScale * Math.sqrt(2 + Math.min(n.regionCount, 40) * 0.2);
          ctx.fillText(label, n.x ?? 0, (n.y ?? 0) + r + 2);
        }}
        nodeColor={(n) => {
          const base = TRANSMITTER_CLASS_COLOR[n.nt.class];
          if (!selectedId) return base;
          return highlightNodes.has(n.id) ? base : `${base}33`;
        }}
        linkColor={(l) => {
          const base = RELATION_COLOR[l.type];
          if (!selectedId) return base;
          return highlightLinks.has(l) ? base : `${base}22`;
        }}
        linkWidth={(l) => (highlightLinks.has(l) ? 2.4 : 1)}
        linkDirectionalArrowLength={(l) => (isDirected(l.type) ? 5 : 0)}
        linkDirectionalArrowRelPos={0.85}
        linkDirectionalParticles={(l) => (highlightLinks.has(l) ? 3 : 0)}
        linkDirectionalParticleSpeed={0.005}
        onNodeClick={(n) => onSelectNode(n)}
        onBackgroundClick={() => onSelectNode(null)}
        onNodeDragEnd={(n) => {
          // 드래그 후 제자리 고정 — 시뮬레이션 반발력에 밀리지 않게 해서
          // 스크롤 중 노드가 더 이상 살랑대지 않는다(= 버벅임 체감 감소).
          n.fx = n.x;
          n.fy = n.y;
        }}
        cooldownTicks={120}
        warmupTicks={40}
        onEngineStop={() => fgRef.current?.zoomToFit(400, 60)}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function SidePanel({
  node,
  onClose,
  onOpenMolecule,
}: {
  node: NodeDatum;
  onClose: () => void;
  onOpenMolecule: (nt: Neurotransmitter) => void;
}) {
  const color = TRANSMITTER_CLASS_COLOR[node.nt.class];
  const neighbors = useMemo(() => computeNeighbors(node.id), [node.id]);

  // 갤러리용 고유 노드 목록 — 선택 노드 + 이웃 (중복 제거), 3D 구조가
  // 있는 것만. PDB/CID 둘 다 없으면 타일을 만들어봐야 비어있다.
  const galleryNodes = useMemo(() => {
    const seen = new Set<string>();
    const out: Neurotransmitter[] = [];
    const push = (n: Neurotransmitter) => {
      if (seen.has(n.id)) return;
      seen.add(n.id);
      if (sourceFor(n)) out.push(n);
    };
    push(node.nt);
    for (const n of neighbors) push(n.other);
    return out;
  }, [node, neighbors]);

  // 갤러리 스타일·크기 — 타일 스타일은 기본 ball-stick.
  const [tileStyle, setTileStyle] = useState<StyleId>('ball-stick');
  const [tileHeight, setTileHeight] = useState(170);

  return (
    <aside
      style={{
        width: 380,
        borderLeft: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(14,16,22,0.96)',
        padding: '14px 16px',
        overflowY: 'auto',
        flexShrink: 0,
        // 기본 글자색을 명시하지 않으면 브라우저 기본(검정)으로 떨어져서
        // 다크 배경에서 안 보인다. 요약·연결 관계 목록 전부 이 상속에 의존.
        color: '#e8ecf5',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
            {node.nt.nameEn}
          </div>
          <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>
            {node.nt.nameKo}
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: '#888',
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          ✕
        </button>
      </div>

      <div
        style={{
          marginTop: 10,
          padding: '6px 10px',
          background: `${color}18`,
          border: `1px solid ${color}55`,
          borderRadius: 6,
          fontSize: 11,
          lineHeight: 1.5,
        }}
      >
        {node.nt.summary}
      </div>

      {/* 연결된 분자 3D 갤러리 — 각 타일은 독립적으로 드래그 회전, 휠 확대.
          클릭 시 부모의 onOpenMolecule로 전달 → 풀 모달 오픈. */}
      {galleryNodes.length > 0 && (
        <section style={{ marginTop: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: 10, opacity: 0.55 }}>
              연결된 분자 ({galleryNodes.length})
            </span>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(['ball-stick', 'stick', 'sphere', 'cartoon'] as StyleId[]).map(
                (s) => {
                  const active = tileStyle === s;
                  return (
                    <button
                      key={s}
                      onClick={() => setTileStyle(s)}
                      style={{
                        fontSize: 9,
                        padding: '2px 6px',
                        borderRadius: 3,
                        border: active
                          ? '1px solid #88ccff'
                          : '1px solid rgba(255,255,255,0.12)',
                        background: active
                          ? 'rgba(120,180,255,0.18)'
                          : 'rgba(255,255,255,0.04)',
                        color: active ? '#fff' : '#bbb',
                        cursor: 'pointer',
                      }}
                    >
                      {STYLE_LABEL_KO[s]}
                    </button>
                  );
                },
              )}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 9,
              opacity: 0.55,
              marginBottom: 6,
            }}
          >
            <span>타일 크기</span>
            <input
              type="range"
              min={120}
              max={280}
              step={10}
              value={tileHeight}
              onChange={(e) => setTileHeight(Number(e.target.value))}
              style={{ flex: 1 }}
            />
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {tileHeight}px
            </span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 8,
            }}
          >
            {galleryNodes.map((nt) => (
              <MoleculeTile
                key={nt.id}
                nt={nt}
                style={tileStyle}
                highlighted={nt.id === node.id}
                height={tileHeight}
                onOpen={() => onOpenMolecule(nt)}
              />
            ))}
          </div>
        </section>
      )}

      <div style={{ marginTop: 14, fontSize: 10, opacity: 0.75 }}>
        <div style={{ opacity: 0.5, marginBottom: 4 }}>연결 관계</div>
        {neighbors.length === 0 && (
          <div style={{ opacity: 0.45 }}>(현재 필터에서 연결 없음)</div>
        )}
        {neighbors.map((n, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              gap: 6,
              padding: '3px 0',
              alignItems: 'baseline',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: RELATION_COLOR[n.type],
                flexShrink: 0,
                alignSelf: 'center',
              }}
            />
            <span style={{ color: '#fff', fontWeight: 600 }}>
              {n.other.nameEn}
            </span>
            <span style={{ opacity: 0.6 }}>· {RELATION_LABEL[n.type]}</span>
            <span style={{ opacity: 0.5, fontSize: 9, marginLeft: 'auto' }}>
              {n.direction}
            </span>
          </div>
        ))}
      </div>

      {(node.nt.pubchemCid || node.nt.pdbId) && (
        <button
          onClick={() => onOpenMolecule(node.nt)}
          style={{
            marginTop: 12,
            width: '100%',
            padding: '6px 10px',
            fontSize: 11,
            borderRadius: 6,
            border: `1px solid ${color}55`,
            background: `${color}18`,
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          🧪 3D 분자 구조 보기 (전체 화면)
        </button>
      )}
    </aside>
  );
}

const STYLE_LABEL_KO: Record<StyleId, string> = {
  'ball-stick': '볼·스틱',
  stick: '스틱',
  sphere: '공간',
  cartoon: '리본',
};

function MobileBottomSheet({
  node,
  onClose,
  onOpenMolecule,
}: {
  node: NodeDatum;
  onClose: () => void;
  onOpenMolecule: () => void;
}) {
  const color = TRANSMITTER_CLASS_COLOR[node.nt.class];
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        maxHeight: '45vh',
        overflowY: 'auto',
        background: 'rgba(14,16,22,0.98)',
        borderTop: `2px solid ${color}`,
        padding: '10px 14px 14px',
        color: '#e8ecf5',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{node.nt.nameEn}</div>
          <div style={{ fontSize: 10, opacity: 0.55 }}>{node.nt.nameKo}</div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: '#888',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
      <div style={{ fontSize: 11, marginTop: 6, opacity: 0.8 }}>
        {node.nt.summary}
      </div>
      {(node.nt.pubchemCid || node.nt.pdbId) && (
        <button
          onClick={onOpenMolecule}
          style={{
            marginTop: 10,
            width: '100%',
            padding: '6px 10px',
            fontSize: 11,
            borderRadius: 6,
            border: `1px solid ${color}55`,
            background: `${color}18`,
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          🧪 3D 분자 구조 보기
        </button>
      )}
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 10,
          opacity: 0.7,
          marginBottom: 2,
        }}
      >
        <span>{label}</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%' }}
      />
    </div>
  );
}

function computeNeighbors(id: string) {
  const byId = new Map(NEUROTRANSMITTERS.map((nt) => [nt.id, nt]));
  const out: {
    other: Neurotransmitter;
    type: RelationType;
    direction: string;
  }[] = [];
  for (const r of RELATIONS) {
    if (r.source === id) {
      const other = byId.get(r.target);
      if (other)
        out.push({
          other,
          type: r.type,
          direction: isDirected(r.type) ? '→' : '↔',
        });
    } else if (r.target === id) {
      const other = byId.get(r.source);
      if (other)
        out.push({
          other,
          type: r.type,
          direction: isDirected(r.type) ? '←' : '↔',
        });
    }
  }
  return out;
}
