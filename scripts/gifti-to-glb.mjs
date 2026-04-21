#!/usr/bin/env node
/**
 * Convert FreeSurfer fsaverage6 GIfTI surfaces to a single GLB.
 *
 * Inputs (expected in ../tmp/fsaverage6/):
 *   pial_left.gii.gz, pial_right.gii.gz         — outer (pial) cortical surface
 *   white_left.gii.gz, white_right.gii.gz       — gray/white boundary
 *   sulc_left.gii.gz, sulc_right.gii.gz         — sulcal depth (per-vertex scalar)
 *   curv_left.gii.gz, curv_right.gii.gz         — mean curvature (per-vertex scalar)
 *
 * Output:
 *   public/meshes/brain.glb
 *
 * The GLB contains four primitives (lh_pial, rh_pial, lh_white, rh_white) with:
 *   - POSITION (float32, meters-ish after scaling)
 *   - NORMAL   (computed)
 *   - _SULC    (float32 per-vertex sulcal depth, packed in COLOR_0.r)
 *   - _CURV    (float32 per-vertex curvature, packed in COLOR_0.g)
 *   indices (uint32)
 *
 * Coordinates: FreeSurfer native is mm, RAS (X=right, Y=anterior, Z=superior).
 * We scale to Three.js-friendly units (/10) and keep axis orientation;
 * the viewer applies the R3F convention if needed.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync, inflateSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { parseAnnot } from './parse-annot.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(__dirname, '..', 'tmp', 'fsaverage6');
const SUBCORTICAL_JSON = join(__dirname, '..', 'tmp', 'subcortical.json');
const OUT_DIR = join(__dirname, '..', 'public', 'meshes');
const OUT_FILE = join(OUT_DIR, 'brain.glb');

/**
 * Maps Brainstorm structure labels (from tess_aseg.mat → subcortical.json)
 * to the brain-regions.ts region IDs used everywhere else in the app.
 * Unmatched structures still get a mesh but no region data — the UI treats
 * them as purely anatomical.  The brainstem is sliced into pons/medulla
 * approximations at a Z cutoff since the fsaverage tessellation doesn't
 * split them.
 */
const SUBCORTICAL_ID_MAP = {
  'Thalamus L': 'thalamus_L',
  'Thalamus R': 'thalamus_R',
  'Hippocampus L': 'hippocampus_L',
  'Hippocampus R': 'hippocampus_R',
  'Amygdala L': 'amygdala_L',
  'Amygdala R': 'amygdala_R',
  'Caudate L': 'caudate_L',
  'Caudate R': 'caudate_R',
  'Putamen L': 'putamen_L',
  'Putamen R': 'putamen_R',
  'Pallidum L': 'globus_pallidus_L',
  'Pallidum R': 'globus_pallidus_R',
  'Accumbens L': 'nucleus_accumbens_L',
  'Accumbens R': 'nucleus_accumbens_R',
  'Cerebellum L': 'cerebellum_cortex_L',
  'Cerebellum R': 'cerebellum_cortex_R',
};

// Brainstorm ships brainstem as one unsplit mesh. We approximate the gross
// longitudinal anatomy by clipping the closed surface against horizontal
// MNI-Z slabs (scene units, mm/10) and capping the cut planes, so the
// resulting pieces still read as solid anatomy instead of hollow shells.
const BRAINSTEM_SEGMENTS = [
  {
    label: 'Diencephalon',
    primName: 'Brainstem_Diencephalon',
    regionId: 'diencephalon',
    color: [0.08627450980392157, 0.6274509803921569, 0.5215686274509804],
    minZ: -0.8,
    maxZ: Infinity,
  },
  {
    label: 'Midbrain',
    primName: 'Brainstem_Midbrain',
    regionId: 'midbrain',
    color: [0.9019607843137255, 0.49411764705882355, 0.13333333333333333],
    minZ: -1.8,
    maxZ: -0.8,
  },
  {
    label: 'Pons',
    primName: 'Brainstem_Pons',
    regionId: 'pons',
    color: [0.9019607843137255, 0.49411764705882355, 0.13333333333333333],
    minZ: -4.8,
    maxZ: -1.8,
  },
  {
    label: 'Medulla',
    primName: 'Brainstem_Medulla',
    regionId: 'medulla',
    color: [0.8274509803921568, 0.32941176470588235, 0],
    minZ: -Infinity,
    maxZ: -4.8,
  },
];

// ── GIfTI parser ──────────────────────────────────────────────────────────

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  textNodeName: '#text',
  cdataPropName: false,
  trimValues: true,
});

function loadGii(path) {
  const gz = readFileSync(path);
  const xml = gunzipSync(gz).toString('utf8');
  const parsed = xmlParser.parse(xml);
  const giftiRoot = parsed.GIFTI;
  let arrays = giftiRoot.DataArray;
  if (!Array.isArray(arrays)) arrays = [arrays];

  const result = {};
  for (const arr of arrays) {
    const intent = arr.Intent;
    const dtype = arr.DataType;
    const encoding = arr.Encoding;
    const dim0 = parseInt(arr.Dim0, 10);
    const dim1 = arr.Dim1 ? parseInt(arr.Dim1, 10) : 1;
    const raw = arr.Data;
    if (typeof raw !== 'string') {
      throw new Error(`No Data string in DataArray (Intent=${intent})`);
    }
    let bin = Buffer.from(raw, 'base64');
    if (encoding === 'GZipBase64Binary') {
      // Despite the name, GIfTI "GZipBase64Binary" is zlib-wrapped deflate
      // (not the gzip file format). Try zlib first, fall back to gzip.
      try {
        bin = inflateSync(bin);
      } catch {
        bin = gunzipSync(bin);
      }
    } else if (encoding !== 'Base64Binary') {
      throw new Error(`Unsupported encoding: ${encoding}`);
    }

    let typed;
    if (dtype === 'NIFTI_TYPE_FLOAT32') {
      typed = new Float32Array(bin.buffer, bin.byteOffset, bin.byteLength / 4);
    } else if (dtype === 'NIFTI_TYPE_INT32') {
      typed = new Int32Array(bin.buffer, bin.byteOffset, bin.byteLength / 4);
    } else if (dtype === 'NIFTI_TYPE_UINT32') {
      typed = new Uint32Array(bin.buffer, bin.byteOffset, bin.byteLength / 4);
    } else {
      throw new Error(`Unsupported DataType: ${dtype}`);
    }

    result[intent] = { data: typed, dim0, dim1 };
  }
  return result;
}

// ── Mesh builders ─────────────────────────────────────────────────────────

function loadSurface(path) {
  const gii = loadGii(path);
  const ptSet = gii['NIFTI_INTENT_POINTSET'];
  const tri = gii['NIFTI_INTENT_TRIANGLE'];
  if (!ptSet || !tri) throw new Error(`Missing POINTSET/TRIANGLE in ${path}`);
  const positions = new Float32Array(ptSet.data); // copy, float32
  const indices = new Uint32Array(tri.data);
  return { positions, indices };
}

function loadScalar(path) {
  const gii = loadGii(path);
  const shape = gii['NIFTI_INTENT_SHAPE'] || gii['NIFTI_INTENT_NONE'] || Object.values(gii)[0];
  return new Float32Array(shape.data);
}

function computeNormals(positions, indices) {
  const normals = new Float32Array(positions.length);
  const ax = 0, ay = 1, az = 2;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const ex = positions[b + ax] - positions[a + ax];
    const ey = positions[b + ay] - positions[a + ay];
    const ez = positions[b + az] - positions[a + az];
    const fx = positions[c + ax] - positions[a + ax];
    const fy = positions[c + ay] - positions[a + ay];
    const fz = positions[c + az] - positions[a + az];
    const nx = ey * fz - ez * fy;
    const ny = ez * fx - ex * fz;
    const nz = ex * fy - ey * fx;
    normals[a] += nx; normals[a + 1] += ny; normals[a + 2] += nz;
    normals[b] += nx; normals[b + 1] += ny; normals[b + 2] += nz;
    normals[c] += nx; normals[c + 1] += ny; normals[c + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i], y = normals[i + 1], z = normals[i + 2];
    const len = Math.hypot(x, y, z) || 1;
    normals[i] = x / len; normals[i + 1] = y / len; normals[i + 2] = z / len;
  }
  return normals;
}

/**
 * Pack per-vertex region color (from Desikan-Killiany atlas) into COLOR_0.rgb
 * and sulcal depth into COLOR_0.a.  The shader multiplies region color by a
 * sulc-driven shade so we get both region identity AND natural gyri/sulci.
 *
 *   R, G, B = DK region color  [0,1]
 *   A       = normalized sulcal depth [0,1] (higher = deeper sulcus)
 */
function buildColorAttribute(count, sulc, annot) {
  const out = new Float32Array(count * 4);

  const sMin = Math.min(...sulc), sMax = Math.max(...sulc);
  const sRange = sMax - sMin || 1;

  for (let i = 0; i < count; i++) {
    const rgba = annot.vertexLabels[i] >>> 0;
    const entry = annot.byRgba.get(rgba);
    if (entry) {
      out[i * 4 + 0] = entry.r / 255;
      out[i * 4 + 1] = entry.g / 255;
      out[i * 4 + 2] = entry.b / 255;
    } else {
      // Fallback grey for vertices with no atlas label (shouldn't happen)
      out[i * 4 + 0] = 0.5;
      out[i * 4 + 1] = 0.5;
      out[i * 4 + 2] = 0.5;
    }
    out[i * 4 + 3] = (sulc[i] - sMin) / sRange;
  }
  return out;
}

/**
 * Per-vertex integer region label (DK structureIndex, 0..35).
 * Exposed as a custom vertex attribute so the shader or picking code can
 * identify which region a given triangle belongs to.
 */
function buildRegionAttribute(count, annot) {
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const rgba = annot.vertexLabels[i] >>> 0;
    const entry = annot.byRgba.get(rgba);
    out[i] = entry ? entry.structIndex : 0;
  }
  return out;
}

// Scale fsaverage mm coordinates to Three.js units.
// fsaverage brain extent is roughly x=±70mm, y=±85mm, z=±55mm.
// Dividing by 10 gives a brain that fits in a ~7-unit radius — matches the
// current procedural setup and camera.
const MM_TO_SCENE = 1 / 10;

function scalePositions(positions) {
  const out = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i++) out[i] = positions[i] * MM_TO_SCENE;
  return out;
}

// ── GLB assembly ──────────────────────────────────────────────────────────

function addPrimitive(doc, buffer, mesh, name, surf, sulc, annot) {
  const positions = scalePositions(surf.positions);
  const normals = computeNormals(positions, surf.indices);
  const count = positions.length / 3;
  const colors = buildColorAttribute(count, sulc, annot);
  const regions = buildRegionAttribute(count, annot);
  const indices = surf.indices;

  const posAcc = doc
    .createAccessor(`${name}_POSITION`)
    .setType('VEC3')
    .setArray(positions)
    .setBuffer(buffer);
  const normAcc = doc
    .createAccessor(`${name}_NORMAL`)
    .setType('VEC3')
    .setArray(normals)
    .setBuffer(buffer);
  const colAcc = doc
    .createAccessor(`${name}_COLOR_0`)
    .setType('VEC4')
    .setArray(colors)
    .setBuffer(buffer);
  const regionAcc = doc
    .createAccessor(`${name}_REGION`)
    .setType('SCALAR')
    .setArray(regions)
    .setBuffer(buffer);
  const idxAcc = doc
    .createAccessor(`${name}_INDICES`)
    .setType('SCALAR')
    .setArray(indices)
    .setBuffer(buffer);

  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('COLOR_0', colAcc)
    .setAttribute('_REGION', regionAcc)
    .setIndices(idxAcc);
  mesh.addPrimitive(prim);
}

function sanitizePrimName(label) {
  return label.replace(/[^\w]/g, '_');
}

function addSubcorticalPrimitive(
  doc,
  buffer,
  mesh,
  name,
  positions,
  indices,
  color,
  regionId,
  structureLabel = name,
) {
  // Face-normal smoothing — subcortical meshes get a soft organ look
  const normals = computeNormals(positions, indices);

  // Solid color per region, with sulc slot unused (alpha = 0)
  const count = positions.length / 3;
  const colors = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    colors[i * 4] = color[0];
    colors[i * 4 + 1] = color[1];
    colors[i * 4 + 2] = color[2];
    colors[i * 4 + 3] = 0; // signals non-cortical vertex in shader
  }

  const posAcc = doc.createAccessor(`${name}_POSITION`).setType('VEC3').setArray(positions).setBuffer(buffer);
  const normAcc = doc.createAccessor(`${name}_NORMAL`).setType('VEC3').setArray(normals).setBuffer(buffer);
  const colAcc = doc.createAccessor(`${name}_COLOR_0`).setType('VEC4').setArray(colors).setBuffer(buffer);
  const idxAcc = doc.createAccessor(`${name}_INDICES`).setType('SCALAR').setArray(indices).setBuffer(buffer);

  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('COLOR_0', colAcc)
    .setIndices(idxAcc);

  if (regionId) {
    // Stash the region ID in extras so the viewer can hook picking events
    prim.setExtras({ regionId, structureLabel });
  } else {
    prim.setExtras({ structureLabel });
  }

  mesh.addPrimitive(prim);
  return prim;
}

function loadSubcortical() {
  const json = JSON.parse(readFileSync(SUBCORTICAL_JSON, 'utf8'));
  const vertices = new Float32Array(json.vertices);
  const faces = new Uint32Array(json.faces);
  // Scale MNI mm → scene units (÷10) to match the cortex
  for (let i = 0; i < vertices.length; i++) vertices[i] *= 0.1;
  return { vertices, faces, regions: json.regions };
}

function extractLocalSubmesh(vertices, faceSlice) {
  const usedVerts = new Set(faceSlice);
  const oldToNew = new Map();
  const localVerts = new Float32Array(usedVerts.size * 3);
  let ni = 0;
  for (const old of usedVerts) {
    oldToNew.set(old, ni);
    localVerts[ni * 3] = vertices[old * 3];
    localVerts[ni * 3 + 1] = vertices[old * 3 + 1];
    localVerts[ni * 3 + 2] = vertices[old * 3 + 2];
    ni++;
  }
  const localFaces = new Uint32Array(faceSlice.length);
  for (let i = 0; i < faceSlice.length; i++) {
    localFaces[i] = oldToNew.get(faceSlice[i]);
  }
  return { localVerts, localFaces };
}

const VERTEX_KEY_SCALE = 1e5;
const CLIP_EPS = 1e-6;

function quantizeCoord(value) {
  return Math.round(value * VERTEX_KEY_SCALE);
}

function quantizeVertexKey(v) {
  return `${quantizeCoord(v.x)},${quantizeCoord(v.y)},${quantizeCoord(v.z)}`;
}

function quantizePlanarKey(v) {
  return `${quantizeCoord(v.x)},${quantizeCoord(v.y)}`;
}

function edgeKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function interpolateAtZ(a, b, z) {
  const denom = b.z - a.z;
  if (Math.abs(denom) < CLIP_EPS) {
    return { x: a.x, y: a.y, z };
  }
  const t = (z - a.z) / denom;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z,
  };
}

function clipPolygonByZ(polygon, z, keepAbove) {
  if (polygon.length === 0) return { polygon: [], intersections: [] };

  const inside = (v) => (
    keepAbove ? v.z >= z - CLIP_EPS : v.z <= z + CLIP_EPS
  );

  const out = [];
  const intersections = [];

  for (let i = 0; i < polygon.length; i++) {
    const curr = polygon[i];
    const next = polygon[(i + 1) % polygon.length];
    const currInside = inside(curr);
    const nextInside = inside(next);

    if (currInside && nextInside) {
      out.push(next);
      continue;
    }

    if (currInside && !nextInside) {
      const hit = interpolateAtZ(curr, next, z);
      out.push(hit);
      intersections.push(hit);
      continue;
    }

    if (!currInside && nextInside) {
      const hit = interpolateAtZ(curr, next, z);
      out.push(hit, next);
      intersections.push(hit);
    }
  }

  const deduped = [];
  for (const v of out) {
    const prev = deduped[deduped.length - 1];
    if (
      prev &&
      Math.abs(prev.x - v.x) < CLIP_EPS &&
      Math.abs(prev.y - v.y) < CLIP_EPS &&
      Math.abs(prev.z - v.z) < CLIP_EPS
    ) continue;
    deduped.push(v);
  }
  if (deduped.length > 1) {
    const first = deduped[0];
    const last = deduped[deduped.length - 1];
    if (
      Math.abs(first.x - last.x) < CLIP_EPS &&
      Math.abs(first.y - last.y) < CLIP_EPS &&
      Math.abs(first.z - last.z) < CLIP_EPS
    ) {
      deduped.pop();
    }
  }

  return { polygon: deduped, intersections };
}

function createMeshBuilder() {
  const positions = [];
  const indices = [];
  const vertexMap = new Map();

  return {
    addVertex(vertex) {
      const key = quantizeVertexKey(vertex);
      const existing = vertexMap.get(key);
      if (existing !== undefined) return existing;
      const index = positions.length / 3;
      positions.push(vertex.x, vertex.y, vertex.z);
      vertexMap.set(key, index);
      return index;
    },
    addTriangle(a, b, c) {
      const ia = this.addVertex(a);
      const ib = this.addVertex(b);
      const ic = this.addVertex(c);
      if (ia === ib || ib === ic || ic === ia) return;
      indices.push(ia, ib, ic);
    },
    toArrays() {
      return {
        localVerts: Float32Array.from(positions),
        localFaces: Uint32Array.from(indices),
      };
    },
  };
}

function computeSignedVolume(positions, indices) {
  let volume = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const ax = positions[a];
    const ay = positions[a + 1];
    const az = positions[a + 2];
    const bx = positions[b];
    const by = positions[b + 1];
    const bz = positions[b + 2];
    const cx = positions[c];
    const cy = positions[c + 1];
    const cz = positions[c + 2];
    volume +=
      ax * (by * cz - bz * cy) -
      ay * (bx * cz - bz * cx) +
      az * (bx * cy - by * cx);
  }
  return volume / 6;
}

function ensureOutwardWinding(positions, indices) {
  if (computeSignedVolume(positions, indices) >= 0) return indices;
  const flipped = new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i += 3) {
    flipped[i] = indices[i];
    flipped[i + 1] = indices[i + 2];
    flipped[i + 2] = indices[i + 1];
  }
  return flipped;
}

function buildCapLoops(capSegments, z) {
  const points = new Map();
  const adjacency = new Map();
  const uniqueEdges = new Set();

  for (const [aRaw, bRaw] of capSegments) {
    const a = { x: aRaw.x, y: aRaw.y, z };
    const b = { x: bRaw.x, y: bRaw.y, z };
    if (
      Math.abs(a.x - b.x) < CLIP_EPS &&
      Math.abs(a.y - b.y) < CLIP_EPS
    ) continue;

    const aKey = quantizePlanarKey(a);
    const bKey = quantizePlanarKey(b);
    if (aKey === bKey) continue;
    const eKey = edgeKey(aKey, bKey);
    if (uniqueEdges.has(eKey)) continue;
    uniqueEdges.add(eKey);

    if (!points.has(aKey)) points.set(aKey, a);
    if (!points.has(bKey)) points.set(bKey, b);
    if (!adjacency.has(aKey)) adjacency.set(aKey, new Set());
    if (!adjacency.has(bKey)) adjacency.set(bKey, new Set());
    adjacency.get(aKey).add(bKey);
    adjacency.get(bKey).add(aKey);
  }

  const visitedEdges = new Set();
  const loops = [];

  for (const start of adjacency.keys()) {
    for (const next of adjacency.get(start)) {
      const startEdge = edgeKey(start, next);
      if (visitedEdges.has(startEdge)) continue;

      const loopKeys = [start];
      let prev = start;
      let curr = next;
      visitedEdges.add(startEdge);

      while (curr !== start) {
        loopKeys.push(curr);
        const neighbors = [...adjacency.get(curr)];
        const nextKey = neighbors.find((candidate) => candidate !== prev);
        if (!nextKey) break;
        const currEdge = edgeKey(curr, nextKey);
        if (visitedEdges.has(currEdge)) break;
        visitedEdges.add(currEdge);
        prev = curr;
        curr = nextKey;
      }

      if (curr === start && loopKeys.length >= 3) {
        loops.push(loopKeys.map((key) => points.get(key)));
      }
    }
  }

  return loops;
}

function signedAreaXY(loop) {
  let area = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

function addCapFaces(builder, loops, z, normalZ) {
  for (const loopRaw of loops) {
    if (loopRaw.length < 3) continue;
    const loop = loopRaw.map((p) => ({ x: p.x, y: p.y, z }));
    const area = signedAreaXY(loop);
    if (Math.abs(area) < CLIP_EPS) continue;

    // XY에서 CCW면 +Z normal. 아래 cap은 -Z가 outward라 순서를 뒤집는다.
    if ((normalZ > 0 && area < 0) || (normalZ < 0 && area > 0)) {
      loop.reverse();
    }

    const center = loop.reduce(
      (acc, p) => ({
        x: acc.x + p.x / loop.length,
        y: acc.y + p.y / loop.length,
        z,
      }),
      { x: 0, y: 0, z },
    );

    for (let i = 0; i < loop.length; i++) {
      const a = loop[i];
      const b = loop[(i + 1) % loop.length];
      if (normalZ > 0) builder.addTriangle(center, a, b);
      else builder.addTriangle(center, b, a);
    }
  }
}

function sliceBrainstemRegion(sub, region) {
  const faceSlice = sub.faces.slice(region.faceStart * 3, (region.faceStart + region.faceCount) * 3);

  return BRAINSTEM_SEGMENTS.map((segment) => {
    const builder = createMeshBuilder();
    const lowerCapSegments = [];
    const upperCapSegments = [];

    for (let i = 0; i < faceSlice.length; i += 3) {
      let polygon = [
        {
          x: sub.vertices[faceSlice[i] * 3],
          y: sub.vertices[faceSlice[i] * 3 + 1],
          z: sub.vertices[faceSlice[i] * 3 + 2],
        },
        {
          x: sub.vertices[faceSlice[i + 1] * 3],
          y: sub.vertices[faceSlice[i + 1] * 3 + 1],
          z: sub.vertices[faceSlice[i + 1] * 3 + 2],
        },
        {
          x: sub.vertices[faceSlice[i + 2] * 3],
          y: sub.vertices[faceSlice[i + 2] * 3 + 1],
          z: sub.vertices[faceSlice[i + 2] * 3 + 2],
        },
      ];

      if (Number.isFinite(segment.minZ)) {
        const clipped = clipPolygonByZ(polygon, segment.minZ, true);
        polygon = clipped.polygon;
        if (clipped.intersections.length === 2) {
          lowerCapSegments.push(clipped.intersections);
        }
      }
      if (polygon.length < 3) continue;

      if (Number.isFinite(segment.maxZ)) {
        const clipped = clipPolygonByZ(polygon, segment.maxZ, false);
        polygon = clipped.polygon;
        if (clipped.intersections.length === 2) {
          upperCapSegments.push(clipped.intersections);
        }
      }
      if (polygon.length < 3) continue;

      for (let j = 1; j < polygon.length - 1; j++) {
        builder.addTriangle(polygon[0], polygon[j], polygon[j + 1]);
      }
    }

    if (Number.isFinite(segment.minZ)) {
      addCapFaces(builder, buildCapLoops(lowerCapSegments, segment.minZ), segment.minZ, -1);
    }
    if (Number.isFinite(segment.maxZ)) {
      addCapFaces(builder, buildCapLoops(upperCapSegments, segment.maxZ), segment.maxZ, 1);
    }

    const built = builder.toArrays();
    const localVerts = built.localVerts;
    const localFaces = ensureOutwardWinding(localVerts, built.localFaces);
    if (localFaces.length === 0) {
      throw new Error(`Brainstem segment "${segment.label}" produced no faces.`);
    }
    return {
      name: segment.label,
      primName: segment.primName,
      regionId: segment.regionId,
      color: segment.color,
      localVerts,
      localFaces,
    };
  });
}

async function main() {
  console.log('Loading fsaverage6 GIfTI surfaces…');
  const lhPial = loadSurface(join(SRC_DIR, 'pial_left.gii.gz'));
  const rhPial = loadSurface(join(SRC_DIR, 'pial_right.gii.gz'));
  const lhWhite = loadSurface(join(SRC_DIR, 'white_left.gii.gz'));
  const rhWhite = loadSurface(join(SRC_DIR, 'white_right.gii.gz'));
  const lhSulc = loadScalar(join(SRC_DIR, 'sulc_left.gii.gz'));
  const rhSulc = loadScalar(join(SRC_DIR, 'sulc_right.gii.gz'));

  console.log('Loading Desikan-Killiany annotations…');
  const lhAnnot = parseAnnot(join(__dirname, '..', 'tmp', 'lh.aparc.annot'));
  const rhAnnot = parseAnnot(join(__dirname, '..', 'tmp', 'rh.aparc.annot'));

  console.log(`  lh_pial:  ${lhPial.positions.length / 3} verts, ${lhPial.indices.length / 3} tris`);
  console.log(`  rh_pial:  ${rhPial.positions.length / 3} verts, ${rhPial.indices.length / 3} tris`);
  console.log(`  lh_annot: ${lhAnnot.entries.length} regions`);
  console.log(`  rh_annot: ${rhAnnot.entries.length} regions`);

  const doc = new Document();
  doc.createBuffer();
  const buffer = doc.getRoot().listBuffers()[0];

  const scene = doc.createScene('Brain');

  const pialNode = doc.createNode('Cortex_Pial');
  const pialMesh = doc.createMesh('Cortex_Pial');
  addPrimitive(doc, buffer, pialMesh, 'lh_pial', lhPial, lhSulc, lhAnnot);
  addPrimitive(doc, buffer, pialMesh, 'rh_pial', rhPial, rhSulc, rhAnnot);
  pialNode.setMesh(pialMesh);
  scene.addChild(pialNode);

  const whiteNode = doc.createNode('Cortex_White');
  const whiteMesh = doc.createMesh('Cortex_White');
  addPrimitive(doc, buffer, whiteMesh, 'lh_white', lhWhite, lhSulc, lhAnnot);
  addPrimitive(doc, buffer, whiteMesh, 'rh_white', rhWhite, rhSulc, rhAnnot);
  whiteNode.setMesh(whiteMesh);
  scene.addChild(whiteNode);

  console.log('Loading subcortical + brainstem + cerebellum tessellation…');
  const sub = loadSubcortical();
  const subcorticalNode = doc.createNode('Subcortical');
  const subcorticalMesh = doc.createMesh('Subcortical');
  const subcorticalRegions = [];
  for (const r of sub.regions) {
    if (r.name === 'Brainstem') {
      const segments = sliceBrainstemRegion(sub, r);
      for (const segment of segments) {
        addSubcorticalPrimitive(
          doc, buffer, subcorticalMesh,
          sanitizePrimName(segment.primName),
          segment.localVerts,
          segment.localFaces,
          segment.color,
          segment.regionId,
          segment.name,
        );
        subcorticalRegions.push({
          name: segment.name,
          regionId: segment.regionId,
          color: segment.color,
        });
        console.log(
          `  ${segment.name.padEnd(20)} → ${segment.regionId.padEnd(24)} v=${segment.localVerts.length / 3}`,
        );
      }
      continue;
    }

    // Extract this structure's vertex + face slice. Faces reference the
    // shared vertex buffer but we need a self-contained primitive, so
    // re-index locally.
    const faceSlice = sub.faces.slice(r.faceStart * 3, (r.faceStart + r.faceCount) * 3);
    const { localVerts, localFaces } = extractLocalSubmesh(sub.vertices, faceSlice);

    const primName = sanitizePrimName(r.name);
    const regionId = SUBCORTICAL_ID_MAP[r.name] ?? null;
    addSubcorticalPrimitive(
      doc, buffer, subcorticalMesh,
      primName, localVerts, localFaces, r.color, regionId, r.name,
    );
    subcorticalRegions.push({
      name: r.name,
      regionId,
      color: r.color,
    });
    console.log(`  ${r.name.padEnd(20)} → ${(regionId ?? '(no region)').padEnd(24)} v=${localVerts.length / 3}`);
  }
  subcorticalNode.setMesh(subcorticalMesh);
  scene.addChild(subcorticalNode);

  doc.getRoot().setDefaultScene(scene);

  mkdirSync(OUT_DIR, { recursive: true });

  // ── Quantize + Meshopt compression ─────────────────────────────────
  // Quantize uses KHR_mesh_quantization (lossless byte reduction of
  // attribute precision), then Meshopt wraps everything in
  // EXT_meshopt_compression for a further 3-5× drop.
  //
  // Precision budget at brain scale (~±140mm extent, scene units /10):
  //   position 14-bit → ±0.008mm worst case, indistinguishable
  //   normal   10-bit (octahedral) → ~0.5° angular error, fine for lighting
  //   color    8-bit → identical to sRGB vertex color
  //   generic  8-bit → enough for DK structureIndex 0-35 in _REGION
  // NOTE: We deliberately skip quantize() here. gltf-transform's quantize
  // pass adds per-node dequantization transforms, which get lost when our
  // React components re-parent the geometry under fresh <mesh> nodes.
  // Baking `matrixWorld` into positions BEFORE dequantization (our current
  // flow order) produces collapsed bounding-box meshes, and baking AFTER
  // requires deep GLTFLoader access that useGLTF doesn't expose.
  // Meshopt alone still gives ~2× compression with zero visual regression.
  // See wiki/decisions/004-compression-plan.md for status.

  console.log('Meshopt encoding…');
  await MeshoptEncoder.ready;
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });

  // Writing with Meshopt requires the decoder/encoder plugged into NodeIO
  // so gltf-transform can stream-compress during serialization.
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
  const glb = await io.writeBinary(doc);
  writeFileSync(OUT_FILE, glb);
  const mb = (glb.byteLength / 1024 / 1024).toFixed(2);
  console.log(`✓ Wrote ${OUT_FILE} (${mb} MB)`);

  // Sidecar atlas.json — maps DK structureIndex → metadata for the UI
  const atlas = {
    cortex: {
      name: 'Desikan-Killiany',
      mesh: 'fsaverage6',
      verticesPerHemi: 40962,
      regions: lhAnnot.entries.map((e) => ({
        id: e.structIndex,
        name: e.name,
        color: [e.r, e.g, e.b],
      })),
    },
    subcortical: {
      name: 'Brainstorm ASEG',
      source: 'ICBM152_2023b',
      regions: subcorticalRegions,
    },
  };
  const atlasPath = join(OUT_DIR, 'atlas.json');
  writeFileSync(atlasPath, JSON.stringify(atlas, null, 2));
  console.log(`✓ Wrote ${atlasPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
