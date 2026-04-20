"""
Hansen et al. 2022 receptor atlas — 18 receptors, weighted z-score average
over per-tracer NIfTI volumes (mirrors Hansen's `make_receptor_matrix.py`).

Source: github.com/netneurolab/hansen_receptors  (CC BY-NC-SA 4.0)
"""

from __future__ import annotations

from pathlib import Path

import numpy as np

from .base import (
    AtlasBlob, ChannelMeta, TARGET_SHAPE,
    download, load_volume, quantize_channel, zscore_brain,
)

CACHE = Path(__file__).resolve().parent.parent.parent / 'tmp' / 'hansen' / 'nifti'
HANSEN_RAW = (
    'https://github.com/netneurolab/hansen_receptors'
    '/raw/main/data/PET_nifti_images'
)

# Per-receptor tracer list with subject counts. Mirrors the Hansen
# `make_receptor_matrix.py` file order; weighted average across tracers.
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
    # NOTE: Hansen D2 = flb457 weighted (Smith N=37 + Sandiego N=55).
    # The malen2022-raclopride atlas (N=156) is added as a separate channel
    # in `malen_2022_d2.py`, not as a replacement, because raclopride has
    # poor extra-striatal sensitivity and flb457 covers cortex better.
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
    # spreng (n=3) NIfTI never published in repo — skipped, only 3 tracers.
    'VAChT':  [('VAChT_feobv_hc4_tuominen.nii', 4),
               ('VAChT_feobv_hc5_bedard_sum.nii', 5),
               ('VAChT_feobv_hc18_aghourian_sum.nii', 18)],
}

CHANNEL_META = {
    '5HT1a':  ('5-HT1A',           'serotonin',      'receptor'),
    '5HT1b':  ('5-HT1B',           'serotonin',      'receptor'),
    '5HT2a':  ('5-HT2A',           'serotonin',      'receptor'),
    '5HT4':   ('5-HT4',            'serotonin',      'receptor'),
    '5HT6':   ('5-HT6',            'serotonin',      'receptor'),
    '5HTT':   ('5-HTT (SERT)',     'serotonin',      'transporter'),
    'A4B2':   ('α4β2 nicotinic',   'acetylcholine',  'receptor'),
    'CB1':    ('CB1',              'anandamide',     'receptor'),
    'D1':     ('D1',               'dopamine',       'receptor'),
    'D2':     ('D2 (flb457)',      'dopamine',       'receptor'),
    'DAT':    ('DAT',              'dopamine',       'transporter'),
    'GABAa':  ('GABA-A',           'GABA',           'receptor'),
    'H3':     ('H3',               'histamine',      'receptor'),
    'M1':     ('M1 muscarinic',    'acetylcholine',  'receptor'),
    'mGluR5': ('mGluR5',           'glutamate',      'receptor'),
    'MOR':    ('μ-opioid',         'endorphin',      'receptor'),
    'NET':    ('NET',              'norepinephrine', 'transporter'),
    'VAChT':  ('VAChT',            'acetylcholine',  'transporter'),
}


def receptor_voxels(name: str) -> np.ndarray:
    """Weighted z-score average across tracers for one receptor."""
    tracers = RECEPTOR_TRACERS[name]
    if len(tracers) == 1:
        fn = tracers[0][0]
        download(f'{HANSEN_RAW}/{fn}', CACHE / fn)
        return zscore_brain(load_volume(CACHE / fn))

    weighted = np.zeros(TARGET_SHAPE, dtype=np.float32)
    total_n = 0
    for fn, n in tracers:
        download(f'{HANSEN_RAW}/{fn}', CACHE / fn)
        z = zscore_brain(load_volume(CACHE / fn))
        weighted += z * n
        total_n += n
    return weighted / max(total_n, 1)


def build() -> AtlasBlob:
    receptors = list(RECEPTOR_TRACERS.keys())
    print(f'[hansen_2022] building {len(receptors)} receptors')

    quantized = np.zeros((len(receptors),) + TARGET_SHAPE, dtype=np.int8)
    channels: list[ChannelMeta] = []

    for ch_idx, r in enumerate(receptors):
        print(f'  • {r}')
        vol = receptor_voxels(r)
        q, scale, offset, lo, hi = quantize_channel(vol)
        quantized[ch_idx] = q

        label, transmitter, rtype = CHANNEL_META[r]
        channels.append(ChannelMeta(
            id=r,
            label=label,
            transmitter=transmitter,
            receptor_type=rtype,
            units='z-score',
            scale=scale, offset=offset,
            range_min=lo, range_max=hi,
            voxel_count_nonzero=int((vol != 0).sum()),
            notes=f'tracers={RECEPTOR_TRACERS[r]} weighted-avg',
        ))

    return AtlasBlob(
        id='hansen_receptors_v2022',
        modality='receptor_pet',
        display_name='Hansen 2022 — receptor PET (18 channels)',
        channels=channels,
        voxels=quantized,
        coverage={'cortex': True, 'subcortex': True, 'cerebellum': False},
        colormap='viridis',
        license='CC BY-NC-SA 4.0',
        citation={
            'primary': 'Hansen et al. 2022, Nature Neuroscience.',
            'doi': '10.1038/s41593-022-01186-3',
            'data': 'github.com/netneurolab/hansen_receptors',
        },
        has_parcel_fallback=True,
    )
