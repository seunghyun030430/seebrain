import { useEffect, useRef, useState } from 'react';
import type { Neurotransmitter } from '../../data/neurotransmitters';
import { TRANSMITTER_CLASS_COLOR } from '../../data/neurotransmitters';
import {
  applyStyle,
  attachInvertedWheelZoom,
  defaultStyleFor,
  fetchStructure,
  sourceFor,
  type GLViewer,
  type StyleId,
} from '../../utils/molecule-source';

/**
 * Miniature 3Dmol.js viewer rendered as a tile inside the relation graph's
 * "connected models" panel. One tile = one independently-rotatable molecule.
 *
 * Size/style are controlled by props so the parent panel can enforce a
 * consistent look-and-feel (and a global style picker can propagate to all
 * tiles at once).
 */

interface Props {
  nt: Neurotransmitter;
  style: StyleId;
  /** Highlighted = the selected transmitter in the graph. Gets a slightly
   *  thicker border + accent color to stand out in the gallery. */
  highlighted?: boolean;
  /** Tile height in pixels. Width is 100% of parent grid column. */
  height?: number;
  /** Click handler — parent typically opens the full MoleculeModal. */
  onOpen?: () => void;
}

export function MoleculeTile({
  nt,
  style,
  highlighted = false,
  height = 160,
  onOpen,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<GLViewer | null>(null);
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'ok' | 'missing' | 'err'
  >('idle');

  // Load + mount on first render (and when nt changes). Tiles share the
  // structure cache across the gallery, so neighbors that include DA/NE/Epi
  // only fetch once per session.
  useEffect(() => {
    const source = sourceFor(nt);
    if (!source) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus('missing');
      return;
    }
    setStatus('loading');
    let cancelled = false;
    let detachWheel: (() => void) | null = null;

    (async () => {
      try {
        const [loaded, mod] = await Promise.all([
          fetchStructure(source),
          import('3dmol'),
        ]);
        if (cancelled || !hostRef.current) return;
        const $3Dmol = (mod as unknown as { default?: unknown }).default ?? mod;
        const api = $3Dmol as unknown as {
          createViewer: (
            el: HTMLElement,
            opts: Record<string, unknown>,
          ) => GLViewer;
        };
        const v = api.createViewer(hostRef.current, {
          backgroundColor: 'rgb(10,12,18)',
          antialias: true,
        });
        v.addModel(loaded.data, loaded.format);
        // 타일이 만들어진 뒤 적용 스타일은 effectively `defaultStyleFor` ⇒
        // 이후 style prop 변경은 아래 별도 effect에서 반영.
        applyStyle(v, defaultStyleFor(loaded.format));
        v.zoomTo();
        v.render();
        viewerRef.current = v;
        detachWheel = attachInvertedWheelZoom(hostRef.current, v);
        setStatus('ok');
      } catch {
        if (!cancelled) setStatus('err');
      }
    })();

    return () => {
      cancelled = true;
      if (detachWheel) detachWheel();
      if (viewerRef.current) {
        try {
          viewerRef.current.clear();
        } catch {
          // 3Dmol teardown quirks — GL context is GC'd anyway.
        }
        viewerRef.current = null;
      }
    };
  }, [nt.id]);

  // 외부에서 주는 style prop 변경 시 viewer에 반영.
  useEffect(() => {
    if (status !== 'ok' || !viewerRef.current) return;
    applyStyle(viewerRef.current, style);
  }, [style, status]);

  const classColor = TRANSMITTER_CLASS_COLOR[nt.class];
  const source = sourceFor(nt);

  // 드래그로 분자를 회전하다가 손을 떼면 DOM이 click 이벤트를 발화시켜
  // 전체화면 모달이 실수로 열린다. pointerdown 시점 좌표와 pointerup
  // 시점의 이동거리가 임계 이상이면 click을 무시해 "실제 탭"만 onOpen으로.
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const CLICK_MAX_DRIFT_PX = 5;

  return (
    <div
      onPointerDown={(e) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        if (!onOpen) return;
        const s = pointerStartRef.current;
        pointerStartRef.current = null;
        if (
          s &&
          (Math.abs(e.clientX - s.x) > CLICK_MAX_DRIFT_PX ||
            Math.abs(e.clientY - s.y) > CLICK_MAX_DRIFT_PX)
        ) {
          return; // drag — 회전용 mouseup, 탭이 아님
        }
        onOpen();
      }}
      style={{
        position: 'relative',
        height,
        borderRadius: 8,
        border: highlighted
          ? `1.5px solid ${classColor}`
          : '1px solid rgba(255,255,255,0.08)',
        background: 'rgb(10,12,18)',
        overflow: 'hidden',
        cursor: onOpen ? 'pointer' : 'default',
      }}
      title={`${nt.nameEn} · ${nt.nameKo}`}
    >
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />

      {/* Overlay header — name + class pill */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '5px 8px',
          fontSize: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background:
            'linear-gradient(180deg, rgba(10,12,18,0.85) 0%, rgba(10,12,18,0) 100%)',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            fontWeight: 600,
            color: '#fff',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '70%',
          }}
        >
          {nt.nameEn}
        </span>
        <span
          style={{
            fontSize: 9,
            color: classColor,
            background: `${classColor}22`,
            padding: '1px 6px',
            borderRadius: 3,
          }}
        >
          {source?.kind === 'pdb' ? 'PDB' : 'SDF'}
        </span>
      </div>

      {/* Status overlays */}
      {status === 'loading' && (
        <StatusOverlay msg="로드 중..." />
      )}
      {status === 'err' && (
        <StatusOverlay msg="로드 실패" />
      )}
      {status === 'missing' && (
        <StatusOverlay msg="3D 구조 없음" />
      )}
    </div>
  );
}

function StatusOverlay({ msg }: { msg: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255,255,255,0.55)',
        fontSize: 10,
        pointerEvents: 'none',
      }}
    >
      {msg}
    </div>
  );
}
