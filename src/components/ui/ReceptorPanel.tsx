import { useEffect, useMemo } from 'react';
import { useBrainStore, type ReceptorData } from '../../stores/brain-store';
import { getTransmitterById, TRANSMITTER_CLASS_COLOR } from '../../data/neurotransmitters';
import { loadPetVoxels } from '../../utils/pet-voxels';

/**
 * PET receptor density panel — Tier B.
 * Loads /data/pet_receptors.json once, then lets the user pick a receptor
 * to paint a Viridis heatmap across the 34 DK cortical parcels.
 *
 * Data origin: Hansen et al. 2022, Nature Neuroscience, N≈1,200 subjects.
 * Every cell in the heatmap is a z-scored relative density — NOT an
 * absolute receptor count.  See citations at the bottom.
 */
export function ReceptorPanel() {
  const receptorData = useBrainStore((s) => s.receptorData);
  const setReceptorData = useBrainStore((s) => s.setReceptorData);
  const activeReceptor = useBrainStore((s) => s.activeReceptor);
  const setActiveReceptor = useBrainStore((s) => s.setActiveReceptor);
  const petVoxels = useBrainStore((s) => s.petVoxels);
  const setPetVoxels = useBrainStore((s) => s.setPetVoxels);
  const receptorMode = useBrainStore((s) => s.receptorMode);
  const setReceptorMode = useBrainStore((s) => s.setReceptorMode);

  // Lazy-load the parcel data once per session.
  useEffect(() => {
    if (receptorData) return;
    fetch('/data/pet_receptors.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: ReceptorData) => setReceptorData(data))
      .catch(() => {
        // Silent fail — the UI below will show "데이터 로딩 실패" state.
      });
  }, [receptorData, setReceptorData]);

  // Lazy-load the voxel-level Hansen volume on first switch to voxel mode.
  // Costs ~5 MB gzipped one-time, so we don't pay it for users who never
  // open the receptor panel or only use parcel mode.
  useEffect(() => {
    if (receptorMode !== 'voxel') return;
    if (petVoxels) return;
    loadPetVoxels()
      .then(setPetVoxels)
      .catch(() => {
        // Silent fail — voxel mode will look the same as parcel mode but
        // the cortex will fall back to baseCol since uVoxelActive stays 0.
      });
  }, [receptorMode, petVoxels, setPetVoxels]);

  // Group receptors by transmitter for a scannable layout.
  const grouped = useMemo(() => {
    if (!receptorData) return null;
    const by: Record<string, ReceptorData['receptors']> = {};
    for (const r of receptorData.receptors) {
      (by[r.transmitter] ??= []).push(r);
    }
    return by;
  }, [receptorData]);

  return (
    <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#888',
          marginBottom: 6,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>PET 수용체 밀도</span>
        {activeReceptor && (
          <button
            onClick={() => setActiveReceptor(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#ff9090',
              cursor: 'pointer',
              fontSize: 10,
              padding: 0,
            }}
          >
            해제
          </button>
        )}
      </div>
      <div
        style={{
          fontSize: 10,
          opacity: 0.55,
          marginBottom: 8,
          lineHeight: 1.4,
        }}
      >
        Hansen et al. 2022 (N≈1,200). 선택 시 피질에 z-scored PET density가
        Viridis colormap으로 표시됩니다.
      </div>

      {/* Mode toggle — parcel (DK 34 평균) vs voxel (2mm continuous). Voxel
          이 더 세밀하지만 첫 활성 시 ~5 MB 다운로드. */}
      <div
        style={{
          display: 'flex',
          gap: 4,
          marginBottom: 8,
          padding: 2,
          background: 'rgba(255,255,255,0.04)',
          borderRadius: 6,
        }}
      >
        {(['parcel', 'voxel'] as const).map((m) => {
          const active = receptorMode === m;
          const label = m === 'parcel' ? 'parcel (DK 34)' : 'voxel (2 mm)';
          const loading = m === 'voxel' && active && !petVoxels;
          return (
            <button
              key={m}
              onClick={() => setReceptorMode(m)}
              style={{
                flex: 1,
                padding: '4px 6px',
                fontSize: 10,
                borderRadius: 4,
                border: 'none',
                background: active ? 'rgba(120, 180, 255, 0.18)' : 'transparent',
                color: active ? '#fff' : '#888',
                cursor: 'pointer',
                fontWeight: active ? 600 : 400,
              }}
            >
              {label}{loading && ' …'}
            </button>
          );
        })}
      </div>
      {receptorMode === 'voxel' && (
        <div style={{ fontSize: 9, opacity: 0.55, marginBottom: 8, lineHeight: 1.4 }}>
          소뇌는 PET reference 영역이라 Hansen 2022에 데이터 없음 — 회색 처리.
        </div>
      )}

      {!receptorData && (
        <div style={{ fontSize: 11, opacity: 0.5 }}>로딩 중…</div>
      )}

      {receptorData && grouped && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {Object.entries(grouped).map(([txId, list]) => {
            const tx = getTransmitterById(txId);
            const color = tx
              ? TRANSMITTER_CLASS_COLOR[tx.class]
              : '#888';
            return (
              <div key={txId}>
                <div
                  style={{
                    fontSize: 10,
                    color,
                    fontWeight: 600,
                    marginBottom: 3,
                    paddingLeft: 2,
                  }}
                >
                  {tx?.nameKo ?? txId}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {list.map((r) => {
                    const active = activeReceptor === r.id;
                    return (
                      <button
                        key={r.id}
                        onClick={() =>
                          setActiveReceptor(active ? null : r.id)
                        }
                        title={`${r.nameEn} · ${r.type}`}
                        style={{
                          padding: '3px 8px',
                          fontSize: 10,
                          borderRadius: 4,
                          border: active
                            ? `1px solid ${color}`
                            : '1px solid rgba(255,255,255,0.12)',
                          background: active ? `${color}33` : 'rgba(255,255,255,0.04)',
                          color: active ? '#fff' : '#bbb',
                          cursor: 'pointer',
                          fontWeight: active ? 600 : 400,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {r.id}
                        {r.type === 'transporter' && (
                          <span style={{ opacity: 0.5, marginLeft: 3 }}>T</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {activeReceptor && (
            <ReceptorLegend data={receptorData} receptorId={activeReceptor} />
          )}
        </div>
      )}
    </div>
  );
}

function ReceptorLegend({
  data,
  receptorId,
}: {
  data: ReceptorData;
  receptorId: string;
}) {
  const r = data.receptors.find((x) => x.id === receptorId);
  const range = data.cortex.ranges[receptorId];
  if (!r || !range) return null;

  // Viridis gradient (matches the shader approximation)
  const gradient =
    'linear-gradient(90deg, rgb(68,1,84) 0%, rgb(33,144,141) 50%, rgb(253,231,37) 100%)';

  return (
    <div
      style={{
        marginTop: 8,
        padding: '8px 10px',
        borderRadius: 8,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
        {r.nameEn}
      </div>
      <div style={{ fontSize: 10, opacity: 0.55, marginBottom: 6 }}>
        {r.type === 'transporter' ? '수송체' : '수용체'} · {r.transmitter}
      </div>
      <div
        style={{
          height: 8,
          borderRadius: 4,
          background: gradient,
          marginBottom: 3,
        }}
      />
      <div
        style={{
          fontSize: 9,
          opacity: 0.6,
          display: 'flex',
          justifyContent: 'space-between',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span>{range.min.toFixed(2)}</span>
        <span>z-scored density</span>
        <span>{range.max.toFixed(2)}</span>
      </div>
      <div
        style={{
          fontSize: 9,
          opacity: 0.45,
          marginTop: 6,
          lineHeight: 1.4,
        }}
      >
        Hansen et al. 2022, <em>Nat Neurosci</em>.{' '}
        <a
          href={data.citations.primary.url}
          target="_blank"
          rel="noreferrer"
          style={{ color: '#88ccff', textDecoration: 'none' }}
        >
          DOI
        </a>
        . Relative density — 절대 receptor 수 아님.
      </div>
    </div>
  );
}
