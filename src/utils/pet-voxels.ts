import * as THREE from 'three';

/**
 * Voxel-level Hansen 2022 PET overlay.
 *
 * Built by `scripts/build-pet-voxels.py` into:
 *   public/data/pet_voxels.bin   — int8 stream, 18 channels × 91×109×91
 *   public/data/pet_voxels_meta.json — channel layout + per-receptor scale/offset
 *
 * Browser side: load both once, slice per-receptor channel into a Three.js
 * Data3DTexture (uint8, RedFormat). Shader samples by MNI mm position
 * inversely transformed through the published MNI152 2mm affine.
 *
 * The signed → unsigned shift is folded into the dequantization constants
 * (see `getReceptorTexture`) so the shader does a single multiply-add to
 * recover the original z-score.
 */

interface ReceptorChannelMeta {
  channel: number;
  scale: number;
  offset: number;
  zscore_min_p005: number;
  zscore_max_p995: number;
  voxel_count_nonzero: number;
}

export interface PetVoxelMeta {
  format: string;
  shape: { channels: number; x: number; y: number; z: number };
  dtype: string;
  channel_order: string[];
  mni_affine: number[][];
  voxel_size_mm: [number, number, number];
  quantization: {
    note: string;
    per_receptor: Record<string, ReceptorChannelMeta>;
  };
  citations: {
    primary: { text: string; doi: string };
    data: string;
    caveats: string[];
  };
  built_at: string;
}

export interface PetVoxelDataset {
  meta: PetVoxelMeta;
  /** Raw int8 view over the entire packed binary (18 × X × Y × Z bytes). */
  raw: Int8Array;
}

export interface ReceptorVoxelTexture {
  texture: THREE.Data3DTexture;
  /** Dequantize: zscore = sample_uint8 * scale + offset (sample is normalized
   *  to 0..1 by GL when read; multiply by 255 in the shader before applying). */
  scale: number;
  offset: number;
  zscoreMin: number;
  zscoreMax: number;
}

let cached: Promise<PetVoxelDataset> | null = null;

/** Lazy singleton — fetch + parse the voxel asset at most once per session. */
export function loadPetVoxels(): Promise<PetVoxelDataset> {
  if (cached) return cached;
  cached = (async () => {
    const [metaResp, binResp] = await Promise.all([
      fetch('/data/pet_voxels_meta.json'),
      fetch('/data/pet_voxels.bin'),
    ]);
    if (!metaResp.ok) throw new Error(`pet_voxels_meta.json: ${metaResp.status}`);
    if (!binResp.ok) throw new Error(`pet_voxels.bin: ${binResp.status}`);
    const meta = (await metaResp.json()) as PetVoxelMeta;
    const buf = await binResp.arrayBuffer();
    const raw = new Int8Array(buf);
    const expected =
      meta.shape.channels * meta.shape.x * meta.shape.y * meta.shape.z;
    if (raw.byteLength !== expected) {
      throw new Error(
        `pet_voxels.bin size mismatch: got ${raw.byteLength}, expected ${expected}`,
      );
    }
    return { meta, raw };
  })();
  return cached;
}

/**
 * Slice one receptor channel out of the packed int8 array and upload it as a
 * 3D texture. Caller owns the returned texture (call `.dispose()` when done).
 *
 * The shift +128 converts int8 → uint8 (range [0, 255]) so we can use the
 * universally-supported `UnsignedByteType` instead of `ByteType`. The shift
 * is folded into the offset constant: original raw byte b in [-128,127] maps
 * to uint8 u = b + 128, and the dequantization becomes
 *   zscore = b * scale + offset
 *          = (u - 128) * scale + offset
 *          = u * scale + (offset - 128 * scale)
 * GL further normalizes uint8 to [0,1] when sampling, so the shader applies
 *   zscore = sample.r * 255 * scale + (offset - 128 * scale)
 */
export function getReceptorTexture(
  dataset: PetVoxelDataset,
  receptor: string,
): ReceptorVoxelTexture | null {
  const info = dataset.meta.quantization.per_receptor[receptor];
  if (!info) return null;

  const { x, y, z } = dataset.meta.shape;
  const voxelsPerChannel = x * y * z;
  const start = info.channel * voxelsPerChannel;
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
    scale: info.scale,
    offset: info.offset - 128 * info.scale,
    zscoreMin: info.zscore_min_p005,
    zscoreMax: info.zscore_max_p995,
  };
}
