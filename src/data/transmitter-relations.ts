/**
 * Curated interaction edges between neurotransmitters.
 *
 * Edge types carry distinct semantics and visual styles — they should NOT
 * be merged into a generic "related" bag:
 *
 *   synthesis  — biosynthesis chain (A is enzymatic precursor of B). Directed.
 *   metabolism — A is the degradation product of B. Directed.
 *   coRelease  — A and B are released from the same axon terminal.
 *   oppose     — A and B have functionally opposing actions at the system
 *                or behavioral level (e.g. GABA↔glutamate, orexin↔adenosine).
 *   receptor   — A and B act on a shared receptor family or act as
 *                co-agonists (e.g. glycine + glutamate at NMDA).
 *
 * All edge IDs reference `neurotransmitters.ts` entry ids.
 *
 * Sources: undergraduate neuroscience canon (Kandel ch.13-14, Purves
 * neurotransmitter chapters, Nestler Molecular Neuropharmacology).
 */

export type RelationType =
  | 'synthesis'
  | 'metabolism'
  | 'coRelease'
  | 'oppose'
  | 'receptor';

export interface TransmitterRelation {
  source: string;
  target: string;
  type: RelationType;
  /** Short Korean note surfaced on hover. */
  note: string;
  /** 합성/대사 관계에만 의미 — 촉매 효소 이름. 툴팁과 팝업에 노출. */
  enzyme?: string;
  /** 반응 기전 한 줄 요약 ("탈탄산", "산화", "아세틸화 + 메틸화" 등). */
  mechanism?: string;
  /** 반응 화학식(교과서 표기). 예: "L-Tyrosine + O₂ + BH₄ → L-DOPA + H₂O + BH₂" */
  equation?: string;
}

export const RELATIONS: TransmitterRelation[] = [
  // ── Biosynthesis chain ──────────────────────────────────────────
  // 카테콜아민 축 (Phe → Tyr → L-DOPA → DA → NE → Epi).
  { source: 'phenylalanine', target: 'tyrosine', type: 'synthesis',
    note: 'Phe → Tyr (주로 간, 뇌는 혈중 Tyr 수송)',
    enzyme: 'phenylalanine hydroxylase (PAH)',
    mechanism: 'para 위치 수산화 (BH₄ 조효소, O₂ 소비)',
    equation: 'L-Phe + O₂ + BH₄ → L-Tyr + BH₂ + H₂O' },
  { source: 'tyrosine', target: 'l_dopa', type: 'synthesis',
    note: 'Tyr → L-DOPA (속도제한 단계)',
    enzyme: 'tyrosine hydroxylase (TH)',
    mechanism: '수산화 — 카테콜아민 합성의 속도제한 효소',
    equation: 'L-Tyr + O₂ + BH₄ → L-DOPA + BH₂ + H₂O' },
  { source: 'l_dopa', target: 'dopamine', type: 'synthesis',
    note: 'L-DOPA → DA',
    enzyme: 'aromatic L-amino acid decarboxylase (AADC/DDC)',
    mechanism: '탈탄산 (PLP 조효소)',
    equation: 'L-DOPA → Dopamine + CO₂' },
  { source: 'dopamine', target: 'norepinephrine', type: 'synthesis',
    note: 'DA → NE (소포 내 변환, Cu²⁺ 효소)',
    enzyme: 'dopamine β-hydroxylase (DBH)',
    mechanism: 'β-탄소 수산화 (Cu²⁺·비타민 C·O₂ 소비)',
    equation: 'Dopamine + O₂ + 2 아스코르브산 → NE + H₂O + 2 세미디하이드로아스코르브산' },
  { source: 'norepinephrine', target: 'epinephrine', type: 'synthesis',
    note: 'NE → Epi (연수 C1/C2, 부신수질)',
    enzyme: 'phenylethanolamine N-methyltransferase (PNMT)',
    mechanism: 'N-메틸화 (SAM 메틸기 공여)',
    equation: 'NE + SAM → Epi + SAH' },

  // 인돌아민 축 (Trp → 5-HTP → 5-HT → 멜라토닌).
  { source: 'tryptophan', target: '5_htp', type: 'synthesis',
    note: 'Trp → 5-HTP (속도제한)',
    enzyme: 'tryptophan hydroxylase (TPH1 말초, TPH2 뇌)',
    mechanism: '5번 탄소 수산화 (BH₄, O₂)',
    equation: 'L-Trp + O₂ + BH₄ → 5-HTP + BH₂ + H₂O' },
  { source: '5_htp', target: 'serotonin', type: 'synthesis',
    note: '5-HTP → 5-HT',
    enzyme: 'aromatic L-amino acid decarboxylase (AADC)',
    mechanism: '탈탄산 (PLP 조효소) — L-DOPA와 같은 효소',
    equation: '5-HTP → Serotonin + CO₂' },
  { source: 'serotonin', target: 'melatonin', type: 'synthesis',
    note: '5-HT → Melatonin (송과체, 야간)',
    enzyme: 'AANAT → HIOMT (두 단계)',
    mechanism: 'N-아세틸화 (AANAT, acetyl-CoA) + O-메틸화 (HIOMT, SAM)',
    equation: '5-HT → N-acetyl-5-HT → Melatonin' },

  // GABA shunt — 글루타메이트에서 GABA로 직접 변환.
  { source: 'glutamate', target: 'GABA', type: 'synthesis',
    note: 'Glu → GABA',
    enzyme: 'glutamic acid decarboxylase (GAD65/GAD67)',
    mechanism: 'α-탄소 탈탄산 (PLP 조효소)',
    equation: 'L-Glu → GABA + CO₂' },

  // 히스타민
  { source: 'histidine', target: 'histamine', type: 'synthesis',
    note: 'His → Histamine',
    enzyme: 'histidine decarboxylase (HDC)',
    mechanism: '탈탄산 (PLP 조효소)',
    equation: 'L-His → Histamine + CO₂' },

  // 글라이신
  { source: 'serine', target: 'glycine', type: 'synthesis',
    note: 'Ser → Gly (가역)',
    enzyme: 'serine hydroxymethyltransferase (SHMT)',
    mechanism: '하이드록시메틸기 전달 (PLP·THF 조효소)',
    equation: 'L-Ser + THF ⇌ Glycine + 5,10-메틸렌-THF + H₂O' },

  // 아세틸콜린
  { source: 'choline', target: 'acetylcholine', type: 'synthesis',
    note: 'Choline → ACh',
    enzyme: 'choline acetyltransferase (ChAT)',
    mechanism: '콜린 수산기에 아세틸기 전이',
    equation: 'Choline + Acetyl-CoA → ACh + CoA' },

  // 가스전달체
  { source: 'arginine', target: 'no', type: 'synthesis',
    note: 'L-Arg → NO (+ 시트룰린)',
    enzyme: 'nitric oxide synthase (nNOS·eNOS·iNOS)',
    mechanism: '5전자 산화 (NADPH·O₂·BH₄·FAD/FMN)',
    equation: 'L-Arg + 2 O₂ + 1.5 NADPH → NO + L-시트룰린 + 2 H₂O + 1.5 NADP⁺' },
  { source: 'cysteine', target: 'h2s', type: 'synthesis',
    note: 'Cys → H₂S (여러 경로 공존)',
    enzyme: 'CBS / CSE / 3-MST',
    mechanism: '세포·조직별 경로 — 시스타티오닌 경유, α,β-탈수소, 또는 3-mercaptopyruvate 경유 (PLP 조효소)',
    equation: 'L-Cys → H₂S + 피루브산 + NH₃ (CSE α,β-elimination 경로)' },

  // 엔도카나비노이드 (지질 전구체 → eCB)
  { source: 'arachidonic_acid', target: 'anandamide', type: 'synthesis',
    note: 'AA → NAPE → Anandamide',
    enzyme: 'NAT(+PLA2)로 NAPE 합성 → NAPE-PLD 가수분해',
    mechanism: 'AA는 PE의 N-acyl로 먼저 들어가 N-arachidonoyl-PE(NAPE)가 된 뒤 NAPE-PLD가 가수분해해 anandamide를 방출. 직접 반응 아님 (on-demand)' },
  { source: 'arachidonic_acid', target: '2_ag', type: 'synthesis',
    note: 'AA → DAG → 2-AG',
    enzyme: 'DAGLα / DAGLβ',
    mechanism: 'AA가 sn-2에 에스테르 결합된 DAG에서 DAGL이 sn-1 가수분해 → 2-arachidonoyl-glycerol (2-AG)' },

  // 트레이스 아민 (Tyr/Phe에서 탈탄산)
  { source: 'tyrosine', target: 'tyramine', type: 'synthesis',
    note: 'Tyr → 타이라민 (측분지)',
    enzyme: 'aromatic L-amino acid decarboxylase (AADC)',
    mechanism: '탈탄산 — DA 축과 같은 AADC가 TH 없이 직접 작용',
    equation: 'L-Tyr → Tyramine + CO₂' },
  { source: 'phenylalanine', target: 'pea', type: 'synthesis',
    note: 'Phe → PEA (측분지)',
    enzyme: 'aromatic L-amino acid decarboxylase (AADC)',
    mechanism: '탈탄산',
    equation: 'L-Phe → β-Phenethylamine + CO₂' },

  // ── Metabolism ──────────────────────────────────────────────────
  { source: 'atp', target: 'adenosine', type: 'metabolism',
    note: 'ATP → ADP → AMP → Adenosine',
    enzyme: 'ecto-NTPDase (CD39) + ecto-5′-nucleotidase (CD73)',
    mechanism: '세포외 순차 탈인산화',
    equation: 'ATP → ADP → AMP → Adenosine + 3 Pi' },

  // ── Co-release (같은 terminal에서 공동 방출) ─────────────────────
  { source: 'atp', target: 'dopamine', type: 'coRelease',
    note: 'ATP는 거의 모든 고전 전달물질과 공동 방출' },
  { source: 'atp', target: 'norepinephrine', type: 'coRelease',
    note: 'NE terminal에서 ATP 공동 방출 (교감신경계 고전 사례)' },
  { source: 'atp', target: 'GABA', type: 'coRelease',
    note: 'ATP + GABA 공동 방출 (중추·말초)' },
  { source: 'atp', target: 'acetylcholine', type: 'coRelease',
    note: 'ACh terminal에서 ATP 공동 방출' },
  { source: 'atp', target: 'glutamate', type: 'coRelease',
    note: 'Glu + ATP 공동 방출' },
  { source: 'galanin', target: 'norepinephrine', type: 'coRelease',
    note: 'LC 뉴런에서 NE + galanin 공동 방출' },
  { source: 'galanin', target: 'serotonin', type: 'coRelease',
    note: 'Raphe 뉴런에서 5-HT + galanin 공동 방출' },
  { source: 'dynorphin', target: 'GABA', type: 'coRelease',
    note: '선조체 D1 MSN에서 GABA + dynorphin 공동 방출' },
  { source: 'enkephalin', target: 'GABA', type: 'coRelease',
    note: '선조체 D2 MSN에서 GABA + enkephalin 공동 방출' },
  { source: 'substance_p', target: 'glutamate', type: 'coRelease',
    note: '감각 신경섬유에서 Glu + Substance P 공동 방출 (통증)' },
  { source: 'somatostatin', target: 'GABA', type: 'coRelease',
    note: '피질 SST+ 간신경세포에서 GABA + SST 공동 방출' },
  { source: 'npy', target: 'GABA', type: 'coRelease',
    note: '피질/해마 NPY+ 간신경세포에서 공동 방출' },
  { source: 'vip', target: 'GABA', type: 'coRelease',
    note: '피질 VIP+ 간신경세포에서 GABA + VIP 공동 방출' },
  { source: 'cck', target: 'GABA', type: 'coRelease',
    note: '피질 CCK+ basket cell에서 GABA + CCK 공동 방출' },

  // ── Functional opposition ───────────────────────────────────────
  { source: 'GABA', target: 'glutamate', type: 'oppose',
    note: '흥분/억제 기본 축 — 균형이 깨지면 경련·혼수' },
  { source: 'dynorphin', target: 'dopamine', type: 'oppose',
    note: 'KOR 활성 dynorphin은 DA 보상 회로를 억제 (혐오)' },
  { source: 'orexin', target: 'adenosine', type: 'oppose',
    note: '각성 vs 수면 압력 — 모든 각성계가 아데노신을 밀어내는 구도' },
  { source: 'histamine', target: 'adenosine', type: 'oppose',
    note: 'TMN histamine 각성 vs 아데노신 수면 압력' },
  { source: 'anandamide', target: 'glutamate', type: 'oppose',
    note: 'eCB 역행 전달로 Glu 시냅스 억제 (DSE)' },
  { source: '2_ag', target: 'GABA', type: 'oppose',
    note: 'eCB 역행 전달로 GABA 시냅스 억제 (DSI)' },

  // ── Receptor-family / co-agonism ────────────────────────────────
  { source: 'glycine', target: 'glutamate', type: 'receptor',
    note: 'Glycine은 NMDA 수용체의 co-agonist' },
  { source: 'enkephalin', target: 'endorphin', type: 'receptor',
    note: '오피오이드 family — μ/δ 수용체 공유' },
  { source: 'enkephalin', target: 'dynorphin', type: 'receptor',
    note: '오피오이드 family — prodynorphin/proenkephalin 기원 공유' },
  { source: 'endorphin', target: 'dynorphin', type: 'receptor',
    note: '오피오이드 family — μ·κ 수용체 경쟁' },
  { source: 'anandamide', target: '2_ag', type: 'receptor',
    note: 'CB1 수용체 공유 — 2-AG이 주 역행 eCB' },
  { source: 'pea', target: 'tyramine', type: 'receptor',
    note: 'TAAR1 공유 — 내인성 trace amine family' },
  { source: 'norepinephrine', target: 'epinephrine', type: 'receptor',
    note: 'α/β 아드레날린 수용체 공유 (합성 관계이기도 함)' },
];

export const RELATION_LABEL: Record<RelationType, string> = {
  synthesis: '생합성',
  metabolism: '대사',
  coRelease: '공동 방출',
  oppose: '길항',
  receptor: '수용체 공유',
};

export const RELATION_COLOR: Record<RelationType, string> = {
  synthesis: '#ffd43b',    // 노랑 — 진행 방향(합성)
  metabolism: '#a9e34b',   // 연두 — 분해 흐름
  coRelease: '#868e96',    // 회색 — 배경적 동반
  oppose: '#ff6b6b',       // 빨강 — 대립
  receptor: '#748ffc',     // 보라 — 공유 표적
};

/** 방향성 있는 관계 — 화살표 머리 표시. */
export function isDirected(type: RelationType): boolean {
  return type === 'synthesis' || type === 'metabolism';
}
