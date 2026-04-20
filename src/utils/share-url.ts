/**
 * Shareable URL hash — serialize the visible Zustand state so a user can
 * copy the current browser URL and reopen it with everything restored
 * (selected region, exploded, overlay, transmitter, tab, etc.).
 *
 * Format: `#key=value&key=value&...` with URL-encoded values. Only fields
 * that differ from the default are written so the base URL stays clean.
 * History is written with `replaceState` — we don't pollute back/forward.
 *
 * v1 scope: state only. Camera pose is stored in a future revision.
 */

import { BRAIN_REGIONS, type Lobe } from '../data/brain-regions';
import type { CortexMode } from '../stores/brain-store';

type TabId = 'anatomy' | 'molecules' | 'imaging' | 'scenarios';

export interface ShareableState {
  cortexMode: CortexMode;
  showWhiteMatter: boolean;
  showRegionMarkers: boolean;
  showConnections: boolean;
  showLabels: boolean;
  explodeFactor: number;
  selectedRegionId: string | null;
  highlightedTransmitter: string | null;
  activeOverlay: { overlayId: string; channelId: string } | null;
  overlayThreshold: number;
  hiddenLobes: Lobe[];
  activeTab: TabId;
}

const DEFAULTS: ShareableState = {
  cortexMode: 'solid',
  showWhiteMatter: false,
  showRegionMarkers: true,
  showConnections: false,
  showLabels: true,
  explodeFactor: 0,
  selectedRegionId: null,
  highlightedTransmitter: null,
  activeOverlay: null,
  overlayThreshold: 0,
  hiddenLobes: [],
  activeTab: 'anatomy',
};

const CORTEX_MODE_SHORT: Record<CortexMode, string> = {
  solid: 's',
  xray: 'x',
  hidden: 'h',
};
const CORTEX_MODE_FROM: Record<string, CortexMode> = {
  s: 'solid',
  x: 'xray',
  h: 'hidden',
};

const TABS: TabId[] = ['anatomy', 'molecules', 'imaging', 'scenarios'];

export function serialize(s: ShareableState): string {
  const kv: string[] = [];
  const push = (k: string, v: string) => kv.push(`${k}=${v}`);

  if (s.cortexMode !== DEFAULTS.cortexMode) push('cm', CORTEX_MODE_SHORT[s.cortexMode]);
  if (s.showWhiteMatter !== DEFAULTS.showWhiteMatter) push('wm', s.showWhiteMatter ? '1' : '0');
  if (s.showRegionMarkers !== DEFAULTS.showRegionMarkers) push('rm', s.showRegionMarkers ? '1' : '0');
  if (s.showConnections !== DEFAULTS.showConnections) push('cn', s.showConnections ? '1' : '0');
  if (s.showLabels !== DEFAULTS.showLabels) push('lb', s.showLabels ? '1' : '0');
  if (Math.abs(s.explodeFactor) > 1e-3) push('ex', s.explodeFactor.toFixed(2));
  if (s.selectedRegionId) push('sel', encodeURIComponent(s.selectedRegionId));
  if (s.highlightedTransmitter) push('tx', encodeURIComponent(s.highlightedTransmitter));
  if (s.activeOverlay) {
    push(
      'ov',
      encodeURIComponent(`${s.activeOverlay.overlayId}.${s.activeOverlay.channelId}`),
    );
  }
  if (Math.abs(s.overlayThreshold) > 1e-3) push('th', s.overlayThreshold.toFixed(2));
  if (s.hiddenLobes.length > 0) push('lbh', s.hiddenLobes.join(','));
  if (s.activeTab !== DEFAULTS.activeTab) push('tab', s.activeTab);

  return kv.join('&');
}

export function parse(hash: string): Partial<ShareableState> {
  const raw = hash.replace(/^#/, '');
  if (!raw) return {};
  const out: Partial<ShareableState> = {};
  for (const pair of raw.split('&')) {
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    const k = pair.slice(0, eq);
    const v = pair.slice(eq + 1);
    switch (k) {
      case 'cm':
        if (CORTEX_MODE_FROM[v]) out.cortexMode = CORTEX_MODE_FROM[v];
        break;
      case 'wm':
        out.showWhiteMatter = v === '1';
        break;
      case 'rm':
        out.showRegionMarkers = v === '1';
        break;
      case 'cn':
        out.showConnections = v === '1';
        break;
      case 'lb':
        out.showLabels = v === '1';
        break;
      case 'ex': {
        const n = Number(v);
        if (Number.isFinite(n)) out.explodeFactor = Math.max(0, Math.min(1, n));
        break;
      }
      case 'sel':
        out.selectedRegionId = decodeURIComponent(v);
        break;
      case 'tx':
        out.highlightedTransmitter = decodeURIComponent(v);
        break;
      case 'ov': {
        const decoded = decodeURIComponent(v);
        const dot = decoded.indexOf('.');
        if (dot > 0) {
          out.activeOverlay = {
            overlayId: decoded.slice(0, dot),
            channelId: decoded.slice(dot + 1),
          };
        }
        break;
      }
      case 'th': {
        const n = Number(v);
        if (Number.isFinite(n)) out.overlayThreshold = Math.max(0, Math.min(1, n));
        break;
      }
      case 'lbh':
        out.hiddenLobes = v.split(',').filter(Boolean) as Lobe[];
        break;
      case 'tab':
        if ((TABS as string[]).includes(v)) out.activeTab = v as TabId;
        break;
    }
  }
  return out;
}

/**
 * 현재 window.location.hash를 읽어 parsed 부분 상태 + selectedRegion 객체를
 * 반환. App 초기화 시 한 번 호출.
 */
export function readInitialFromUrl(): {
  patch: Partial<ShareableState>;
  selectedRegion: (typeof BRAIN_REGIONS)[number] | null;
} {
  if (typeof window === 'undefined') return { patch: {}, selectedRegion: null };
  const patch = parse(window.location.hash);
  const selectedRegion = patch.selectedRegionId
    ? BRAIN_REGIONS.find((r) => r.id === patch.selectedRegionId) ?? null
    : null;
  return { patch, selectedRegion };
}

let writeTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Queue a URL hash update. Debounced 200ms — explode slider drag or orbit
 * would otherwise spam history.replaceState 60×/sec.
 */
export function scheduleWrite(state: ShareableState): void {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    const encoded = serialize(state);
    const newHash = encoded ? `#${encoded}` : '';
    const current = window.location.hash;
    if (current === newHash) return;
    const url = window.location.pathname + window.location.search + newHash;
    window.history.replaceState(null, '', url);
  }, 200);
}
