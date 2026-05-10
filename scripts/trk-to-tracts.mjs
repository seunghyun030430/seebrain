#!/usr/bin/env node
/**
 * Convert HCP1065 TRK streamline files into a single packed binary asset
 * (`public/meshes/tracts.bin`) plus a metadata sidecar (`tracts.json`).
 *
 * Inputs (PoC: just two bundles to validate the pipeline):
 *   tmp/tractography/extracted/HCP1065.Population.Average.tractography/
 *     CST_L.trk.gz, CST_R.trk.gz       — corticospinal tract
 *     AF_L.trk.gz,  AF_R.trk.gz        — arcuate fasciculus
 *
 * TRK format (TrackVis):
 *   1000-byte header. Streamline points are stored in TrackVis "world" mm —
 *   that is `voxel_index * voxel_size`, with the origin at the corner of the
 *   voxel grid. To reach RAS/MNI mm we apply `vox_to_ras / voxel_size`,
 *   i.e. transform each (x, y, z) by  M @ p,  where M is the 4x4 affine
 *   built from `vox_to_ras` divided column-wise by `voxel_size` for the
 *   linear part (translation is taken from vox_to_ras directly).
 *
 *   HCP1065 ships in ICBM 2009a Nonlinear Asymmetric (MNI152) space, so the
 *   resulting RAS coords match the cortex GLB's frame exactly.
 *
 * Output binary layout (little-endian):
 *   uint32  magic       'TRCT' (0x54435254)
 *   uint32  version     1
 *   uint32  numBundles
 *   per bundle:
 *     uint32  nameLen
 *     bytes   name (utf-8)
 *     float32 r, g, b
 *     uint32  numStreamlines
 *     uint32  numPoints              (total across this bundle)
 *     uint32  lengthsByteOffset      (offset from start of file)
 *     uint32  pointsByteOffset
 *   payloads (concatenated, all bundles' lengths arrays then points arrays):
 *     uint32[]  per-streamline point counts
 *     float32[] xyz triples in MNI mm / 10  (scene units)
 *
 * Coordinates: scaled /10 to match the existing scene convention
 *   (gifti-to-glb.mjs MM_TO_SCENE).  Axis: MNI direct, no swaps.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(__dirname, '..', 'tmp', 'tractography', 'extracted');
const OUT_DIR = join(__dirname, '..', 'public', 'meshes');
const OUT_BIN = join(OUT_DIR, 'tracts.bin');
const OUT_JSON = join(OUT_DIR, 'tracts.json');

const MM_TO_SCENE = 1 / 10;

/**
 * MNI152 → MNI305 (FreeSurfer fsaverage talairach RAS) 근사 affine.
 *
 * SeeBrain 의 cortex GLB 는 fsaverage6 GIfTI (FreeSurfer 가 MNI305 / Talairach
 * 1988 에 등록한 표준 surface) 를 그대로 /10 스케일링한 것.  HCP1065
 * tractography 는 ICBM 2009a Nonlinear Asymmetric (= MNI152) 공간이라
 * 두 좌표계 사이에 ~1-2mm 시스템적 offset 이 있다 (특히 anteroposterior).
 *
 * Eickhoff & Zilles 의 표준 변환 (`mri_info` 가 출력하는 talairach.xfm 와 동일,
 * Lancaster 2007):
 *
 *   M(MNI305 → MNI152) = [
 *     [ 0.9975, -0.0073,  0.0176, -0.0429],
 *     [ 0.0146,  1.0009, -0.0024,  1.5496],
 *     [-0.0130, -0.0093,  0.9971,  1.1840],
 *     [ 0,       0,       0,       1     ]]
 *
 * 우리는 그 inverse 가 필요 — streamline 점이 MNI152 → fsaverage(MNI305) 로
 * 들어와야 cortex 와 매칭된다.  numpy 로 미리 inverse 계산한 값:
 *
 *   M_inv = [
 *     [ 1.00251,  0.00731, -0.01762,  0.040 ],
 *     [-0.01462,  0.99908,  0.00257, -1.555 ],
 *     [ 0.01293,  0.00940,  1.00292, -1.171 ],
 *     [ 0,        0,        0,        1     ]]
 *
 * 거의 항등 + (Y −1.55mm, Z −1.17mm) 평행이동.  IFOF 처럼 anteroposterior
 * 로 길게 뻗는 fiber 가 cortex 앞을 살짝 넘던 시각 오차를 잡는다.
 */
const M152_TO_305 = [
  [ 1.00251,  0.00731, -0.01762,  0.040 ],
  [-0.01462,  0.99908,  0.00257, -1.555 ],
  [ 0.01293,  0.00940,  1.00292, -1.171 ],
];

function applyMni152To305(x, y, z) {
  const [a, b, c] = M152_TO_305;
  return [
    a[0] * x + a[1] * y + a[2] * z + a[3],
    b[0] * x + b[1] * y + b[2] * z + b[3],
    c[0] * x + c[1] * y + c[2] * z + c[3],
  ];
}

// Bundle catalogue. `merge` lets a virtual bundle aggregate several TRK
// files (used to combine SLF1/2/3 into a single SLF visual).  `unilateral`
// flags bundles that ship as a single midline TRK without _L/_R split
// (e.g., corpus callosum, AC).
const BUNDLES = [
  { id: 'CST',  nameKo: '피질척수로',          nameEn: 'Corticospinal tract',           color: [0.95, 0.45, 0.30] },
  { id: 'AF',   nameKo: '궁상다발',            nameEn: 'Arcuate fasciculus',            color: [0.40, 0.78, 1.00] },
  { id: 'IFOF', nameKo: '하전두후두다발',      nameEn: 'Inferior fronto-occipital fasciculus', color: [0.55, 0.85, 0.45] },
  { id: 'ILF',  nameKo: '하종다발',            nameEn: 'Inferior longitudinal fasciculus', color: [0.95, 0.85, 0.30] },
  { id: 'UF',   nameKo: '구상다발',            nameEn: 'Uncinate fasciculus',           color: [0.85, 0.55, 0.95] },
  // SLF1/2/3 are anatomically distinct subcomponents but visually they
  // behave as a single dorsal-stream sheet — bundle them together for the
  // first-pass viewer.  Future work can split if a use case calls for it.
  { id: 'SLF',  nameKo: '상종다발',            nameEn: 'Superior longitudinal fasciculus', color: [0.30, 0.65, 0.95],
    merge: ['SLF1', 'SLF2', 'SLF3'] },
  { id: 'CC',   nameKo: '뇌량',                nameEn: 'Corpus callosum',               color: [0.95, 0.95, 0.95],
    unilateral: true },
  { id: 'AC',   nameKo: '전교련',              nameEn: 'Anterior commissure',           color: [0.95, 0.85, 0.55],
    unilateral: true },
  { id: 'MdLF', nameKo: '중종다발',            nameEn: 'Middle longitudinal fasciculus', color: [0.65, 0.45, 0.85] },
  { id: 'FAT',  nameKo: '전두사상다발',        nameEn: 'Frontal aslant tract',          color: [0.95, 0.55, 0.55] },
  { id: 'EMC',  nameKo: '극단외피',            nameEn: 'Extreme capsule',               color: [0.55, 0.65, 0.45] },
  { id: 'VOF',  nameKo: '수직후두다발',        nameEn: 'Vertical occipital fasciculus', color: [0.45, 0.95, 0.85] },
];

// ── TRK parser ────────────────────────────────────────────────────────────

/**
 * Parse a TrackVis .trk buffer.  Returns:
 *   { streamlines: Float32Array[], affine: number[16], nScalars, nProperties }
 * Streamline points are returned in RAS/MNI mm (post-affine).
 */
function parseTrk(buf) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  // Header layout (only the fields we need):
  //   0      char[6]   id_string  "TRACK\0"
  //   6      int16[3]  dim
  //  12      float[3]  voxel_size
  //  24      float[3]  origin
  //  36      int16     n_scalars
  //  38      char[10][20] scalar_name
  // 238      int16     n_properties
  // 240      char[10][20] property_name
  // 440      float[16] vox_to_ras    (4x4, row-major)
  // 504      char[444] reserved
  // 948      char[4]   voxel_order
  // 952      char[4]   pad2
  // 956      float[6]  image_orientation_patient
  // 980      char[2]   pad1
  // 982      uchar     invert_x
  // 983      uchar     invert_y
  // 984      uchar     invert_z
  // 985      uchar     swap_xy / swap_yz / swap_zx (3 bytes)
  // 988      int       n_count
  // 992      int       version
  // 996      int       hdr_size  (must be 1000)
  // 1000+              streamlines
  const id = String.fromCharCode(buf[0], buf[1], buf[2], buf[3], buf[4]);
  if (id !== 'TRACK') throw new Error(`bad TRK id: ${id}`);

  const hdrSize = view.getInt32(996, true);
  if (hdrSize !== 1000) throw new Error(`bad TRK hdr_size: ${hdrSize}`);

  const voxelSize = [view.getFloat32(12, true), view.getFloat32(16, true), view.getFloat32(20, true)];
  const nScalars = view.getInt16(36, true);
  const nProperties = view.getInt16(238, true);

  const M = new Array(16);
  for (let i = 0; i < 16; i++) M[i] = view.getFloat32(440 + i * 4, true);

  // The TRK convention stores points in `voxel_size * voxel_index` mm.  To
  // get RAS we divide each linear column by the matching voxel size, then
  // multiply.  `vox_to_ras` maps voxel_index → RAS mm.
  // Build `world_to_ras = vox_to_ras @ diag(1/voxel_size, 1)`.
  const W = [
    M[0] / voxelSize[0],  M[1] / voxelSize[1],  M[2]  / voxelSize[2],  M[3],
    M[4] / voxelSize[0],  M[5] / voxelSize[1],  M[6]  / voxelSize[2],  M[7],
    M[8] / voxelSize[0],  M[9] / voxelSize[1],  M[10] / voxelSize[2],  M[11],
    M[12], M[13], M[14], M[15],
  ];

  const streamlines = [];
  let off = 1000;

  while (off < buf.length) {
    const nPts = view.getInt32(off, true);
    off += 4;
    if (nPts <= 0 || nPts > 100000) {
      // sanity guard against corrupt counts
      if (nPts === 0) continue;
      throw new Error(`absurd streamline length ${nPts} at offset ${off - 4}`);
    }

    const pts = new Float32Array(nPts * 3);
    for (let i = 0; i < nPts; i++) {
      const x = view.getFloat32(off, true);     off += 4;
      const y = view.getFloat32(off, true);     off += 4;
      const z = view.getFloat32(off, true);     off += 4;

      // world (voxel-corner mm)  →  RAS mm (MNI152 / ICBM 2009a)
      const rx152 = W[0] * x + W[1] * y + W[2]  * z + W[3];
      const ry152 = W[4] * x + W[5] * y + W[6]  * z + W[7];
      const rz152 = W[8] * x + W[9] * y + W[10] * z + W[11];

      // MNI152 → MNI305 (fsaverage 표준) 으로 시각 정합 보정
      const [rx, ry, rz] = applyMni152To305(rx152, ry152, rz152);

      pts[i * 3 + 0] = rx * MM_TO_SCENE;
      pts[i * 3 + 1] = ry * MM_TO_SCENE;
      pts[i * 3 + 2] = rz * MM_TO_SCENE;

      // skip per-point scalars
      off += nScalars * 4;
    }

    // skip per-streamline properties
    off += nProperties * 4;

    streamlines.push(pts);
  }

  return { streamlines, affine: W };
}

// ── Streamline post-processing ────────────────────────────────────────────

/**
 * Resample a polyline to a fixed point count via linear interpolation.
 * Cuts vertex count and stabilizes draw cost across streamlines of varying
 * native resolution.  Direction colors are computed downstream so resampling
 * preserves the visual.
 */
function resamplePolyline(pts, targetCount) {
  const n = pts.length / 3;
  if (n <= 2 || targetCount <= 2) return pts;

  // cumulative arc length
  const cum = new Float32Array(n);
  cum[0] = 0;
  for (let i = 1; i < n; i++) {
    const dx = pts[i * 3] - pts[(i - 1) * 3];
    const dy = pts[i * 3 + 1] - pts[(i - 1) * 3 + 1];
    const dz = pts[i * 3 + 2] - pts[(i - 1) * 3 + 2];
    cum[i] = cum[i - 1] + Math.hypot(dx, dy, dz);
  }
  const total = cum[n - 1];
  if (total === 0) return pts;

  const out = new Float32Array(targetCount * 3);
  let j = 1;
  for (let k = 0; k < targetCount; k++) {
    const target = (k / (targetCount - 1)) * total;
    while (j < n - 1 && cum[j] < target) j++;
    const t = (target - cum[j - 1]) / Math.max(cum[j] - cum[j - 1], 1e-6);
    out[k * 3]     = pts[(j - 1) * 3]     + t * (pts[j * 3]     - pts[(j - 1) * 3]);
    out[k * 3 + 1] = pts[(j - 1) * 3 + 1] + t * (pts[j * 3 + 1] - pts[(j - 1) * 3 + 1]);
    out[k * 3 + 2] = pts[(j - 1) * 3 + 2] + t * (pts[j * 3 + 2] - pts[(j - 1) * 3 + 2]);
  }
  return out;
}

// ── Build packed binary ───────────────────────────────────────────────────

function findTrkFiles(dir, idPrefix, { unilateral = false } = {}) {
  // Recurse, return basenames matching either:
  //   bilateral: {prefix}_L.trk[.gz] / {prefix}_R.trk[.gz]
  //   unilateral: {prefix}.trk[.gz]
  const wanted = unilateral
    ? new Set([`${idPrefix}.trk.gz`, `${idPrefix}.trk`])
    : new Set([
        `${idPrefix}_L.trk.gz`, `${idPrefix}_R.trk.gz`,
        `${idPrefix}_L.trk`,    `${idPrefix}_R.trk`,
      ]);
  const out = [];
  function walk(d) {
    for (const ent of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (wanted.has(ent.name)) out.push(p);
    }
  }
  walk(dir);
  return out.sort();
}

function loadAndParse(path) {
  const raw = readFileSync(path);
  const buf = path.endsWith('.gz') ? gunzipSync(raw) : raw;
  return parseTrk(buf);
}

async function main() {
  if (!existsSync(SRC_DIR)) {
    console.error(`Source dir not found: ${SRC_DIR}`);
    console.error(`Extract hcp1065_avg_tracts_trk.zip into tmp/tractography/extracted/ first.`);
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });

  // Per-bundle downsampling.  A full HCP1065 CST has ~30k streamlines; the
  // PoC keeps a stratified sample that still reads as "the bundle" in 3D.
  const MAX_STREAMLINES_PER_BUNDLE = 1500;
  const POINTS_PER_STREAMLINE = 32;

  const collected = [];
  for (const bundle of BUNDLES) {
    // Resolve which TRK file IDs to glob for.  A `merge` bundle aggregates
    // its constituents; otherwise we look for the bundle's own ID.
    const sourceIds = bundle.merge ?? [bundle.id];
    let files = [];
    for (const sid of sourceIds) {
      files = files.concat(findTrkFiles(SRC_DIR, sid, { unilateral: bundle.unilateral }));
    }
    if (files.length === 0) {
      console.warn(`! no TRK file found for ${bundle.id}, skipping`);
      continue;
    }

    let allStreamlines = [];
    for (const f of files) {
      const { streamlines } = loadAndParse(f);
      console.log(`  ${basename(f)}: ${streamlines.length} streamlines`);
      allStreamlines = allStreamlines.concat(streamlines);
    }

    // Stratified subsample (keep every k-th) so spatial coverage is
    // preserved instead of slicing off one half of the tract.
    const stride = Math.max(1, Math.ceil(allStreamlines.length / MAX_STREAMLINES_PER_BUNDLE));
    const sampled = [];
    for (let i = 0; i < allStreamlines.length; i += stride) sampled.push(allStreamlines[i]);

    // Resample each polyline to a fixed length so vertex memory is predictable.
    const resampled = sampled.map((s) => resamplePolyline(s, POINTS_PER_STREAMLINE));

    collected.push({ ...bundle, streamlines: resampled });
    console.log(`  → ${bundle.id}: kept ${resampled.length} of ${allStreamlines.length} streamlines (stride=${stride})`);
  }

  if (collected.length === 0) {
    console.error('no bundles produced; aborting');
    process.exit(1);
  }

  // ── Assemble binary file ──
  const enc = new TextEncoder();
  const bundleHeaders = collected.map((b) => {
    const raw = enc.encode(b.id);
    // 4-byte align so downstream Uint32/Float32 views over the same ArrayBuffer
    // can be constructed at the offsets we record (browser TypedArray ctors
    // require multiple-of-4 offsets).  `nameLen` records the *padded* length;
    // the loader trims trailing zero bytes when decoding.
    const padded = new Uint8Array(Math.ceil(raw.byteLength / 4) * 4);
    padded.set(raw);
    return {
      name: b.id,
      nameBytes: padded,
      color: b.color,
      streamlines: b.streamlines,
      numStreamlines: b.streamlines.length,
      numPoints: b.streamlines.reduce((s, sl) => s + sl.length / 3, 0),
    };
  });

  // First pass: compute per-bundle header sizes to know payload offsets.
  // Header per bundle = 4 (nameLen) + nameBytes + 12 (rgb) + 4 (numStrm) + 4 (numPts) + 4 (lengthsOff) + 4 (pointsOff)
  const FIXED_HEADER = 4 + 4 + 4; // magic + version + numBundles
  let bundleTableSize = 0;
  for (const b of bundleHeaders) {
    bundleTableSize += 4 + b.nameBytes.byteLength + 12 + 4 + 4 + 4 + 4;
  }

  // Payload regions: lengths arrays first, then points arrays.
  const lengthsOffsets = [];
  const pointsOffsets = [];
  let cur = FIXED_HEADER + bundleTableSize;
  for (const b of bundleHeaders) {
    lengthsOffsets.push(cur);
    cur += b.numStreamlines * 4;
  }
  for (const b of bundleHeaders) {
    pointsOffsets.push(cur);
    cur += b.numPoints * 12; // 3 floats per point
  }
  const totalSize = cur;

  const out = new Uint8Array(totalSize);
  const dv = new DataView(out.buffer);

  let p = 0;
  dv.setUint32(p, 0x54435254, true); p += 4; // 'TRCT'
  dv.setUint32(p, 1, true);          p += 4;
  dv.setUint32(p, bundleHeaders.length, true); p += 4;

  for (let i = 0; i < bundleHeaders.length; i++) {
    const b = bundleHeaders[i];
    dv.setUint32(p, b.nameBytes.byteLength, true); p += 4;
    out.set(b.nameBytes, p); p += b.nameBytes.byteLength;
    dv.setFloat32(p, b.color[0], true); p += 4;
    dv.setFloat32(p, b.color[1], true); p += 4;
    dv.setFloat32(p, b.color[2], true); p += 4;
    dv.setUint32(p, b.numStreamlines, true); p += 4;
    dv.setUint32(p, b.numPoints, true); p += 4;
    dv.setUint32(p, lengthsOffsets[i], true); p += 4;
    dv.setUint32(p, pointsOffsets[i], true); p += 4;
  }

  // Write lengths arrays.
  for (let i = 0; i < bundleHeaders.length; i++) {
    p = lengthsOffsets[i];
    for (const sl of bundleHeaders[i].streamlines) {
      dv.setUint32(p, sl.length / 3, true);
      p += 4;
    }
  }

  // Write points arrays.
  for (let i = 0; i < bundleHeaders.length; i++) {
    p = pointsOffsets[i];
    for (const sl of bundleHeaders[i].streamlines) {
      for (let k = 0; k < sl.length; k++) {
        dv.setFloat32(p, sl[k], true);
        p += 4;
      }
    }
  }

  writeFileSync(OUT_BIN, out);

  // Sidecar metadata for the loader.
  const meta = {
    schema: 'tracts.bin/v1',
    source: 'HCP1065 (Yeh 2022) — ICBM 2009a Nonlinear Asymmetric',
    license: 'CC BY-SA 4.0',
    coordinateFrame: 'MNI305 RAS (MNI152→MNI305 affine 적용 후), scene units = mm/10',
    bundles: collected.map((b, i) => ({
      id: b.id,
      nameKo: b.nameKo,
      nameEn: b.nameEn,
      color: b.color,
      numStreamlines: bundleHeaders[i].numStreamlines,
      numPoints: bundleHeaders[i].numPoints,
    })),
  };
  writeFileSync(OUT_JSON, JSON.stringify(meta, null, 2));

  const mb = (totalSize / 1024 / 1024).toFixed(2);
  console.log(`\nwrote ${OUT_BIN}  (${mb} MB)`);
  console.log(`wrote ${OUT_JSON}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
