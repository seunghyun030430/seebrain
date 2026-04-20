"""
Malén et al. 2022 — atlas of D2 dopamine receptors with high-N raclopride PET.

N=156 healthy subjects (vs Hansen alakurtti N=7 / flb457 N=92). Tracer:
[¹¹C]raclopride. Strong striatum sensitivity, weak extra-striatal binding —
complementary to (not a strict replacement for) Hansen flb457-D2.

Source: Open Science Framework, accessed via the same OSF project that
backs neuromaps (4mw3a). Direct download URL preserved so the build does
not depend on the neuromaps Python package.
License: CC BY-NC-SA 4.0 (matches the rest of the receptor atlases).
"""

from __future__ import annotations

from pathlib import Path

import numpy as np

from .base import (
    AtlasBlob, ChannelMeta, TARGET_SHAPE,
    download, load_volume, quantize_channel, zscore_brain,
)

CACHE = Path(__file__).resolve().parent.parent.parent / 'tmp' / 'malen_2022'

OSF_URL = (
    'https://files.osf.io/v1/resources/4mw3a/providers/osfstorage/'
    '6690204a44dc2402248cb51c?action=download'
)
NIFTI_NAME = 'source-malen2022_desc-raclopride_space-MNI152_res-2mm_feature.nii.gz'


def build() -> AtlasBlob:
    print('[malen_2022_d2] building D2 raclopride (N=156)')
    nifti = CACHE / NIFTI_NAME
    download(OSF_URL, nifti)

    vol = load_volume(nifti)
    z = zscore_brain(vol)
    q, scale, offset, lo, hi = quantize_channel(z)

    voxels = q[None, :, :, :]  # shape (1, 91, 109, 91)

    channel = ChannelMeta(
        id='D2_raclopride',
        label='D2 (raclopride, N=156)',
        transmitter='dopamine',
        receptor_type='receptor',
        units='z-score',
        scale=scale, offset=offset,
        range_min=lo, range_max=hi,
        voxel_count_nonzero=int((z != 0).sum()),
        notes='Malén 2022 — striatum-strong, extra-striatal weak. '
              'Complementary to Hansen D2 (flb457).',
    )

    return AtlasBlob(
        id='malen_d2_v2022',
        modality='receptor_pet',
        display_name='Malén 2022 — D2 raclopride (N=156, large cohort)',
        channels=[channel],
        voxels=voxels,
        # Same coverage as Hansen receptor PET: cortex+subcortex, no cerebellum
        # (raclopride uses cerebellum as reference region).
        coverage={'cortex': True, 'subcortex': True, 'cerebellum': False},
        colormap='viridis',  # same modality → keep colormap consistent
        license='CC BY-NC-SA 4.0',
        citation={
            'primary': 'Malén et al. 2022, NeuroImage 255:119149.',
            'doi': '10.1016/j.neuroimage.2022.119149',
            'data': 'osf.io/4mw3a (via neuromaps project storage)',
        },
        has_parcel_fallback=False,
    )
