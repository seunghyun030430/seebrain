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
 * Only entries that cleanly correspond are listed — this is intentionally
 * conservative to avoid overclaiming matches that don't actually exist
 * in `brain-regions.ts`.
 */
const DK_TO_REAL: Record<string, { L?: string; R?: string } | undefined> = {
  // Motor / somatosensory
  precentral: { L: 'motor_L', R: 'motor_R' },
  postcentral: { L: 'somatosensory_L', R: 'somatosensory_R' },

  // Visual
  pericalcarine: { L: 'v1_L', R: 'v1_R' },

  // Language
  parsopercularis: { L: 'broca_L' },
  parstriangularis: { L: 'broca_L' },
  superiortemporal: { L: 'wernicke_L', R: 'auditory_R' },
  transversetemporal: { L: 'auditory_L', R: 'auditory_R' },

  // Parietal
  supramarginal: { L: 'supramarginal_L' },
  precuneus: { L: 'precuneus_L' },

  // Temporal
  fusiform: { L: 'fusiform_L', R: 'fusiform_R' },
  inferiortemporal: { L: 'it_L' },
  entorhinal: { L: 'entorhinal_L' },
  parahippocampal: { L: 'parahippocampal_L' },

  // Frontal (approximate — DK regions are broader than our functional IDs)
  lateralorbitofrontal: { L: 'ofc_L', R: 'ofc_R' },
  medialorbitofrontal: { L: 'ofc_L', R: 'ofc_R' },

  // Cingulate (ACC spans both caudal and rostral DK parcels)
  caudalanteriorcingulate: { L: 'acc_L' },
  rostralanteriorcingulate: { L: 'acc_L' },

  // Insula — DK treats it as a single region; our DB has ant/post, pick
  // anterior as the more functionally prominent (interoception, emotion hub).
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
