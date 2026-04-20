"""
Tuncel et al. 2024 — in vivo high-resolution SV2A synaptic density atlas.

N=33 healthy (HRRT scanner, 1.22mm voxel native), DK 34 cortex + 8
subcortical structures **including cerebellum**. Calibrated to absolute
density (pmol/mL) via postmortem [³H]UCB-J autoradiography (7 donors,
Bmax = 497 fmol/mg → linear regression VT = 3.56 + 0.03 × Bmax).

Source: xtra.nru.dk/SV2A-atlas (CC BY-NC-SA 4.0).
Distribution package contains both fsaverage GIfTI surfaces and a
volumetric MNI152 (sm5 = smoothed 5mm) NIfTI. We use the volumetric
version because SeeBrain meshes are in MNI direct coordinates.

Critical difference from Hansen-style receptor PET:
- Units are *absolute* (pmol/mL), not z-score. Range ~200–900.
- Cerebellum is not the reference region — actual measurement available.
- Modality is "synaptic_density", rendered with the inferno colormap to
  visually distinguish from the receptor (viridis) overlays.
"""

from __future__ import annotations

import zipfile
from pathlib import Path

import numpy as np

from .base import (
    AtlasBlob, ChannelMeta,
    download, load_volume, quantize_channel,
)

CACHE = Path(__file__).resolve().parent.parent.parent / 'tmp' / 'sv2a'
ZIP_URL = 'https://xtra.nru.dk/SV2A-atlas/data/SV2A_atlas.zip'
ZIP_NAME = 'SV2A_atlas.zip'
MNI_VOLUME = 'SV2A_atlas/Bmax.mean.MNI152.sm5.nii.gz'


def _ensure_extracted() -> Path:
    """Download SV2A_atlas.zip and extract the MNI volume; return its path."""
    zpath = CACHE / ZIP_NAME
    download(ZIP_URL, zpath)
    out = CACHE / Path(MNI_VOLUME).name
    if out.exists():
        return out
    print(f'  extract → {out.name}')
    with zipfile.ZipFile(zpath) as z:
        with z.open(MNI_VOLUME) as src, open(out, 'wb') as dst:
            dst.write(src.read())
    return out


def build() -> AtlasBlob:
    print('[tuncel_2024_sv2a] building SV2A synaptic density (N=33)')
    nifti = _ensure_extracted()
    vol = load_volume(nifti)

    # Preserve absolute pmol/mL — do NOT z-score. Quantize directly so the
    # browser shader can recover real Bmax for legend / tooltip use.
    q, scale, offset, lo, hi = quantize_channel(vol)
    voxels = q[None, :, :, :]

    channel = ChannelMeta(
        id='SV2A',
        label='시냅스 밀도 (SV2A)',
        transmitter=None,
        receptor_type=None,
        units='pmol/mL',
        scale=scale, offset=offset,
        range_min=lo, range_max=hi,
        voxel_count_nonzero=int((vol != 0).sum()),
        notes='Bmax via postmortem [3H]UCB-J calibration. '
              'Cerebellum 341 ± 55 pmol/mL (lowest among subcortical).',
    )

    return AtlasBlob(
        id='sv2a_synapse_v2024',
        modality='synaptic_density',
        display_name='Tuncel 2024 — SV2A synaptic density',
        channels=[channel],
        voxels=voxels,
        # SV2A actually covers cerebellum — no gray-out needed.
        coverage={'cortex': True, 'subcortex': True, 'cerebellum': True},
        colormap='inferno',  # visually distinct from receptor PET (viridis)
        license='CC BY-NC-SA 4.0',
        citation={
            'primary': 'Tuncel et al. 2024, J Neurosci 44(33):e1750232024.',
            'doi': '10.1523/JNEUROSCI.1750-23.2024',
            'data': 'xtra.nru.dk/SV2A-atlas',
        },
        has_parcel_fallback=False,
    )
