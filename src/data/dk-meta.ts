/**
 * Consolidated Desikan-Killiany metadata: each region's Korean name, short
 * functional description, lobe assignment, and approximate Brodmann areas.
 *
 * Sources:
 *  - Korean + function: curated from neuroanatomy textbook conventions
 *  - Lobe: canonical FreeSurfer lobe grouping
 *  - Brodmann: approximate mapping (DK-to-BA is not 1:1; we list the
 *    overlapping BAs that make sense for educational context)
 */

import type { Lobe } from './brain-regions';
import { DK_KOREAN, DK_FUNCTION } from './dk-korean';

interface DkMetaEntry {
  nameKo: string;
  fn: string | undefined;
  lobe: Lobe;
  brodmann: number[];
  abbreviation: string;
}

// Lobe grouping — canonical FreeSurfer cortical lobe map
const DK_LOBE: Record<string, Lobe> = {
  // Frontal
  caudalanteriorcingulate: 'frontal',
  caudalmiddlefrontal: 'frontal',
  frontalpole: 'frontal',
  lateralorbitofrontal: 'frontal',
  medialorbitofrontal: 'frontal',
  paracentral: 'frontal',
  parsopercularis: 'frontal',
  parsorbitalis: 'frontal',
  parstriangularis: 'frontal',
  precentral: 'frontal',
  rostralanteriorcingulate: 'frontal',
  rostralmiddlefrontal: 'frontal',
  superiorfrontal: 'frontal',
  // Parietal
  inferiorparietal: 'parietal',
  isthmuscingulate: 'parietal',
  postcentral: 'parietal',
  posteriorcingulate: 'parietal',
  precuneus: 'parietal',
  superiorparietal: 'parietal',
  supramarginal: 'parietal',
  // Temporal
  bankssts: 'temporal',
  entorhinal: 'temporal',
  fusiform: 'temporal',
  inferiortemporal: 'temporal',
  middletemporal: 'temporal',
  parahippocampal: 'temporal',
  superiortemporal: 'temporal',
  temporalpole: 'temporal',
  transversetemporal: 'temporal',
  // Occipital
  cuneus: 'occipital',
  lateraloccipital: 'occipital',
  lingual: 'occipital',
  pericalcarine: 'occipital',
  // Insular
  insula: 'insular',
  // Non-cortical (surface labels that aren't cortex proper)
  unknown: 'white_matter',
  corpuscallosum: 'white_matter',
};

// Approximate Brodmann area overlap — for educational reference. Empty when
// the DK region doesn't cleanly map onto BA boundaries.
const DK_BA: Record<string, number[]> = {
  precentral: [4, 6],
  postcentral: [1, 2, 3],
  insula: [13, 14, 15, 16],
  pericalcarine: [17],
  lateraloccipital: [18, 19],
  cuneus: [17, 18, 19],
  lingual: [18, 19],
  fusiform: [37],
  inferiortemporal: [20],
  middletemporal: [21],
  superiortemporal: [22, 41, 42],
  transversetemporal: [41, 42],
  temporalpole: [38],
  entorhinal: [28, 34],
  parahippocampal: [27, 35, 36],
  bankssts: [22],
  supramarginal: [40],
  inferiorparietal: [39, 40],
  superiorparietal: [5, 7],
  precuneus: [7],
  isthmuscingulate: [23, 26, 29, 30],
  posteriorcingulate: [23, 31],
  rostralanteriorcingulate: [24, 32, 33],
  caudalanteriorcingulate: [24, 33],
  superiorfrontal: [6, 8, 9, 32],
  caudalmiddlefrontal: [6, 8],
  rostralmiddlefrontal: [9, 10, 46],
  frontalpole: [10],
  parsopercularis: [44],
  parstriangularis: [45],
  parsorbitalis: [47],
  lateralorbitofrontal: [11, 12, 47],
  medialorbitofrontal: [11, 12, 14],
  paracentral: [4, 6],
};

// Short UPPERCASE abbreviation — 3-4 chars, readable in dense lists
const DK_ABBR: Record<string, string> = {
  bankssts: 'BSTS',
  caudalanteriorcingulate: 'cACC',
  caudalmiddlefrontal: 'cMFG',
  corpuscallosum: 'CC',
  cuneus: 'CUN',
  entorhinal: 'ENT',
  fusiform: 'FUS',
  inferiorparietal: 'IPL',
  inferiortemporal: 'ITG',
  isthmuscingulate: 'iCG',
  lateraloccipital: 'LOC',
  lateralorbitofrontal: 'lOFC',
  lingual: 'LIN',
  medialorbitofrontal: 'mOFC',
  middletemporal: 'MTG',
  parahippocampal: 'PHG',
  paracentral: 'PCL',
  parsopercularis: 'pOP',
  parsorbitalis: 'pOR',
  parstriangularis: 'pTR',
  pericalcarine: 'pCAL',
  postcentral: 'S1',
  posteriorcingulate: 'PCC',
  precentral: 'M1',
  precuneus: 'PCUN',
  rostralanteriorcingulate: 'rACC',
  rostralmiddlefrontal: 'rMFG',
  superiorfrontal: 'SFG',
  superiorparietal: 'SPL',
  superiortemporal: 'STG',
  supramarginal: 'SMG',
  frontalpole: 'FP',
  temporalpole: 'TP',
  transversetemporal: 'TTG',
  insula: 'INS',
  unknown: '—',
};

export function getDkMeta(dkName: string): DkMetaEntry {
  return {
    nameKo: DK_KOREAN[dkName] ?? dkName,
    fn: DK_FUNCTION[dkName],
    lobe: DK_LOBE[dkName] ?? 'white_matter',
    brodmann: DK_BA[dkName] ?? [],
    abbreviation: DK_ABBR[dkName] ?? dkName.slice(0, 4).toUpperCase(),
  };
}
