import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Neurotransmitter } from '../../data/neurotransmitters';
import { useIsMobile } from '../../hooks/useIsMobile';

/**
 * Modal rendering a 3D structure via 3Dmol.js.
 *
 * Two data sources, tried in order:
 *   1. PubChem 3D SDF   — small molecules (dopamine, GABA, serotonin, …)
 *                         via `/compound/cid/{CID}/record/SDF?record_type=3d`.
 *   2. RCSB PDB          — large peptides with no PubChem 3D (orexin-A,
 *                         NPY, VIP, β-endorphin, …) via `files.rcsb.org`.
 *
 * 3Dmol.js is loaded via dynamic import so its ~580 KB payload only
 * reaches the wire when the user actually opens the modal.
 */

const PUBCHEM_3D = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/record/SDF?record_type=3d`;
const PUBCHEM_2D = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/record/SDF?record_type=2d`;
const PUBCHEM_PNG = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?image_size=300x300`;
const PUBCHEM_PROPS = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight/JSON`;
const RCSB_PDB = (id: string) =>
  `https://files.rcsb.org/view/${id.toUpperCase()}.pdb`;

type StructureFormat = 'sdf' | 'pdb';
type Source =
  | { kind: 'cid'; cid: number }
  | { kind: 'pdb'; pdbId: string };

type LoadedStructure = {
  data: string;
  format: StructureFormat;
  /** `true` iff coordinates are genuinely 3D (PubChem 3D or PDB). A 2D SDF
   *  fallback still parses, but the atoms will be coplanar. */
  is3d: boolean;
};

interface ChemProps {
  formula: string;
  weight: number; // g/mol
}

const cache = new Map<string, LoadedStructure>();
const propsCache = new Map<number, ChemProps>();

async function fetchProps(cid: number): Promise<ChemProps | null> {
  const hit = propsCache.get(cid);
  if (hit) return hit;
  try {
    const r = await fetch(PUBCHEM_PROPS(cid));
    if (!r.ok) return null;
    const j = (await r.json()) as {
      PropertyTable?: {
        Properties?: { MolecularFormula?: string; MolecularWeight?: string | number }[];
      };
    };
    const p = j.PropertyTable?.Properties?.[0];
    if (!p?.MolecularFormula) return null;
    const weight = Number(p.MolecularWeight ?? NaN);
    const out: ChemProps = { formula: p.MolecularFormula, weight };
    propsCache.set(cid, out);
    return out;
  } catch {
    return null;
  }
}

async function fetchStructure(source: Source): Promise<LoadedStructure> {
  const key = source.kind === 'cid' ? `cid:${source.cid}` : `pdb:${source.pdbId}`;
  const hit = cache.get(key);
  if (hit) return hit;

  if (source.kind === 'pdb') {
    const r = await fetch(RCSB_PDB(source.pdbId));
    if (!r.ok) throw new Error(`RCSB ${source.pdbId} HTTP ${r.status}`);
    const loaded: LoadedStructure = { data: await r.text(), format: 'pdb', is3d: true };
    cache.set(key, loaded);
    return loaded;
  }

  const r3d = await fetch(PUBCHEM_3D(source.cid));
  if (r3d.ok) {
    const loaded: LoadedStructure = { data: await r3d.text(), format: 'sdf', is3d: true };
    cache.set(key, loaded);
    return loaded;
  }
  const r2d = await fetch(PUBCHEM_2D(source.cid));
  if (!r2d.ok) throw new Error(`PubChem ${source.cid} HTTP ${r2d.status}`);
  const loaded: LoadedStructure = { data: await r2d.text(), format: 'sdf', is3d: false };
  cache.set(key, loaded);
  return loaded;
}

/** Allowed render styles per source format. SDF (small molecules) can't
 *  render `cartoon` — there are no protein residues to ribbon. */
const STYLE_OPTIONS = {
  sdf: ['ball-stick', 'stick', 'sphere'] as const,
  pdb: ['cartoon', 'ball-stick', 'stick', 'sphere'] as const,
};
type StyleId = (typeof STYLE_OPTIONS)['pdb'][number];

const STYLE_LABEL: Record<StyleId, string> = {
  'ball-stick': '볼·스틱',
  stick: '스틱',
  sphere: '공간 채움',
  cartoon: '리본',
};

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; loaded: LoadedStructure }
  | { status: 'err'; msg: string }
  | { status: 'missing' };

// 3Dmol.js viewer surface — narrow manual typing so we don't leak `any`.
interface GLViewer {
  addModel: (data: string, format: string) => void;
  setStyle: (sel: object, style: object) => void;
  zoomTo: () => void;
  zoom: (factor?: number, duration?: number) => void;
  render: () => void;
  clear: () => void;
}

function applyStyle(viewer: GLViewer, style: StyleId) {
  viewer.setStyle({}, {}); // reset
  switch (style) {
    case 'ball-stick':
      viewer.setStyle(
        {},
        {
          stick: { radius: 0.16, colorscheme: 'Jmol' },
          sphere: { scale: 0.25, colorscheme: 'Jmol' },
        },
      );
      break;
    case 'stick':
      viewer.setStyle({}, { stick: { radius: 0.2, colorscheme: 'Jmol' } });
      break;
    case 'sphere':
      viewer.setStyle({}, { sphere: { colorscheme: 'Jmol' } });
      break;
    case 'cartoon': {
      // Textbook hybrid: cartoon for backbone + sticks on all side chains
      // (non-backbone heavy atoms). Disulfide SG–SG is a side-chain bond and
      // becomes visible automatically. Ligands/het residues also get sticks.
      const backboneAtoms = ['N', 'C', 'O', 'H', 'HN', 'HA', 'CA'];
      viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
      // `addStyle` preserves the cartoon; sticks only on non-backbone atoms.
      const viewerEx = viewer as GLViewer & {
        addStyle?: (sel: object, style: object) => void;
      };
      if (viewerEx.addStyle) {
        viewerEx.addStyle(
          { not: { atom: backboneAtoms } },
          { stick: { radius: 0.14, colorscheme: 'Jmol' } },
        );
      } else {
        // Fallback: single setStyle call (older 3Dmol builds).
        viewer.setStyle(
          {},
          {
            cartoon: { color: 'spectrum' },
            stick: { radius: 0.12, colorscheme: 'Jmol', hidden: false },
          },
        );
      }
      break;
    }
  }
  viewer.render();
}

export function MoleculeModal({
  nt,
  onClose,
}: {
  nt: Neurotransmitter | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<GLViewer | null>(null);
  const wheelHandlerRef = useRef<((e: WheelEvent) => void) | null>(null);
  const [state, setState] = useState<State>({ status: 'idle' });
  const [style, setStyle] = useState<StyleId>('ball-stick');
  const [props, setProps] = useState<ChemProps | null>(null);
  const isMobile = useIsMobile();

  // Viewer lifecycle — create on open, dispose on close / target switch.
  useEffect(() => {
    if (!nt) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ status: 'idle' });
      setProps(null);
      return;
    }
    setProps(null);
    const source: Source | null = nt.pubchemCid
      ? { kind: 'cid', cid: nt.pubchemCid }
      : nt.pdbId
        ? { kind: 'pdb', pdbId: nt.pdbId }
        : null;
    if (!source) {
      setState({ status: 'missing' });
      return;
    }
    setState({ status: 'loading' });
    // PDB → cartoon by default (shows peptide backbone); small molecules →
    // ball-and-stick by default (textbook look).
    setStyle(source.kind === 'pdb' ? 'cartoon' : 'ball-stick');
    let cancelled = false;

    // Property fetch (formula + weight) runs in parallel with structure.
    // CID-only; PDB entries don't carry a PubChem-style molecular formula.
    if (source.kind === 'cid') {
      void fetchProps(source.cid).then((p) => {
        if (!cancelled) setProps(p);
      });
    }

    (async () => {
      try {
        const [loaded, mod] = await Promise.all([
          fetchStructure(source),
          import('3dmol'),
        ]);
        if (cancelled || !ref.current) return;
        const $3Dmol = (mod as unknown as { default?: unknown }).default ?? mod;
        const api = $3Dmol as unknown as {
          createViewer: (el: HTMLElement, opts: Record<string, unknown>) => GLViewer;
        };
        const v = api.createViewer(ref.current, {
          backgroundColor: 'rgb(14,17,22)',
          antialias: true,
        });
        v.addModel(loaded.data, loaded.format);
        const initialStyle: StyleId =
          loaded.format === 'pdb' ? 'cartoon' : 'ball-stick';
        applyStyle(v, initialStyle);
        v.zoomTo();
        v.render();
        viewerRef.current = v;

        // Invert 3Dmol의 휠 줌 방향 — capture-phase에서 선점해
        // 기본 핸들러가 못 돌게 막고, 우리가 viewer.zoom()을 호출한다.
        // (기본: 휠 위=줌인, 아래=줌아웃 — 사용자 기대와 반대였음)
        const host = ref.current;
        if (host) {
          wheelHandlerRef.current = (e: WheelEvent) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            // deltaY 20~100 기준으로 5~10% 줌 스텝.
            const mag = Math.min(Math.abs(e.deltaY) / 100, 1);
            const step = 1 + 0.1 * mag;
            const factor = e.deltaY > 0 ? step : 1 / step;
            v.zoom(factor);
          };
          host.addEventListener('wheel', wheelHandlerRef.current, {
            capture: true,
            passive: false,
          });
        }

        setState({ status: 'ok', loaded });
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        setState({ status: 'err', msg });
      }
    })();

    return () => {
      cancelled = true;
      if (ref.current && wheelHandlerRef.current) {
        ref.current.removeEventListener('wheel', wheelHandlerRef.current, {
          capture: true,
        });
        wheelHandlerRef.current = null;
      }
      if (viewerRef.current) {
        try {
          viewerRef.current.clear();
        } catch {
          // 3Dmol teardown quirks — safe to ignore, context is GC'd anyway.
        }
        viewerRef.current = null;
      }
    };
  }, [nt]);

  // Style switch — cheap: no re-fetch, just reapply on the existing viewer.
  useEffect(() => {
    if (state.status !== 'ok' || !viewerRef.current) return;
    applyStyle(viewerRef.current, style);
  }, [style, state.status]);

  // Esc to close — registered only while open.
  useEffect(() => {
    if (!nt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nt, onClose]);

  if (!nt) return null;

  const loaded = state.status === 'ok' ? state.loaded : null;
  const styleChoices = loaded ? STYLE_OPTIONS[loaded.format] : null;

  const sourceLabel = nt.pubchemCid
    ? `PubChem CID ${nt.pubchemCid}`
    : nt.pdbId
      ? `PDB ${nt.pdbId.toUpperCase()}`
      : '구조 미제공';
  const sourceUrl = nt.pubchemCid
    ? `https://pubchem.ncbi.nlm.nih.gov/compound/${nt.pubchemCid}`
    : nt.pdbId
      ? `https://www.rcsb.org/structure/${nt.pdbId.toUpperCase()}`
      : null;

  // ControlPanel 상위 div에 backdrop-filter가 걸려 있어 `position: fixed`
  // 이 뷰포트 대신 패널 박스 기준으로 잡힌다. Portal로 body에 그려서 회피.
  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        // drei <Html> 라벨(z-index ~15M)보다 위에 그리려면 더 높게.
        zIndex: 20_000_000,
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: isMobile ? '100vw' : 'min(760px, 92vw)',
          height: isMobile ? '100vh' : 'min(560px, 82vh)',
          background: 'rgba(18,22,30,0.98)',
          border: isMobile ? 'none' : '1px solid rgba(255,255,255,0.12)',
          borderRadius: isMobile ? 0 : 12,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
      >
        <header
          style={{
            padding: '12px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: '#fff',
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>{nt.nameEn}</span>
              <span style={{ opacity: 0.55, fontSize: 12 }}>{nt.nameKo}</span>
              {props?.formula && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: '#8ab4ff',
                    fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  }}
                >
                  {renderFormula(props.formula)}
                </span>
              )}
            </div>
            <div style={{ fontSize: 10, opacity: 0.5, marginTop: 2 }}>
              {sourceLabel}
              {props?.weight && Number.isFinite(props.weight)
                ? ` · ${props.weight.toFixed(2)} g/mol`
                : ''}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="닫기"
            style={{
              border: 'none',
              background: 'rgba(255,255,255,0.08)',
              color: '#eee',
              width: 28,
              height: 28,
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 14,
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </header>

        <div
          style={{
            flex: 1,
            display: 'flex',
            // 모바일: 세로 스택 (2D 상단 띠 + 3D). 데스크톱: 가로 분할.
            flexDirection: isMobile ? 'column' : 'row',
            minHeight: 0,
            background: 'rgb(14,17,22)',
          }}
        >
          {nt.pubchemCid && (
            <div
              style={{
                // 데스크톱은 좌측 180px 고정, 모바일은 상단 130px 띠.
                width: isMobile ? '100%' : 180,
                height: isMobile ? 130 : 'auto',
                flexShrink: 0,
                borderRight: isMobile
                  ? 'none'
                  : '1px solid rgba(255,255,255,0.06)',
                borderBottom: isMobile
                  ? '1px solid rgba(255,255,255,0.06)'
                  : 'none',
                display: 'flex',
                flexDirection: isMobile ? 'row' : 'column',
                alignItems: isMobile ? 'center' : 'stretch',
                gap: isMobile ? 8 : 0,
                padding: isMobile ? '4px 10px' : 0,
              }}
            >
              <div
                style={{
                  padding: isMobile ? 0 : '6px 10px',
                  fontSize: 9,
                  opacity: 0.5,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  flexShrink: 0,
                }}
              >
                2D 구조식
              </div>
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 0,
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: isMobile ? 4 : 10,
                  overflow: 'hidden',
                }}
              >
                {/* PubChem은 2D 구조식을 흰 배경 PNG로 반환하므로 그대로 둠 */}
                <img
                  src={PUBCHEM_PNG(nt.pubchemCid)}
                  alt={`${nt.nameEn} 2D structure`}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    background: '#fff',
                    borderRadius: 6,
                  }}
                />
              </div>
            </div>
          )}
          <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
            <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
            {state.status === 'loading' && <Overlay msg="3D 구조 로드 중..." />}
            {state.status === 'err' && (
              <Overlay msg={`로드 실패 — ${state.msg}`} />
            )}
            {state.status === 'missing' && (
              <Overlay msg="3D 구조 미제공 — PubChem·PDB 둘 다 좌표 없음" />
            )}
          </div>
        </div>

        {styleChoices && (
          <div
            style={{
              padding: '6px 14px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              gap: 4,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 10, opacity: 0.5, marginRight: 4 }}>
              스타일
            </span>
            {styleChoices.map((s) => {
              const active = style === s;
              return (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  style={{
                    padding: '3px 8px',
                    fontSize: 10,
                    borderRadius: 4,
                    border: active
                      ? '1px solid #88ccff'
                      : '1px solid rgba(255,255,255,0.12)',
                    background: active
                      ? 'rgba(120, 180, 255, 0.18)'
                      : 'rgba(255,255,255,0.04)',
                    color: active ? '#fff' : '#bbb',
                    cursor: 'pointer',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {STYLE_LABEL[s]}
                </button>
              );
            })}
          </div>
        )}

        <footer
          style={{
            padding: '8px 14px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            fontSize: 10,
            opacity: 0.6,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span>
            {loaded?.is3d === false
              ? '2D 좌표 fallback (3D 미제공)'
              : '드래그 회전 · 휠 확대'}
          </span>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              style={{ color: '#8ab4ff', textDecoration: 'none' }}
            >
              {nt.pubchemCid ? 'PubChem' : 'RCSB'} ↗
            </a>
          )}
        </footer>
      </div>
    </div>,
    document.body,
  );
}

/** Render "C8H11NO2" → "C₈H₁₁NO₂" via Unicode subscripts.  Leaves
 *  parenthesized groups and charges alone since PubChem's MolecularFormula
 *  is already a plain composition string. */
function renderFormula(f: string): string {
  const subs = '₀₁₂₃₄₅₆₇₈₉';
  return f.replace(/\d+/g, (d) =>
    Array.from(d, (c) => subs[Number(c)] ?? c).join(''),
  );
}

function Overlay({ msg }: { msg: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 20,
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
        lineHeight: 1.5,
        pointerEvents: 'none',
      }}
    >
      {msg}
    </div>
  );
}
