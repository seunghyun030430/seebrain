import * as THREE from 'three';

/**
 * Multi-modality overlay registry. Successor to `pet-voxels.ts` — now loads
 * a master `manifest.json` listing every overlay (Hansen receptor PET, SV2A
 * synaptic density, malen-D2, and future tau / neuroinflammation maps).
 *
 * Build artifacts come from `scripts/build-overlays.py`:
 *   public/data/overlays/manifest.json
 *   public/data/overlays/<overlay_id>.bin    (int8, channels × X×Y×Z)
 *   public/data/overlays/<overlay_id>.json   (per-channel scale/offset/units)
 *
 * Browser-side: per-overlay lazy fetch, per-channel slice into a Three.js
 * Data3DTexture. The shader recovers the original signal value as
 * `sample.r * 255 * channel.scale + (channel.offset - 128 * channel.scale)`.
 */

export type ColormapId = 'viridis' | 'inferno' | 'plasma' | 'magma' | 'hot';

export interface ModalityInfo {
  id: string;
  label: string;
  colormapDefault: ColormapId;
  description: string;
}

export interface OverlayManifestEntry {
  id: string;
  modality: string;
  displayName: string;
  binFile: string;
  metaFile: string;
  channelCount: number;
  colormap: ColormapId;
  coverage: { cortex: boolean; subcortex: boolean; cerebellum: boolean };
  license: string;
}

export interface OverlayManifest {
  version: number;
  builtAt: string;
  modalities: ModalityInfo[];
  overlays: OverlayManifestEntry[];
}

export interface ChannelMeta {
  id: string;
  label: string;
  transmitter: string | null;
  receptorType: 'receptor' | 'transporter' | null;
  units: string;
  scale: number;
  offset: number;
  rangeMin: number;
  rangeMax: number;
  voxelCountNonzero: number;
  notes: string;
}

export interface OverlayMeta {
  id: string;
  modality: string;
  displayName: string;
  shape: { channels: number; x: number; y: number; z: number };
  dtype: string;
  mniAffine: number[][];
  voxelSizeMm: [number, number, number];
  colormap: ColormapId;
  coverage: { cortex: boolean; subcortex: boolean; cerebellum: boolean };
  license: string;
  citation: { primary: string; doi: string; data: string };
  channels: ChannelMeta[];
}

export interface OverlayDataset {
  meta: OverlayMeta;
  raw: Int8Array;
}

export interface ChannelTexture {
  texture: THREE.Data3DTexture;
  scale: number;
  offset: number;
  rangeMin: number;
  rangeMax: number;
  channel: ChannelMeta;
}

const BASE = '/data/overlays';

let manifestPromise: Promise<OverlayManifest> | null = null;
const overlayCache = new Map<string, Promise<OverlayDataset>>();

/** Lazy singleton — fetch manifest at most once per session. */
export function loadManifest(): Promise<OverlayManifest> {
  if (manifestPromise) return manifestPromise;
  manifestPromise = (async () => {
    const resp = await fetch(`${BASE}/manifest.json`);
    if (!resp.ok) throw new Error(`overlay manifest: ${resp.status}`);
    return (await resp.json()) as OverlayManifest;
  })();
  return manifestPromise;
}

/** Lazy fetch + parse a single overlay (binary + sidecar JSON). Cached. */
export function loadOverlay(overlayId: string): Promise<OverlayDataset> {
  const cached = overlayCache.get(overlayId);
  if (cached) return cached;

  const promise = (async () => {
    const manifest = await loadManifest();
    const entry = manifest.overlays.find((o) => o.id === overlayId);
    if (!entry) throw new Error(`unknown overlay: ${overlayId}`);
    const [metaResp, binResp] = await Promise.all([
      fetch(`${BASE}/${entry.metaFile}`),
      fetch(`${BASE}/${entry.binFile}`),
    ]);
    if (!metaResp.ok) throw new Error(`overlay meta ${overlayId}: ${metaResp.status}`);
    if (!binResp.ok) throw new Error(`overlay bin ${overlayId}: ${binResp.status}`);
    const meta = (await metaResp.json()) as OverlayMeta;
    const buf = await binResp.arrayBuffer();
    const raw = new Int8Array(buf);
    const expected = meta.shape.channels * meta.shape.x * meta.shape.y * meta.shape.z;
    if (raw.byteLength !== expected) {
      throw new Error(`bin size mismatch: got ${raw.byteLength}, expected ${expected}`);
    }
    return { meta, raw };
  })();

  overlayCache.set(overlayId, promise);
  return promise;
}

/**
 * Slice one channel's int8 voxels out of a loaded overlay; upload as a 3D
 * texture. Caller owns the returned texture and must `.dispose()` when done.
 *
 * The +128 shift converts int8 → uint8 so we can use the universally
 * supported `UnsignedByteType`. The shift is folded into the offset so the
 * shader's dequantization is a single multiply-add:
 *   value = sample.r * 255 * scale + (offset - 128 * scale)
 */
export function getChannelTexture(
  dataset: OverlayDataset,
  channelId: string,
): ChannelTexture | null {
  const channel = dataset.meta.channels.find((c) => c.id === channelId);
  if (!channel) return null;

  const { x, y, z, channels } = dataset.meta.shape;
  const voxelsPerChannel = x * y * z;
  const channelIndex = dataset.meta.channels.findIndex((c) => c.id === channelId);
  if (channelIndex < 0 || channelIndex >= channels) return null;

  const start = channelIndex * voxelsPerChannel;
  const slice = dataset.raw.subarray(start, start + voxelsPerChannel);
  const u8 = new Uint8Array(voxelsPerChannel);
  for (let i = 0; i < voxelsPerChannel; i++) u8[i] = slice[i] + 128;

  const tex = new THREE.Data3DTexture(u8, x, y, z);
  tex.format = THREE.RedFormat;
  tex.type = THREE.UnsignedByteType;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;

  return {
    texture: tex,
    scale: channel.scale,
    offset: channel.offset - 128 * channel.scale,
    rangeMin: channel.rangeMin,
    rangeMax: channel.rangeMax,
    channel,
  };
}

/** Numeric id used by the shader to pick a colormap branch. */
export function colormapToShaderId(c: ColormapId): number {
  switch (c) {
    case 'viridis': return 0;
    case 'inferno': return 1;
    case 'plasma':  return 2;
    case 'magma':   return 3;
    case 'hot':     return 4;
  }
}
