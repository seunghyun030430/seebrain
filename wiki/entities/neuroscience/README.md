---
type: folder-readme
---

# entities/neuroscience/ — 신경과학 entity

분자·세포·회로 레벨의 건강 뇌 생물학 entity. SeeBrain 지식 베이스에서 가장 큰 비중을 차지한다.

## 포함 범위

- **신경전달물질·신경조절물질 (40여 종)** — dopamine, serotonin, GABA, glutamate, acetylcholine, monoamine, neuropeptide, purine, 가스전달체 등 (허브: `syntheses/neurotransmitter-canon-40`)
- **수용체 패밀리** — GPCR 및 ionotropic receptor. dopamine-receptor, gaba-a-receptor, muscarinic·nicotinic, serotonin-receptor 등 (허브: `syntheses/receptor-family-canon`)
- **뉴런 타입** — pyramidal, medium spiny, Purkinje, parvalbumin·somatostatin·VIP 간신경세포, peptide neuron (orexin, CRH, POMC 등) (허브: `syntheses/neuron-type-canon`)
- **분자 분포 지도 / PET 데이터셋** — Hansen 2022 수용체 atlas, SV2A 시냅스 밀도 (Tuncel 2024), neuromaps 허브, Jülich autoradiography, OpenNeuroPET 표준

## 언제 여기에 쓰나

- 분자·세포·시스템 생리를 다루는 entity
- 건강인 기준의 뇌 화학·세포 분포 지도
- 수용체 binding·시냅스 밀도·투사 경로 등 기능적 구조

## 언제 여기가 아닌가

- 뇌 영역 경계·template·parcellation → `entities/anatomy/`
- 질환 상태의 약리·병리 → `entities/pathology/`
- 측정 물리·포맷·알고리즘 → `concepts/`
- 여러 분자·뉴런을 가로지르는 비교 분석 → `syntheses/`
