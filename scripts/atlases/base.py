"""
Common types + utilities for SeeBrain atlas plugins.

Each plugin under `scripts/atlases/` exposes a single `build()` function that
returns an `AtlasBlob`. `scripts/build-overlays.py` runs every plugin in turn
and serializes the blobs into one binary per overlay plus a master
`public/data/overlays/manifest.json`.

Common conventions across all plugins:
- Resample to canonical FSL/SPM 2mm MNI152 grid (91x109x91).
- Store quantized int8 channel data (per-channel scale/offset).
- Z-score normalize PET maps (Hansen-style); preserve absolute units when
  available (SV2A pmol/mL).
- Cerebellum coverage decided per-atlas in `coverage.cerebellum`.
"""

from __future__ import annotations

import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import numpy as np
import nibabel as nib
from scipy.ndimage import affine_transform


# Canonical MNI152 2mm grid — matches FSL/SPM standard. Every plugin must
# resample its NIfTI volumes onto this grid so the browser shader can use a
# single inverse-affine to look up by MNI mm position.
TARGET_SHAPE = (91, 109, 91)
TARGET_AFFINE = np.array([
    [-2.,  0.,  0.,   90.],
    [ 0.,  2.,  0., -126.],
    [ 0.,  0.,  2.,  -72.],
    [ 0.,  0.,  0.,    1.],
])


@dataclass
class ChannelMeta:
    """Per-channel metadata embedded in the per-atlas JSON sidecar."""
    id: str                           # short id, e.g. "5HT1a", "SV2A", "D2"
    label: str                        # display label, can be Korean
    transmitter: str | None = None    # only for receptor channels
    receptor_type: str | None = None  # "receptor" | "transporter" | None
    units: str = "z-score"            # "z-score" | "pmol/mL" | "BPND" | …
    scale: float = 1.0                # dequantization: zscore = u8*scale+offset
    offset: float = 0.0
    range_min: float = -1.0           # colour map range floor (in `units`)
    range_max: float = 1.0
    voxel_count_nonzero: int = 0
    notes: str = ""


@dataclass
class AtlasBlob:
    """Build artifact of one atlas plugin."""
    id: str                                    # "hansen_receptors_v2022"
    modality: str                              # "receptor_pet" | "synaptic_density" | …
    display_name: str                          # human friendly
    channels: list[ChannelMeta]                # in stored order
    voxels: np.ndarray                         # int8, shape (n_channels,) + TARGET_SHAPE
    coverage: dict                             # {"cortex": True, "subcortex": True, "cerebellum": True}
    colormap: str                              # "viridis" | "inferno" | "plasma" | "magma" | "hot"
    license: str
    citation: dict                             # {"primary": "...", "doi": "..."}
    has_parcel_fallback: bool = False          # True iff legacy parcel CSV exists


# ── shared utilities ────────────────────────────────────────────────────────

def download(url: str, dest: Path):
    """Download to `dest` if not cached. Plugins call this for their NIfTI."""
    if dest.exists():
        return
    print(f'  download → {dest.name}')
    dest.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(url, dest)


def load_volume(path: Path) -> np.ndarray:
    """Load a NIfTI; resample to canonical 2mm MNI152 grid if needed."""
    img = nib.load(str(path))
    data = np.asarray(img.dataobj, dtype=np.float32)
    if data.ndim == 4 and data.shape[3] == 1:
        data = data[..., 0]

    if data.shape == TARGET_SHAPE and np.allclose(img.affine, TARGET_AFFINE, atol=0.5):
        return data

    src2tgt = np.linalg.inv(img.affine) @ TARGET_AFFINE
    matrix = src2tgt[:3, :3]
    offset = src2tgt[:3, 3]
    return affine_transform(
        data, matrix, offset=offset,
        output_shape=TARGET_SHAPE, order=1, mode='constant', cval=0.0,
    ).astype(np.float32)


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


def quantize_channel(
    vol: np.ndarray,
    *,
    p_lo: float = 0.5,
    p_hi: float = 99.5,
) -> tuple[np.ndarray, float, float, float, float]:
    """
    Quantize a float32 volume to int8 using percentile-based clipping.
    Returns (int8 array, scale, offset, range_min, range_max).
    Dequantize: value = int8 * scale + offset (in original units).
    Background zeros remain zero in the int8 output.
    """
    nonzero = vol[vol != 0]
    if nonzero.size == 0:
        return vol.astype(np.int8), 1.0, 0.0, 0.0, 0.0
    lo = float(np.percentile(nonzero, p_lo))
    hi = float(np.percentile(nonzero, p_hi))
    offset = (lo + hi) / 2.0
    scale = max((hi - lo) / 254.0, 1e-9)
    q = np.round((vol - offset) / scale)
    return (
        np.clip(q, -128, 127).astype(np.int8),
        scale,
        offset,
        lo,
        hi,
    )
