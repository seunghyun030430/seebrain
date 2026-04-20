/**
 * Canonical neurotransmitter projection systems for SeeBrain's Tier C
 * animation layer.  Each entry lists one anatomically-recognized pathway:
 * the source nucleus, its major targets, and the transmitter carried.
 *
 * These are **curated from neuroanatomy textbooks**, not measured in this
 * dataset — PET binding (Tier B) shows where receptors are, but not which
 * axon carried which molecule. Treat this layer as educational annotation
 * atop the real meshes. Strength values are ordinal (1=minor, 2=moderate,
 * 3=prominent) not quantitative.
 *
 * Source region ids resolve against `brain-regions.ts`. Target ids must
 * exist there too — unknowns are silently skipped at render time.
 *
 * References: Kandel 6e Ch. 40-43; Purves 6e Ch. 20-21; Bear 4e Ch. 15-16.
 */

export interface Projection {
  id: string;
  name: string;
  nameKo: string;
  transmitter: string;        // matches neurotransmitters.ts id + brain-regions neurotransmitters[]
  sourceId: string;           // BrainRegion.id
  targetIds: string[];        // BrainRegion.id[]
  strength: 1 | 2 | 3;        // ordinal; informs line thickness + particle density
  description: string;
}

export const PROJECTIONS: Projection[] = [
  // ── Dopamine — 3 classical systems ─────────────────────────────
  {
    id: 'da_mesolimbic',
    name: 'Mesolimbic pathway',
    nameKo: '중뇌변연 경로',
    transmitter: 'dopamine',
    sourceId: 'vta',
    targetIds: [
      'nucleus_accumbens_L', 'nucleus_accumbens_R',
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
    ],
    strength: 3,
    description: '보상·동기·중독의 핵심 회로. 마약성 약물의 1차 작용지',
  },
  {
    id: 'da_mesocortical',
    name: 'Mesocortical pathway',
    nameKo: '중뇌피질 경로',
    transmitter: 'dopamine',
    sourceId: 'vta',
    targetIds: ['prefrontal_L', 'prefrontal_R', 'acc_L'],
    strength: 3,
    description: '작업기억·인지 제어·실행 기능. 정신분열증의 저도파민 가설',
  },
  {
    id: 'da_nigrostriatal',
    name: 'Nigrostriatal pathway',
    nameKo: '흑질선조체 경로',
    transmitter: 'dopamine',
    sourceId: 'substantia_nigra',
    targetIds: ['caudate_L', 'caudate_R', 'putamen_L', 'putamen_R'],
    strength: 3,
    description: '수의 운동 개시. 파킨슨병에서 이 경로 손실',
  },

  // ── Serotonin ────────────────────────────────────────────────
  {
    id: '5ht_raphe_cortical',
    name: 'Ascending raphe projection (cortex)',
    nameKo: '상행 봉선-피질 투사',
    transmitter: 'serotonin',
    sourceId: 'raphe',
    targetIds: [
      'prefrontal_L', 'prefrontal_R',
      'acc_L',
      'motor_L', 'motor_R',
      'somatosensory_L', 'somatosensory_R',
    ],
    strength: 3,
    description: '기분·각성·지각 통합. SSRI의 축',
  },
  {
    id: '5ht_raphe_limbic',
    name: 'Raphe → limbic projection',
    nameKo: '봉선-변연계 투사',
    transmitter: 'serotonin',
    sourceId: 'raphe',
    targetIds: [
      'hippocampus_L', 'hippocampus_R',
      'amygdala_L', 'amygdala_R',
      'hypothalamus',
    ],
    strength: 2,
    description: '정서·기억·체온·섭식 조절',
  },

  // ── Norepinephrine ────────────────────────────────────────────
  {
    id: 'ne_lc_cortical',
    name: 'Locus coeruleus → cortex',
    nameKo: '청반-피질 투사',
    transmitter: 'norepinephrine',
    sourceId: 'locus_coeruleus',
    targetIds: [
      'prefrontal_L', 'prefrontal_R',
      'motor_L', 'motor_R',
      'somatosensory_L', 'somatosensory_R',
      'parietal_post_L',
    ],
    strength: 3,
    description: '각성·주의·스트레스 반응. 단 하나의 핵이 전뇌 제어',
  },
  {
    id: 'ne_lc_limbic',
    name: 'LC → limbic/thalamus',
    nameKo: '청반-변연·시상 투사',
    transmitter: 'norepinephrine',
    sourceId: 'locus_coeruleus',
    targetIds: [
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
      'thalamus_L', 'thalamus_R',
    ],
    strength: 2,
    description: '공포 기억 공고화·정서 각성',
  },

  // ── Acetylcholine ────────────────────────────────────────────
  {
    id: 'ach_nbm_cortical',
    name: 'Meynert → cortex',
    nameKo: 'Meynert 기저핵-피질 투사',
    transmitter: 'acetylcholine',
    // NBM (nucleus basalis of Meynert) — we don't have an explicit region;
    // use globus pallidus as geographic proxy (NBM sits ventral to it).
    sourceId: 'globus_pallidus_L',
    targetIds: [
      'prefrontal_L', 'prefrontal_R',
      'motor_L', 'motor_R',
      'somatosensory_L', 'somatosensory_R',
      'parietal_post_L',
      'auditory_L', 'auditory_R',
      'v1_L', 'v1_R',
    ],
    strength: 3,
    description: '주의·학습·피질 각성. 알츠하이머에서 이 회로 손실',
  },
  {
    id: 'ach_septal_hippocampal',
    name: 'Medial septum → hippocampus',
    nameKo: '내측중격-해마 투사',
    transmitter: 'acetylcholine',
    // medial septum — no direct region; use nucleus_accumbens as the
    // nearest ventral basal-forebrain anchor we have.
    sourceId: 'nucleus_accumbens_L',
    targetIds: ['hippocampus_L', 'hippocampus_R'],
    strength: 2,
    description: '해마 theta 리듬·공간 기억 부호화',
  },

  // ── Histamine ────────────────────────────────────────────────
  {
    id: 'his_tmn_cortical',
    name: 'TMN → cortex/thalamus',
    nameKo: '결절유두핵 전뇌 투사',
    transmitter: 'histamine',
    // Tuberomammillary nucleus — hypothalamic; use hypothalamus as anchor.
    sourceId: 'hypothalamus',
    targetIds: [
      'prefrontal_L', 'prefrontal_R',
      'thalamus_L', 'thalamus_R',
      'motor_L', 'motor_R',
    ],
    strength: 2,
    description: '각성·수면-각성 스위치. 1세대 항히스타민이 졸리는 이유',
  },
];

/** Group projections by transmitter — used by the UI. */
export function projectionsByTransmitter(): Record<string, Projection[]> {
  const by: Record<string, Projection[]> = {};
  for (const p of PROJECTIONS) {
    (by[p.transmitter] ??= []).push(p);
  }
  return by;
}
