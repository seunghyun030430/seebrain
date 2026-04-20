---
type: folder-readme
---

# entities/anatomy/ — 해부학 entity

뇌의 **구조·지리·parcellation·template** 관련 원천 entity. 분자·세포 레벨이 아니라 "뇌의 어느 부위를 어떻게 지도화하는가"에 해당하는 재료들.

## 포함 범위

- **피질 표면 template**: fsaverage 계열
- **체적 template**: ICBM152 MNI152
- **parcellation atlas**: Desikan-Killiany, Destrieux, Schaefer, Glasser 등
- **피질하 tessellation**: Brainstorm ASEG 등
- (추후) 소뇌 SUIT, brainstem nuclei, thalamic nuclei atlas

## 언제 여기에 쓰나

- "어떤 template·parcellation·mesh 자산인지"가 주제인 entity
- 한 데이터셋이 **뇌의 어디**(공간) 정의를 담당하는 경우
- 기능/분자 분포는 아니지만 **좌표계·영역 경계·좌표 대응**을 제공하는 자료

## 언제 여기가 아닌가

- Receptor/transmitter/synapse 분포 지도 → `entities/neuroscience/`
- 질환·약리 관련 entity → `entities/pathology/`
- 파일 포맷·알고리즘 설명 → `concepts/`
