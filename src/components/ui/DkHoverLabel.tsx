import { useEffect } from 'react';
import { useBrainStore, type DkRegion } from '../../stores/brain-store';
import { DK_KOREAN, DK_FUNCTION } from '../../data/dk-korean';
import { useIsMobile } from '../../hooks/useIsMobile';

/**
 * Floating overlay that reports the DK cortex region currently **under the
 * cursor**.  Selection is handed off to InfoPanel (via `selectedRegion`);
 * this label is hover-only so it doesn't overlap when the detail panel is
 * open.
 *
 * Also bootstraps the DK atlas — fetches `public/meshes/atlas.json` once
 * on mount so we can resolve structureIndex → name.
 */
export function DkHoverLabel() {
  const dkAtlas = useBrainStore((s) => s.dkAtlas);
  const setDkAtlas = useBrainStore((s) => s.setDkAtlas);
  const hoveredDkRegion = useBrainStore((s) => s.hoveredDkRegion);
  const selectedRegion = useBrainStore((s) => s.selectedRegion);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (dkAtlas) return;
    fetch('/meshes/atlas.json')
      .then((r) => r.json())
      .then((data) => {
        const regions = (data?.cortex?.regions ?? []) as DkRegion[];
        if (regions.length) setDkAtlas(regions);
      })
      .catch(() => {});
  }, [dkAtlas, setDkAtlas]);

  if (!dkAtlas) return null;
  // Suppress the hover label while the detail panel is open — one source of
  // truth at a time, and the panel already occupies the top-right slot.
  if (selectedRegion) return null;
  // Touch devices don't have a hover state — the panel would stick around
  // from the last tap instead of previewing, which is confusing.
  if (isMobile) return null;

  const byId = new Map<number, DkRegion>(dkAtlas.map((r) => [r.id, r]));
  const active = hoveredDkRegion != null ? byId.get(hoveredDkRegion) : null;

  if (!active) return null;

  const ko = DK_KOREAN[active.name] ?? active.name;
  const fn = DK_FUNCTION[active.name];
  const [r, g, b] = active.color;
  const swatch = `rgb(${r},${g},${b})`;

  return (
    <div
      style={{
        position: 'absolute',
        top: 20,
        right: 20,
        zIndex: 10,
        pointerEvents: 'none',
        userSelect: 'none',
        background: 'rgba(10, 12, 24, 0.88)',
        border: `1.5px solid ${swatch}`,
        borderRadius: 10,
        padding: '12px 16px',
        maxWidth: 320,
        color: '#fff',
        fontFamily: 'system-ui, sans-serif',
        boxShadow: `0 0 20px ${swatch}33`,
        backdropFilter: 'blur(6px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 4,
        }}
      >
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: 3,
            background: swatch,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 11,
            letterSpacing: 0.5,
            opacity: 0.7,
            textTransform: 'uppercase',
          }}
        >
          호버 · DK {active.id} · 클릭 = 상세
        </span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>{ko}</div>
      <div
        style={{
          fontSize: 11,
          opacity: 0.55,
          marginTop: 2,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        }}
      >
        {active.name}
      </div>
      {fn && (
        <div
          style={{
            fontSize: 12,
            opacity: 0.82,
            marginTop: 8,
            lineHeight: 1.4,
          }}
        >
          {fn}
        </div>
      )}
    </div>
  );
}
