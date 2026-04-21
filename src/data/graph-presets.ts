/**
 * 관계도 프리셋 — 약물·질환·기능 축 단위로 관련 전달물질 노드를 묶어
 * 한 번에 하이라이트. 선택되지 않은 노드는 관계도에서 dim 처리.
 *
 * 원칙:
 *   1. 교과서/임상 수준에서 "그 주제의 핵심 축"에 해당하는 소수만 포함.
 *      확장 욕심보다 응집 우선 — 노드 수 10개 넘지 않게.
 *   2. 프리셋은 편집적 주장 (예: 조현병의 "DA 과잉설")을 담지만, 주석에
 *      이론임을 명시.
 *   3. `nodes` 엔트리는 `neurotransmitters.ts`의 id와 정확히 일치해야 함.
 */

import type { RelationType } from './transmitter-relations';

export interface GraphPreset {
  id: string;
  nameKo: string;
  nameEn: string;
  emoji: string;
  description: string;
  /** 하이라이트 대상 neurotransmitter/precursor id 집합. */
  nodes: string[];
  /** (옵션) 이 프리셋에서 강조할 관계 타입 — UI에서 자동 필터링엔 쓰지
   *  않고 힌트성 메타로만 사용. */
  focusTypes?: RelationType[];
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'parkinson',
    nameKo: '파킨슨병',
    nameEn: "Parkinson's Disease",
    emoji: '🧓',
    description:
      '흑질 DA 뉴런 소실 → 운동 개시 장애. L-DOPA가 BBB 통과 후 DA로 전환되어 보충. 선택적 AADC 저해제(carbidopa) 병용으로 말초 부작용 최소화.',
    nodes: ['tyrosine', 'l_dopa', 'dopamine', 'norepinephrine'],
    focusTypes: ['synthesis'],
  },
  {
    id: 'depression-ssri',
    nameKo: '우울·SSRI',
    nameEn: 'Depression / SSRI',
    emoji: '💊',
    description:
      '모노아민 가설 — 5-HT/NE 시냅스 가용성 저하. SSRI는 SERT 차단으로 시냅스 5-HT 농도 유지. 세 축(5-HT·NE·DA) 모두 항우울제 타깃.',
    nodes: ['tryptophan', '5_htp', 'serotonin', 'norepinephrine', 'dopamine', 'melatonin'],
    focusTypes: ['synthesis'],
  },
  {
    id: 'alzheimer',
    nameKo: '알츠하이머·콜린',
    nameEn: "Alzheimer's / Cholinergic",
    emoji: '🧠',
    description:
      'Meynert 기저핵 콜린성 뉴런 소실이 초기 증상의 한 축. ChEI(도네페질 등)로 시냅스 ACh 분해를 막아 증상 완화. 글루타메이트 흥분독성도 치매 진행에 기여.',
    nodes: ['choline', 'acetylcholine', 'glutamate'],
  },
  {
    id: 'anxiety-benzo',
    nameKo: '불안·벤조디아제핀',
    nameEn: 'Anxiety / Benzodiazepine',
    emoji: '😰',
    description:
      'GABA-A 수용체 알로스테릭 증강이 벤조의 약리 작용. CRH는 HPA 축 개시 → 중앙 불안 매개. Glu와 균형이 깨지면 경련·공황.',
    nodes: ['GABA', 'glutamate', 'crh', 'npy'],
    focusTypes: ['oppose', 'receptor'],
  },
  {
    id: 'addiction',
    nameKo: '중독·보상',
    nameEn: 'Addiction / Reward',
    emoji: '🎰',
    description:
      'VTA → NAc DA가 핵심 보상 회로. 오피오이드(엔돌핀·엔케팔린)와 eCB(anandamide·2-AG)가 DA 방출을 증강. κ-오피오이드 dynorphin은 반작용(혐오) 담당.',
    nodes: [
      'dopamine',
      'endorphin',
      'enkephalin',
      'dynorphin',
      'anandamide',
      '2_ag',
    ],
    focusTypes: ['oppose', 'coRelease'],
  },
  {
    id: 'sleep-wake',
    nameKo: '수면-각성 리듬',
    nameEn: 'Sleep-Wake Cycle',
    emoji: '🌙',
    description:
      'Orexin·히스타민·5-HT·NE가 각성을 유지하고 아데노신이 수면 압력을 쌓음. 멜라토닌이 어둠에 반응해 리듬을 설정. 카페인은 A1·A2A 차단으로 각성.',
    nodes: ['orexin', 'histamine', 'serotonin', 'norepinephrine', 'adenosine', 'melatonin'],
    focusTypes: ['oppose', 'synthesis'],
  },
  {
    id: 'schizophrenia',
    nameKo: '조현병',
    nameEn: 'Schizophrenia',
    emoji: '🌀',
    description:
      '도파민 과잉설(mesolimbic DA ↑)과 글루타메이트(NMDA) 저하설이 공존. 1세대 항정신병약은 D2 차단, 2세대는 5-HT2A도 차단. GABA 간신경세포 기능 저하도 연관.',
    nodes: ['dopamine', 'glutamate', 'GABA', 'serotonin'],
  },
  {
    id: 'adhd',
    nameKo: 'ADHD',
    nameEn: 'ADHD',
    emoji: '⚡',
    description:
      'PFC NE 신호·선조체 DA 신호의 약한 조절이 한 축. 메틸페니데이트·암페타민은 DAT/NET 억제·역수송으로 시냅스 카테콜아민 증가. 아토목세틴은 NET 선택적 억제.',
    nodes: ['dopamine', 'norepinephrine', 'tyrosine', 'l_dopa'],
    focusTypes: ['synthesis'],
  },
  {
    id: 'pain-opioid',
    nameKo: '통증·오피오이드',
    nameEn: 'Pain / Opioid',
    emoji: '💉',
    description:
      '통증 신호는 substance P + 글루타메이트. 내인성 오피오이드(엔돌핀·엔케팔린)가 척수·뇌간에서 통증 전도를 억제. 외인성 오피오이드는 MOR를 직접 활성화.',
    nodes: ['substance_p', 'glutamate', 'endorphin', 'enkephalin', 'dynorphin'],
  },
  {
    id: 'stress-hpa',
    nameKo: '스트레스·HPA 축',
    nameEn: 'Stress / HPA Axis',
    emoji: '🔥',
    description:
      'CRH가 HPA 축 개시 (→ ACTH → cortisol). LC의 NE는 각성·경계 반응, 편도 중심핵의 CRH는 불안. 만성 스트레스는 이 축의 재설정(reset)으로 취약성 누적.',
    nodes: ['crh', 'norepinephrine', 'dopamine', 'serotonin', 'GABA'],
  },
];

export function getPresetById(id: string | null): GraphPreset | undefined {
  return id ? GRAPH_PRESETS.find((p) => p.id === id) : undefined;
}
