/**
 * Bridge between Desikan-Killiany picking (a numeric structureIndex + DK
 * name from `atlas.json`) and the rest of the app, which expects a
 * `BrainRegion` record from `brain-regions.ts`.
 *
 * Strategy:
 *   - If a natural match exists in the 65-region DB, return that real region.
 *     This lets InfoPanel show authored Brodmann areas, neurotransmitters,
 *     connections, etc.
 *   - Otherwise, synthesize a minimal `BrainRegion` from DK metadata so
 *     InfoPanel still has something to display.
 *
 * Hemisphere is inferred from the world-space x of the pick (MNI direct:
 * +x = right).  DK region 0 ("unknown") and 4 ("corpuscallosum") are
 * treated as non-pickable upstream, so we don't handle them here.
 */

import type { BrainRegion, Hemisphere } from './brain-regions';
import { getRegionById } from './brain-regions';
import { getDkMeta } from './dk-meta';

/**
 * Hand-curated map: DK slug → existing BrainRegion id (per hemisphere).
 *
 * Each DK parcel is matched to the best-fitting functional region in
 * `brain-regions.ts`. Many of our functional regions are left-lateralized
 * (Broca, Wernicke, angular, etc.) — when there's no right-side counterpart
 * we leave the R entry undefined and let the caller synthesize a DK-only
 * region for that hemisphere. Unmapped DK parcels (e.g. temporalpole) fall
 * through to the same synthesized path.
 */
const DK_TO_REAL: Record<string, { L?: string; R?: string } | undefined> = {
  // ── Frontal ─────────────────────────────────────────────────────────
  precentral: { L: 'motor_L', R: 'motor_R' },           // M1, BA4
  paracentral: { L: 'motor_L', R: 'motor_R' },          // midline extension of M1/S1
  caudalmiddlefrontal: { L: 'premotor_L', R: 'premotor_R' }, // BA6 (premotor/FEF border)
  rostralmiddlefrontal: { L: 'prefrontal_L', R: 'prefrontal_R' }, // dorsolateral PFC
  superiorfrontal: { L: 'prefrontal_L', R: 'prefrontal_R' },      // dmPFC / SFG
  frontalpole: { L: 'prefrontal_L', R: 'prefrontal_R' },          // BA10 frontal pole

  // Broca on left, IFG homologue on right (no broca_R → falls through)
  parsopercularis: { L: 'broca_L' },
  parstriangularis: { L: 'broca_L' },
  parsorbitalis: { L: 'ofc_L', R: 'ofc_R' }, // BA47, functionally orbital IFG

  // Orbitofrontal
  lateralorbitofrontal: { L: 'ofc_L', R: 'ofc_R' },
  medialorbitofrontal: { L: 'ofc_L', R: 'ofc_R' },

  // Anterior cingulate (ACC spans both caudal and rostral DK parcels)
  caudalanteriorcingulate: { L: 'acc_L' },
  rostralanteriorcingulate: { L: 'acc_L' },

  // ── Parietal ────────────────────────────────────────────────────────
  postcentral: { L: 'somatosensory_L', R: 'somatosensory_R' },   // S1, BA1/2/3
  superiorparietal: { L: 'parietal_post_L' },                    // PPC, BA5/7
  inferiorparietal: { L: 'angular_L' },                          // IPL = angular (BA39)
  supramarginal: { L: 'supramarginal_L' },                       // SMG (BA40)
  precuneus: { L: 'precuneus_L' },

  // Posterior cingulate DK parcels — both land on our cingulate_L
  posteriorcingulate: { L: 'cingulate_L' },
  isthmuscingulate: { L: 'cingulate_L' },

  // ── Temporal ────────────────────────────────────────────────────────
  // DK `superiortemporal` covers STG → wernicke on L, auditory belt on R
  superiortemporal: { L: 'wernicke_L', R: 'auditory_R' },
  transversetemporal: { L: 'auditory_L', R: 'auditory_R' }, // Heschl's gyrus
  bankssts: { L: 'sts_L' },                                 // banks of STS
  middletemporal: { L: 'sts_L' },                           // MTG overlaps STS
  inferiortemporal: { L: 'it_L' },
  fusiform: { L: 'fusiform_L', R: 'fusiform_R' },
  entorhinal: { L: 'entorhinal_L' },
  parahippocampal: { L: 'parahippocampal_L' },
  // temporalpole (BA38) has no clean match — falls through to synthesized

  // ── Occipital ───────────────────────────────────────────────────────
  pericalcarine: { L: 'v1_L', R: 'v1_R' },     // V1 (BA17)
  cuneus: { L: 'v2_L' },                       // dorsal V1/V2 (BA17/18)
  lingual: { L: 'v2_L' },                      // ventral V2 (BA18/19)
  lateraloccipital: { L: 'v5_L' },             // LOC/MT (BA19)

  // ── Insular ────────────────────────────────────────────────────────
  // DK treats insula as a single region; our DB has ant/post. Pick anterior
  // — the more functionally prominent hub (interoception, emotion, salience).
  insula: { L: 'insula_ant_L' },
};

export function resolveDkPick(
  dkName: string,
  _dkId: number,
  color: [number, number, number],
  worldPos: [number, number, number]
): BrainRegion {
  const hemi: Hemisphere = worldPos[0] >= 0 ? 'R' : 'L';

  // Try a real region first
  const mapped = DK_TO_REAL[dkName]?.[hemi];
  if (mapped) {
    const real = getRegionById(mapped);
    if (real) return real;
  }

  // Synthesize from DK metadata
  const meta = getDkMeta(dkName);
  const hexColor = `#${color
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;

  return {
    id: `dk:${hemi}:${dkName}`,
    nameEn: dkName,
    nameKo: meta.nameKo,
    abbreviation: `${meta.abbreviation}${hemi === 'R' ? '-R' : '-L'}`,
    lobe: meta.lobe,
    hemisphere: hemi,
    position: worldPos,
    size: [2, 2, 2],
    color: hexColor,
    functions: meta.fn ? [meta.fn] : [],
    brodmannAreas: meta.brodmann,
    connections: [],
    // Cortex excitatory/inhibitory default.  The real regions carry more
    // region-specific entries; synthesized ones are deliberately generic.
    neurotransmitters: ['glutamate', 'GABA'],
    neuronDensity: 50,
    defaultActivity: 0.3,
  };
}

export function isDkSynthesizedId(id: string): boolean {
  return id.startsWith('dk:');
}

/** Extract DK structureIndex from a region (works for both real and synthesized). */
export function getDkIdForRegion(
  region: BrainRegion,
  nameToId: Map<string, number>
): number | null {
  if (isDkSynthesizedId(region.id)) {
    // id format: dk:<hemi>:<dkName>
    const dkName = region.id.split(':')[2];
    return nameToId.get(dkName) ?? null;
  }
  // Real region — reverse lookup: scan DK_TO_REAL to find matching
  for (const [dkName, mapping] of Object.entries(DK_TO_REAL)) {
    if (!mapping) continue;
    if (mapping.L === region.id || mapping.R === region.id) {
      return nameToId.get(dkName) ?? null;
    }
  }
  return null;
}
