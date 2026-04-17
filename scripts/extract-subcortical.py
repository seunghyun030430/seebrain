#!/usr/bin/env python3
"""
Extract Brainstorm's ICBM152 subcortical/brainstem/cerebellum tessellation
and transform it from SCS coordinates into MNI mm, then emit a compact
JSON that the Node GLB builder can consume.

Output: tmp/subcortical.json
  {
    "scale": "mm-MNI",
    "vertices": Float32[N*3],
    "faces":    Uint32[M*3],         // 0-indexed
    "regions": [
      { "name": "Thalamus L", "color": [r,g,b], "vertexStart": int, "vertexCount": int,
        "faceStart": int, "faceCount": int }, ...
    ]
  }

We split the big blob into per-region sub-meshes so the GLB can have one
primitive per anatomical structure — enables picking & per-region materials.
"""

import json
import sys
import numpy as np
import scipy.io as sio
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tmp' / 'icbm152' / 'tess_aseg.mat'
IMG = ROOT / 'tmp' / 'icbm152' / 'subjectimage_T1.mat'
OUT = ROOT / 'tmp' / 'subcortical.json'


def load_transforms():
    img = sio.loadmat(str(IMG), squeeze_me=True, struct_as_record=False)
    scs = img['SCS']
    ncs = img['NCS']

    # voxel → SCS(mm): p_scs = R_scs @ v + T_scs
    R_scs = np.asarray(scs.R, dtype=np.float64)
    T_scs = np.asarray(scs.T, dtype=np.float64)

    # voxel → MNI(mm): p_mni = R_ncs @ v + T_ncs
    R_ncs = np.asarray(ncs.R, dtype=np.float64)
    T_ncs = np.asarray(ncs.T, dtype=np.float64)

    # SCS(mm) → MNI(mm):
    #   v = inv(R_scs) @ (p_scs - T_scs)
    #   p_mni = R_ncs @ v + T_ncs
    R_scs_inv = np.linalg.inv(R_scs)
    M = R_ncs @ R_scs_inv
    T = T_ncs - M @ T_scs
    return M, T


def main():
    print(f'Loading {SRC.name}…')
    data = sio.loadmat(str(SRC), squeeze_me=True, struct_as_record=False)
    vertices_m = np.asarray(data['Vertices'], dtype=np.float64)  # N×3 in meters (SCS)
    faces = np.asarray(data['Faces'], dtype=np.int64) - 1         # 0-index
    # Flip triangle winding so Three.js treats the outward-facing side as
    # "front". Brainstorm's .mat files keep MATLAB's visualization convention
    # (which draws both sides and doesn't care), leaving us with a mix that
    # reads inside-out under FrontSide culling — especially visible on the
    # cerebellum + brainstem where the user sees the inner cavity instead
    # of the solid outer surface.
    faces = faces[:, [0, 2, 1]]
    atlas = data['Atlas'][1]                                       # "Structures"
    scouts = atlas.Scouts

    # SCS(m) → SCS(mm) → MNI(mm)
    M, T = load_transforms()
    scs_mm = vertices_m * 1000.0
    mni_mm = (M @ scs_mm.T).T + T

    print(f'  {len(vertices_m)} vertices, {len(faces)} faces')
    print(f'  MNI range: '
          f'X=[{mni_mm[:,0].min():.1f},{mni_mm[:,0].max():.1f}] '
          f'Y=[{mni_mm[:,1].min():.1f},{mni_mm[:,1].max():.1f}] '
          f'Z=[{mni_mm[:,2].min():.1f},{mni_mm[:,2].max():.1f}]')

    # Build per-region sub-meshes. For each scout, gather its vertex set,
    # then collect every face whose three vertices all belong to the scout.
    # Re-index vertices locally and stream into a combined buffer.
    out_verts = []
    out_faces = []
    regions_meta = []

    face_v0 = faces[:, 0]
    face_v1 = faces[:, 1]
    face_v2 = faces[:, 2]

    for scout in scouts:
        name = scout.Label
        color = [float(c) for c in scout.Color]
        scout_verts = np.asarray(scout.Vertices, dtype=np.int64) - 1  # 0-index

        vertex_mask = np.zeros(len(vertices_m), dtype=bool)
        vertex_mask[scout_verts] = True

        # Faces whose all three vertices are in this scout
        face_mask = vertex_mask[face_v0] & vertex_mask[face_v1] & vertex_mask[face_v2]
        region_faces = faces[face_mask]

        # Re-index vertices: old index → new local index
        unique_old = np.unique(region_faces)
        remap = -np.ones(len(vertices_m), dtype=np.int64)
        remap[unique_old] = np.arange(len(unique_old))
        region_faces_local = remap[region_faces]
        region_verts = mni_mm[unique_old]

        v_start = sum(len(v) for v in out_verts)
        f_start = sum(len(f) for f in out_faces)
        out_verts.append(region_verts)
        out_faces.append(region_faces_local + v_start)  # stitch into single buffer

        regions_meta.append({
            'name': name,
            'color': color,
            'vertexStart': v_start,
            'vertexCount': len(region_verts),
            'faceStart': f_start,
            'faceCount': len(region_faces_local),
        })

        print(f'  {name:<20} v={len(region_verts):>5} f={len(region_faces_local):>5}')

    all_verts = np.concatenate(out_verts, axis=0).astype(np.float32)
    all_faces = np.concatenate(out_faces, axis=0).astype(np.uint32)

    payload = {
        'scale': 'mm-MNI',
        'vertexCount': int(len(all_verts)),
        'faceCount': int(len(all_faces)),
        'vertices': all_verts.flatten().tolist(),
        'faces': all_faces.flatten().tolist(),
        'regions': regions_meta,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, 'w') as f:
        json.dump(payload, f)
    mb = OUT.stat().st_size / 1024 / 1024
    print(f'✓ Wrote {OUT} ({mb:.2f} MB)')


if __name__ == '__main__':
    main()
