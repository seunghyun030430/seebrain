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
  | 'precursor'       // 아미노산·중간대사물 (Tyr·Trp·L-DOPA 등) — 합성 그래프 맥락용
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
  /** PubChem Compound ID — used by MoleculeModal to fetch 3D SDF. 대형
   *  펩타이드(VIP·β-endorphin 등)는 PubChem에 3D 좌표가 없어 비워둔다. */
  pubchemCid?: number;
  /** RCSB PDB entry — fallback for peptides that PubChem can't render.
   *  MoleculeModal은 pubchemCid가 있으면 그걸 먼저, 없을 때 pdbId를 시도. */
  pdbId?: string;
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
  precursor:      '#495057',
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
  precursor:      '전구체/중간대사물',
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
    pubchemCid: 33032,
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
    pubchemCid: 119,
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
    pubchemCid: 750,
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
    pubchemCid: 681,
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
    pubchemCid: 439260,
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
    pubchemCid: 5816,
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
    pubchemCid: 5202,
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
    pubchemCid: 774,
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
    pubchemCid: 187,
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
    pubchemCid: 36511,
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
    pdbId: '1PLX',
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
    pdbId: '6TUB',
    note: '6TUB는 β-엔돌핀 amyloid 섬유 cryo-EM — PDB에 단량체 NMR/X-ray 구조가 없어 대체',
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
    pdbId: '2N2F',
    note: '2N2F는 다이놀핀 A(1-13) — KOR 수용체 결합 NMR',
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
    pdbId: '1GO9',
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
    pubchemCid: 439302,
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
    pubchemCid: 644077,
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
    pdbId: '1R02',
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
    pdbId: '1RON',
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
    pdbId: '1D6G',
    note: '1D6G는 CCK-8 — CCK-A 수용체 N-말단 단편 복합 NMR',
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
    pubchemCid: 16129706,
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
    pdbId: '2RRI',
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
    pdbId: '7WQ3',
    note: '갈라닌 단독 구조는 PDB 없음 — 7WQ3은 GALR1 수용체 결합 복합체',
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
    pdbId: '1VMR',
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
    pubchemCid: 145068,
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
    pubchemCid: 281,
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
    pubchemCid: 402,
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
    pubchemCid: 5957,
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
    pubchemCid: 60961,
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
    pubchemCid: 5281969,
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
    pubchemCid: 5282280,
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
    pubchemCid: 1001,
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
    pubchemCid: 5610,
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
    pubchemCid: 896,
  },

  // ── Precursors & biosynthesis intermediates ───────────────────
  // 전달물질 자체는 아니지만 합성 사슬을 시각화하려면 그래프에 노드로
  // 존재해야 한다. class='precursor'·sign='modulatory'(플레이스홀더).
  {
    id: 'phenylalanine',
    nameEn: 'L-Phenylalanine',
    nameKo: '페닐알라닌',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이 필수아미노산'],
    receptors: [],
    summary: '도파민·NE·Epi 축의 시작 — phenylalanine hydroxylase(PAH)로 티로신 생성',
    pubchemCid: 6140,
  },
  {
    id: 'tyrosine',
    nameEn: 'L-Tyrosine',
    nameKo: '티로신',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['페닐알라닌 유래 또는 식이'],
    receptors: [],
    summary: '카테콜아민 전구체. TH로 L-DOPA 생성이 속도제한 단계',
    pubchemCid: 6057,
  },
  {
    id: 'l_dopa',
    nameEn: 'L-DOPA',
    nameKo: '엘도파',
    nameAlt: 'Levodopa',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['티로신 유래'],
    receptors: [],
    summary: '도파민 직접 전구체. 파킨슨 치료제로도 사용 (BBB 통과 → DA로 탈탄산)',
    pubchemCid: 6047,
  },
  {
    id: 'tryptophan',
    nameEn: 'L-Tryptophan',
    nameKo: '트립토판',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이 필수아미노산'],
    receptors: [],
    summary: '세로토닌·멜라토닌 축의 시작. TPH2(뇌)로 5-HTP 생성이 속도제한',
    pubchemCid: 6305,
  },
  {
    id: '5_htp',
    nameEn: '5-HTP',
    nameKo: '5-하이드록시트립토판',
    nameAlt: 'Oxitriptan',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['트립토판 유래'],
    receptors: [],
    summary: '세로토닌 직접 전구체. AADC로 즉시 5-HT로 탈탄산',
    pubchemCid: 144,
  },
  {
    id: 'histidine',
    nameEn: 'L-Histidine',
    nameKo: '히스티딘',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이 필수아미노산'],
    receptors: [],
    summary: '히스타민 전구체. HDC(히스티딘 탈탄산효소)로 히스타민 생성',
    pubchemCid: 6274,
  },
  {
    id: 'arginine',
    nameEn: 'L-Arginine',
    nameKo: '아르기닌',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이'],
    receptors: [],
    summary: 'NO 전구체. NOS(nitric oxide synthase)로 NO + 시트룰린 생성',
    pubchemCid: 6322,
  },
  {
    id: 'cysteine',
    nameEn: 'L-Cysteine',
    nameKo: '시스테인',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이 또는 메티오닌 유래'],
    receptors: [],
    summary: 'H₂S 전구체. CBS·CSE·3-MST 효소로 황화수소 생성',
    pubchemCid: 5862,
  },
  {
    id: 'serine',
    nameEn: 'L-Serine',
    nameKo: '세린',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['3-phosphoglycerate 유래, 비필수'],
    receptors: [],
    summary: '글라이신 전구체. SHMT(serine hydroxymethyltransferase)로 변환',
    pubchemCid: 5951,
  },
  {
    id: 'choline',
    nameEn: 'Choline',
    nameKo: '콜린',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['식이 + 내인성 합성'],
    receptors: [],
    summary: '아세틸콜린 전구체. ChAT로 acetyl-CoA와 결합하여 ACh 생성',
    pubchemCid: 305,
  },
  {
    id: 'arachidonic_acid',
    nameEn: 'Arachidonic Acid',
    nameKo: '아라키돈산',
    nameAlt: 'AA',
    class: 'precursor',
    sign: 'modulatory',
    sources: ['막인지질 (PIP2/DAG/PE)'],
    receptors: [],
    summary: '엔도카나비노이드(anandamide·2-AG)와 프로스타글란딘의 공통 지질 전구체',
    pubchemCid: 444899,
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
  'precursor',
];
