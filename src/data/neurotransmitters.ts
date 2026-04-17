/**
 * Curated catalog of neurotransmitters recognized in modern neuroscience.
 *
 * Scope & caveats:
 *   - Covers the textbook canon (amino acids, monoamines, ACh) plus the
 *     major neuropeptides, gasotransmitters, purinergic, endocannabinoids,
 *     and trace amines (~35 entries).
 *   - The full neuropeptide inventory is >100 — we show the ones an
 *     undergraduate neuroscience curriculum would name.
 *   - "Influence" here comes from two evidence classes that the UI should
 *     keep visually separate:
 *       1. PRODUCTION — `sourceRegions` (source nucleus / cell class),
 *          hand-curated from textbook sources.
 *       2. BINDING   — aggregated from `brain-regions.ts` `neurotransmitters`
 *          arrays (Tier A); Tier B will layer in Hansen et al. 2022
 *          PET-derived receptor density maps for quantitative regional
 *          influence.
 *
 * Research synthesis: wiki/syntheses/neurotransmitter-atlas-research.md
 */

export type NeurotransmitterClass =
  | 'amino_acid'      // glutamate, GABA, glycine — fast ionotropic
  | 'monoamine'       // dopamine, NE, Epi, serotonin, histamine
  | 'acetylcholine'   // its own class by textbook convention
  | 'neuropeptide'    // substance P, enkephalin, oxytocin, orexin, …
  | 'gasotransmitter' // NO, CO, H2S
  | 'purinergic'      // ATP, adenosine
  | 'endocannabinoid' // anandamide, 2-AG
  | 'trace_amine'     // PEA, tyramine
  | 'other';          // melatonin etc.

export type TransmitterSign = 'excitatory' | 'inhibitory' | 'modulatory' | 'mixed';

export interface Neurotransmitter {
  /** Matches the exact string used in BrainRegion.neurotransmitters[] so
   *  back-references work without a normalization layer. */
  id: string;
  nameEn: string;
  nameKo: string;
  nameAlt?: string;        // short alias for compact UI
  class: NeurotransmitterClass;
  sign: TransmitterSign;
  /** Primary source nucleus / cell class — references BrainRegion.id when
   *  we have a mesh for it; otherwise a free-text description. */
  sources: string[];
  /** Main receptor families the user would recognize. */
  receptors: string[];
  /** One-sentence Korean function summary. */
  summary: string;
  /** Optional caveat or debate note surfaced in the detail view. */
  note?: string;
}

/** Display color per class. Kept distinct from LOBE_COLORS to avoid
 *  confusion with anatomical groupings. */
export const TRANSMITTER_CLASS_COLOR: Record<NeurotransmitterClass, string> = {
  amino_acid:     '#4d96ff',
  monoamine:      '#ff6b6b',
  acetylcholine:  '#ff922b',
  neuropeptide:   '#cc5de8',
  gasotransmitter:'#20c997',
  purinergic:     '#fab005',
  endocannabinoid:'#9775fa',
  trace_amine:    '#868e96',
  other:          '#748ffc',
};

/** Korean label per class — for UI section headers. */
export const TRANSMITTER_CLASS_KO: Record<NeurotransmitterClass, string> = {
  amino_acid:     '아미노산 (빠른 시냅스)',
  monoamine:      '모노아민 (조절계)',
  acetylcholine:  '아세틸콜린',
  neuropeptide:   '신경펩타이드',
  gasotransmitter:'가스전달체',
  purinergic:     '퓨린성',
  endocannabinoid:'엔도카나비노이드',
  trace_amine:    '미량 아민',
  other:          '기타',
};

export const NEUROTRANSMITTERS: Neurotransmitter[] = [
  // ── Amino acids ────────────────────────────────────────────────
  {
    id: 'glutamate',
    nameEn: 'Glutamate',
    nameKo: '글루타메이트',
    class: 'amino_acid',
    sign: 'excitatory',
    sources: ['피라미드 뉴런 (전뇌 피질)', '시상 중계핵'],
    receptors: ['AMPA', 'NMDA', 'Kainate', 'mGluR1–8'],
    summary: '주 흥분성 신경전달물질. 피질 시냅스의 약 80%를 차지하며 학습·기억의 LTP 핵심',
  },
  {
    id: 'GABA',
    nameEn: 'GABA',
    nameKo: '감마아미노뷰티르산',
    nameAlt: 'γ-aminobutyric acid',
    class: 'amino_acid',
    sign: 'inhibitory',
    sources: ['피질 억제성 간신경세포 (PV+, SST+, VIP+)', '선조체 중간가시뉴런', '푸르키네 세포'],
    receptors: ['GABA-A (Cl⁻ 이온채널)', 'GABA-B (GPCR)'],
    summary: '주 억제성 전달물질. 소실 시 경련. 벤조디아제핀·에탄올·바르비튜르산이 GABA-A 증강',
  },
  {
    id: 'glycine',
    nameEn: 'Glycine',
    nameKo: '글라이신',
    class: 'amino_acid',
    sign: 'inhibitory',
    sources: ['척수', '뇌간', '망막'],
    receptors: ['GlyR (Cl⁻ 채널)', 'NMDA 수용체 보조활성 부위'],
    summary: '뇌 아래(척수·뇌간) 주 억제성. NMDA 수용체 co-agonist로 피질에서도 작용',
  },

  // ── Monoamines ─────────────────────────────────────────────────
  {
    id: 'dopamine',
    nameEn: 'Dopamine',
    nameKo: '도파민',
    class: 'monoamine',
    sign: 'modulatory',
    sources: ['vta', 'substantia_nigra', '궁상핵 (시상하부)'],
    receptors: ['D1-like (D1, D5)', 'D2-like (D2, D3, D4)'],
    summary: '보상 예측 오류, 동기, 운동 개시. 파킨슨(흑질), 중독·정신증(중뇌변연)의 핵심',
  },
  {
    id: 'norepinephrine',
    nameEn: 'Norepinephrine',
    nameKo: '노르에피네프린',
    nameAlt: 'noradrenaline',
    class: 'monoamine',
    sign: 'modulatory',
    sources: ['locus_coeruleus'],
    receptors: ['α1, α2, β1, β2, β3'],
    summary: '각성·경계·스트레스 반응. LC 하나의 핵에서 전뇌로 확산 투사',
  },
  {
    id: 'epinephrine',
    nameEn: 'Epinephrine',
    nameKo: '에피네프린',
    nameAlt: 'adrenaline',
    class: 'monoamine',
    sign: 'modulatory',
    sources: ['연수 C1/C2 세포군'],
    receptors: ['α-adrenergic', 'β-adrenergic'],
    summary: 'CNS 역할은 미미. 주 작용지는 말초 (교감신경·부신수질)',
  },
  {
    id: 'serotonin',
    nameEn: 'Serotonin',
    nameKo: '세로토닌',
    nameAlt: '5-HT',
    class: 'monoamine',
    sign: 'modulatory',
    sources: ['raphe'],
    receptors: ['5-HT1–7 계열 (14+ 아형)', '5-HT3만 이온채널, 나머지 GPCR'],
    summary: '기분·수면·식욕·지각통합. SSRI 등 주요 항우울제의 표적',
  },
  {
    id: 'histamine',
    nameEn: 'Histamine',
    nameKo: '히스타민',
    class: 'monoamine',
    sign: 'modulatory',
    sources: ['결절유두핵 (TMN, 시상하부)'],
    receptors: ['H1, H2, H3 (자가수용체), H4'],
    summary: '각성·경계. H1 항히스타민제(1세대)가 졸림 유발하는 이유',
  },

  // ── Acetylcholine ──────────────────────────────────────────────
  {
    id: 'acetylcholine',
    nameEn: 'Acetylcholine',
    nameKo: '아세틸콜린',
    class: 'acetylcholine',
    sign: 'mixed',
    sources: [
      'Meynert 기저핵 (Ch4) → 피질',
      '중격핵 (Ch1-2) → 해마',
      'PPT/LDT (Ch5-6) → 시상',
      '선조체 간신경세포',
    ],
    receptors: ['니코틴성 nAChR (α/β 조합)', '무스카린성 M1-M5'],
    summary: '주의·기억 부호화·REM 전환. 알츠하이머에서 기저핵 소실이 주 메커니즘 중 하나',
  },

  // ── Neuropeptides (selected canon) ─────────────────────────────
  {
    id: 'substance_p',
    nameEn: 'Substance P',
    nameKo: '물질 P',
    class: 'neuropeptide',
    sign: 'excitatory',
    sources: ['후근신경절 (DRG)', '선조체', '봉선'],
    receptors: ['NK1 (tachykinin)'],
    summary: '통증 전달, 신경염증 매개',
  },
  {
    id: 'enkephalin',
    nameEn: 'Enkephalin',
    nameKo: '엔케팔린',
    class: 'neuropeptide',
    sign: 'inhibitory',
    sources: ['선조체 D2 MSN', '뇌간', '척수'],
    receptors: ['δ-opioid (DOR)', 'μ-opioid (MOR)'],
    summary: '내인성 진통. 스트레스 반응 조절',
  },
  {
    id: 'endorphin',
    nameEn: 'β-Endorphin',
    nameKo: '베타엔돌핀',
    class: 'neuropeptide',
    sign: 'modulatory',
    sources: ['궁상핵 POMC 뉴런'],
    receptors: ['μ-opioid'],
    summary: '운동·통증 유발 진통 ("runner\'s high")',
  },
  {
    id: 'dynorphin',
    nameEn: 'Dynorphin',
    nameKo: '다이놀핀',
    class: 'neuropeptide',
    sign: 'inhibitory',
    sources: ['선조체 D1 MSN', '시상하부'],
    receptors: ['κ-opioid (KOR)'],
    summary: '불쾌감·스트레스 혐오. 도파민과 대립 작용',
  },
  {
    id: 'crh',
    nameEn: 'CRH',
    nameKo: '부신피질자극호르몬방출호르몬',
    nameAlt: 'CRF',
    class: 'neuropeptide',
    sign: 'excitatory',
    sources: ['실방핵 (PVN, 시상하부)', '편도 중심핵 (CeA)'],
    receptors: ['CRHR1', 'CRHR2'],
    summary: 'HPA 축 개시, 불안. 만성 스트레스의 중심 매개',
  },
  {
    id: 'oxytocin',
    nameEn: 'Oxytocin',
    nameKo: '옥시토신',
    class: 'neuropeptide',
    sign: 'modulatory',
    sources: ['실방핵 (PVN)', '시삭상핵 (SON)'],
    receptors: ['OXTR'],
    summary: '사회적 결속·분만·수유. 중앙 투사로 NAc·편도·PFC도 조절',
  },
  {
    id: 'vasopressin',
    nameEn: 'Vasopressin',
    nameKo: '바소프레신',
    nameAlt: 'AVP',
    class: 'neuropeptide',
    sign: 'modulatory',
    sources: ['실방핵', '시삭상핵'],
    receptors: ['V1a, V1b, V2'],
    summary: '삼투조절·사회기억. 중앙 투사로 외측중격·해마도 조절',
  },
  {
    id: 'orexin',
    nameEn: 'Orexin',
    nameKo: '오렉신',
    nameAlt: 'Hypocretin',
    class: 'neuropeptide',
    sign: 'excitatory',
    sources: ['외측·주위원개 시상하부'],
    receptors: ['OX1R', 'OX2R'],
    summary: '각성 유지·보상·식욕. 결핍 시 기면증(narcolepsy)',
  },
  {
    id: 'npy',
    nameEn: 'NPY',
    nameKo: '신경펩타이드 Y',
    class: 'neuropeptide',
    sign: 'inhibitory',
    sources: ['궁상핵', '피질 간신경세포'],
    receptors: ['Y1, Y2, Y5'],
    summary: '식욕 촉진, 항불안',
  },
  {
    id: 'cck',
    nameEn: 'CCK',
    nameKo: '콜레시스토키닌',
    class: 'neuropeptide',
    sign: 'mixed',
    sources: ['피질', '변연계'],
    receptors: ['CCK-A', 'CCK-B'],
    summary: '포만감 (말초) 및 불안 유발 (중추 CCK-B)',
  },
  {
    id: 'somatostatin',
    nameEn: 'Somatostatin',
    nameKo: '소마토스타틴',
    class: 'neuropeptide',
    sign: 'inhibitory',
    sources: ['피질·해마 SST+ 간신경세포', '시상하부'],
    receptors: ['SSTR1-5'],
    summary: '수상돌기 억제 (피질 마이크로회로), 뇌하수체 성장호르몬 억제',
  },
  {
    id: 'vip',
    nameEn: 'VIP',
    nameKo: '혈관활성장펩타이드',
    class: 'neuropeptide',
    sign: 'excitatory',
    sources: ['VIP+ 피질 간신경세포', '시교차상핵 (SCN)'],
    receptors: ['VPAC1', 'VPAC2'],
    summary: '피질 탈억제 회로(SST+ 억제→피라미드 탈억제), 생체리듬 위상',
  },
  {
    id: 'galanin',
    nameEn: 'Galanin',
    nameKo: '갈라닌',
    class: 'neuropeptide',
    sign: 'inhibitory',
    sources: ['locus_coeruleus', 'raphe', '시상하부'],
    receptors: ['GAL1, GAL2, GAL3'],
    summary: 'NE·5-HT와 공동 방출. 기분 조절·신경보호',
  },
  {
    id: 'neurotensin',
    nameEn: 'Neurotensin',
    nameKo: '뉴로텐신',
    class: 'neuropeptide',
    sign: 'modulatory',
    sources: ['시상하부', 'vta'],
    receptors: ['NTSR1, NTSR2, NTSR3'],
    summary: '도파민 시스템 조절, 진통',
  },

  // ── Gasotransmitters ───────────────────────────────────────────
  {
    id: 'no',
    nameEn: 'Nitric Oxide',
    nameKo: '산화질소',
    nameAlt: 'NO',
    class: 'gasotransmitter',
    sign: 'modulatory',
    sources: ['nNOS+ 뉴런 (소뇌, 해마, 피질)'],
    receptors: ['soluble guanylyl cyclase (sGC) → cGMP'],
    summary: '자유 확산. 글루타메이트 시냅스의 역행 메신저. LTP 기여',
  },
  {
    id: 'co',
    nameEn: 'Carbon Monoxide',
    nameKo: '일산화탄소',
    class: 'gasotransmitter',
    sign: 'modulatory',
    sources: ['heme oxygenase-2 뉴런'],
    receptors: ['sGC / cGMP', 'K⁺ 채널 조절'],
    summary: 'LTP 조절로 제안됨. NO보다 근거 약함',
    note: '전달체로서의 지위 논쟁 중',
  },
  {
    id: 'h2s',
    nameEn: 'Hydrogen Sulfide',
    nameKo: '황화수소',
    nameAlt: 'H₂S',
    class: 'gasotransmitter',
    sign: 'modulatory',
    sources: ['CBS, CSE, 3-MST 효소 (성상세포·뉴런)'],
    receptors: ['단백질 S-황화', 'NMDA 증강'],
    summary: '신규 가스전달체. 표적 단백질의 cysteine 잔기에 SH 결합',
    note: '진짜 전달체인지 논쟁',
  },

  // ── Purinergic ─────────────────────────────────────────────────
  {
    id: 'atp',
    nameEn: 'ATP',
    nameKo: '아데노신삼인산',
    class: 'purinergic',
    sign: 'excitatory',
    sources: ['다수 시냅스 (고전 전달물질과 공동 방출)'],
    receptors: ['P2X (이온채널)', 'P2Y (GPCR)'],
    summary: '빠른 공동 전달, 미세아교세포 신호',
  },
  {
    id: 'adenosine',
    nameEn: 'Adenosine',
    nameKo: '아데노신',
    class: 'purinergic',
    sign: 'inhibitory',
    sources: ['세포외 ATP 분해 산물'],
    receptors: ['A1, A2A, A2B, A3'],
    summary: '수면 압력·피로 신호. 카페인이 A1·A2A 차단해 각성',
  },

  // ── Endocannabinoids ──────────────────────────────────────────
  {
    id: 'anandamide',
    nameEn: 'Anandamide',
    nameKo: '아난다마이드',
    nameAlt: 'AEA',
    class: 'endocannabinoid',
    sign: 'modulatory',
    sources: ['NAPE-PLD 효소 (후시냅스 on-demand)'],
    receptors: ['CB1 (전시냅스 중심)', 'CB2'],
    summary: '역행 전달체. 톤 기반 기분·통증 조절',
  },
  {
    id: '2_ag',
    nameEn: '2-AG',
    nameKo: '2-아라키도노일글리세롤',
    class: 'endocannabinoid',
    sign: 'modulatory',
    sources: ['DAGLα 효소 (후시냅스)'],
    receptors: ['CB1 > CB2'],
    summary: '주 역행 엔도카나비노이드. DSE/DSI 매개',
  },

  // ── Trace amines ──────────────────────────────────────────────
  {
    id: 'pea',
    nameEn: 'β-Phenethylamine',
    nameKo: '페닐에틸아민',
    class: 'trace_amine',
    sign: 'modulatory',
    sources: ['미량. 효소 AADC로 합성'],
    receptors: ['TAAR1'],
    summary: '내인성 TAAR1 작용제. DA/5-HT 수송 조절',
  },
  {
    id: 'tyramine',
    nameEn: 'Tyramine',
    nameKo: '타이라민',
    class: 'trace_amine',
    sign: 'modulatory',
    sources: ['미량'],
    receptors: ['TAAR1'],
    summary: '가장 강력한 내인성 TAAR1 작용제',
  },

  // ── Other ──────────────────────────────────────────────────────
  {
    id: 'melatonin',
    nameEn: 'Melatonin',
    nameKo: '멜라토닌',
    class: 'other',
    sign: 'modulatory',
    sources: ['pineal'],
    receptors: ['MT1, MT2'],
    summary: '생체리듬 동기화. 어둠에 반응해 송과체에서 분비',
  },
];

// ── Helpers ──────────────────────────────────────────────────────

export function getTransmitterById(id: string): Neurotransmitter | undefined {
  return NEUROTRANSMITTERS.find((nt) => nt.id === id);
}

/** Group the catalog by class for UI rendering. */
export function groupTransmittersByClass(): Record<NeurotransmitterClass, Neurotransmitter[]> {
  const out = {} as Record<NeurotransmitterClass, Neurotransmitter[]>;
  for (const nt of NEUROTRANSMITTERS) {
    (out[nt.class] ??= []).push(nt);
  }
  return out;
}

/** Ordered list of classes for deterministic UI rendering. */
export const TRANSMITTER_CLASS_ORDER: NeurotransmitterClass[] = [
  'amino_acid',
  'monoamine',
  'acetylcholine',
  'neuropeptide',
  'gasotransmitter',
  'purinergic',
  'endocannabinoid',
  'trace_amine',
  'other',
];
