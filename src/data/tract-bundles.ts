/**
 * White-matter fiber bundle catalogue (HCP1065 Yeh 2022, MNI152).
 *
 * Mirror of `public/meshes/tracts.json` produced by `scripts/trk-to-tracts.mjs`.
 * Kept in source so the UI can list bundles without waiting on a network
 * fetch — the runtime loader still reads tracts.json to verify which bundles
 * are actually packed in tracts.bin.
 *
 * Region → bundle associations follow standard neuroanatomy:
 *   - CST   = motor cortex (precentral) ↔ brainstem/cord (corticospinal)
 *   - AF    = perisylvian language loop  (Broca ↔ Wernicke)
 *   - SLF   = dorsal frontoparietal stream (premotor / parietal / spatial attention)
 *   - IFOF  = ventral occipital ↔ orbitofrontal (semantic processing)
 *   - ILF   = occipital ↔ anterior temporal pole (object/face recognition)
 *   - UF    = anterior temporal ↔ orbitofrontal (limbic / memory-emotion)
 *   - CC    = corpus callosum (interhemispheric)
 */

export interface TractBundleDef {
  id: string;
  nameKo: string;
  nameEn: string;
  /** sRGB triplet (0..1) used for the legend swatch.  Streamlines themselves
   *  are coloured by tangent direction in the renderer; this is only the UI hint. */
  color: [number, number, number];
  /** brain-regions.ts region IDs (or DK parcel base names) that this bundle
   *  anatomically connects.  Used to dim non-related bundles when the user
   *  selects a region.  Empty = bundle ignores selection state. */
  associatedRegionIds: string[];
}

export const TRACT_BUNDLES: TractBundleDef[] = [
  {
    id: 'CST',
    nameKo: '피질척수로',
    nameEn: 'Corticospinal tract',
    color: [0.95, 0.45, 0.30],
    associatedRegionIds: [
      'motor_L', 'motor_R',
      'premotor_L', 'premotor_R',
      'sma_L',
      'somatosensory_L', 'somatosensory_R',
      'thalamus_L', 'thalamus_R',
      'midbrain', 'pons', 'medulla',
    ],
  },
  {
    id: 'AF',
    nameKo: '궁상다발',
    nameEn: 'Arcuate fasciculus',
    color: [0.40, 0.78, 1.00],
    associatedRegionIds: [
      'broca_L', 'wernicke_L',
      'auditory_L', 'auditory_R',
      'supramarginal_L', 'angular_L',
      'sts_L',
    ],
  },
  {
    id: 'IFOF',
    nameKo: '하전두후두다발',
    nameEn: 'Inferior fronto-occipital fasciculus',
    color: [0.55, 0.85, 0.45],
    associatedRegionIds: [
      'v1_L', 'v1_R', 'v2_L', 'v3_L', 'v4_L',
      'ofc_L', 'ofc_R',
      'prefrontal_L', 'prefrontal_R',
    ],
  },
  {
    id: 'ILF',
    nameKo: '하종다발',
    nameEn: 'Inferior longitudinal fasciculus',
    color: [0.95, 0.85, 0.30],
    associatedRegionIds: [
      'v1_L', 'v1_R', 'v2_L', 'v3_L', 'v4_L', 'v5_L',
      'fusiform_L', 'fusiform_R',
      'it_L',
      'parahippocampal_L',
    ],
  },
  {
    id: 'UF',
    nameKo: '구상다발',
    nameEn: 'Uncinate fasciculus',
    color: [0.85, 0.55, 0.95],
    associatedRegionIds: [
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
      'entorhinal_L',
      'parahippocampal_L',
      'ofc_L', 'ofc_R',
    ],
  },
  {
    id: 'SLF',
    nameKo: '상종다발',
    nameEn: 'Superior longitudinal fasciculus',
    color: [0.30, 0.65, 0.95],
    associatedRegionIds: [
      'parietal_post_L',
      'supramarginal_L', 'angular_L',
      'precuneus_L',
      'fef_L', 'sma_L',
      'premotor_L', 'premotor_R',
      'motor_L', 'motor_R',
    ],
  },
  {
    id: 'CC',
    nameKo: '뇌량',
    nameEn: 'Corpus callosum',
    color: [0.95, 0.95, 0.95],
    // 뇌량은 거의 모든 피질 영역을 잇기 때문에 selection-driven 강조에서는
    // "특정 영역과 관련 있다"고 단언하지 않는다 — 항상 그대로 둔다.
    associatedRegionIds: [],
  },
  {
    id: 'AC',
    nameKo: '전교련',
    nameEn: 'Anterior commissure',
    color: [0.95, 0.85, 0.55],
    associatedRegionIds: [
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
      'it_L',
      'parahippocampal_L',
    ],
  },
  {
    id: 'MdLF',
    nameKo: '중종다발',
    nameEn: 'Middle longitudinal fasciculus',
    color: [0.65, 0.45, 0.85],
    associatedRegionIds: [
      'auditory_L', 'auditory_R',
      'sts_L',
      'angular_L',
    ],
  },
  {
    id: 'FAT',
    nameKo: '전두사상다발',
    nameEn: 'Frontal aslant tract',
    color: [0.95, 0.55, 0.55],
    // pre-SMA / SMA → IFG (Broca). 말 시작 회로.
    associatedRegionIds: [
      'sma_L',
      'broca_L',
      'premotor_L', 'premotor_R',
    ],
  },
  {
    id: 'EMC',
    nameKo: '극단외피',
    nameEn: 'Extreme capsule',
    color: [0.55, 0.65, 0.45],
    // ventral language pathway: IFG ↔ temporal cortex
    associatedRegionIds: [
      'broca_L', 'wernicke_L',
      'sts_L', 'it_L',
      'auditory_L', 'auditory_R',
    ],
  },
  {
    id: 'VOF',
    nameKo: '수직후두다발',
    nameEn: 'Vertical occipital fasciculus',
    color: [0.45, 0.95, 0.85],
    // 후두엽 dorsal ↔ ventral 연결
    associatedRegionIds: [
      'v1_L', 'v1_R', 'v2_L', 'v3_L', 'v4_L',
      'fusiform_L', 'fusiform_R',
    ],
  },
];

export const TRACT_BUNDLE_BY_ID: Record<string, TractBundleDef> = Object.fromEntries(
  TRACT_BUNDLES.map((b) => [b.id, b])
);

/**
 * Given a selected region id (e.g. "precentral_L") return the set of bundle
 * IDs that anatomically involve that region.  Empty when the region has no
 * known bundle — the caller should treat that as "no preference, render all
 * uniformly".
 */
export function bundlesForRegion(regionId: string | null): Set<string> {
  if (!regionId) return new Set();
  const out = new Set<string>();
  for (const b of TRACT_BUNDLES) {
    if (b.associatedRegionIds.includes(regionId)) out.add(b.id);
  }
  return out;
}

/**
 * 역방향 lookup: 한 번들이 연결하는 region 들의 set.
 * `highlightedBundleId` 가 set 되면 BrainRegionMesh 가 이 set 으로 자기를
 * 글로우할지 결정한다.
 */
export function regionsForBundle(bundleId: string | null): Set<string> {
  if (!bundleId) return new Set();
  const def = TRACT_BUNDLE_BY_ID[bundleId];
  if (!def) return new Set();
  return new Set(def.associatedRegionIds);
}
