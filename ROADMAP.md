# SeeBrain — Roadmap

현재 마일스톤·다음 작업 우선순위. 단기 미완 작업은 [wiki/hot.md](wiki/hot.md), 시간순 변경 이력은 [wiki/log.md](wiki/log.md), 통합 시스템 상태는 [wiki/overview.md](wiki/overview.md) 참고.

## 완료 (2026-Q1~Q2)

- ✅ 실제 해부학 메쉬 — fsaverage6 + Brainstorm ICBM152_2023b ASEG 통합 ([D001](wiki/decisions/001-mesh-source.md))
- ✅ MNI direct 좌표계 + `camera.up=[0,0,1]` ([D002](wiki/decisions/002-coordinate-convention.md))
- ✅ Vertex 색 패킹 — DK rgb + sulc depth alpha ([D003](wiki/decisions/003-vertex-color-packing.md))
- ✅ Meshopt 압축 — 15.78MB → 7.49MB (2.1×, 시각 회귀 0)
- ✅ Cortex DK 픽킹 — 클릭 → DK 영역 선택 + 한국어 라벨
- ✅ DK ↔ InfoPanel 통합 — 34 parcel 중 30개 authored region 매핑
- ✅ 모바일 반응형 레이아웃
- ✅ Tier B PET receptor density 오버레이 (Hansen 2022)

## 단기 (next)

1. **Position quantize 추가 압축** — 7.49MB → ~3MB. `<primitive object={scene}/>` 재구조화 필요 ([D004](wiki/decisions/004-compression-plan.md))
2. **검색 → cortex 하이라이트 역방향** — ControlPanel에서 region 선택 시 cortex도 페인팅. `DK_TO_REAL` 역테이블 활용
3. **Cortex LOD** — 모바일에서 fsaverage5 swap
4. **Connection 데이터 DK 기반 재구축** — 현 BrainRegion connection을 DK parcel 단위로 정규화

## 중기

- **86 region 확장** — 현 65 → 소뇌 세부 영역 추가
- **백질 섬유 시각화** — DTI 트랙토그래피 기반 fiber tract 렌더
- **EEG/fMRI 데이터 연동** — 실시간 뇌 활동 오버레이 (실험)
- **Tier C 신경전달 시스템 시각화** — projection path 애니메이션 확장

## 장기 / 가설

- **Micro 스케일** — WebGPU compute shader 기반 개별 뉴런·시냅스 시뮬
- **다중 atlas 지원** — DK 외 Schaefer/HCP-MMP/Glasser 등 전환
- **공유 가능한 뷰 상태** — URL 또는 JSON snapshot으로 특정 region·overlay·시점 공유

---

각 항목의 상세 설계·트레이드오프는 결정 후 `wiki/decisions/`에 ADR 추가.
