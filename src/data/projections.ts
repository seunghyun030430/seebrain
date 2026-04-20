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

  // ── Glutamate — 흥분성 주회로 ─────────────────────────────────
  {
    id: 'glu_corticostriatal',
    name: 'Cortico-striatal projection',
    nameKo: '피질-선조체 투사',
    transmitter: 'glutamate',
    sourceId: 'prefrontal_L',
    targetIds: ['caudate_L', 'caudate_R', 'putamen_L', 'putamen_R'],
    strength: 3,
    description: '전두피질 → 선조체 흥분성 입력. 운동·인지·보상 학습 진입 게이트',
  },
  {
    id: 'glu_corticothalamic',
    name: 'Cortico-thalamic feedback',
    nameKo: '피질-시상 피드백',
    transmitter: 'glutamate',
    sourceId: 'motor_L',
    targetIds: ['thalamus_L', 'thalamus_R'],
    strength: 2,
    description: 'Layer 6 피라미드 → 시상. 감각 게인 제어·주의 선택',
  },
  {
    id: 'glu_thalamocortical',
    name: 'Thalamo-cortical relay',
    nameKo: '시상-피질 릴레이',
    transmitter: 'glutamate',
    sourceId: 'thalamus_L',
    targetIds: [
      'v1_L', 'auditory_L', 'somatosensory_L', 'motor_L',
      'prefrontal_L',
    ],
    strength: 3,
    description: '감각·운동 정보의 시상 관문 출력. 의식 접근의 필수 통로',
  },
  {
    id: 'glu_perforant_path',
    name: 'Perforant path',
    nameKo: '관통로 (내후각→해마)',
    transmitter: 'glutamate',
    sourceId: 'entorhinal_L',
    targetIds: ['hippocampus_L', 'hippocampus_R'],
    strength: 3,
    description: '피질→해마 주입력. 알츠하이머에서 가장 먼저 손상되는 회로',
  },
  {
    id: 'glu_corticospinal',
    name: 'Corticospinal (pyramidal) tract',
    nameKo: '피라미드로 (피질척수로)',
    transmitter: 'glutamate',
    sourceId: 'motor_L',
    targetIds: ['pons', 'medulla', 'cerebral_peduncle'],
    strength: 3,
    description: '수의 운동 명령의 직접 하행로. 뇌졸중 반신마비의 해부학적 기반',
  },

  // ── GABA — 억제성/기저핵 출력 ────────────────────────────────
  {
    id: 'gaba_striatopallidal',
    name: 'Striato-pallidal projection',
    nameKo: '선조체-담창구 투사',
    transmitter: 'GABA',
    sourceId: 'putamen_L',
    targetIds: ['globus_pallidus_L', 'globus_pallidus_R'],
    strength: 3,
    description: '기저핵 직접·간접 경로 공통 시작. 억제 신호로 운동 선택',
  },
  {
    id: 'gaba_nigrothalamic',
    name: 'Nigro-thalamic output (SNr)',
    nameKo: '흑질 망상부-시상 출력',
    transmitter: 'GABA',
    sourceId: 'substantia_nigra',
    targetIds: ['thalamus_L', 'thalamus_R'],
    strength: 2,
    description: '기저핵 최종 출력 중 하나. 시상 억제 해제로 운동 개시',
  },
  {
    id: 'gaba_pallido_subthalamic',
    name: 'Pallido-subthalamic',
    nameKo: '담창구-시상하핵',
    transmitter: 'GABA',
    sourceId: 'globus_pallidus_L',
    targetIds: ['subthalamic'],
    strength: 2,
    description: '간접경로 중간 고리. 과활성 시 파킨슨성 강직',
  },
  {
    id: 'gaba_purkinje',
    name: 'Purkinje → deep cerebellar nuclei',
    nameKo: '푸르키녜 출력 (소뇌)',
    transmitter: 'GABA',
    sourceId: 'cerebellum_cortex_L',
    targetIds: ['cerebellum_nuclei_L'],
    strength: 3,
    description: '소뇌 피질의 유일한 출력. 운동 미세 조정의 하드웨어',
  },

  // ── Orexin — 각성 유지 ──────────────────────────────────────
  {
    id: 'orx_arousal',
    name: 'Lateral hypothalamus arousal network',
    nameKo: '오렉신 각성 네트워크',
    transmitter: 'orexin',
    sourceId: 'hypothalamus',
    targetIds: [
      'locus_coeruleus', 'raphe',
      'prefrontal_L', 'prefrontal_R',
      'nucleus_accumbens_L', 'nucleus_accumbens_R',
    ],
    strength: 3,
    description: '각성 회로 전체를 켜는 마스터 스위치. 결손 → 기면증',
  },

  // ── Oxytocin ────────────────────────────────────────────────
  {
    id: 'oxy_central',
    name: 'Central oxytocin projection',
    nameKo: '중추 옥시토신 투사',
    transmitter: 'oxytocin',
    // PVN/SON 둘 다 hypothalamus 내부 — 단일 hypothalamus anchor.
    sourceId: 'hypothalamus',
    targetIds: [
      'amygdala_L', 'amygdala_R',
      'nucleus_accumbens_L', 'nucleus_accumbens_R',
      'hippocampus_L', 'hippocampus_R',
    ],
    strength: 2,
    description: '사회 인지·애착·공포 억제. 편도·보상회로로 직접 투사',
  },

  // ── Vasopressin ─────────────────────────────────────────────
  {
    id: 'vas_central',
    name: 'Central vasopressin projection',
    nameKo: '중추 바소프레신 투사',
    transmitter: 'vasopressin',
    sourceId: 'hypothalamus',
    targetIds: [
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
    ],
    strength: 2,
    description: '사회적 영역성·짝짓기 행동·기억 조절 (옥시토신과 상보)',
  },

  // ── CRH — HPA 축 + 행동 스트레스 ──────────────────────────────
  {
    id: 'crh_stress',
    name: 'CRH stress pathway',
    nameKo: 'CRH 스트레스 경로',
    transmitter: 'crh',
    sourceId: 'hypothalamus',
    targetIds: [
      'amygdala_L', 'amygdala_R',
      'pag',
    ],
    strength: 3,
    description: 'PVN → 편도·PAG. 내분비 스트레스 + 공포/회피 행동',
  },

  // ── Opioid / Tachykinin — 기저핵 · 통증 ──────────────────────
  {
    id: 'sp_striatonigral',
    name: 'Substance P striato-nigral',
    nameKo: '물질 P 선조체-흑질',
    transmitter: 'substance_p',
    sourceId: 'putamen_L',
    targetIds: ['substantia_nigra'],
    strength: 2,
    description: '직접경로의 공전달자 (D1 뉴런). GABA와 함께 방출',
  },
  {
    id: 'enk_striatopallidal',
    name: 'Enkephalin striato-pallidal',
    nameKo: '엔케팔린 선조체-담창구',
    transmitter: 'enkephalin',
    sourceId: 'putamen_L',
    targetIds: ['globus_pallidus_L', 'globus_pallidus_R'],
    strength: 2,
    description: '간접경로의 공전달자 (D2 뉴런). 억제성 μ-opioid 신호',
  },
  {
    id: 'dyn_striatonigral',
    name: 'Dynorphin striato-nigral',
    nameKo: '다이놀핀 선조체-흑질',
    transmitter: 'dynorphin',
    sourceId: 'putamen_L',
    targetIds: ['substantia_nigra'],
    strength: 1,
    description: 'κ-opioid 공전달자. 스트레스성 dysphoria 매개',
  },
  {
    id: 'end_arcuate_pag',
    name: 'β-Endorphin arcuate → PAG',
    nameKo: '베타엔돌핀 궁상-PAG',
    transmitter: 'endorphin',
    sourceId: 'hypothalamus',
    targetIds: ['pag'],
    strength: 3,
    description: '내인성 진통 회로. 플라시보 진통·러너스 하이의 핵심',
  },

  // ── Melatonin — 일주기 ──────────────────────────────────────
  {
    id: 'mel_pineal',
    name: 'Pineal melatonin distribution',
    nameKo: '송과체 멜라토닌 분포',
    transmitter: 'melatonin',
    sourceId: 'pineal',
    targetIds: [
      'hypothalamus',  // SCN 포함
      'thalamus_L', 'thalamus_R',
    ],
    strength: 2,
    description: '밤에 방출되어 SCN을 통해 수면-각성 위상 맞춤',
  },

  // ── NPY — 식욕/불안 ─────────────────────────────────────────
  {
    id: 'npy_arcuate',
    name: 'Arcuate NPY network',
    nameKo: '궁상핵 NPY 네트워크',
    transmitter: 'npy',
    sourceId: 'hypothalamus',
    targetIds: [
      'prefrontal_L', 'prefrontal_R',
      'amygdala_L', 'amygdala_R',
    ],
    strength: 2,
    description: '식욕 자극·항불안. 스트레스 적응(레질리언스) 매개',
  },

  // ── Galanin — LC 공동방출 ───────────────────────────────────
  {
    id: 'gal_lc',
    name: 'LC galanin co-release',
    nameKo: '청반 갈라닌 공방출',
    transmitter: 'galanin',
    sourceId: 'locus_coeruleus',
    targetIds: [
      'amygdala_L', 'amygdala_R',
      'hippocampus_L', 'hippocampus_R',
    ],
    strength: 1,
    description: 'NE와 함께 방출되어 LC 과활성을 자기억제. 스트레스 감쇠',
  },

  // ── Epinephrine — C1 자율 조절 ───────────────────────────────
  {
    id: 'epi_c1',
    name: 'C1 adrenergic (medulla → hypothalamus)',
    nameKo: 'C1 아드레날린 (연수→시상하부)',
    transmitter: 'epinephrine',
    sourceId: 'medulla',
    targetIds: ['hypothalamus'],
    strength: 2,
    description: '압력반사·포도당 항상성. 자율신경 최상위 통합',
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
