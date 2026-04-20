---
type: entity
aka: [dopamine, 도파민, dopaminergic signaling, DA]
updated: 2026-04-20
last_confirmed: 2026-04-20
confidence: 0.92
sources_count: 2
sources:
  - "[[neurotransmitter-canon-40]]"
  - "[[neurotransmitter-atlas-research]]"
relations:
  uses:
    - "[[dopamine-receptor]]"
  depends_on:
    - "[[dopaminergic-neuron]]"
tags: [neurotransmitter, monoamine, modulatory]
---

# 도파민 (Dopamine)

보상 예측 오류, 동기, 행동 선택, 운동 개시를 연결하는 대표 monoamine. SeeBrain에서 VTA, substantia nigra, striatum, prefrontal cortex를 엮는 핵심 분자다.

## 화학적 특성과 구조

- **분자 계열**: catecholamine monoamine
- **구조 핵심**: catechol ring(인접한 두 hydroxyl) + ethylamine 꼬리를 가진다. 친수성이 높고 BBB는 전구체 L-DOPA가 더 잘 통과한다.
- **생합성**: tyrosine -> L-DOPA -> dopamine 순서다.
- **저장과 방출**: VMAT를 통해 소포에 적재되어 방출된다.
- **제거**: DAT 재흡수와 MAO/COMT 대사가 핵심이다.

## 핵심 사실

- **주 source**: VTA, substantia nigra pars compacta, hypothalamic arcuate nucleus
- **주 경로**: mesolimbic, mesocortical, nigrostriatal, tuberoinfundibular
- **대표 수용체**: D1-like (D1, D5), D2-like (D2, D3, D4)
- **임상 연결**: Parkinson disease, addiction, psychosis, reward learning, ADHD ([[adhd-pharmacology]])

## 주요 회로와 수용체

- **D1-like**: 대체로 excitatory cAMP 증가 쪽
- **D2-like**: 대체로 inhibitory cAMP 감소 쪽
- striatum에서는 direct/indirect pathway 설명과 자주 함께 쓰인다

## 학술 주의점

- 도파민은 "쾌락 분자"로만 줄이면 부정확하다. 현재는 **prediction error + incentive salience + action selection** 프레임이 더 정확하다
- PET atlas에서는 D1, D2, DAT 같은 **서로 다른 도파민 표지자**가 분리되어 다뤄진다

## 관련 수용체

- [[dopamine-receptor]]

## 관련 뉴런

- [[dopaminergic-neuron]]
- [[medium-spiny-neuron]]

## 우리 프로젝트에서의 쓰임

- VTA-NAc-PFC 보상 회로 설명의 중심 엔티티
- substantia nigra-striatum 운동 회로 설명에도 필수
- 관련 비교축: [[norepinephrine]], [[serotonin]], [[neurotensin]], [[dynorphin]]

## 참고

- [Hansen et al. 2022 — PET receptor atlas](https://www.nature.com/articles/s41593-022-01186-3)
- [Neurotransmitter Canon 40](../syntheses/neurotransmitter-canon-40.md)
