#!/usr/bin/env node
/**
 * Convert Hansen 2022 PET receptor CSVs into a web-friendly JSON.
 *
 * Input  (tmp/hansen/)
 *   PET_receptors.csv           — 68 cortex DK rows × 18 receptors (no header)
 *   PET_receptors_subcortex.csv — 15 subcortex rows × 18 receptors
 *
 * Row order (per Hansen & Cammoun scale033 convention):
 *   cortex rows 0–33   = left hemisphere, Desikan-Killiany alphabetical
 *                        (unknown + corpuscallosum excluded)
 *   cortex rows 34–67  = right hemisphere, same order
 *   subcortex rows 0–14 = one per structure (see SUBCORTEX_ORDER below)
 *
 * Column order (from Hansen main.py):
 *   ["5HT1a","5HT1b","5HT2a","5HT4","5HT6","5HTT","A4B2",
 *    "CB1","D1","D2","DAT","GABAa","H3","M1","mGluR5",
 *    "MOR","NET","VAChT"]
 *
 * Output (public/data/pet_receptors.json)
 *   {
 *     receptors: [{ id, nameEn, transmitter, note }],
 *     cortex: {
 *       dkNames: [...34],       // DK slug order (alphabetical)
 *       structureIndices: [...], // map to our atlas.json structureIndex
 *       values: {                // per-receptor z-scored arrays, LH+RH
 *         '5HT1a': { lh: [...34], rh: [...34] },
 *         ...
 *       }
 *     },
 *     subcortex: {
 *       structures: [...],      // Brainstorm-style labels
 *       regionIds: [...],       // brain-regions.ts ids (null if unmapped)
 *       values: { receptor → number[] }
 *     },
 *     citations: { ... },
 *   }
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SRC_DIR = join(ROOT, 'tmp', 'hansen');
const OUT_DIR = join(ROOT, 'public', 'data');
const OUT_FILE = join(OUT_DIR, 'pet_receptors.json');

const RECEPTORS = [
  '5HT1a', '5HT1b', '5HT2a', '5HT4', '5HT6', '5HTT', 'A4B2',
  'CB1', 'D1', 'D2', 'DAT', 'GABAa', 'H3', 'M1', 'mGluR5',
  'MOR', 'NET', 'VAChT',
];

/** Metadata for each receptor — which transmitter it belongs to and what
 *  kind of binding site it is (receptor vs transporter). Tied to the ids
 *  used in neurotransmitters.ts so the UI can cross-reference. */
const RECEPTOR_META = {
  '5HT1a':  { transmitter: 'serotonin',      type: 'receptor',    nameEn: '5-HT1A' },
  '5HT1b':  { transmitter: 'serotonin',      type: 'receptor',    nameEn: '5-HT1B' },
  '5HT2a':  { transmitter: 'serotonin',      type: 'receptor',    nameEn: '5-HT2A' },
  '5HT4':   { transmitter: 'serotonin',      type: 'receptor',    nameEn: '5-HT4' },
  '5HT6':   { transmitter: 'serotonin',      type: 'receptor',    nameEn: '5-HT6' },
  '5HTT':   { transmitter: 'serotonin',      type: 'transporter', nameEn: '5-HTT (SERT)' },
  'A4B2':   { transmitter: 'acetylcholine',  type: 'receptor',    nameEn: 'α4β2 nicotinic' },
  'CB1':    { transmitter: 'anandamide',     type: 'receptor',    nameEn: 'CB1' },
  'D1':     { transmitter: 'dopamine',       type: 'receptor',    nameEn: 'D1' },
  'D2':     { transmitter: 'dopamine',       type: 'receptor',    nameEn: 'D2' },
  'DAT':    { transmitter: 'dopamine',       type: 'transporter', nameEn: 'DAT' },
  'GABAa':  { transmitter: 'GABA',           type: 'receptor',    nameEn: 'GABA-A' },
  'H3':     { transmitter: 'histamine',      type: 'receptor',    nameEn: 'H3' },
  'M1':     { transmitter: 'acetylcholine',  type: 'receptor',    nameEn: 'M1 muscarinic' },
  'mGluR5': { transmitter: 'glutamate',      type: 'receptor',    nameEn: 'mGluR5' },
  'MOR':    { transmitter: 'endorphin',      type: 'receptor',    nameEn: 'μ-opioid (MOR)' },
  'NET':    { transmitter: 'norepinephrine', type: 'transporter', nameEn: 'NET' },
  'VAChT':  { transmitter: 'acetylcholine',  type: 'transporter', nameEn: 'VAChT' },
};

/** DK cortex order (alphabetical FreeSurfer aparc) — 34 entries, no unknown
 *  / corpuscallosum. Matches Hansen row order within each hemisphere. */
const DK_CORTEX_ORDER = [
  'bankssts', 'caudalanteriorcingulate', 'caudalmiddlefrontal', 'cuneus',
  'entorhinal', 'fusiform', 'inferiorparietal', 'inferiortemporal',
  'isthmuscingulate', 'lateraloccipital', 'lateralorbitofrontal', 'lingual',
  'medialorbitofrontal', 'middletemporal', 'parahippocampal', 'paracentral',
  'parsopercularis', 'parsorbitalis', 'parstriangularis', 'pericalcarine',
  'postcentral', 'posteriorcingulate', 'precentral', 'precuneus',
  'rostralanteriorcingulate', 'rostralmiddlefrontal', 'superiorfrontal',
  'superiorparietal', 'superiortemporal', 'supramarginal', 'frontalpole',
  'temporalpole', 'transversetemporal', 'insula',
];

/** structureIndex (from our atlas.json) for each DK name above. Precomputed:
 *  atlas.json uses the same alphabetical order, but with unknown=0 and
 *  corpuscallosum=4 filling two slots, so DK name → structureIndex has gaps. */
const DK_NAME_TO_STRUCTURE_INDEX = {
  bankssts: 1, caudalanteriorcingulate: 2, caudalmiddlefrontal: 3,
  cuneus: 5, entorhinal: 6, fusiform: 7, inferiorparietal: 8,
  inferiortemporal: 9, isthmuscingulate: 10, lateraloccipital: 11,
  lateralorbitofrontal: 12, lingual: 13, medialorbitofrontal: 14,
  middletemporal: 15, parahippocampal: 16, paracentral: 17,
  parsopercularis: 18, parsorbitalis: 19, parstriangularis: 20,
  pericalcarine: 21, postcentral: 22, posteriorcingulate: 23,
  precentral: 24, precuneus: 25, rostralanteriorcingulate: 26,
  rostralmiddlefrontal: 27, superiorfrontal: 28, superiorparietal: 29,
  superiortemporal: 30, supramarginal: 31, frontalpole: 32,
  temporalpole: 33, transversetemporal: 34, insula: 35,
};

/** Subcortex row order. Hansen uses 15 regions — typically 7 pairs (L/R)
 *  plus brainstem. Based on the Cammoun scale033 subcortex list. */
const SUBCORTEX_ORDER = [
  // Left hemisphere (7)
  { label: 'Thalamus L',    regionId: 'thalamus_L' },
  { label: 'Caudate L',     regionId: 'caudate_L' },
  { label: 'Putamen L',     regionId: 'putamen_L' },
  { label: 'Pallidum L',    regionId: 'globus_pallidus_L' },
  { label: 'Accumbens L',   regionId: 'nucleus_accumbens_L' },
  { label: 'Hippocampus L', regionId: 'hippocampus_L' },
  { label: 'Amygdala L',    regionId: 'amygdala_L' },
  // Right hemisphere (7)
  { label: 'Thalamus R',    regionId: 'thalamus_R' },
  { label: 'Caudate R',     regionId: 'caudate_R' },
  { label: 'Putamen R',     regionId: 'putamen_R' },
  { label: 'Pallidum R',    regionId: 'globus_pallidus_R' },
  { label: 'Accumbens R',   regionId: 'nucleus_accumbens_R' },
  { label: 'Hippocampus R', regionId: 'hippocampus_R' },
  { label: 'Amygdala R',    regionId: 'amygdala_R' },
  // 1 midline
  { label: 'Brainstem',     regionId: 'pons' },
];

// ── CSV parser ────────────────────────────────────────────────────

function parseCsv(path) {
  const text = readFileSync(path, 'utf8').trim();
  const rows = text.split(/\r?\n/).map((line) =>
    line.split(',').map((s) => Number(s))
  );
  // sanity
  const ncols = rows[0].length;
  for (const r of rows) {
    if (r.length !== ncols) {
      throw new Error(`Inconsistent columns: expected ${ncols}, got ${r.length}`);
    }
  }
  return rows;
}

// ── Main ──────────────────────────────────────────────────────────

function main() {
  const cortexRows = parseCsv(join(SRC_DIR, 'PET_receptors.csv'));
  const subRows = parseCsv(join(SRC_DIR, 'PET_receptors_subcortex.csv'));

  if (cortexRows.length !== 68) {
    throw new Error(`Expected 68 cortex rows, got ${cortexRows.length}`);
  }
  if (cortexRows[0].length !== RECEPTORS.length) {
    throw new Error(`Expected ${RECEPTORS.length} receptor columns, got ${cortexRows[0].length}`);
  }
  if (subRows.length !== SUBCORTEX_ORDER.length) {
    throw new Error(`Expected ${SUBCORTEX_ORDER.length} subcortex rows, got ${subRows.length}`);
  }

  // Build per-receptor LH/RH arrays
  const cortexValues = {};
  for (let r = 0; r < RECEPTORS.length; r++) {
    const rec = RECEPTORS[r];
    const lh = new Array(34);
    const rh = new Array(34);
    for (let i = 0; i < 34; i++) {
      lh[i] = cortexRows[i][r];
      rh[i] = cortexRows[i + 34][r];
    }
    cortexValues[rec] = { lh, rh };
  }

  // Build subcortex per-receptor arrays
  const subcortexValues = {};
  for (let r = 0; r < RECEPTORS.length; r++) {
    subcortexValues[RECEPTORS[r]] = subRows.map((row) => row[r]);
  }

  // Per-receptor min/max across cortex (used for colormap scaling)
  const cortexRanges = {};
  for (const rec of RECEPTORS) {
    const all = [...cortexValues[rec].lh, ...cortexValues[rec].rh];
    cortexRanges[rec] = { min: Math.min(...all), max: Math.max(...all) };
  }
  const subcortexRanges = {};
  for (const rec of RECEPTORS) {
    const all = subcortexValues[rec];
    subcortexRanges[rec] = { min: Math.min(...all), max: Math.max(...all) };
  }

  const out = {
    receptors: RECEPTORS.map((id) => ({ id, ...RECEPTOR_META[id] })),
    cortex: {
      dkNames: DK_CORTEX_ORDER,
      structureIndices: DK_CORTEX_ORDER.map((n) => DK_NAME_TO_STRUCTURE_INDEX[n]),
      values: cortexValues,
      ranges: cortexRanges,
      units: 'z-scored relative density (per Hansen et al. 2022)',
      hemisphereOrder: ['lh', 'rh'],
      regionCount: 34,
    },
    subcortex: {
      structures: SUBCORTEX_ORDER.map((s) => s.label),
      regionIds: SUBCORTEX_ORDER.map((s) => s.regionId),
      values: subcortexValues,
      ranges: subcortexRanges,
      units: 'raw PET binding density (see Hansen repo for tracer-specific units)',
    },
    citations: {
      primary: {
        text: 'Hansen et al. (2022). Mapping neurotransmitter systems to the structural and functional organization of the human neocortex. Nature Neuroscience.',
        doi: '10.1038/s41593-022-01186-3',
        url: 'https://www.nature.com/articles/s41593-022-01186-3',
      },
      data: {
        text: 'netneurolab/hansen_gene-receptor, accessed via PET_receptors CSVs',
        url: 'https://github.com/netneurolab/hansen_gene-receptor',
      },
      caveats: [
        'PET 값은 radiotracer uptake 기반 상대 density이며, 절대 receptor 수량 아님.',
        'DK 파셀레이션은 피질 layer 구조를 무시합니다 (parcel 단위 평균).',
        '"Receptor density ≠ transmitter influence" — 투사량·작용강도 등 다른 증거 결합 필요.',
      ],
    },
    builtAt: new Date().toISOString(),
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify(out));
  const kb = (Buffer.byteLength(JSON.stringify(out)) / 1024).toFixed(1);
  console.log(`✓ Wrote ${OUT_FILE} (${kb} KB)`);
  console.log(`  receptors: ${RECEPTORS.length}`);
  console.log(`  cortex: ${DK_CORTEX_ORDER.length} regions × 2 hemispheres`);
  console.log(`  subcortex: ${SUBCORTEX_ORDER.length} structures`);
}

main();
