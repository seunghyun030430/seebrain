import { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, {
  type ForceGraphMethods,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d';
import { BRAIN_REGIONS } from '../../data/brain-regions';
import { useNavigate } from 'react-router-dom';
import { useBrainStore } from '../../stores/brain-store';
import { MoleculeTile } from './MoleculeTile';
import { sourceFor, type StyleId } from '../../utils/molecule-source';
import { GRAPH_PRESETS, getPresetById } from '../../data/graph-presets';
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
  const navigate = useNavigate();
  const onClose = () => navigate('/');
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
  const hubMode = useBrainStore((s) => s.graphHubMode);
  const setHubMode = useBrainStore((s) => s.setGraphHubMode);
  const activePresetId = useBrainStore((s) => s.graphPresetId);
  const setActivePresetId = useBrainStore((s) => s.setGraphPresetId);

  // 검색 점프 — 입력된 이름과 일치하는 노드로 카메라 이동 + 선택.
  // 애니메이션 duration > 0는 엔진이 돌고 있을 때 force-graph에서 제대로
  // 동작하지 않아(중간에 transform이 덮임) 순간 점프로 간다.
  const jumpToNode = (n: NodeDatum) => {
    const fg = fgRef.current;
    if (fg && n.x != null && n.y != null) {
      fg.centerAt(n.x, n.y, 0);
      fg.zoom(2.2, 0);
    }
    setSelected(n);
  };

  const activePreset = getPresetById(activePresetId);
  // 프리셋이 걸려 있으면 비회원 노드는 dim — Set으로 O(1) 조회.
  const presetNodeSet = useMemo(
    () => (activePreset ? new Set(activePreset.nodes) : null),
    [activePreset],
  );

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

  // 관계 유형 필터는 graphData에서 링크를 빼지 않는다. 빼면 force-graph가
  // 시뮬레이션을 재가열(reheat)해 노드가 매번 출렁이고, 반복하면 반발력
  // 누적으로 노드가 계속 멀어진다. 대신 linkVisibility/linkColor를 써서
  // 레이아웃은 그대로 두고 시각만 감춘다.
  const graphData = useMemo(
    () => ({ nodes, links }),
    [nodes, links],
  );

  // 초기 1회 fit. 필터 토글은 레이아웃을 건드리지 않으므로 재-fit 불필요.
  useEffect(() => {
    const timers = [500, 1500, 3000].map((ms) =>
      setTimeout(() => fgRef.current?.zoomToFit(400, 60), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  // Force 파라미터 실시간 반영 — 슬라이더 조정 시 시뮬레이션을 살짝
  // 재가열(reheat)해 새 평형으로 수렴하게 한다. 노드 fx/fy를 null로 풀어
  // 고정된 드래그 위치를 해제하는데, react-hooks/immutability는 이를
  // "effect 밖의 값 mutate"로 경고한다 — d3-force는 설계상 이 속성을 직접
  // mutate로 제어하므로 의도적으로 무시.
  // eslint-disable-next-line react-hooks/immutability
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    type ForceFn = { distance?: (d: number) => unknown; strength?: (s: number) => unknown };
    const linkForce = fg.d3Force?.('link') as ForceFn | undefined;
    const chargeForce = fg.d3Force?.('charge') as ForceFn | undefined;
    linkForce?.distance?.(linkDistance);
    chargeForce?.strength?.(charge);
    // 드래그 후 fx/fy로 고정된 노드는 force에 반응하지 않는다. 슬라이더
    // 변경은 "재배치" 의사표시이므로 모든 노드의 고정을 푼 뒤 재가열.
    // (참조: onNodeDragEnd에서 fx/fy를 채우는 로직). d3-force는 설계상
    // 이 두 속성을 소비자가 직접 mutate하여 "pin/unpin"을 제어하므로
    // hooks/immutability 경고는 의도적으로 무시.
    type Fixable = { fx?: number | null; fy?: number | null };
    for (const n of nodes as unknown as Fixable[]) {
      // eslint-disable-next-line react-hooks/immutability
      n.fx = null;
      // eslint-disable-next-line react-hooks/immutability
      n.fy = null;
    }
    fg.d3ReheatSimulation?.();
  }, [linkDistance, charge, nodes]);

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
        {/* Header — 모바일은 제목줄 + 검색/프리셋줄로 2행 스택. */}
        <header
          style={{
            padding: isMobile ? '8px 10px' : '12px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: isMobile ? 6 : 12,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: isMobile ? 12 : 14,
                  fontWeight: 700,
                  color: '#fff',
                }}
              >
                신경전달물질 관계도
              </div>
              <div style={{ fontSize: 10, opacity: 0.55, marginTop: 2 }}>
                {nodes.length}개 전달물질 · {links.length}개 관계
              </div>
            </div>
            {isMobile && (
              <button
                onClick={onClose}
                aria-label="뇌 뷰로 돌아가기"
                style={{
                  border: '1px solid rgba(255,255,255,0.15)',
                  background: 'rgba(255,255,255,0.06)',
                  color: '#eee',
                  padding: '5px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                ←
              </button>
            )}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flex: isMobile ? undefined : 1,
              justifyContent: isMobile ? 'stretch' : 'flex-end',
              flexWrap: 'wrap',
            }}
          >
            <SearchBox nodes={nodes} onPick={jumpToNode} fullWidth={isMobile} />
            <PresetPicker
              activeId={activePresetId}
              onChange={setActivePresetId}
              fullWidth={isMobile}
            />
            {!isMobile && (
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
            )}
          </div>
        </header>

        {/* 활성 프리셋 요약 — 프리셋 선택 시 한 줄 설명 + 해제 */}
        {activePreset && (
          <div
            style={{
              padding: '6px 16px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 11,
              background: 'rgba(120,180,255,0.07)',
              flexShrink: 0,
            }}
          >
            <span style={{ fontWeight: 600 }}>
              {activePreset.emoji} {activePreset.nameKo}
            </span>
            <span style={{ opacity: 0.75, flex: 1, lineHeight: 1.5 }}>
              {activePreset.description}
            </span>
            <button
              onClick={() => setActivePresetId(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#ff9090',
                fontSize: 10,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              해제
            </button>
          </div>
        )}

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
          <button
            onClick={() => setHubMode(!hubMode)}
            title="선택 노드 + 이웃을 그래프 위에 3D 분자로 오버레이"
            style={{
              padding: '3px 10px',
              fontSize: 10,
              borderRadius: 12,
              border: hubMode
                ? '1px solid #88ccff'
                : '1px solid rgba(255,255,255,0.12)',
              background: hubMode
                ? 'rgba(120,180,255,0.18)'
                : 'transparent',
              color: hubMode ? '#fff' : '#888',
              cursor: 'pointer',
              marginRight: 8,
            }}
          >
            🧬 허브 뷰
          </button>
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
            enabledTypes={enabledTypes}
            presetNodeSet={presetNodeSet}
            onSelectNode={setSelected}
            selectedId={selected?.id ?? null}
          />

          {/* 허브 뷰 오버레이 — 선택 노드 + 이웃 최대 9개를 3D 타일로 찍어
              그래프 위에 띄운다. rAF로 매 프레임 타일 위치를 갱신해 팬·줌
              ·시뮬레이션 틱을 따라가게 한다. */}
          {hubMode && selected && (
            <HubOverlay
              fgRef={fgRef}
              selectedId={selected.id}
              allNodes={nodes}
              onPick={(nt) => onPickTransmitter?.(nt)}
            />
          )}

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
          {selected && (
            <SidePanel
              node={selected}
              isMobile={isMobile}
              onClose={() => setSelected(null)}
              onOpenMolecule={(nt) => {
                if (onPickTransmitter) onPickTransmitter(nt);
              }}
            />
          )}
        </div>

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
  enabledTypes,
  presetNodeSet,
  onSelectNode,
  selectedId,
}: {
  fgRef: React.MutableRefObject<
    ForceGraphMethods<NodeDatum, LinkDatum> | undefined
  >;
  data: { nodes: NodeDatum[]; links: LinkDatum[] };
  nodeScale: number;
  enabledTypes: Set<RelationType>;
  presetNodeSet: Set<string> | null;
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
          // 프리셋 활성 시 비회원 노드는 어둡게. 선택 하이라이트와 경합하면
          // 프리셋 dim이 우선 — 프리셋이 맥락이고 선택은 로컬 힌트.
          if (presetNodeSet && !presetNodeSet.has(n.id)) return `${base}1a`;
          if (!selectedId) return base;
          return highlightNodes.has(n.id) ? base : `${base}33`;
        }}
        linkVisibility={(l) => enabledTypes.has(l.type)}
        linkColor={(l) => {
          const base = RELATION_COLOR[l.type];
          if (presetNodeSet) {
            const s = typeof l.source === 'object' ? (l.source as NodeDatum).id : l.source;
            const t = typeof l.target === 'object' ? (l.target as NodeDatum).id : l.target;
            // 양 끝이 모두 프리셋 소속인 엣지만 살림.
            if (!(presetNodeSet.has(s as string) && presetNodeSet.has(t as string)))
              return `${base}14`;
          }
          if (!selectedId) return base;
          return highlightLinks.has(l) ? base : `${base}22`;
        }}
        linkWidth={(l) =>
          enabledTypes.has(l.type) ? (highlightLinks.has(l) ? 2.4 : 1) : 0
        }
        linkDirectionalArrowLength={(l) =>
          enabledTypes.has(l.type) && isDirected(l.type) ? 5 : 0
        }
        linkDirectionalArrowRelPos={0.85}
        linkDirectionalParticles={(l) =>
          enabledTypes.has(l.type) && highlightLinks.has(l) ? 3 : 0
        }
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
        // onEngineStop은 엔진이 멈출 때마다 (reheat 후·드래그 후 포함) 호출돼
        // 사용자의 수동 줌/점프를 덮어쓴다. 초기 fit은 마운트 useEffect의
        // 재시도 타이머가 처리하므로 여기선 안 건다.
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

/**
 * 선택 노드 + 이웃(최대 8개)을 그래프 위에 3D 분자 타일로 오버레이.
 *
 * 왜 직접 DOM mutation이냐 — 60fps로 위치를 따라가야 하는데 React 리렌더
 * 로는 과부하. 각 타일 wrapper에 ref를 두고 rAF 루프에서 `el.style.transform`만
 * 바꾼다. 타일의 3Dmol 내부 상태는 자기 ref로 관리되므로 이 transform
 * 변화에는 영향 없음.
 *
 * WebGL context는 브라우저당 ~16개로 제한되므로 `HUB_MAX_NEIGHBORS`로
 * 이웃을 제한. 더 많은 이웃은 사이드 갤러리에서 확인.
 */
const HUB_MAX_NEIGHBORS = 8;

function HubOverlay({
  fgRef,
  selectedId,
  allNodes,
  onPick,
}: {
  fgRef: React.MutableRefObject<
    ForceGraphMethods<NodeDatum, LinkDatum> | undefined
  >;
  selectedId: string;
  allNodes: NodeDatum[];
  onPick?: (nt: Neurotransmitter) => void;
}) {
  // 타일 크기 — 작은 편이 기본. 이웃 겹침 완화.
  const tileSize = 110;

  // 허브 멤버 = 선택 노드 + 연결 이웃 중 3D 구조 있는 것만 상위 N개.
  const hubNodes = useMemo(() => {
    const byId = new Map(allNodes.map((n) => [n.id, n]));
    const center = byId.get(selectedId);
    if (!center) return [] as NodeDatum[];
    const picked = new Set<string>([selectedId]);
    const out: NodeDatum[] = [center];
    for (const r of RELATIONS) {
      if (out.length >= HUB_MAX_NEIGHBORS + 1) break;
      const otherId =
        r.source === selectedId ? r.target : r.target === selectedId ? r.source : null;
      if (!otherId || picked.has(otherId)) continue;
      const other = byId.get(otherId);
      if (!other) continue;
      if (!sourceFor(other.nt)) continue;
      picked.add(otherId);
      out.push(other);
    }
    return out;
  }, [selectedId, allNodes]);

  const layerRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef(new Map<string, HTMLDivElement>());

  // rAF 루프로 매 프레임 타일 transform 갱신. 팬·줌·시뮬레이션 틱에 모두
  // 반응. React 리렌더 없이 DOM 스타일만 변경.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const fg = fgRef.current;
      if (fg && layerRef.current) {
        for (const n of hubNodes) {
          const el = tileRefs.current.get(n.id);
          if (!el || n.x == null || n.y == null) continue;
          const s = fg.graph2ScreenCoords(n.x, n.y);
          el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hubNodes, fgRef]);

  return (
    <div
      ref={layerRef}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      {hubNodes.map((n) => (
        <div
          key={n.id}
          ref={(el) => {
            if (el) tileRefs.current.set(n.id, el);
            else tileRefs.current.delete(n.id);
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: tileSize,
            height: tileSize,
            pointerEvents: 'auto',
            willChange: 'transform',
          }}
        >
          <MoleculeTile
            nt={n.nt}
            style="ball-stick"
            highlighted={n.id === selectedId}
            height={tileSize}
            onOpen={() => onPick?.(n.nt)}
          />
        </div>
      ))}
    </div>
  );
}

function SidePanel({
  node,
  isMobile,
  onClose,
  onOpenMolecule,
}: {
  node: NodeDatum;
  isMobile: boolean;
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

  // 갤러리 스타일·크기 — store에 있어 세션 경계를 넘어 유지.
  const tileStyle = useBrainStore((s) => s.galleryStyle);
  const setTileStyle = useBrainStore((s) => s.setGalleryStyle);
  const tileHeight = useBrainStore((s) => s.galleryTileHeight);
  const setTileHeight = useBrainStore((s) => s.setGalleryTileHeight);

  // 타일 중심 좌표 트래킹 — 타일 간 연결선을 SVG로 오버레이.
  // 카드 DOM에 ref를 매달고 ResizeObserver가 바뀔 때만 좌표를 읽는다.
  const gridRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef(new Map<string, HTMLDivElement>());
  const [tileCenters, setTileCenters] = useState<Map<string, { x: number; y: number }>>(
    new Map(),
  );
  const [gridSize, setGridSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (!gridRef.current) return;
    const grid = gridRef.current;
    const update = () => {
      const r = grid.getBoundingClientRect();
      setGridSize({ w: r.width, h: r.height });
      const next = new Map<string, { x: number; y: number }>();
      for (const [id, el] of tileRefs.current) {
        const tr = el.getBoundingClientRect();
        next.set(id, { x: tr.left - r.left + tr.width / 2, y: tr.top - r.top + tr.height / 2 });
      }
      setTileCenters(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(grid);
    for (const el of tileRefs.current.values()) ro.observe(el);
    return () => ro.disconnect();
  }, [galleryNodes, tileHeight]);

  // 갤러리에 표시된 노드 집합 내의 엣지만 그린다 — 선택 노드에서 나가는
  // 엣지 + 이웃 노드들 사이의 2차 연결은 제외해 혼란 줄임.
  const galleryEdges = useMemo(() => {
    const ids = new Set(galleryNodes.map((n) => n.id));
    return RELATIONS.filter(
      (r) =>
        ids.has(r.source) &&
        ids.has(r.target) &&
        (r.source === node.id || r.target === node.id),
    );
  }, [galleryNodes, node.id]);

  return (
    <aside
      style={
        isMobile
          ? {
              // 모바일: 화면 하단에서 올라오는 드로어. 갤러리까지 전부 스크롤.
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: '70vh',
              background: 'rgba(14,16,22,0.98)',
              borderTop: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '14px 14px 0 0',
              padding: '12px 14px',
              overflowY: 'auto',
              color: '#e8ecf5',
              zIndex: 10,
              boxShadow: '0 -8px 24px rgba(0,0,0,0.45)',
            }
          : {
              width: 380,
              borderLeft: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(14,16,22,0.96)',
              padding: '14px 16px',
              overflowY: 'auto',
              flexShrink: 0,
              // 기본 글자색을 명시하지 않으면 브라우저 기본(검정)으로 떨어져서
              // 다크 배경에서 안 보인다.
              color: '#e8ecf5',
            }
      }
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
            ref={gridRef}
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 8,
            }}
          >
            {galleryNodes.map((nt) => (
              <div
                key={nt.id}
                ref={(el) => {
                  if (el) tileRefs.current.set(nt.id, el);
                  else tileRefs.current.delete(nt.id);
                }}
              >
                <MoleculeTile
                  nt={nt}
                  style={tileStyle}
                  highlighted={nt.id === node.id}
                  height={tileHeight}
                  onOpen={() => onOpenMolecule(nt)}
                />
              </div>
            ))}
            {/* 타일 중심을 잇는 연결선 오버레이 — 관계 타입 색으로 구분.
                pointer-events:none 이라 타일 hover/click 막지 않음. */}
            {gridSize.w > 0 && galleryEdges.length > 0 && (
              <svg
                width={gridSize.w}
                height={gridSize.h}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  pointerEvents: 'none',
                  zIndex: 2,
                }}
              >
                {galleryEdges.map((r, i) => {
                  const a = tileCenters.get(r.source);
                  const b = tileCenters.get(r.target);
                  if (!a || !b) return null;
                  const color = RELATION_COLOR[r.type];
                  // 화살표 머리 = 합성/대사처럼 방향성 있는 경우.
                  const directed = isDirected(r.type);
                  return (
                    <g key={i}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={color}
                        strokeWidth={1.5}
                        strokeOpacity={0.75}
                        strokeDasharray={
                          r.type === 'coRelease' || r.type === 'receptor'
                            ? '4 3'
                            : undefined
                        }
                      />
                      {directed && (
                        <Arrowhead
                          from={a}
                          to={b}
                          color={color}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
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

/** 선분 끝점에 작은 삼각형 화살표를 그리는 헬퍼.
 *  defs/marker를 쓰지 않고 그때그때 path로 그려서 stroke 스타일(점선/색)을
 *  선과 분리해 관리한다. */
function SearchBox({
  nodes,
  onPick,
  fullWidth = false,
}: {
  nodes: NodeDatum[];
  onPick: (n: NodeDatum) => void;
  fullWidth?: boolean;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return nodes
      .filter((n) => {
        const en = n.nt.nameEn.toLowerCase();
        const ko = n.nt.nameKo;
        const alt = n.nt.nameAlt?.toLowerCase() ?? '';
        return en.includes(t) || ko.includes(q.trim()) || alt.includes(t);
      })
      .slice(0, 8);
  }, [q, nodes]);

  // 바깥 클릭 시 드롭다운 닫기.
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const pick = (n: NodeDatum) => {
    onPick(n);
    setQ('');
    setOpen(false);
  };

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'relative',
        flex: fullWidth ? 1 : undefined,
        minWidth: 0,
      }}
    >
      <input
        type="search"
        value={q}
        placeholder="전달물질 검색…"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => q && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches[0]) pick(matches[0]);
          if (e.key === 'Escape') setOpen(false);
        }}
        style={{
          width: fullWidth ? '100%' : 180,
          padding: '5px 10px',
          borderRadius: 6,
          border: '1px solid rgba(255,255,255,0.15)',
          background: 'rgba(255,255,255,0.04)',
          color: '#eee',
          fontSize: 11,
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />
      {open && matches.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: 4,
            background: 'rgba(20,24,34,0.98)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 6,
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
            zIndex: 10,
          }}
        >
          {matches.map((n) => (
            <div
              key={n.id}
              onClick={() => pick(n)}
              style={{
                padding: '6px 10px',
                fontSize: 11,
                cursor: 'pointer',
                display: 'flex',
                gap: 8,
                alignItems: 'baseline',
              }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLDivElement).style.background =
                  'rgba(255,255,255,0.06)')
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLDivElement).style.background =
                  'transparent')
              }
            >
              <span style={{ fontWeight: 600, color: '#fff' }}>
                {n.nt.nameEn}
              </span>
              <span style={{ opacity: 0.55, fontSize: 10 }}>{n.nt.nameKo}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PresetPicker({
  activeId,
  onChange,
  fullWidth = false,
}: {
  activeId: string | null;
  onChange: (v: string | null) => void;
  fullWidth?: boolean;
}) {
  return (
    <select
      value={activeId ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
      style={{
        padding: '5px 10px',
        borderRadius: 6,
        border: '1px solid rgba(255,255,255,0.15)',
        background: activeId
          ? 'rgba(120,180,255,0.18)'
          : 'rgba(255,255,255,0.04)',
        color: '#eee',
        fontSize: 11,
        cursor: 'pointer',
        outline: 'none',
        flex: fullWidth ? 1 : undefined,
        minWidth: 0,
      }}
    >
      <option value="">— 프리셋 —</option>
      {GRAPH_PRESETS.map((p) => (
        <option key={p.id} value={p.id}>
          {p.emoji} {p.nameKo}
        </option>
      ))}
    </select>
  );
}

function Arrowhead({
  from,
  to,
  color,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const ux = dx / len;
  const uy = dy / len;
  // 화살표 머리는 타일 경계 직전에 찍히도록 끝점에서 약간 안쪽으로.
  const tip = { x: to.x - ux * 10, y: to.y - uy * 10 };
  const size = 7;
  const px = -uy;
  const py = ux;
  const p1 = { x: tip.x - ux * size + px * size * 0.5, y: tip.y - uy * size + py * size * 0.5 };
  const p2 = { x: tip.x - ux * size - px * size * 0.5, y: tip.y - uy * size - py * size * 0.5 };
  return (
    <path
      d={`M ${tip.x} ${tip.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`}
      fill={color}
      fillOpacity={0.9}
    />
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
