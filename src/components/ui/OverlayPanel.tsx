import { useEffect, useMemo, useState } from 'react';
import { useBrainStore } from '../../stores/brain-store';
import { loadManifest, loadOverlay } from '../../utils/overlays';
import type { OverlayManifestEntry, ChannelMeta } from '../../utils/overlays';

/**
 * Multi-modality PET overlay panel — successor to ReceptorPanel.
 * Driven entirely by `public/data/overlays/manifest.json`. Adding a new
 * atlas (plugin) makes its modality tab and channels appear here without
 * any UI code change.
 *
 * UX:
 *   tabs   = manifest.modalities (수용체 PET / 시냅스 밀도 / …)
 *   list   = overlays in that modality, with their channels
 *   legend = active channel's units, colormap, citation, coverage indicator
 */
export function OverlayPanel() {
  const overlayManifest = useBrainStore((s) => s.overlayManifest);
  const setOverlayManifest = useBrainStore((s) => s.setOverlayManifest);
  const loadedOverlays = useBrainStore((s) => s.loadedOverlays);
  const cacheOverlay = useBrainStore((s) => s.cacheOverlay);
  const activeOverlay = useBrainStore((s) => s.activeOverlay);
  const setActiveOverlay = useBrainStore((s) => s.setActiveOverlay);
  const setActiveReceptor = useBrainStore((s) => s.setActiveReceptor);

  const [activeModality, setActiveModality] = useState<string | null>(null);

  // Load manifest once.
  useEffect(() => {
    if (overlayManifest) return;
    loadManifest()
      .then((m) => {
        setOverlayManifest(m);
        if (m.modalities[0]) setActiveModality(m.modalities[0].id);
      })
      .catch((e) => console.warn('overlay manifest load failed', e));
  }, [overlayManifest, setOverlayManifest]);

  // Lazy load the binary for any overlay the user activates.
  useEffect(() => {
    if (!activeOverlay) return;
    if (loadedOverlays.has(activeOverlay.overlayId)) return;
    loadOverlay(activeOverlay.overlayId)
      .then((d) => cacheOverlay(activeOverlay.overlayId, d))
      .catch((e) => console.warn('overlay load failed', e));
  }, [activeOverlay, loadedOverlays, cacheOverlay]);

  // Default tab follows the active overlay (so reactivating after a refresh
  // lands on the right tab).
  useEffect(() => {
    if (!activeOverlay || !overlayManifest) return;
    const entry = overlayManifest.overlays.find((o) => o.id === activeOverlay.overlayId);
    if (entry) setActiveModality(entry.modality);
  }, [activeOverlay, overlayManifest]);

  const overlaysInModality = useMemo<OverlayManifestEntry[]>(() => {
    if (!overlayManifest || !activeModality) return [];
    return overlayManifest.overlays.filter((o) => o.modality === activeModality);
  }, [overlayManifest, activeModality]);

  const activeChannel: { entry: OverlayManifestEntry; channel: ChannelMeta } | null = useMemo(() => {
    if (!activeOverlay || !overlayManifest) return null;
    const entry = overlayManifest.overlays.find((o) => o.id === activeOverlay.overlayId);
    if (!entry) return null;
    const dataset = loadedOverlays.get(activeOverlay.overlayId);
    const channel = dataset?.meta.channels.find((c) => c.id === activeOverlay.channelId) ?? null;
    return channel ? { entry, channel } : null;
  }, [activeOverlay, overlayManifest, loadedOverlays]);

  return (
    <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{
        fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
        letterSpacing: '0.05em', color: '#888', marginBottom: 6,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span>오버레이</span>
        {activeOverlay && (
          <button
            onClick={() => { setActiveOverlay(null); setActiveReceptor(null); }}
            style={{
              background: 'none', border: 'none', color: '#ff9090',
              cursor: 'pointer', fontSize: 10, padding: 0,
            }}
          >
            해제
          </button>
        )}
      </div>

      {!overlayManifest && (
        <div style={{ fontSize: 11, opacity: 0.5 }}>로딩 중…</div>
      )}

      {overlayManifest && (
        <>
          {/* Modality tabs */}
          <div style={{
            display: 'flex', gap: 4, marginBottom: 8, padding: 2,
            background: 'rgba(255,255,255,0.04)', borderRadius: 6,
          }}>
            {overlayManifest.modalities.map((m) => {
              const active = activeModality === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveModality(m.id)}
                  title={m.description}
                  style={{
                    flex: 1, padding: '4px 6px', fontSize: 10, borderRadius: 4,
                    border: 'none',
                    background: active ? 'rgba(120, 180, 255, 0.18)' : 'transparent',
                    color: active ? '#fff' : '#888',
                    cursor: 'pointer', fontWeight: active ? 600 : 400,
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Overlays + channels in active modality */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {overlaysInModality.map((entry) => (
              <div key={entry.id}>
                <div style={{ fontSize: 10, color: '#aaa', marginBottom: 3, paddingLeft: 2 }}>
                  {entry.displayName}
                </div>
                <ChannelList entry={entry} />
              </div>
            ))}
            {overlaysInModality.length === 0 && (
              <div style={{ fontSize: 10, opacity: 0.5 }}>이 modality 데이터가 아직 없음.</div>
            )}
          </div>

          {activeChannel && <Legend entry={activeChannel.entry} channel={activeChannel.channel} />}
        </>
      )}
    </div>
  );
}

function ChannelList({ entry }: { entry: OverlayManifestEntry }) {
  const loadedOverlays = useBrainStore((s) => s.loadedOverlays);
  const activeOverlay = useBrainStore((s) => s.activeOverlay);
  const setActiveOverlay = useBrainStore((s) => s.setActiveOverlay);
  const setActiveReceptor = useBrainStore((s) => s.setActiveReceptor);

  // Need the dataset for channel labels — this triggers a fetch on first
  // expansion of an unloaded overlay.
  const cacheOverlay = useBrainStore((s) => s.cacheOverlay);
  useEffect(() => {
    if (loadedOverlays.has(entry.id)) return;
    loadOverlay(entry.id)
      .then((d) => cacheOverlay(entry.id, d))
      .catch(() => undefined);
  }, [entry.id, loadedOverlays, cacheOverlay]);

  const dataset = loadedOverlays.get(entry.id);

  if (!dataset) {
    return <div style={{ fontSize: 9, opacity: 0.4, paddingLeft: 6 }}>로딩…</div>;
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, paddingLeft: 4 }}>
      {dataset.meta.channels.map((c) => {
        const isActive =
          activeOverlay?.overlayId === entry.id &&
          activeOverlay?.channelId === c.id;
        return (
          <button
            key={c.id}
            onClick={() => {
              if (isActive) setActiveOverlay(null);
              else {
                setActiveOverlay({ overlayId: entry.id, channelId: c.id });
                setActiveReceptor(null);   // suppress legacy parcel branch
              }
            }}
            title={`${c.label} · ${c.units}${c.notes ? ' · ' + c.notes : ''}`}
            style={{
              padding: '3px 8px', fontSize: 10, borderRadius: 4,
              border: isActive ? '1px solid #88ccff' : '1px solid rgba(255,255,255,0.12)',
              background: isActive ? 'rgba(120, 180, 255, 0.18)' : 'rgba(255,255,255,0.04)',
              color: isActive ? '#fff' : '#bbb',
              cursor: 'pointer', fontWeight: isActive ? 600 : 400,
            }}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

function ThresholdSlider({ channel }: { channel: ChannelMeta }) {
  const threshold = useBrainStore((s) => s.overlayThreshold);
  const setThreshold = useBrainStore((s) => s.setOverlayThreshold);

  // Translate normalized 0..1 into the channel's natural range for the
  // tooltip — helps users reason in absolute units (pmol/mL) or z-score.
  const naturalValue =
    channel.rangeMin + threshold * (channel.rangeMax - channel.rangeMin);
  const unitsLabel = channel.units;

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        fontSize: 10, opacity: 0.65, marginBottom: 3,
      }}>
        <span>역치 (임계 밀도)</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {threshold === 0 ? '해제' :
            `≥ ${naturalValue.toFixed(2)} ${unitsLabel}`}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={threshold}
        onChange={(e) => setThreshold(Number(e.target.value))}
        style={{ width: '100%' }}
      />
      <div style={{ fontSize: 9, opacity: 0.45, marginTop: 2, lineHeight: 1.4 }}>
        임계 미만 영역은 반투명 — 고밀도 블롭만 3D 부피로 부각됩니다.
      </div>
    </div>
  );
}

function Legend({ entry, channel }: { entry: OverlayManifestEntry; channel: ChannelMeta }) {
  const gradients: Record<string, string> = {
    viridis: 'linear-gradient(90deg, rgb(68,1,84), rgb(33,144,141), rgb(253,231,37))',
    inferno: 'linear-gradient(90deg, rgb(0,0,4), rgb(186,55,84), rgb(252,255,164))',
    plasma:  'linear-gradient(90deg, rgb(13,8,135), rgb(204,71,120), rgb(240,249,33))',
    magma:   'linear-gradient(90deg, rgb(0,0,4), rgb(183,55,121), rgb(252,253,191))',
    hot:     'linear-gradient(90deg, rgb(0,0,0), rgb(255,0,0), rgb(255,255,0), rgb(255,255,255))',
  };
  const gradient = gradients[entry.colormap] ?? gradients.viridis;
  const cerebellumNote = entry.coverage.cerebellum
    ? '소뇌 데이터 포함 ✓'
    : '소뇌: 회색 (PET reference 영역)';

  return (
    <div style={{
      marginTop: 10, padding: '8px 10px', borderRadius: 8,
      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{channel.label}</div>
      <div style={{ fontSize: 10, opacity: 0.55, marginBottom: 6 }}>
        {channel.units}{channel.transmitter ? ` · ${channel.transmitter}` : ''}
      </div>
      <div style={{ height: 8, borderRadius: 4, background: gradient, marginBottom: 3 }} />
      <div style={{
        fontSize: 9, opacity: 0.6,
        display: 'flex', justifyContent: 'space-between',
        fontVariantNumeric: 'tabular-nums',
      }}>
        <span>{channel.rangeMin.toFixed(2)}</span>
        <span>{entry.colormap}</span>
        <span>{channel.rangeMax.toFixed(2)}</span>
      </div>
      <div style={{ fontSize: 9, opacity: 0.45, marginTop: 6, lineHeight: 1.4 }}>
        {cerebellumNote}
      </div>
      <ThresholdSlider channel={channel} />
    </div>
  );
}
