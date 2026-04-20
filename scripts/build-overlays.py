#!/usr/bin/env python3
"""
Build all SeeBrain overlay atlases into per-atlas binaries + master manifest.

Each plugin under `scripts/atlases/` exposes a `build()` returning AtlasBlob.
This script runs every plugin, writes one binary + one JSON sidecar per atlas
to `public/data/overlays/`, then writes a master `manifest.json` the browser
loads at startup.

Run:
  /usr/bin/python3 scripts/build-overlays.py

Adding a new atlas: drop a module under scripts/atlases/ that follows the
base.AtlasBlob contract, then import + register it in PLUGINS below.

Replaces the old single-purpose `scripts/build-pet-voxels.py` with a
multi-modality pipeline. The legacy script remains for archival reference.
"""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path

import numpy as np

from atlases import hansen_2022, malen_2022_d2, tuncel_2024_sv2a
from atlases.base import TARGET_AFFINE, TARGET_SHAPE


ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'public' / 'data' / 'overlays'

# Build order matters only for log readability; manifest entry order
# determines the default UI order.
PLUGINS = [
    hansen_2022,
    malen_2022_d2,
    tuncel_2024_sv2a,
]

# Modality registry shared with the browser. Keep in sync with the
# `modality` field of each AtlasBlob — the master manifest pulls these in.
MODALITIES = [
    {
        'id': 'receptor_pet',
        'label': '수용체 PET',
        'colormapDefault': 'viridis',
        'description': '신경전달물질 수용체 / 수송체 PET 영상 (z-score)',
    },
    {
        'id': 'synaptic_density',
        'label': '시냅스 밀도',
        'colormapDefault': 'inferno',
        'description': 'SV2A vesicle 단백질 PET — 시냅스 개수 proxy (pmol/mL)',
    },
    # Future: tau_pet, neuroinflammation, glucose_metabolism …
]


def write_blob(blob, out_dir: Path) -> dict:
    """Persist one atlas blob; return its manifest entry."""
    bin_path = out_dir / f'{blob.id}.bin'
    json_path = out_dir / f'{blob.id}.json'
    bin_path.write_bytes(blob.voxels.tobytes(order='C'))

    sidecar = {
        'id': blob.id,
        'modality': blob.modality,
        'displayName': blob.display_name,
        'shape': {
            'channels': len(blob.channels),
            'x': TARGET_SHAPE[0], 'y': TARGET_SHAPE[1], 'z': TARGET_SHAPE[2],
        },
        'dtype': 'int8',
        'mniAffine': TARGET_AFFINE.tolist(),
        'voxelSizeMm': [2.0, 2.0, 2.0],
        'colormap': blob.colormap,
        'coverage': blob.coverage,
        'license': blob.license,
        'citation': blob.citation,
        'channels': [
            {
                'id': c.id,
                'label': c.label,
                'transmitter': c.transmitter,
                'receptorType': c.receptor_type,
                'units': c.units,
                'scale': c.scale,
                'offset': c.offset,
                'rangeMin': c.range_min,
                'rangeMax': c.range_max,
                'voxelCountNonzero': c.voxel_count_nonzero,
                'notes': c.notes,
            }
            for c in blob.channels
        ],
    }
    json_path.write_text(json.dumps(sidecar, indent=2))

    bytes_per_voxel = 1
    n_voxels = len(blob.channels) * TARGET_SHAPE[0] * TARGET_SHAPE[1] * TARGET_SHAPE[2]
    print(f'  ✓ {blob.id} — {n_voxels * bytes_per_voxel / 1024 / 1024:.2f} MB '
          f'({len(blob.channels)} ch)')

    return {
        'id': blob.id,
        'modality': blob.modality,
        'displayName': blob.display_name,
        'binFile': bin_path.name,
        'metaFile': json_path.name,
        'channelCount': len(blob.channels),
        'colormap': blob.colormap,
        'coverage': blob.coverage,
        'license': blob.license,
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    overlay_entries = []
    for plugin in PLUGINS:
        blob = plugin.build()
        overlay_entries.append(write_blob(blob, OUT_DIR))

    manifest = {
        'version': 1,
        'builtAt': datetime.utcnow().isoformat() + 'Z',
        'modalities': MODALITIES,
        'overlays': overlay_entries,
    }
    (OUT_DIR / 'manifest.json').write_text(json.dumps(manifest, indent=2))

    print(f'\n✓ Wrote manifest with {len(overlay_entries)} overlays '
          f'across {len(MODALITIES)} modalities → {OUT_DIR}')


if __name__ == '__main__':
    main()
