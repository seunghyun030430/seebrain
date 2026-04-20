#!/usr/bin/env python3
"""
Voxel-level PET receptor pipeline (Hansen 2022 NIfTI → web binary blob).

Mirrors `code/make_receptor_matrix.py` from netneurolab/hansen_receptors but
operates on voxel volumes instead of parcellated CSVs. Output is a single
binary file the browser can decode into a Three.js Data3DTexture for
fragment-shader sampling at MNI vertex positions.

Strategy:
  1. Download NIfTI files for the 18 receptors we use (cached in tmp/hansen/nifti/).
  2. Per receptor: load each tracer volume, resample to canonical 2mm MNI152
     grid (91×109×91), z-score across non-zero brain voxels, then weighted
     average across tracers per Hansen's formula.
  3. Stack into a single 4D array (18 channels × X × Y × Z), quantize to int8
     (z-scores roughly in [-3, +3] → scale to [-128, +127]).
  4. Write packed binary `public/data/pet_voxels.bin` + `pet_voxels_meta.json`
     describing layout, MNI affine, per-receptor scale/offset, citations.

Run:
  /usr/bin/python3 scripts/build-pet-voxels.py

Requires nibabel + numpy + scipy. Total download ~280 MB on first run, cached
afterwards. Output binary ~3.6 MB raw, ~1-2 MB after gzip.
"""

import json
import urllib.request
from pathlib import Path
from datetime import datetime

import numpy as np
import nibabel as nib
from scipy.ndimage import affine_transform
from scipy.stats import zscore

ROOT = Path(__file__).resolve().parent.parent
NIFTI_CACHE = ROOT / 'tmp' / 'hansen' / 'nifti'
OUT_DIR = ROOT / 'public' / 'data'
HANSEN_RAW = 'https://github.com/netneurolab/hansen_receptors/raw/main/data/PET_nifti_images'

# Per-receptor tracer list with subject counts. Mirrors make_receptor_matrix.py.
# Each entry: (filename, subject_count). For single-tracer receptors the
# weighted average reduces to that one map.
RECEPTOR_TRACERS = {
    '5HT1a':  [('5HT1a_way_hc36_savli.nii', 36)],
    '5HT1b':  [('5HT1b_p943_hc22_savli.nii', 22),
               ('5HT1b_p943_hc65_gallezot.nii.gz', 65)],
    '5HT2a':  [('5HT2a_cimbi_hc29_beliveau.nii', 29)],
    '5HT4':   [('5HT4_sb20_hc59_beliveau.nii', 59)],
    '5HT6':   [('5HT6_gsk_hc30_radhakrishnan.nii.gz', 30)],
    '5HTT':   [('5HTT_dasb_hc100_beliveau.nii', 100)],
    'A4B2':   [('A4B2_flubatine_hc30_hillmer.nii.gz', 30)],
    'CB1':    [('CB1_omar_hc77_normandin.nii.gz', 77)],
    'D1':     [('D1_SCH23390_hc13_kaller.nii', 13)],
    'D2':     [('D2_flb457_hc37_smith.nii.gz', 37),
               ('D2_flb457_hc55_sandiego.nii.gz', 55)],
    'DAT':    [('DAT_fpcit_hc174_dukart_spect.nii', 174)],
    'GABAa':  [('GABAa-bz_flumazenil_hc16_norgaard.nii', 16)],
    'H3':     [('H3_cban_hc8_gallezot.nii.gz', 8)],
    'M1':     [('M1_lsn_hc24_naganawa.nii.gz', 24)],
    'mGluR5': [('mGluR5_abp_hc22_rosaneto.nii', 22),
               ('mGluR5_abp_hc28_dubois.nii', 28),
               ('mGluR5_abp_hc73_smart.nii', 73)],
    'MOR':    [('MU_carfentanil_hc204_kantonen.nii', 204)],
    'NET':    [('NAT_MRB_hc77_ding.nii.gz', 77)],
    # spreng (n=3) is referenced in Hansen's CSV pipeline but the NIfTI
    # was never published in the repo — drop it for voxel-level work.
    'VAChT':  [('VAChT_feobv_hc4_tuominen.nii', 4),
               ('VAChT_feobv_hc5_bedard_sum.nii', 5),
               ('VAChT_feobv_hc18_aghourian_sum.nii', 18)],
}

RECEPTORS = list(RECEPTOR_TRACERS.keys())  # preserves order for binary layout

# Canonical target grid: MNI152 2mm. Matches FSL/SPM standard so any voxel
# coordinate (i, j, k) maps to MNI mm via a single affine. Most Hansen NIfTIs
# already live on this grid; the few that don't get resampled.
TARGET_SHAPE = (91, 109, 91)
TARGET_AFFINE = np.array([
    [-2.,  0.,  0.,   90.],
    [ 0.,  2.,  0., -126.],
    [ 0.,  0.,  2.,  -72.],
    [ 0.,  0.,  0.,    1.],
])


def download(name: str, dest: Path):
    """Download NIfTI from Hansen GitHub if not cached."""
    if dest.exists():
        return
    url = f'{HANSEN_RAW}/{name}'
    print(f'  download → {name}')
    dest.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(url, dest)


def load_volume(name: str) -> np.ndarray:
    """Load a Hansen NIfTI, resample to canonical 2mm MNI grid if needed."""
    path = NIFTI_CACHE / name
    download(name, path)
    img = nib.load(str(path))
    data = np.asarray(img.dataobj, dtype=np.float32)
    # Squeeze any 4th dimension (some are stored 4D with size 1).
    if data.ndim == 4 and data.shape[3] == 1:
        data = data[..., 0]

    if data.shape == TARGET_SHAPE and np.allclose(img.affine, TARGET_AFFINE, atol=0.5):
        return data

    # Resample by composing affines: target_affine maps (i,j,k)_target → MNI mm,
    # img.affine maps (i,j,k)_source → MNI mm. To pull source values onto the
    # target grid we need source = inv(img.affine) @ target_affine @ target_idx.
    src2tgt = np.linalg.inv(img.affine) @ TARGET_AFFINE
    matrix = src2tgt[:3, :3]
    offset = src2tgt[:3, 3]
    resampled = affine_transform(
        data, matrix, offset=offset,
        output_shape=TARGET_SHAPE, order=1, mode='constant', cval=0.0,
    ).astype(np.float32)
    return resampled


def zscore_brain(vol: np.ndarray) -> np.ndarray:
    """Z-score across non-zero voxels only (background stays 0)."""
    mask = vol != 0
    if not mask.any():
        return vol
    vals = vol[mask]
    mu, sigma = float(vals.mean()), float(vals.std())
    if sigma < 1e-9:
        return np.zeros_like(vol)
    out = np.zeros_like(vol, dtype=np.float32)
    out[mask] = (vals - mu) / sigma
    return out


def receptor_voxels(name: str) -> np.ndarray:
    """Return weighted-zscore-averaged voxel volume for one receptor."""
    tracers = RECEPTOR_TRACERS[name]
    if len(tracers) == 1:
        return zscore_brain(load_volume(tracers[0][0]))

    weighted = np.zeros(TARGET_SHAPE, dtype=np.float32)
    total_n = 0
    for fn, n in tracers:
        z = zscore_brain(load_volume(fn))
        weighted += z * n
        total_n += n
    return weighted / max(total_n, 1)


def quantize(vol: np.ndarray, scale: float, offset: float) -> np.ndarray:
    """Map float32 z-scores → int8 [-128, 127]. value = (raw - offset) / scale."""
    q = np.round((vol - offset) / scale)
    return np.clip(q, -128, 127).astype(np.int8)


def main():
    NIFTI_CACHE.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # Build per-receptor float32 volumes.
    print(f'Building voxel volumes for {len(RECEPTORS)} receptors...')
    volumes = {}
    for r in RECEPTORS:
        print(f'• {r}')
        volumes[r] = receptor_voxels(r)

    # Per-receptor scale/offset for int8 quantization. Use percentiles to
    # ignore extreme outliers (z-score tails) while preserving meaningful range.
    meta_per_receptor = {}
    quantized = np.zeros((len(RECEPTORS),) + TARGET_SHAPE, dtype=np.int8)
    for ch, r in enumerate(RECEPTORS):
        v = volumes[r]
        nonzero = v[v != 0]
        if nonzero.size == 0:
            scale, offset = 1.0, 0.0
        else:
            lo, hi = float(np.percentile(nonzero, 0.5)), float(np.percentile(nonzero, 99.5))
            offset = (lo + hi) / 2.0
            scale = max((hi - lo) / 254.0, 1e-6)
        quantized[ch] = quantize(v, scale, offset)
        nonzero_q = quantized[ch][volumes[r] != 0]
        meta_per_receptor[r] = {
            'channel': ch,
            'scale': scale,
            'offset': offset,
            'zscore_min_p005': float(nonzero.min()) if nonzero.size else 0.0,
            'zscore_max_p995': float(nonzero.max()) if nonzero.size else 0.0,
            'voxel_count_nonzero': int((volumes[r] != 0).sum()),
            'tracers': [{'file': fn, 'n': n} for fn, n in RECEPTOR_TRACERS[r]],
        }

    # Pack as channel-major: [channel][k][j][i] (Three.js Data3DTexture expects
    # XYZ-major byte stream per slice; we'll handle layout per-channel browser
    # side). Total bytes = 18 × 91 × 109 × 91 = 16,234,002 ≈ 15.5 MB raw.
    bin_path = OUT_DIR / 'pet_voxels.bin'
    with open(bin_path, 'wb') as fp:
        fp.write(quantized.tobytes(order='C'))
    bin_size = bin_path.stat().st_size

    meta = {
        'format': 'pet_voxels_v1',
        'shape': {
            'channels': len(RECEPTORS),
            'x': TARGET_SHAPE[0], 'y': TARGET_SHAPE[1], 'z': TARGET_SHAPE[2],
        },
        'dtype': 'int8',
        'channel_order': RECEPTORS,
        'mni_affine': TARGET_AFFINE.tolist(),
        'voxel_size_mm': [2.0, 2.0, 2.0],
        'quantization': {
            'note': 'value_zscore = int8 * scale + offset (per channel)',
            'per_receptor': meta_per_receptor,
        },
        'citations': {
            'primary': {
                'text': 'Hansen et al. (2022). Mapping neurotransmitter systems to the structural and functional organization of the human neocortex.',
                'doi': '10.1038/s41593-022-01186-3',
            },
            'data': 'https://github.com/netneurolab/hansen_receptors',
            'caveats': [
                'Z-score normalized per-receptor across non-zero voxels (Hansen weighted-average across tracers).',
                'Cerebellum BPND ≈ 0 because cerebellum is the SRTM reference region — display gray, not as low density.',
                'Voxel resolution 2mm is Hansen NIfTI native; effective resolution after group averaging ~6-8mm.',
            ],
        },
        'built_at': datetime.utcnow().isoformat() + 'Z',
    }
    meta_path = OUT_DIR / 'pet_voxels_meta.json'
    meta_path.write_text(json.dumps(meta, indent=2))

    print()
    print(f'✓ Wrote {bin_path} ({bin_size/1024/1024:.2f} MB)')
    print(f'✓ Wrote {meta_path}')
    print(f'  channels: {len(RECEPTORS)}')
    print(f'  grid: {TARGET_SHAPE} @ 2mm MNI152')
    print(f'  serve as: pet_voxels.bin (consider .br precompression for delivery)')


if __name__ == '__main__':
    main()
