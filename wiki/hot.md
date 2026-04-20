---
type: hot
updated: 2026-04-20
---

# Hot — Rolling Session Cache

> 세션 시작 시 LLM 에이전트가 조용히 읽고 단기 컨텍스트 복원에 사용. 500단어 내 유지. 시간이 지나면 오래된 항목은 제거하거나 `log.md`로 이동.

## 현재 초점

[[overview|해부학 파이프라인]] 완성 + wiki 운영 안정화 단계. 직전 세션(2026-04-20)에서 **루트 문서 체계 전면 개편**:
- `AGENTS.md` 전면 재작성 (옛 procedural toy 시절 내용 → 현 fsaverage6+DK picking+Meshopt 상태 반영, 138줄). 옛 축 변환 룰(`pos.setXYZ(x, z, -y)`) 제거 — D002 위반이었음
- `ROADMAP.md` 신규 (완료/단기/중기/장기 4단)
- `agents-md-handbook.md` 신규 — AGENTS.md 작성·유지 원칙 일반화 (다른 프로젝트 복사 가능)
- `README.md` 마이크로 패치 (handbook + ROADMAP 링크)
- `llm-wiki-v2.md` 신규 — wiki 시스템 v2 방향성(lifecycle·typed graph·자동화) 참고 문서

## 최근 결정

- **데이터 소스**: fsaverage6 (피질) + Brainstorm ICBM152_2023b ASEG (피질하). [[001-mesh-source|D001]]
- **좌표계**: MNI direct + `camera.up=[0,0,1]`. 모든 mesh·region 좌표가 같은 frame. [[002-coordinate-convention|D002]]
- **Vertex 색 패킹**: `COLOR_0.rgb=DK 색`, `.a=sulc depth`. 셰이더가 blend + shade. [[003-vertex-color-packing|D003]]
- **Meshopt 압축 적용 ✅**: 15.78MB → 7.49MB (2.1×). 시각 회귀 0. [[004-compression-plan|D004]]
- **Cortex DK 픽킹 ✅**: 피질 클릭 → DK 영역 선택 + 하이라이트 + 한국어 라벨. `_region` attribute는 GLTFLoader가 소문자로 변환해서 읽음
- **DK ↔ InfoPanel 통합 ✅**: DK 클릭이 real region으로 매핑되면 full InfoPanel, 없으면 synthesized region. DkHoverLabel은 hover 전용으로 축소
- **DK_TO_REAL 확장 ✅**: 18 → 34 entries. 34 DK 파셀 중 30개가 authored region으로 매핑 (frontal pole·cuneus·lingual·LOC 등 추가). temporalpole만 synthesized 유지

## 미완 작업 (우선순위 순)

1. Position quantize까지 적용해 추가 압축 (7.49MB → ~3MB). `<primitive object={scene}/>` 재구조화 필요. 상세 분석은 [[004-compression-plan|D004]] "Quantize가 왜 보류됐나"
2. 역방향 — ControlPanel 검색으로 region 선택 시 cortex도 하이라이트 (`DK_TO_REAL` 확장으로 역방향 테이블 재료는 충분)
3. Cortex LOD (모바일용 fsaverage5 swap)
4. Connection 렌더 데이터를 DK 영역 기반으로 재구축
5. wiki/ 안에 옛 "65 region procedural" 흔적 stale 검사 (`/wiki-lint`로) — AGENTS.md만 갱신했고 wiki는 미점검

## 현재 파일 구조 (자주 건드리는 것)

- [[BrainCortex|`src/components/canvas/BrainCortex.tsx`]] — 피질 GLB 로드 + 커스텀 셰이더
- [[Subcortical|`src/components/canvas/Subcortical.tsx`]] — 피질하 17개 mesh primitive 개별 렌더
- [[asset-pipeline|`scripts/gifti-to-glb.mjs`]] — Node 빌드 파이프 (fsaverage + DK + subcortical → brain.glb)
- [[asset-pipeline|`scripts/extract-subcortical.py`]] — Python 단계 (Brainstorm mat → json)
- `public/meshes/brain.glb` — 7.49MB, Meshopt 압축 적용됨 (원본 15.78MB)

## 주의사항 (재발 방지)

- **Node 버전**: 프로젝트 기본이 Node 16인데 Vite/gltf-transform은 Node ≥20 필요. nvm으로 22 사용하거나 `/Users/seunghyun/.nvm/versions/node/v22.14.0/bin/node` 직접 지정
- **GIfTI "GZipBase64Binary"**: 이름은 gzip이지만 실제로는 zlib. `inflateSync` 사용. [[gifti-format|상세]]
- **FreeSurfer annot 헤더**: vertex 블록 직후 int32는 `1` (플래그)이고 그 다음 `-2`가 버전. [[freesurfer-annot-format|상세]]
- **MesoView는 별도 좌표계**: 피질 6층 시각화는 locally centered — 여기서는 MNI convention 안 씀

## 다음 세션 시작 시 추천 질문

- "Position quantize 적용할까?" (브리핑 후보 1순위)
- "wiki-lint 돌려서 stale 정리할까?"
- "검색 → cortex 역방향 하이라이트 만들까?"
- "새 source 있어 — inbox에 넣었어"
