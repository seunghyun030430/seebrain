import { useBrainStore } from '../../stores/brain-store';
import { BRAIN_REGIONS, LOBE_INFO } from '../../data/brain-regions';
import { getTransmitterById } from '../../data/neurotransmitters';

/**
 * 고정 하단 status bar.
 *   - 왼쪽: 선택된 region의 메타데이터(이름·약어·엽·MNI 좌표·활성도·
 *     transmitter·연결 수·주요 기능·Brodmann areas).
 *   - 오른쪽: contact · system info.
 * 선택이 없을 땐 간단한 기본 정보만 표시.
 */
const CONTACT_EMAIL = 'seunghyun030430@gmail.com';

const C = {
  bg: 'rgba(8, 10, 18, 0.94)',
  border: 'rgba(255, 255, 255, 0.07)',
  textPrimary: '#e8ecf5',
  textSecondary: 'rgba(232, 236, 245, 0.6)',
  textMuted: 'rgba(232, 236, 245, 0.38)',
  accent: '#6aa6ff',
};

export function StatusBar() {
  const selected = useBrainStore((s) => s.selectedRegion);
  const hovered = useBrainStore((s) => s.hoveredRegion);
  const regionActivations = useBrainStore((s) => s.regionActivations);

  // hover 상태의 region을 선택이 없을 때에만 미리보기로 보여줌.
  const previewed =
    selected ??
    (hovered ? BRAIN_REGIONS.find((r) => r.id === hovered) ?? null : null);

  const activity = previewed
    ? regionActivations.get(previewed.id) ?? previewed.defaultActivity
    : 0;

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        background: C.bg,
        backdropFilter: 'blur(14px)',
        borderTop: `1px solid ${C.border}`,
        color: C.textPrimary,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 16px',
        gap: 16,
        fontSize: 11.5,
        minHeight: 34,
        // 아래쪽에 safe-area가 있을 수 있음(iOS 홈 인디케이터).
        paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
      }}
    >
      {/* Left — selected region metadata */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          minWidth: 0,
          flex: 1,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {previewed ? (
          <>
            <span
              title="선택/호버 영역"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  background: previewed.color,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontWeight: 650,
                  color: C.textPrimary,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 260,
                }}
              >
                {previewed.nameEn}
                <span style={{ color: C.textSecondary, fontWeight: 500, marginLeft: 4 }}>
                  ({previewed.abbreviation})
                </span>
                <span style={{ color: C.textSecondary, fontWeight: 500, marginLeft: 6 }}>
                  {previewed.nameKo}
                </span>
              </span>
              {!selected && (
                <span
                  style={{
                    color: C.textMuted,
                    fontStyle: 'italic',
                    marginLeft: 4,
                  }}
                >
                  (hover)
                </span>
              )}
            </span>
            <Sep />
            <Chip
              label="Lobe"
              value={`${LOBE_INFO[previewed.lobe]?.nameEn ?? previewed.lobe} ${
                LOBE_INFO[previewed.lobe]?.nameKo ?? ''
              }`.trim()}
            />
            <Chip
              label="MNI"
              value={previewed.position
                .map((c) => (c * 10).toFixed(0))
                .join(', ')}
              mono
            />
            <Chip
              label="Hemi"
              value={
                previewed.hemisphere === 'L'
                  ? 'L 좌'
                  : previewed.hemisphere === 'R'
                  ? 'R 우'
                  : 'C 정중'
              }
            />
            <Chip
              label="Activity"
              value={`${(activity * 100).toFixed(0)}%`}
              mono
            />
            {previewed.brodmannAreas.length > 0 && (
              <Chip
                label="BA"
                value={previewed.brodmannAreas.join(', ')}
                mono
              />
            )}
            <Chip
              label="Conn"
              value={`${previewed.connections.length}`}
              mono
            />
            {previewed.neurotransmitters.length > 0 && (
              <Chip
                label="NT"
                value={previewed.neurotransmitters
                  .slice(0, 3)
                  .map((id) => {
                    const t = getTransmitterById(id);
                    return t ? `${t.nameEn} ${t.nameKo}` : id;
                  })
                  .join(' · ')}
              />
            )}
            {previewed.functions.length > 0 && (
              <span
                style={{
                  color: C.textSecondary,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  minWidth: 0,
                }}
                title={previewed.functions.join(' / ')}
              >
                {previewed.functions.slice(0, 2).join(' / ')}
              </span>
            )}
          </>
        ) : (
          <span style={{ color: C.textMuted }}>
            영역을 클릭하거나 호버하면 상세 정보가 여기에 표시됩니다.
          </span>
        )}
      </div>

      {/* Right — contact + system */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          color: C.textMuted,
          flexShrink: 0,
        }}
      >
        <span>{BRAIN_REGIONS.length} regions · MNI152</span>
        <Sep />
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          style={{
            color: C.textSecondary,
            textDecoration: 'none',
            borderBottom: '1px dashed transparent',
            transition: 'color 0.15s, border-color 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLAnchorElement).style.color = C.accent;
            (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = C.accent;
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLAnchorElement).style.color = C.textSecondary;
            (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = 'transparent';
          }}
        >
          ✉ {CONTACT_EMAIL}
        </a>
      </div>
    </div>
  );
}

function Chip({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 5,
        color: C.textSecondary,
      }}
    >
      <span style={{ color: C.textMuted, fontSize: 10.5 }}>{label}</span>
      <span
        style={{
          color: C.textPrimary,
          fontVariantNumeric: mono ? 'tabular-nums' : undefined,
          fontFamily: mono
            ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
            : undefined,
          fontSize: 11,
        }}
      >
        {value}
      </span>
    </span>
  );
}

function Sep() {
  return (
    <span
      aria-hidden="true"
      style={{ color: C.textMuted, opacity: 0.45, fontSize: 10 }}
    >
      │
    </span>
  );
}
