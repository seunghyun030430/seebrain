# SeeBrain Wiki — Log

시간순 이벤트. Append-only. 파싱을 위해 `## [YYYY-MM-DD] <type> | <제목>` 형식 유지.

## [2026-05-11] amend | D002 좌표 컨벤션 정정 — fsaverage6 = MNI305

기존 [[002-coordinate-convention|D002]] 가 "전체가 MNI152 RAS" 로 단언했지만 실제로는 cortex GLB 가 fsaverage6 (FreeSurfer MNI305 / Talairach) 다.  procedural blob 시절엔 ~1-2mm 차이가 안 보이다가 HCP1065 tractography 의 길게 뻗는 streamline 끝점이 cortex 경계를 넘으면서 시각화됨.

**조치**:
1. [[002-coordinate-convention|D002]] status: accepted → amended.  보정 섹션 추가 — 자산별 실제 frame 매트릭스, 외부 자산 ingest 체크리스트.
2. [scripts/trk-to-tracts.mjs](../scripts/trk-to-tracts.mjs) 가 이미 Eickhoff inverse (MNI152 → MNI305) 적용 중 (전 커밋).  이번 amendment 는 그 결정의 documentation.
3. 향후 BIDS/fMRIPrep 처럼 MNI152 native 자산을 들일 땐 동일 affine 적용 — fsaverage frame 이 reference 임을 원칙으로 굳힘.

## [2026-05-11] implement | 번들 hover preview (라벨만 잠깐 노출)

12 번들이 모두 켜진 비강조 모드에서 라벨이 모두 사라진 게 너무 단호해서, 사용자가 패널에서 마우스를 올리는 동안만 해당 번들의 라벨이 뜨도록 가벼운 인터랙션을 추가.

**변경**:
- store: `hoveredBundleId`, `setHoveredBundle` 신규 (런타임 only)
- ControlPanel row: `onMouseEnter/onMouseLeave` → `setHoveredBundle`
- TractBundles: 라벨 정책에 hover 조건 추가 — focus 가 없어도 hover 중인 번들 라벨은 표시.  opacity 도 hover 시 0.32 → 0.55 로 살짝 부각 (다른 번들은 그대로 — focus 처럼 dim 시키지 않음).
- emphasized 플래그도 hot 또는 hover 시 활성

## [2026-05-11] implement | 번들 라벨 + 양방향 bundle↔region 강조

**발단**: [[hcp1065-tractography]] 12 번들 시각화의 후속 — (1) 번들 자체에도 region 처럼 한글/영문 라벨, (2) 패널에서 번들 클릭 → 관련 region 글로우 (지금까지는 region→bundle 단방향).

**변경**:

1. **번들 centroid + 라벨** ([`src/components/canvas/TractBundles.tsx`](../src/components/canvas/TractBundles.tsx))
   - parser 가 streamline 평균 위치를 `centroid: THREE.Vector3` 로 저장 (bbox center 보다 fiber 분포에 가까운 위치)
   - 기존 region 라벨용 [`FacingLabel`](../src/components/canvas/FacingLabel.tsx) 재사용 — 카메라 facing fade + 영문/한글/약어 동일 포맷
   - 라벨 표시 정책: `showLabels` 마스터 토글 + 번들 visibility 둘 다 켜진 경우에만, 강조 모드에선 부각된 번들만 → 화면 혼잡 방지
   - 부각된 번들은 `emphasized` 로 두꺼운 테두리 + 글로우

2. **`highlightedBundleId` 양방향 강조** ([`src/stores/brain-store.ts`](../src/stores/brain-store.ts), [`src/data/tract-bundles.ts`](../src/data/tract-bundles.ts))
   - 신규 store state + `setHighlightedBundle` action (persist 안 함, 런타임 only)
   - 우선순위: `highlightedBundleId` > region 선택 → 둘 다 있으면 번들 포커스가 이김
   - `regionsForBundle(bundleId)` 헬퍼 — `bundlesForRegion` 의 역방향 lookup
   - [`BrainRegionMesh`](../src/components/canvas/BrainRegionMesh.tsx) 가 `highlightedBundleId` 구독 → 해당 번들의 `associatedRegionIds` 에 포함된 region 마커는 transmitter 강조와 비슷한 톤으로 펄스 (cortical blob 도 평소엔 숨지만 여기선 켜짐)
   - 번들 패널 row 의 클릭 영역 분리: 라벨/스왓치 영역 클릭 → 포커스 토글, 우측 점 클릭 → 가시성 토글 (`stopPropagation`). 포커스 시 row 배경에 swatch 색 22 alpha 틴트 + swatch 글로우 박스섀도.

**검증** (Claude Preview MCP):
- Broca 선택 시 AF/FAT/EMC 3개 라벨만 표시, 다른 번들 dim, region 마커는 region 선택 자체로 구동
- UF row 클릭 시: UF 라벨만 표시, 다른 11 번들 opacity 0.04, amygdala/hippocampus/entorhinal/parahippocampal/it 마커가 글로우 (UF associatedRegionIds 와 정확히 일치)
- 같은 row 다시 클릭 → 포커스 해제 (null)
- 우측 점 클릭은 가시성만 토글, 포커스에 영향 없음

**디버깅 메모**: 클릭이 안 먹는 줄 알았는데 fiber 검사로 store state 가 정상 갱신됨을 확인. 실제로는 동작했고 inline style 의 inline 비교가 같은 객체 재사용으로 보였던 것 — hot reload 후 발생.

## [2026-05-11] refactor | Tractography fat lines 업그레이드 + 번들 12개로 확장

**목적**: 어제 도입된 [[hcp1065-tractography]] PoC 의 후속 — (1) 1px GL line 으로 그려져 retina 디스플레이에서 사라지는 문제 해결, (2) 번들 카탈로그 7→12, (3) 누락 의존성 영구 설치.

**변경**:

1. **`THREE.LineSegments` → `LineSegments2`** ([`src/components/canvas/TractBundles.tsx`](../src/components/canvas/TractBundles.tsx))
   - three/examples 의 `LineSegments2` + `LineSegmentsGeometry` + `LineMaterial` 사용. screen-space px 두께 (`linewidth: 1.5`).
   - `mat.resolution` uniform 을 `useThree(s => s.size)` 로 추적해 캔버스 리사이즈 시 갱신.
   - selection / visibility 변경 시 객체 재생성 대신 `material.opacity` / `object.visible` in-place 갱신 (geometry 재할당은 5MB+ 자산에서 비용 큼). lint 에서 `react-hooks/immutability` 경고 → 의도적 mutation 이라 disable comment 로 표시.

2. **번들 7 → 12** ([`scripts/trk-to-tracts.mjs`](../scripts/trk-to-tracts.mjs), [`src/data/tract-bundles.ts`](../src/data/tract-bundles.ts))
   - 추가: AC (전교련, unilateral), MdLF (중종다발), FAT (전두사상다발), EMC (극단외피), VOF (수직후두다발)
   - tracts.bin: 3.70 → 6.31 MB. brain.glb 의 8MB 가드라인은 별개 자산이라 무관, 다만 모바일 로딩 시간 모니터 필요.
   - region 매핑 추가 — 예: FAT 는 `sma_L`/`broca_L`/`premotor_L`, EMC 는 ventral language pathway (broca↔wernicke↔sts↔it), VOF 는 occipital dorsal-ventral (v1~v4 + fusiform).

3. **`@vercel/analytics` 영구 설치** (pnpm-lock.yaml)
   - 어제 `npm install --no-save` 로 임시 복구했던 PoC 차단 이슈를 정식 해결. `pnpm install` (cached pnpm@10.12.4 사용 — corepack 네트워크 이슈 회피).
   - 관련 entity: [[hcp1065-tractography]] 가 의존하는 dev workflow 에는 영향 없음, 단지 main.tsx 에서 import 가 미해결되던 문제 해소.

**시각 검증** (Claude Preview MCP, dev server):
- 12 번들 모두 가시. 새 번들 식별:
  - FAT: SMA→IFG 거의 수직으로 떨어지는 자홍색 시트 (Broca 선택 시 같이 부각)
  - VOF: 후두엽에서 dorsal↔ventral 짧은 vertical fibers (cyan)
  - EMC: ventral language path. AF 와 비슷한 궤적이지만 더 ventral
  - AC: 좌우 측두엽 잇는 작은 X자 commissure
  - MdLF: 측두-두정 ventral
- LineSegments2 효과 확실 — 1px → 1.5px 시각적 두께. 같은 번들 수에서 가독성 ↑
- Broca 선택 시 AF + FAT + EMC 3개가 부각, 나머지 9개 dim → 새 매핑 정확.

**비용 메모**: 번들 추가는 converter 의 `BUNDLES` 배열 + tract-bundles.ts 한 줄씩이면 끝. 다만 streamline 다운샘플 1.5k cap 그대로 유지 — 12 × 1.5k ≈ 18k 라인 (각 32 포인트 → 31 segment 펼치면 ≈ 558k 정점). LineSegments2 는 quad 인스턴스라 정점 수 ×4. 모바일 GPU 부담 모니터 필요.

## [2026-05-10] implement | HCP1065 백질 섬유다발(tractography) 시각화 도입

**발단**: 사용자 요청 — 심장 fiber tracking 사진을 보여주며 "축삭다발 실제 섬유다발을 그래픽에 담고 싶은데 사용 가능한 소스 찾아줘". 옵션 4종 (HCP1065 / XTRACT / TractoInferno / Fiber Data Hub) 중 [[hcp1065-tractography|HCP1065 (Yeh 2022)]] 선택 — MNI152 정렬, streamline 포맷, 번들 분리 배포, CC BY-SA 4.0 모두 SeeBrain 톤과 정합.

**수행** (3 phase):

1. **PoC** (CST + AF 2개 번들):
   - [`scripts/trk-to-tracts.mjs`](../scripts/trk-to-tracts.mjs) — TRK 파서 + 다운샘플 + 32-point 리샘플 + 커스텀 binary `tracts.bin` writer
   - [`src/components/canvas/TractBundles.tsx`](../src/components/canvas/TractBundles.tsx) — 번들별 `THREE.LineSegments`, tangent 방향 절대값을 RGB 컬러로 (X=red, Y=green, Z=blue 트랙토그래피 표준)
   - 마스터 토글 추가 (`showTracts`, ControlPanel "신경섬유다발 (HCP1065)")

2. **확장** (5개 번들 추가): IFOF, ILF, UF, SLF (1+2+3 머지), CC (commissural). converter 의 `BUNDLES` 배열에 `merge`/`unilateral` 옵션 추가. tracts.bin 1.03MB → 3.70MB (가드라인 8MB 안에 충분).

3. **번들 ↔ 영역 매핑**: [`src/data/tract-bundles.ts`](../src/data/tract-bundles.ts) 신규 — 각 번들의 `associatedRegionIds`. region 선택 시 관련 번들은 opacity 0.85, 무관 번들은 0.04로 dim. 예: Broca 선택 → AF만 부각, 다른 6개는 거의 사라짐. (CC는 의도적으로 빈 매핑 — 거의 모든 영역과 연결되므로 selection-driven 강조에서 제외.)

**좌표 정합 메모**: TRK 의 streamline 포인트는 voxel-corner mm space (`voxel_size × voxel_index`). RAS/MNI 로 가려면 `vox_to_ras / voxel_size` affine 적용. Converter 가 처리. 그 후 SeeBrain 의 mm/10 scene unit 으로 스케일.

**파이프 단점**:
- 번들마다 streamline 수가 천차만별 (CST 8k vs AF 38k vs SLF 51k). stride-based stratified sampling 으로 균일하게 1.4k 정도로 컷 — visual quality vs file size tradeoff.
- LineSegments + additive blending 으로 "투명 글로우" 룩, 개별 streamline 굵기 조절 불가. 향후 fat lines (Line2 / 인스턴스 튜브) 로 업그레이드 여지.

**버그 1건 디버깅**: 첫 시도에서 `RangeError: start offset of Uint32Array should be a multiple of 4`. 원인: 번들 이름("CST"=3 bytes, "AF"=2 bytes)이 4-byte aligned 가 아니라 뒤따르는 Uint32 view 가 깨짐. converter 가 name 을 4-byte 패딩하도록 수정, parser 는 trailing zero 제거.

**환경 잡사항**:
- pnpm corepack network 막혀서 `./node_modules/.bin/tsc` / `eslint` 직접 호출
- `@vercel/analytics` 미설치 (df954a2 머지 후 누락) — `npm install --no-save` 로 임시 복구. 별도 작업으로 영구 설치 필요
- `.claude/launch.json` 에 `autoPort: true` + `--port ${PORT} --strictPort` 추가 (포트 충돌 자동 fallback)

**검증** (Claude Preview MCP):
- 모든 7개 번들 가시 — CST 가 internal capsule (시상-피각 사이) 통과, AF 가 측두↔전두 호, CC 가 hemispheres 가로지름. 해부학적 정확.
- per-bundle 토글: CST 끄면 lineCount 7→6 즉시 반영
- region 선택: Broca → opacity [AF=0.85, 나머지=0.04]. 시각적으로 다른 번들이 거의 사라짐.

**결과**: 7 번들, 12 brain region 카테고리와 매핑, MNI 정합, 3.7MB 자산, 모든 토글 동작.

## [2026-04-21] implement | ConnectionLines를 flux 스트림 디자인으로 리뉴얼

**발단**: 사용자 요청 — "뇌해부도에서 신경연결을 선속 flux 디자인으로 바꿔줘". 기존 `ConnectionLines`는 얇은 `LineBasicMaterial` 곡선 + 작은 구형 입자 스트림 조합이라 연결의 방향감은 있었지만, 실제 neural flux나 tract-like 에너지 흐름보다는 디버그 오버레이에 가까운 인상.

**수행**:
1. [`src/components/canvas/ConnectionLines.tsx`](../src/components/canvas/ConnectionLines.tsx) 전면 교체
2. 연결선 본체를 `TubeGeometry + ShaderMaterial` 기반의 **이중 발광 튜브**로 변경
   - 외곽 aura: 낮은 opacity + 강한 fresnel rim
   - 내부 core: 더 빠른 band scale + 높은 brightness
3. fragment shader에서 `uv.x`를 따라 반복 pulse 두 겹 + carrier wave를 흘려 보내, 정적인 선 대신 **축 방향 flux 밴드**가 이동하도록 구성
4. 기존 구형 particle은 tangent 정렬된 instanced streak로 교체. structural은 cyan, functional은 amber 계열로 분리하고 activation이 있을수록 반경·밝기·속도를 살짝 증폭
5. `depthTest=false` + additive blending 유지로 xray cortex에서도 연결이 묻히지 않게 함
6. 검증:
   - `pnpm exec tsc -b --noEmit` ✅
   - `pnpm exec eslint src/components/canvas/ConnectionLines.tsx` ✅
   - Playwright로 macro 선택 상태(전전두피질)에서 flux 가시성 확인 ✅
   - 같은 세션에서 marker 더블클릭으로 meso 진입 회귀 확인 ✅

**결과**: 시상/편도체/해마/전대상피질 연결이 기존 "선 + 점"보다 더 살아 있는 tract/energy-stream처럼 읽힌다. meso 모드에서는 `BrainModel`이 언마운트되므로 기능적 충돌 없음도 함께 확인.

## [2026-04-21] ingest | VIP 엔티티 3종 대폭 확장

**발단**: 사용자 요청 — "VIP에 대해 조사해서 위키에 자세히 정리". 기존 [[vip]]·[[vip-receptor]]·[[vip-interneuron]] 3 페이지가 모두 ~30–40줄의 얇은 stub 수준. peptide의 두 핵심 축(피질 disinhibition + SCN circadian)과 VPAC1/VPAC2 이중성, 2025 최신 subtype × subtype 회로 연구가 반영되지 않음.

**수행**:

1. 최신 문헌 3회 서치: VPAC1/VPAC2 receptor pharmacology (2024–25), VIP-SST-PV disinhibition microcircuit (2024–25), SCN VIP-VPAC2 circadian (2024). 2025년 J Neurosci·bioRxiv·Sci Rep + 2026 J Physiol 신규 문서 확보
2. [[vip]]: 28 aa peptide 구조·preproVIP(PHM-27 공동생성)·secretin/glucagon superfamily·LDCV·양쪽 핵심 회로(cortical disinhibition + SCN) + 말초(혈관·장·폐·췌장·면역) + 임상(VIPoma·수면·자폐·알츠하이머·당뇨) + Hansen PET atlas 부재·Ceballos 2026 atlas 포함 설명
3. [[vip-receptor]]: VPAC1 vs VPAC2 비교표(유전자·선택적 agonist·CNS/말초 분포·기능·임상), two-step binding·Gs→cAMP/PKA→CREB→Per gene, BAY 55-9837/Ro 25-1553/PACAP(6-38), PACAP ligand overlap 경고
4. [[vip-interneuron]]: CGE/5-HT3aR 계보, L2/3 농축, 3-노드 disinhibition motif ASCII, 2025 subtype×subtype 연구 4편 요약, CR/CCK/ChAT 공존, reward/punishment saliency gate, V1 약자극 증폭, critical period 발달
5. 세 페이지 모두 v2 frontmatter 적용 (last_confirmed·수치 confidence·sources_count·typed relations)

**결과**: 3 페이지 각각 ~30줄 → ~150줄 규모. peptide·receptor·cell type을 한 set으로 교차 조회 가능. Ceballos 2026 neuropeptide atlas가 wiki에 도입되면 VPAC1/VPAC2 density overlay 후보 문서 확보.

**의도**: meso 뷰의 L2/3 VIP→SST→Pyramidal disinhibition 교수 시나리오 + macro 뷰의 SCN "생체시계 hub" narrative 양쪽에 당장 참조 가능한 1차 근거 문서. 추후 neuropeptide panel 추가 시 VIP가 canonical case study.

## [2026-04-20] synthesis | ADHD pharmacology 페이지 작성

**발단**: 사용자 질문 — "도파민 수용체 5개 중 왜 D2만 (PET overlay에) 있나?" 답변 과정에서 ADHD 약리가 D1·D2·NET·α2A 중심으로 설계됐고 D3·D4·D5가 임상 타깃이 아닌 것과 PET 리간드 부재가 같은 뿌리라는 연결을 발견 → 재사용 가치 있는 synthesis로 승격.

**작성**: [[adhd-pharmacology]] — 주요 약물 8종(MPH, AMP/Vyvanse, atomoxetine, guanfacine, clonidine, viloxazine, bupropion, modafinil)의 transporter/수용체 타깃 표, PFC vs striatum 비대칭(왜 NET 차단이 PFC DA도 올리는가), Arnsten inverted-U, D3·D4·D5가 약 타깃이 아닌 이유.

**링크 보강**: [[index]] syntheses 섹션, [[dopamine]]·[[norepinephrine]]의 "임상 연결" 줄에서 역참조.

**의도**: SeeBrain의 PET overlay UX에서 "왜 D2만 있는가"를 사용자에게 설명할 근거 문서 확보. 향후 "ADHD 약은 어디에 작용하는가" narrative 시나리오(VTA/LC/striatum/PFC 3축 하이라이트) 제작 시 기반. entities/pathology/ 폴더의 첫 synthesis 지시자로도 기능.

## [2026-04-20] refactor | entities/ 하위를 anatomy·neuroscience·pathology로 3분류

**발단**: 사용자 요청 — "해부학/병리학/신경과학 으로 폴더 나눠서 md 정리해". entity 수가 100개를 넘으면서 `entities/` 한 폴더에 receptor·transmitter·neuron·atlas·template·PET 데이터셋이 뒤섞여 탐색성이 떨어짐.

**수행**:
1. `entities/` 아래에 `anatomy/`·`neuroscience/`·`pathology/` 서브폴더 생성, 각자 `README.md` (type: folder-readme) 작성
2. 4개 해부학적 entity → `anatomy/` ([[desikan-killiany-atlas]], [[fsaverage6]], [[fsaverage-family]], [[icbm152-brainstorm]])
3. 98개 분자·세포·시스템 entity + 5개 PET 데이터셋 → `neuroscience/`
4. `pathology/`는 현재 placeholder — 질환·약리 entity가 축적되면 이동
5. [[index]] Entities 섹션을 3분류 헤더로 재편, 각 폴더 README로 직접 링크
6. Wikilink `[[basename]]`는 폴더 건너 resolve되므로 모든 내부 링크 무손상

**결과**:
- `entities/anatomy/` 4 pages + README
- `entities/neuroscience/` 98 pages + README
- `entities/pathology/` README only
- 외부 markdown path 참조 없음(`entities/foo.md` 절대 경로 grep 결과 0) → 링크 깨짐 없음

## [2026-04-20] ingest | PET 데이터셋 5종 entity 페이지화

**발단**: 사용자 요청 — "pet-landscape-2024-2026 문서를 소화해서 각 데이터셋에 대한 원천 지식을 문서로 정리하자". [[pet-landscape-2024-2026]] synthesis가 다루는 dataset·hub·표준을 first-class entity로 승격.

**작성한 entity 페이지**:
1. [[hansen-2022-pet-atlas]] — 현 SeeBrain PET overlay 1차 데이터. 19 receptor × N≈1200, 18 tracer 세부 + 한계 4종
2. [[sv2a-atlas-tuncel-2024]] — Tuncel 2024 synaptic density. HRRT 1.22mm voxel + pmol/mL 절대 정량 + cerebellum 포함. Hansen 3대 한계 정면 돌파
3. [[neuromaps-toolbox]] — netneurolab 통합 허브. 25+ 맵, 좌표계 변환 API, Hansen 대체 경로
4. [[julich-brain-atlas]] — autoradiography 별 트랙. PET과 단위 불일치 경고
5. [[openneuropet]] — BIDS-PET 표준, raw PET 데이터 상류

**index·synthesis 갱신**:
- [[index]]에 PET / receptor density 섹션 추가 (5 entity)
- [[pet-landscape-2024-2026]]에 새 entity들로 링크 보강 예정

**의도**: synthesis의 "응축된 발견"을 각 원천에 대한 독립 재사용 가능한 entity로 분해 → 다음에 누군가 "SV2A atlas가 뭐야"라고 물으면 synthesis 전체를 읽지 않고도 답 가능. CLAUDE-WIKI v2의 "Episodic → Semantic 승격" 규칙 ([[CLAUDE-WIKI#승격-규칙]]) 실행.

## [2026-04-17] refactor | Procedural 껍질 → fsaverage6 + Brainstorm ASEG 진짜 메쉬로 교체

**발단**: 사용자 요청 — "토이프로젝트 느낌 지우고 전문 툴처럼 제대로 만들어. 일단 3D모델 더 상세한 데이터 가져와서 진짜 뇌처럼".

**수행**:
1. FreeSurfer fsaverage6 GIfTI 패키지 다운로드 (OSF 미러, 8.4MB). 참고 [[001-mesh-source|D001]], [[external-data-sources|외부 소스]]
2. [[gifti-format|GIfTI 파서]] 작성. `Encoding="GZipBase64Binary"`가 실제로는 zlib-wrapped deflate임을 발견하고 `inflateSync` 사용
3. CBIG 리포지터리에서 [[desikan-killiany-atlas|Desikan-Killiany `.annot`]] 파일 받아 파싱. [[freesurfer-annot-format|CTAB 버전 2 레이아웃 기록]]
4. Brainstorm ICBM152_2023b zip (82MB) 내려받아 `tess_aseg.mat`의 피질하 테셀레이션 추출. Python scipy.io 사용. [[coordinate-systems|SCS→MNI 변환]] 구현
5. 단일 [[asset-pipeline|`brain.glb`]] 15.78MB로 통합 — pial + white + 17 subcortical primitives, 각 primitive에 `extras.regionId` 주입
6. `BrainScene`/`BrainRegionMesh` 리팩토링. 새 `BrainCortex`·`Subcortical` 컴포넌트 도입. Procedural 껍질 제거
7. 좌표계 통일: 전체 MNI direct (X=우, Y=전방, Z=상방), `camera.up=[0,0,1]` [[002-coordinate-convention|D002]]
8. DK 색상을 vertex COLOR_0.rgb에 페인팅, 셰이더에서 sulc depth로 곱해 gyri-밝음/sulci-어둠 효과 [[003-vertex-color-packing|D003]]
9. 피질/피질하 영역에 해당하는 Procedural region 마커 suppress (15개 ID)

**결과**:
- 시각적으로 실제 neuroimaging 뷰어 (FreeView, PySurfer, Niivue) 급 해부학적 외관 확보
- 피질 표면에 DK 영역 경계 선명, 투명 모드에서 시상·해마·편도체·미상핵·조가비핵·소뇌·뇌간 등 실제 모양 노출
- GLB 15.78MB — 압축 적용 전. [[004-compression-plan|D004]]에 Meshopt 계획

**관련 커밋**: (repo가 git으로 트래킹되면 여기 SHA)

## [2026-04-17] ingest | llm-wiki.md 패턴 도입, wiki/ 구조 생성

위 작업 직후 사용자가 [llm-wiki 패턴](../llm-wiki.md)을 적용해 세션에서 쌓은 지식 체계화 요청. 이 wiki 디렉토리, 스키마 ([[CLAUDE-WIKI|CLAUDE-WIKI.md]]), index, log, overview, 그리고 entities/concepts/decisions/pipeline/sources 서브디렉토리 각 페이지 작성.

## [2026-04-17] refactor | 커뮤니티 조사 후 최소 개선 — Obsidian 친화

에이전트에게 "다른 사람들이 llm-wiki를 어떻게 운영하는지" 조사 위임. Andrej Karpathy 원작 ([gist](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)) 확인, 커뮤니티 수렴 패턴 정리. 적용한 변경:

1. **Attribution 수정** — Karpathy 원작 명시
2. **`syntheses/` 추가** — 교차 분석 전용. `decisions/`는 엔지니어링 ADR용으로 분리 유지
3. **`inbox/` 추가** — 미가공 자료 staging
4. **`hot.md` 추가** — 세션 시작 시 조용히 읽는 500단어 롤링 캐시
5. **슬래시 커맨드 3종** — `.claude/commands/` 아래 `/wiki-ingest`, `/wiki-query`, `/wiki-lint` 정의
6. **Obsidian `[[wikilink]]` 변환** — 20개 페이지 전체를 markdown link → `[[name|display]]` 형식으로 자동 변환. `scripts/wikify-links.mjs` 제공
7. **프론트매터 스키마 확장** — `confidence`, `sources`, `filed_from_query` 권장 필드 문서화

보류: Quartz 정적 사이트, 3D 그래프 뷰, qmd 벡터 검색 — 현재 규모(~20 페이지)에선 과함. Obsidian 로컬 Graph View로 충분.

## [2026-04-17] implement | Cortex DK 영역 클릭 픽킹

피질 표면 직접 클릭 → Desikan-Killiany 영역 선택 + 시각적 하이라이트 + 한국어 라벨 구현. `_region` 커스텀 attribute 활용 ([[003-vertex-color-packing|D003]]에서 미리 심어둔 것).

**구현**:
- **Zustand** (`src/stores/brain-store.ts`): `hoveredDkRegion`, `selectedDkRegion`, `dkAtlas` 상태 추가
- **BrainCortex** (`src/components/canvas/BrainCortex.tsx`):
  - `onPointerMove` / `onClick` 핸들러에서 raycaster의 `e.face.a`를 `_region` attribute로 조회 → DK structureIndex (0~35)
  - 셰이더에 `uHoveredRegion` / `uSelectedRegion` uniform 추가, `vRegionIdx` varying으로 per-vertex 라벨 전달, fragment에서 match 시 brightness lift + 약한 white wash
  - `useEffect`로 Zustand → material.userData uniform 동기화 (shader 재컴파일 없이 GPU uniform만 업데이트)
- **DkHoverLabel** (`src/components/ui/DkHoverLabel.tsx`): 우상단 floating 오버레이. `atlas.json` 로드, selected 우선 → hover, DK 이름 / 한국어 / 기능 설명 표시
- **한국어 + 기능 dict** (`src/data/dk-korean.ts`): 35개 DK 영역 한국어·1줄 기능 설명 수동 큐레이션

**함정들** (재발 방지용):
1. GLTFLoader는 glTF custom attribute 이름을 **소문자로 변환** — `_REGION` → `_region`. 셰이더와 JS 양쪽 다 소문자로 맞춰야 함
2. `attribute vec4 color` + `attribute float _region`을 `onBeforeCompile`에서 수동 선언. `vertexColors: false` 설정이라 Three.js가 자동 선언 안 함
3. Uniform 업데이트는 `shader.uniforms.X = mat.userData.X`로 공유 참조 유지, `.value`만 갱신하면 GPU 반영 (shader 재컴파일 불필요)

**결과**:
- 클릭 = 영역 선택, 시각적으로 밝아짐. 같은 영역 재클릭 = deselect
- hover도 약한 하이라이트 (선택보다 덜 강하게)
- 라벨: DK 번호·한국어 이름·영문 slug·1줄 기능 설명
- `_region` attribute가 picking의 단일 근거 — 서브샘플 없이 O(1)

## [2026-04-17] implement | Meshopt 압축 적용 — 15.78MB → 7.49MB

[[004-compression-plan|D004]]에 계획된 Meshopt 압축 실제 적용. 결과: 2.1× 축소, 시각 회귀 0.

**변경**:
- `scripts/gifti-to-glb.mjs` — `EXTMeshoptCompression` 확장 + `MeshoptEncoder/Decoder` NodeIO 등록
- `src/components/canvas/BrainCortex.tsx`, `Subcortical.tsx` — `useGLTF(..., false, true)` 3번째 인자로 Meshopt 디코더 자동 활성화
- `npm i meshoptimizer` (dev + runtime 공용)

**Quantize 보류**: `quantize()` + `dedup()` + `prune` 조합이 COLOR_0 공유·accessor 오제거·node transform 손실 등 여러 시각 회귀를 유발. Position만 제외하고 적용하는 경로나 `<primitive>` 씬 치환 경로가 있으나 복잡도 대비 추가 감소분(~5MB)이 작아 미룸. 상세 분석은 [[004-compression-plan|D004]] "Quantize가 왜 보류됐나" 섹션.

## [2026-04-17] ingest | 유사 프로젝트 / 서비스 조사 위키 반영

사용자 요청으로 SeeBrain과 비슷한 외부 프로젝트·서비스를 조사한 뒤 위키에 filed-back.

**추가 페이지**:
1. [[reference-platforms]] — 외부 atlas 플랫폼, 교육용 3D brain 서비스, 시각화 도구 카탈로그
2. [[similar-projects-landscape]] — SeeBrain 관점의 비교 분석과 제품 포지셔닝 정리

**핵심 결론**:
- 학술적으로 가장 가까운 비교군은 **EBRAINS / siibra, BigBrain, Julich-Brain**
- 제품 UX 관점 비교군은 **BioDigital Human, 3D Brain, BrainFacts**
- SeeBrain의 자연스러운 포지션은 **연구-grade atlas 근거 + 대중 친화적 웹 3D UX** 사이

## [2026-04-20] feature | 역방향 cortex 하이라이트 + Tier C 투사 애니메이션

**두 기능 한 세션에 완성.**

### 1. 역방향 cortex 하이라이트

기존: 피질 클릭 → InfoPanel 뜨고 cortex 하이라이트 ✓. 하지만 검색·InfoPanel 내 연결 region 클릭·시나리오 활성화로 region 선택 시 **cortex 표면 하이라이트 안 됨**.

**구현** (`BrainCortex.tsx`):
- `dkNameToId` Map을 `dkAtlas`에서 파생 (structureIndex 역인덱스)
- 새 useEffect: `selectedRegion` 변경 감지 → `getDkIdForRegion(r, dkNameToId)` → 매핑되면 `setSelectedDkRegion(idx)`
- 무한 loop 방지: `idx !== selectedDkRegion` guard
- 없으면 (synthesized region은 DK 이름으로 역매핑됨, unmapped authored region은 null → highlight 없음)

이제 검색창으로 motor_L 선택 → cortex의 precentral이 셰이더 uniform으로 하이라이트됨.

### 2. Tier C — canonical projection system 애니메이션

"source nucleus → target regions" 해부학적 투사를 Three.js curve tube + instanced particle flow로 시각화. Tier A (transmitter highlight)가 활성화되면 해당 transmitter의 투사만 렌더.

**신규 파일**:
- `src/data/projections.ts` — 교재 기반 curated 데이터. 10개 canonical pathway × 6 transmitter (dopamine/serotonin/norepinephrine/acetylcholine/histamine/오렉신은 MVP 제외):
  - **도파민 3**: Mesolimbic, Mesocortical, Nigrostriatal
  - **세로토닌 2**: Raphe → cortex, Raphe → limbic
  - **노르에피네프린 2**: LC → cortex, LC → limbic/thalamus
  - **아세틸콜린 2**: Meynert → cortex, Septal → hippocampus
  - **히스타민 1**: TMN → cortex/thalamus
- `src/components/canvas/ProjectionPaths.tsx` — 렌더 컴포넌트:
  - 각 (source, target) 쌍을 `CatmullRomCurve3` [source, mid1, mid2, target]로 아치형 곡선. mid-point는 +Z 방향 lift로 뇌를 관통하지 않고 위로 솟음
  - 각 curve에 `TubeGeometry(curve, 40 segs, r, 6)` 얇은 튜브 (opacity 0.22 — "길" 역할)
  - Particles: 단일 `<instancedMesh>` (SphereGeometry + MeshBasicMaterial), 총 paths×28 + 최대 ~280개/transmitter
  - `useFrame`에서 per-particle phase 누적 → `curve.getPointAt(t)`로 위치, sin(t·π) 크기/밝기 modulation로 pulse 효과
  - `toneMapped: false`로 파티클을 emissive처럼 풀 brightness
  - Tier B mutex — `activeReceptor`가 있으면 아예 hidden (receptor heatmap이 primary)

**BrainScene 통합**: `<ProjectionPaths />`가 `<ConnectionLines />` 직후 렌더.

**NeurotransmitterPanel `ActiveSummary` 확장**: 해당 transmitter에 투사가 있으면 "3D에 표시된 투사 경로 N개" 섹션에 nameKo 목록.

**BrainRegionMesh 조정**: `usesTransmitter` 상태에서 cortex blob opacity 0.55 → **0.3**로 약화. 투사 tube + 파티클이 주인공이 되도록.

**검증**:
- 도파민: VTA + 흑질에서 NAc·PFC·caudate·putamen으로 3개 발산 — mesolimbic·mesocortical·nigrostriatal 동시 표시 ✓
- 세로토닌: raphe(중앙 하단) → 다중 피질 target. 7개 arching curve가 동시에 팬 아웃 ✓
- receptor 활성 시 자동 hide ✓ (heatmap 우선)

**데이터 출처 & 학술 caveat** (UI에는 포함 안 됐지만 `projections.ts` 주석에 명시):
- Kandel 6e Ch.40-43, Purves 6e Ch.20-21, Bear 4e Ch.15-16 — textbook 기반 curated
- Strength는 **ordinal 1/2/3**, 정량 아님
- "교과서 arrow diagram"을 3D로 옮긴 것. 실제 axon fiber가 이 curve대로 지나가지 않음 (그건 DTI tractography의 영역).

**함정 (재발 방지)**:
1. `THREE.CatmullRomCurve3` 기본 `'curveType'`은 `'centripetal'`이 가장 안정적. `'catmullrom'`은 vertex가 가깝거나 겹칠 때 overshoot 발생
2. `<instancedMesh>`의 color per-instance 업데이트에는 `setColorAt()` + `.instanceColor.needsUpdate = true` 둘 다 필요. matrix는 `.instanceMatrix.needsUpdate`
3. `TubeGeometry` radius 너무 굵으면 subcortical mesh와 z-fight. 0.05~0.07이 안전
4. Raphe처럼 source 하나에서 **fan-out**되면 projection 하나에 여러 targetIds가 들어가야 깔끔 (이전 버전은 target마다 별개 projection으로 쪼개져 UI 노이즈 높았음)

**Tier C 남은 작업 (별도 세션)**:
- 오렉신(orexin) · CRH · GABA/글루탐산 fast circuit 추가
- 투사 reverse: target 클릭 시 "이 region에 들어오는 투사들" 하이라이트
- Projection 개별 toggle UI (현재는 transmitter 선택이 그 transmitter의 모든 경로를 on)
- `/scenarios`와 결합: "SSRI → 5HTT 차단 → raphe→cortex 활성도 증가" 같은 약물 시뮬레이션

## [2026-04-17] feature | 모바일 반응형 레이아웃

기존 데스크톱 기반 UI는 모바일 viewport(≤760px)에서 사이드바가 화면 70% 이상을 잡아 사용 불가. 모바일/태블릿에서도 깔끔하게 쓸 수 있게 반응형 리팩토링.

**추가**:
- `src/hooks/useIsMobile.ts` — 760px breakpoint 감지 + resize/orientation 추적

**ControlPanel — 데스크톱 좌측 사이드바 → 모바일 bottom drawer**:
- 평소엔 화면에 없음. 좌상단에 `☰` 햄버거 (44×44 safe-area 지키며 fixed)
- 탭하면 하단에서 slide-up. `maxHeight: 78vh`, 스크롤
- 어두운 backdrop overlay (0.4 알파) 추가 — 탭해서 닫힘
- 드래그 핸들 (40×4 회색 바) 상단에 표시
- 애니메이션: `opacity + translateY(12px)` 페이드/라이즈 (transform-only는 content-less 요소에서 0px 이동 버그)

**InfoPanel — 데스크톱 우측 floating → 모바일 상단 시트**:
- 모바일에선 상단(햄버거 옆 64px 오프셋) ~ 62vh 높이
- 피질 아래쪽 여전히 보임 (인터랙션 유지)

**DkHoverLabel**: 모바일이면 `return null` — 터치 디바이스는 hover 상태가 없어서 label이 stuck 되면 오히려 혼란

**Canvas (BrainScene)**:
- `dpr={[1, 2]}` — 레티나 iPhone은 DPR 3까지 올리는데 프래그먼트 셰이더(PBR + 커스텀 shader) 3× 비용이 무거움. 2로 상한
- `touchAction: 'none'` 명시 — OrbitControls가 pan/zoom 제스처를 모두 받게
- `position: absolute, inset: 0` — body overscroll + iOS bounce 방지

**`index.html` viewport 확장**:
- `maximum-scale=1, user-scalable=no` — pinch zoom 끔 (손가락 제스처를 OrbitControls가 독점)
- `viewport-fit=cover` + `env(safe-area-inset-*)` — 노치/홈 인디케이터 피함
- `apple-mobile-web-app-capable` — iOS "홈 화면에 추가" 시 풀스크린
- `theme-color` — Android Chrome 주소바 색상
- body `overscroll-behavior: none`, `touch-action: none` — 앱-like 느낌

**함정 (재발 방지용)**:
1. **backdrop-filter: blur(...)** 가 Chromium headless에서 렌더링 안 되는 버그. 투명 배경처럼 되어 드로어 내용이 안 보임. 실기기(iOS Safari, 일반 Chrome)에선 정상 작동. 로컬 스크린샷 테스트 시 혼란. 일단 제거해서 headless에서도 확인 가능하게. 실제 서비스에선 추가 복원 가능.
2. **`dvh` 단위**: iOS Safari의 주소바 safe한 dynamic vh이지만 구형/일부 엔진에서 0으로 해석 가능. `vh` fallback 유지.
3. Transform-only 애니메이션은 content-less 요소에선 0만큼 이동. `opacity`로 감추는 편이 안전.

## [2026-04-17] feature | Subcortex heatmap — Tier B 완성 + Tier A/B mutex

Tier B 2단계: 피질하 mesh에도 Hansen PET receptor density 적용. 이전 단계는 cortex 전용이었음.

**구현**:
- `Subcortical.tsx`에 `activeReceptor` / `receptorData` 구독 추가
- `subcortexRowByRegionId` Map으로 regionId ↔ Hansen row index 매핑
- `heatmapColorByIndex: Map<pieceIdx, Color>` useMemo로 모든 piece의 viridis color 선계산
- 각 piece의 `<meshPhysicalMaterial>`에 `color={heatmapColor ?? piece.color}` 조건부 전달
- TS `viridisColor(t)` 함수 추가 (shader viridis와 같은 3-stop mix 공식)
- Per-receptor 독립 normalize (raw PET 단위가 tracer마다 다름 — 각자 min/max 로 scale)

**Tier A / B mutex**:
- Tier B `activeReceptor`가 active이면 Tier A `usesTransmitter` 계산 시 `false` 강제
- Tier A의 dim 로직 `anyTransmitterHighlighted`도 B 활성 시 `false`
- 근거: receptor heatmap은 실측 정량 데이터, transmitter highlight는 textbook 큐레이션 — 둘 다 보이면 evidence 클래스 혼재라 오해 유발

**검증**:
- **D1 receptor**: Caudate + Putamen이 노랑(노란 불꽃). Cerebellum, Thalamus 은 보라. ✓ 해부학적 정답 (선조체는 D1 최대 밀도 지역)
- **MOR (μ-opioid)**: Thalamus + Amygdala 영역에 중간~높은 density. 선조체에도 있음. ✓ 논문 분포와 일치

**파일**:
- `src/components/canvas/Subcortical.tsx` — 주 작업지

**남은 Tier B 개선 후보 (별도 세션)**:
- Receptor legend에 percentile 표기 추가 (z-score 대신 "상위 N%" 같은 직관적 표현)
- 현재 Viridis colormap은 shader(fragment)와 JS(subcortical) 두 군데 복제. 공용 함수로 통합 (또는 shader 쪽은 그대로 유지하고 TS만 헬퍼)
- Subcortex hover 시 density 수치를 tooltip으로 표시

## [2026-04-17] feature | PET 수용체 밀도 heatmap (Tier B)

[[neurotransmitter-atlas-research|리서치 synthesis]]의 Tier B 구현. Hansen 2022 PET receptor density를 피질 Viridis heatmap으로 overlay.

**데이터 파이프라인**:
- `tmp/hansen/PET_receptors.csv` (68 DK cortex × 18 receptor, header 없음)
- `tmp/hansen/PET_receptors_subcortex.csv` (15 subcortex × 18)
- `scripts/build-pet-receptors.mjs` — CSV → JSON 변환. Hansen row ↔ DK structureIndex 매핑 테이블 + receptor 메타데이터 + citations + caveats
- 출력: `public/data/pet_receptors.json` (34.6 KB)

**Receptor 18개 (출처: Hansen main.py column order)**:
5HT1a, 5HT1b, 5HT2a, 5HT4, 5HT6, 5HTT(수송체), A4B2(니코틴), CB1, D1, D2, DAT(수송체), GABAa, H3, M1, mGluR5, MOR, NET(수송체), VAChT(수송체).

**Store**:
- `activeReceptor: string | null` + `setActiveReceptor`
- `receptorData: ReceptorData | null` + `setReceptorData`
- ReceptorPanel이 lazy fetch (첫 로드 시 `/data/pet_receptors.json`)

**Shader (BrainCortex)**:
- 새 uniform: `uHeatmapLH[34]`, `uHeatmapRH[34]`, `uHeatmapMin`, `uHeatmapMax`, `uHeatmapActive`
- vertex에 `vIsRight` 추가: `step(0.0001, position.x)`로 반구 판정 (MNI +X = right)
- fragment에서 `structureIndex → cortex34_idx` 매핑 (idx 0, 4 skip → -1 반환)
- `uHeatmapActive > 0.5`일 때 Viridis colormap 적용해 `diffuseColor.rgb`를 완전히 교체 (atlas 색 mix 0.88)
- Viridis approximation: 3-stop mix (보라 → 청록 → 노랑)

**UI (`src/components/ui/ReceptorPanel.tsx`, 신규)**:
- transmitter별 receptor 그룹화 (세로토닌 6, 도파민 3, 아세틸콜린 3, 글루타메이트 1, GABA 1, 히스타민 1, 노르에피네프린 1, 엔돌핀 1, 아난다마이드 1)
- chip 클릭 → `activeReceptor` 토글
- active receptor legend: Viridis gradient bar + min/max z-score + Hansen DOI 링크 + "relative density, absolute 아님" 주의
- ControlPanel 내 "PET 수용체 밀도" 섹션으로 NeurotransmitterPanel 아래에 삽입

**데이터 검증**:
- DK alphabetical order 가정 (LH 34 + RH 34). 우리 atlas.json과 Hansen scale033 매핑이 동일 alphabetical이라 structureIndex↔row 매핑은 direct. `structureIndex 0(unknown), 4(corpuscallosum)`만 skip

**확인된 동작**:
- D1: 피질 대부분 낮음, 일부 영역 높음 (D1 receptor는 striatum이 주)
- 5HT2a: 전두-측두 간 z-score 그라디언트
- MOR: 독특한 분포
- 매 receptor마다 해부학적으로 다른 패턴 시각화 ✓

**남은 작업 (후속)**:
- Subcortical heatmap (Hansen의 15 subcortex rows를 Brainstorm mesh에 매핑). Subcortex CSV는 raw binding 값이라 range가 cortex(z-scored)와 완전히 달라 별도 colormap 필요
- 현재 legend에 percentile 기반 범위 표시 (z-score는 직관적이지 않음)
- Tier A `highlightedTransmitter`와 Tier B `activeReceptor`가 동시 활성화되면 양쪽 하이라이트 동시 나타나 혼란 — 하나만 활성화되도록 mutex 처리 여부 검토

## [2026-04-17] feature | 신경전달물질 브라우저 (Tier A)

[[neurotransmitter-atlas-research|리서치 synthesis]] 기반으로 **Tier A 구현**. 사용자가 신경전달물질 선택 → 해당 전달물질을 쓰는 BrainRegion이 breathing pulse로 강조, 나머지는 dim.

**새 파일**:
- `src/data/neurotransmitters.ts` — 34개 catalog (amino acid 3 + monoamine 5 + ACh + neuropeptide 14 + gasotransmitter 3 + purinergic 2 + endocannabinoid 2 + trace amine 2 + other 1). 각 entry에 한국어명·class·신호 방향·주요 source·수용체 계열·1문장 요약·선택적 주의 메모.
- `src/components/ui/NeurotransmitterPanel.tsx` — ControlPanel 내부 섹션. class별 collapsible 그룹, region 카운트 표시, active transmitter summary 카드 (출처·수용체·signal sign·regions 수).

**수정**:
- `src/stores/brain-store.ts` — `highlightedTransmitter: string | null` + `setHighlightedTransmitter` action
- `src/components/canvas/Subcortical.tsx` — `usesTransmitter` 기반 emissive pulse + opacity 조절 (match = pulse, non-match = dim 0.22)
- `src/components/canvas/BrainRegionMesh.tsx` — 동일 로직을 procedural blob에도. transmitter가 활성일 때 cortical region도 opacity 0.55로 drop-in 가능 (평소엔 null 반환)
- `src/components/ui/ControlPanel.tsx` — "표시 설정" ↔ "신호 전달 시나리오" 사이에 NeurotransmitterPanel 삽입

**디자인 원칙**:
- Cortex mesh 자체는 건드리지 않음. 피질 region 거의 전부가 `['glutamate', 'GABA']`라 cortex 하이라이트는 "모든 parcel 다 밝음" = 정보 zero
- Subcortical + brainstem + 특수 핵(VTA, 봉선 등)에서 의미 있게 뜸
- UI에 "교과서 기반 curated 매핑. 정량적 PET 근거는 후속 작업 (Hansen 2022)" 명시 — evidence class 오해 방지
- 클래스별 color (monoamine=red, amino acid=blue, neuropeptide=purple, …)로 카테고리 즉시 구분

**검증**:
- 도파민 선택 + 피질 숨김 → VTA, 흑질, 선조체, NAc, PFC 연결 region 모두 빨간 pulse. 해부학적으로 정확한 "도파민계 회로 한눈에" 뷰
- 세로토닌, 노르에피네프린, 아세틸콜린도 각각의 canonical projection system 시각화 가능

**다음 단계 (Tier B, 보류)**:
- Hansen 2022 PET receptor CSV (`hansen_gene-receptor/data/PET_receptors.csv`) 통합 → DK parcel별 continuous heatmap. 지금 binary "uses/doesn't use"를 정량적 density로 대체.

## [2026-04-17] cleanup | git 공개 전 저장소 정리

**목표**: 초기 git commit 전 잡파일·민감 파일 정돈.

**삭제**:
- 루트의 `test-*.mjs` 12개 (초기 실험 스크립트 — `scripts/screenshot.mjs` 등으로 대체됨)

**`.gitignore` 재작성**:
- `tmp/` 추가 — 원본 자료 95MB+ (fsaverage6.tar.gz 8.4MB, icbm152.zip 82MB, subcortical.json 8MB, unpacked 디렉토리). 빌드 파이프만 소비, 커밋 금지
- `.claude/settings.local.json`, `.claude/.credentials.json` 추가 — 개인 설정·토큰
- `.claude/commands/` 는 공유 자산이니 포함 유지
- `seebrain-*.png` — 스크린샷 출력 (스크립트용)
- 섹션 헤더 정리 (dependencies, logs, OS/editor, Claude, raw data, scratch)

**`README.md` 전면 재작성**:
- Vite 템플릿 기본 README → SeeBrain 프로젝트 소개
- 빠른 시작 (`npm install && npm run dev`)
- 디렉토리 구조 overview
- 데이터 파이프라인 재생성 절차 (Python + Node)
- wiki로의 링크
- 기술 스택 테이블 + 라이선스 메모

**포함 유지**:
- `public/meshes/brain.glb` (7.49 MB) — 빌드 산출물이지만 재생성이 복잡 (Python numpy·scipy + 90MB 원본 다운로드)해서 artifact로 커밋. GitHub 100MB/file 한도 내.
- `wiki/` 전부 — LLM-maintained 지식 베이스
- `llm-wiki.md` — Karpathy 원본 공개 gist, 참고 목적

**git 트래킹 후보**: 81 파일 / ~8MB (대부분 brain.glb 7.5MB, package-lock 200KB, src 276KB).

## [2026-04-17] cleanup | 65 regions 데이터 정비 — 1차

**목표**: Brainstorm mesh와 65-region DB 간 불일치 / 3D에 없는 region / DK 매핑 빈칸 해결.

**변경**:

1. **R-hemi 누락 추가** (2개)
   - `globus_pallidus_R` — L만 있던 창백핵 오른쪽 추가. 미러 position
   - `nucleus_accumbens_R` — L만 있던 측좌핵 오른쪽 추가

2. **spinal cord 3개 제거**
   - `spinal_cord_cervical`, `spinal_cord_thoracic`, `spinal_cord_lumbar` 삭제
   - 이유: 뇌 볼륨 밖. 3D mesh 없음. procedural blob이 medulla 아래에 어색하게 떠 있었음
   - `Subcortical.tsx:BRAINSTEM_REGION_IDS`에서도 제거
   - 참조 깨진 곳 없음 (`grep spinal_cord` → 0건)
   - 후속 필요 시 "peripheral" 모듈로 별도 구현

3. **SUBCORTICAL_ID_MAP 완성** (`scripts/gifti-to-glb.mjs`)
   - `Pallidum L/R`, `Accumbens L/R` → 각각 실제 region ID로 매핑
   - 이로써 Brainstorm 17 구조 전부 regionId 보유 → 클릭 시 InfoPanel 정상 렌더
   - GLB 재빌드 완료 (7.49MB 유지)

4. **SUBCORTICAL_REAL_MESH_IDS 업데이트**
   - `globus_pallidus_L/R`, `nucleus_accumbens_L/R` 추가 → procedural blob 중복 제거

5. **DK_TO_REAL 확장** (8 → 17 매핑)
   - 추가: supramarginal, precuneus, fusiform (L/R), inferiortemporal, entorhinal, parahippocampal, lateralorbitofrontal, medialorbitofrontal, caudalanteriorcingulate, rostralanteriorcingulate
   - 보수적 매핑만 — 해부학적 직접 대응이 명확한 경우만 추가. 1:N (superiorfrontal → prefrontal+sma 등)은 여전히 synthesized region으로 처리

**결과**:
- 사이드바 카운트: 피질하 21 → **23**, 뇌간 15 → **12**, 총 region 수 정제
- 사용자 지적 증상(파란/노란 구조 무조건 렌더)과 "숨김 모드에서 잔존" 버그 모두 해소
- DK 영역 17/36 (47%)이 authored BrainRegion에 매핑 — 나머지는 synthesized fallback

## [2026-04-17] fix | Accumbens/Pallidum이 lobe 필터 bypass로 항상 렌더

**증상**: DEEP lobe "피질하 구조" OFF + "숨김" 모드 + Region 마커 OFF 상태에서도 파란·주황 작은 구조들이 계속 렌더됨.

**원인**: Brainstorm ASEG mesh의 17 구조 중 **Accumbens L/R (주황)**, **Pallidum L/R (파랑)**이 `brain-regions.ts`에 대응 region 없음. `SUBCORTICAL_ID_MAP`에서 null로 매핑. Subcortical.tsx의 lobe 필터가:
```ts
const isVisible = region ? visibleLobes.has(region.lobe) : true;
```
즉 region이 null(= unmapped piece)이면 **필터 무시하고 무조건 visible**. 사용자가 피질하 전체를 끄도 이 두 구조만 남음.

**수정**: region이 없을 때 `'subcortical'` lobe로 간주해서 필터 적용. Accumbens(측좌핵)과 Pallidum(창백핵)은 해부학적으로도 basal ganglia / deep gray matter라 subcortical lobe가 정확.

```ts
const inferredLobe: Lobe = region?.lobe ?? 'subcortical';
const isVisible = visibleLobes.has(inferredLobe);
```

**후속 TODO**: Accumbens, Pallidum을 `brain-regions.ts`에 정식 region으로 추가 (nameKo, brodmann, functions 등) → 클릭 시 InfoPanel 정상 노출. 현재는 클릭해도 regionId null이라 `selectRegion(null)`.

## [2026-04-17] fix | 백질 경계 z-fighting (pial ↔ white surface 뇌량 부근)

**증상**: "백질 경계" 레이어 켜면 뇌량·medial wall 부근에 자글거림. 사용자 이미지로 확인.

**원인**: FreeSurfer fsaverage의 pial / white surface는 보통 피질 두께(~2–4mm)만큼 떨어져 있지만, 뇌량 · medial wall처럼 **피질 gray matter가 거의 없는 지역**에선 두 surface가 거의 동일 공간에 놓임. 두 mesh의 픽셀이 depth buffer에서 서로 이기려고 다퉈 flicker.

**수정**: `whiteMaterial`에 `polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1` 추가 → white surface를 depth 방향으로 살짝 밀어 pial이 항상 앞에. Z-fight 완전 해결.

**덤**: `transparent: true, opacity: 0.9` → `false / 1.0`으로 바꿈 (subcortical 케이스와 동일 원칙 — "살짝 투명"은 self-occlusion 유발).

## [2026-04-17] fix | BrainCortex가 Subcortical mesh까지 렌더해 이중 overlap 발생

**증상**: 피질하 구조(시상·뇌간·소뇌 등)에 지속적인 z-fighting 자글거림. scale 애니메이션 제거 후에도 여전.

**원인**: `BrainCortex.tsx`의 scene traversal이 pial과 white만 구분하고 나머지는 전부 pial fallback으로 포함:
```ts
if (parentName === 'Cortex_White') white.push(...)
else pial.push(...)          // ← Subcortical 노드 17개 mesh도 여기 걸림
```
결과: 같은 subcortical geometry가 `<BrainCortex>`에서 한 번, `<Subcortical>`에서 한 번 — **두 개의 mesh가 정확히 같은 위치에 겹쳐서 렌더** → depth test가 픽셀마다 flicker → 자글거림.

**수정**: traversal을 positive match로 제한 — `parentName === 'Cortex_Pial'`만 pial에 포함, 나머지(Subcortical 등)는 무시.

**교훈**: GLB scene traversal에서 fallback을 `else push(...)`로 쓰면 새 노드 추가 시 silently 확장되는 버그. 항상 positive match가 안전.

## [2026-04-17] fix | Subcortical hover/select scale 애니메이션 제거

**증상**: 피질하 mesh(시상·해마·뇌간 등)에 마우스 호버 시 해당 mesh가 살짝 확대되는데, 확대된 mesh가 주변 인접 구조의 볼륨과 교차해 **z-fighting speckle** 발생. 사용자가 이미지로 지적.

**원인**: `Subcortical.tsx`의 `useFrame`에서 hover=1.025, select=1.04 scale factor로 애니메이션. Brainstorm의 tessellation은 해부학적으로 매우 근접한 구조들(thalamus↔caudate, brainstem↔cerebellum)이라 살짝만 커져도 볼륨 교차가 발생.

**수정**: scale 애니메이션 제거. 대뇌(BrainCortex)와 동일하게 **밝기 증가 only** 방식으로 전환 — `emissiveIntensity`를 hover=0.32, select=0.6으로 부스트. Selection pulse도 제거해 정적 glow로 읽기 편하게.

**일관성**: 이제 cortex (shader uniform 기반 brightness) ↔ subcortical (material emissive boost) 둘 다 "하이라이트만, 크기는 그대로" 공통 UX 원칙.

## [2026-04-17] feature | 투명 모드 → 3-state cortex + 레이어 트리 UI

**요구**: 기존 `transparencyMode: boolean`은 cortex를 반투명하게만 만들고, 여전히 **raycaster hit을 가로채서** 내부 구조 클릭 불가. 사용자: "투명모드를 더 세분화해줘. 트리구조로 해서 레이어별로 아예 안보이는 모드로 바꿔."

**변경**:

1. **`cortexMode: 'solid' | 'xray' | 'hidden'`** 3-state로 교체
   - `solid`: opacity 1.0 — 기본값, 완전 불투명
   - `xray`: opacity 0.18 — 기존 투명 모드 동작
   - `hidden`: 컴포넌트 **unmount** — `<BrainCortex>`가 렌더되지 않음 → raycaster가 통과 → 피질하 구조 직접 클릭 가능

2. **`showWhiteMatter`, `showRegionMarkers`** 독립 토글 추가. 백질 경계·region 마커를 각자 on/off

3. **ControlPanel 트리 UI 재구성** — 기존 flat한 lobe list + 표시 설정을 3개 그룹으로:
   ```
   해부학 레이어
     피질 (CORTEX)
       [솔리드] [반투명] [숨김]   ← 3-way pill
       ☐ 백질 경계
       ● 전두엽/두정엽/측두엽/후두엽/도피질
     피질하 · 깊이 (DEEP)
       ● 피질하/뇌간/소뇌/백질
     오버레이
       ☑ Region 마커 / 연결선 / 라벨
   ```

4. **기존 호환성 유지**: `transparencyMode` 상태는 deprecated 상태로 유지되며 `cortexMode === 'xray'`와 동기화. `toggleTransparency`는 solid→xray→hidden 순환 cycle로 재정의.

**새 파일/변경**:
- `src/stores/brain-store.ts` — `CortexMode` 타입, `cortexMode`, `showWhiteMatter`, `showRegionMarkers` state + 각 action
- `src/components/canvas/BrainScene.tsx` — `cortexMode === 'hidden'`일 때 `<BrainCortex>` 자체를 unmount
- `src/components/ui/ControlPanel.tsx` — 새 helper 컴포넌트 4개 (`TreeGroupHeader`, `ThreeWayPill`, `CheckRow`, `LobeRow`), 섹션 재구성
- `scripts/screenshot.mjs` — `cortex <모드라벨>` 테스트 모드 추가

**결과**: `solid` / `xray` / `hidden` 각 모드에서 시각·인터랙션 모두 정상. hidden 상태에서 피질하 mesh 직접 pointer events 수신 확인.

## [2026-04-17] fix | Brainstorm mesh triangle winding 뒤집혀 있어 내부가 비침 (근본 원인)

**증상**: 앞선 두 번의 fix(opacity=1.0 강제, normal 재계산)에도 불구하고 소뇌 3D 모델의 "가까운 쪽 텍스처가 투명해지고 내부가 비쳐 보임" 계속. 사용자가 정확히 진단 — "가까운 면이 투명해서 고체로 안 보임".

**원인**: Brainstorm ICBM152 `.mat` 파일의 triangle winding order가 **MATLAB visualization 관례 (CW)**로 저장됨. Three.js 기본은 **CCW를 front-face**로 간주. 결과:
- `side: THREE.FrontSide` 컬링이 실제 외부면을 back-face로 판정해 제거
- 반대편의 내부면이 "남은 face"로 그려짐
- 사용자 눈에는 "앞면이 사라지고 뒤쪽 surface가 비침" = 내부 관통 효과

앞선 fix들이 효과 없었던 이유: opacity 1.0도, normal 재계산도 winding 문제는 건드리지 않음. culling은 geometry의 index 순서에만 의존.

**근본 수정**: `scripts/extract-subcortical.py`에서 face index를 `[a, c, b]`로 swap 해 CCW로 정규화. GLB 재빌드.

```python
faces = np.asarray(data['Faces'], dtype=np.int64) - 1
faces = faces[:, [0, 2, 1]]   # CW → CCW
```

**교훈**:
- MATLAB/Brainstorm 등 외부 mesh 소스를 가져올 때 winding order는 최우선 점검. 시각 버그의 "가까운 면 투명" 증상은 이것의 대표 시그니처
- `THREE.DoubleSide`는 방어적 fallback으로 쓸 수 있지만, 근본 원인을 가리는 반창고. 빌드 단계에서 fixing이 정석
- Normal이 이상하다는 의심으로 normal 재계산만 해선 부족 (normal은 winding에 의해 정의되므로 winding이 틀리면 normal도 자동으로 안쪽 방향이 됨)

**관련 변경**:
- `scripts/extract-subcortical.py:60-67` — face swap 추가
- `src/components/canvas/Subcortical.tsx` — DoubleSide 시도 후 FrontSide로 복귀
- GLB 재빌드 완료 (여전히 7.49MB)

## [2026-04-17] fix | Subcortical 메쉬의 점박이 shader artifact

**증상**: 소뇌·뇌간 표면에 불규칙한 검은 점박이 패턴. PBR lighting 계산이 vertex마다 들쑥날쑥해서 쉐이더가 깨진 것처럼 보임.

**원인**: Meshopt 인코더가 normal attribute를 압축하면서 미세한 정밀도 손실 발생. convoluted topology (소뇌 folia, brainstem 각 sub-structure) 에선 이 손실이 각 vertex의 normal을 살짝씩 다른 방향으로 흩어서 clearcoat PBR 반사를 노이즈처럼 만듦.

**수정**: `Subcortical.tsx`에서 primitive geometry 추출 시 `geometry.clone() + geometry.computeVertexNormals()` — 로컬 position으로부터 smooth normal을 다시 계산. Meshopt decode 결과는 무시. 일회성 CPU 비용(한 번만 실행, useMemo 캐시).

**대안** (검토했으나 기각):
- 빌드 시 Meshopt encoder 옵션 `method: DEFAULT` → 여전히 lossy
- Normal을 아예 GLB에 안 저장 (Three.js가 자동 계산) → 크기 작지만 Meshopt 인코딩 전 단계 scaffold 바꿔야 해서 복잡
- Flat shading (`flatShading: true`) → gyri 안 보이고 저급해짐

**부가 설명**: Cortex는 같은 Meshopt 경로를 탔지만 점박이 없음 — fsaverage mesh는 regular subdivision이라 normal 정밀도 손실이 눈에 안 띔. convoluted subcortical에만 영향.

## [2026-04-17] fix | vermis procedural blob이 소뇌 mesh를 뚫고 나오는 버그

**증상**: 불투명 모드에서 소뇌 표면 위에 작은 보라색 점(소뇌충부 / vermis blob)이 박혀 보임. 사용자가 이미지로 지적.

**원인**: `vermis` region이 `SUBCORTICAL_REAL_MESH_IDS` suppress set에서 누락. Brainstorm의 cerebellum mesh는 이미 vermis (소뇌의 중심 돌출부)를 포함하지만 별도의 `BrainRegionMesh` procedural sphere blob이 계속 렌더돼서 소뇌 mesh 표면 위로 튀어나옴.

**수정**: `Subcortical.tsx`의 `SUBCORTICAL_REAL_MESH_IDS`에 `'vermis'` 추가. 이로써 4개 cerebellar region (`cerebellum_cortex_L/R`, `cerebellum_nuclei_L/R`, `vermis`) 전부가 blob suppress됨.

**부작용 (의식됨)**: vermis는 이제 3D에서 직접 클릭할 대상이 없음 — Brainstorm cerebellum mesh가 통째여서 vermis 영역만 구별할 수 없기 때문. ControlPanel 리스트에서 선택은 가능. 장기적으로 해결하려면 cerebellum mesh에 sub-region 페인팅(vertex-level labeling)을 추가하거나, Cerebellum atlas (Diedrichsen 등)을 별도 도입해야.

**참고**: 이 사용자 세션에서 확인된 설계 불문법 — "investigate 모드 토글 = cortex fade만, subcortical mesh는 계속 불투명" ([[log#2026-04-17 fix — subcortical--cortex-반투명-self-occlusion--비침-버그|이전 fix 참고]]).

## [2026-04-17] fix | Subcortical + Cortex 반투명 self-occlusion / 비침 버그

**증상**: 투명 모드가 아닌데도 소뇌·뇌간 내부가 비쳐 보이는 x-ray 현상. 사용자가 이미지로 직접 지적.

**두 가지 원인이 겹쳐 있었음**:

1. **Subcortical self-occlusion**: `Subcortical.tsx` opacity 기본값 `0.92` → `transparent: true` → Three.js는 transparent path에서 단일 mesh 내부 triangle을 depth-sort하지 않음 → 소뇌·뇌간처럼 convoluted surface는 backface가 frontface 뒤로 비침
2. **Cortex 투과 비침**: `BrainScene.tsx`의 일반 모드 cortex opacity `0.95` → 피질 앞면이 살짝 투명 → **뒤쪽 피질하 구조가 피질 너머로 비침**. 사용자 눈에는 "소뇌 안쪽이 보인다"로 인지

**수정**:
- `Subcortical.tsx`: opacity **항상 1.0으로 고정** (`transparencyMode` 의존성 제거)
- `BrainScene.tsx`: 일반 모드 cortex opacity `0.95 → 1.0`. 투명 모드만 0.18 x-ray 유지

**새 렌더 불문법**: **subcortical은 절대 투명해지지 않음**. 투명 모드의 "투시" 효과는 cortex만 내려서 구현 — 피질하 구조들을 그대로 단단한 object처럼 노출시키는 방식. 이게 FreeView/Niivue 등 전문 툴의 관례이기도 함.

**교훈** (재발 방지): "아주 살짝 투명" (`opacity 0.9~0.98`)은 좋은 아이디어처럼 보여도
1. closed surface mesh에선 self-occlusion을 깨고
2. 뒤쪽 object가 stealth로 비쳐 유저에게 "투명 모드도 아닌데 왜 비치지?" 혼동 유발.

불투명이 필요하면 `1.0`, 투명이 필요하면 `0.1~0.4`. 중간값은 피한다. [[brain-shading-techniques|Brain Shading Techniques]]의 "Opacity 함정" 섹션에 상세.

## [2026-04-17] implement | DK 픽킹을 InfoPanel 흐름에 통합

피질 클릭 시 기존 `selectedRegion` (65 region DB) 경로로 흘려 보내 **InfoPanel이 자동으로 뜨게** 만듦. DkHoverLabel은 hover 전용으로 축소 — 선택 상태는 InfoPanel이 단독으로 보여주고, 피질 표면 하이라이트는 셰이더가 계속 유지.

**신규 파일**:
- `src/data/dk-meta.ts` — DK slug → {lobe, brodmann[], 한국어, 기능설명, 약어} 통합. Lobe 매핑(canonical FreeSurfer grouping)과 근사 Brodmann 매핑을 수동 큐레이션
- `src/data/dk-to-region.ts` — 두 함수:
  - `resolveDkPick(dkName, id, color, worldPos) → BrainRegion`: `DK_TO_REAL` lookup에 있으면 실제 region, 없으면 synthesized BrainRegion 생성
  - Hemisphere는 `worldPos[0]` 부호로 결정 (MNI direct)

**매핑 현황** (`DK_TO_REAL` 테이블):
- precentral → motor_L/R
- postcentral → somatosensory_L/R
- pericalcarine → v1_L/R
- parsopercularis / parstriangularis → broca_L
- superiortemporal → wernicke_L / auditory_R
- transversetemporal → auditory_L/R
- insula → insula_ant_L (DK는 단일 섬엽, 우리 DB는 ant/post로 분리 — anterior 우선)
- 나머지 28개 DK 영역은 synthesized region으로 보여줌

**BrainCortex 변경**:
- onClick에서 `dkFromEvent` → `handleClick(event, dkIdx)` → atlas entry + worldPos로 `resolveDkPick` 호출 → `selectRegion(region)` + `setSelectedDkRegion(dkIdx)`
- 같은 영역 재클릭 = 완전 deselect (selectRegion(null) + setSelectedDkRegion(null))
- InfoPanel의 X 버튼으로 `selectedRegion`이 null이 되면, `useEffect` watcher가 `selectedDkRegion`도 null로 리셋해서 피질 하이라이트 해제

**DkHoverLabel 변경**:
- 선택 상태(selectedRegion 존재)일 때는 **렌더하지 않음** — InfoPanel과 top-right 충돌 방지
- 호버 라벨 문구도 "선택됨/호버" → "호버 · DK N · 클릭 = 상세"로 UX 명확화

**결과**:
- 피질 클릭 → InfoPanel full panel (한국어 이름·Brodmann·기능·신경전달물질·연결)
- DK → real region 매핑된 경우 authored 데이터(신경 연결 등) 그대로 사용
- 매핑 안 된 DK 영역은 synthesized region으로도 최소 정보(이름·lobe·brodmann·1줄 기능) 노출
- Single source of truth 복원: `selectedRegion`만이 "현재 무엇이 열렸나"를 결정

## [2026-04-17] synthesis | 유사 플랫폼 capability matrix 추가

후속 요청으로 참조 플랫폼을 `parcellation / connectivity / layer-histology / 재사용성` 기준으로 다시 정리.

**추가 페이지**:
1. [[platform-capability-matrix]] — SeeBrain 설계 판단용 비교표

**실무 결론**:
- 과학 근거 축은 **EBRAINS / BigBrain / Julich / Allen**
- 표현 방식 축은 **Workbench / Scalable Brain Atlas / BrainBrowser**
- 제품 UX 축은 **BioDigital / 3D Brain / BrainFacts**
- SeeBrain은 이 셋을 섞되, 특히 **MesoView와 ConnectionLines를 연구-grade 근거로 끌어올리는 것**이 중요

## [2026-04-17] lint | 전체 wiki 건강 검진

**수행**: `/wiki-lint` 전체 스코프. 97 entity + 6 concept + 4 decision + 7 synthesis + 2 source + 2 pipeline 페이지 점검.

**발견 / 조치**:
- 🔴 [[hot]] 36행 데이터 모순 — `brain.glb 15.78MB 압축 전`이 같은 파일 19행의 Meshopt 압축 적용 사실과 충돌. `7.49MB, Meshopt 압축 적용됨 (원본 15.78MB)`로 수정 + Quantize 미완 항목에 [[004-compression-plan|D004]] 링크 추가
- 🟡 Decisions 001/002/003 `updated:` frontmatter 누락 — `updated: 2026-04-17` 추가
- 🟡 Concepts 6개 (`brain-shading-techniques`, `coordinate-systems`, `freesurfer-annot-format`, `gifti-format`, `mesh-compression-options`, `neurochemical-entity-schema`) `confidence:` 필드 누락 — 전부 established 표준 기반이라 `confidence: high` 추가

**정상 상태 확인**:
- Orphan 페이지 0개 — 97 entity가 3 canon 허브(`neurotransmitter-canon-40`, `receptor-family-canon`, `neuron-type-canon`)를 통해 색인됨
- 실제 wiki 내부 `[[wikilink]]` 끊어진 링크 0 (CLAUDE-WIKI·README 내 샘플 placeholder는 의도된 문서 예시)
- inbox/ 비어있음, hot.md 당일 갱신
- vertex·triangle·파일 크기 수치 8개 이상 페이지에 걸쳐 일치

**이월 항목** (낮은 우선순위):
- `log.md` 506줄 — 임계치 300 초과. `log-archive/` 분리 필요하면 별도 판단
- 엔티티 간 양방향 `related:` frontmatter는 허브 스포크 패턴으로 갈음 중. 허브가 커지면 재점검

## [2026-04-17] refactor | 83 region DB 정비 + DK 매핑 확장

**발단**: [[hot|hot.md]] 미완 작업 2순위 "65 regions 데이터 정비 + DK 매핑 확장" 실행.

**정비 결과**:
- `brain-regions.ts` 헤더 주석 "86 Primary Brain Regions" → 실제 값 "83 Primary Brain Regions"로 교정 (hot.md/overview의 "65"도 과거 수치)
- `spinal_cord` 제거 — 확인 결과 이미 없음 (과거 정비 완료 상태)
- `pallidum` / `accumbens` 추가 — 확인 결과 `globus_pallidus_L/R`, `nucleus_accumbens_L/R`로 이미 존재하고 `gifti-to-glb.mjs`의 `SUBCORTICAL_ID_MAP`이 Brainstorm label을 올바르게 매핑 중. `Subcortical.tsx:260`의 stale 주석("haven't mapped into brain-regions.ts yet")만 정리

**DK_TO_REAL 확장** (`src/data/dk-to-region.ts`):
- 18 entries → 34 entries
- 신규 매핑: caudalmiddlefrontal→premotor, rostralmiddlefrontal/superiorfrontal/frontalpole→prefrontal, paracentral→motor, parsorbitalis→ofc, superiorparietal→parietal_post, inferiorparietal→angular, posteriorcingulate/isthmuscingulate→cingulate, middletemporal/bankssts→sts, cuneus/lingual→v2, lateraloccipital→v5
- R 엔트리는 해당 region이 실제로 존재하는 경우만 추가 (prefrontal·premotor·motor·somatosensory·ofc·auditory·fusiform·v1). Left-lateralized 기능 영역(broca, wernicke, angular, sts, it, entorhinal, parahippocampal, supramarginal, precuneus, cingulate, acc, insula, v2, v3, v4, v5)은 R 쪽에서 synthesized region으로 fall through

**커버리지**:
- DK 34 피질 파셀 중 30개가 authored region으로 resolve (좌/우 합치면 더 높은 커버리지)
- 미매핑 잔여: `temporalpole` (BA38 — 적합한 functional region 없음). `unknown`·`corpuscallosum`은 picking 단계에서 제외됨

**검증**: `npx tsc --noEmit` 통과. 시각 회귀는 다음 dev 실행에서 확인 예정

**영향받는 파일**:
- `src/data/dk-to-region.ts` — 매핑 테이블 확장 + 주석 재작성
- `src/data/brain-regions.ts` — 헤더 주석 수정
- `src/components/canvas/Subcortical.tsx` — stale 주석 정리
- `wiki/hot.md`, `wiki/overview.md` — 미완 작업 목록 갱신

## [2026-04-20] schema | wiki v2 전면 개편

**발단**: [[../llm-wiki-v2|llm-wiki-v2.md]] 의 lifecycle·typed graph·consolidation tier 아이디어를 SeeBrain wiki에 적용. Phase 1 (스키마 변경 + 슬래시 커맨드 갱신 + exemplar 마이그레이션) 실행, Phase 3 (하이브리드 검색·이벤트 훅) 보류.

**스키마 변경** ([[CLAUDE-WIKI]] v2):
- 새 frontmatter 필드: `last_confirmed`(망각곡선용), 수치 `confidence: 0.0~1.0` (legacy `high/medium/low`도 readable), `sources_count`, typed `relations: { uses, depends_on, contradicts, supersedes, superseded_by }`
- Confidence 수치 가이드 (0.95+ 표준정의 / 0.75+ 다중출처 / 0.5+ 단일출처 / 0.3+ 추정 / <0.3 폐기 후보)
- Consolidation 4계층 명시화: hot=working, log=episodic, entities·concepts·syntheses=semantic, pipeline·decisions=procedural. 승격 규칙 정의
- Supersession 패턴: 옛 주장 삭제 금지, `> [!note] superseded` 블록 + 양쪽 frontmatter 호혜 등록
- 망각곡선 정책: 6개월+ low confidence → stale, 12개월+ 인용 0 → 폐기 후보, ADR은 24개월 관대

**슬래시 커맨드 갱신** (`.claude/commands/`):
- `wiki-ingest.md` — v2 frontmatter 작성, supersession 우선 처리, 승격 판단 절차
- `wiki-lint.md` — 신규 검사 7종 추가 (마이그레이션 후보, stale/망각곡선, supersession 미전파, relations 비대칭, contradiction 미해결, log.md 비대, 승격 후보)
- `wiki-distill.md` (신규) — Crystallization. 흩어진 작업 흐름 → 단일 synthesis로 응축. Question/Findings/Files touched/Lessons/Open questions 구조

**Exemplar 마이그레이션**:
- [[overview]] — 8 sources, confidence 0.92, relations.uses/depends_on 표시
- [[dopamine]] — 2 sources, confidence 0.92, relations.uses=[[dopamine-receptor]] 등

나머지 95+ 페이지는 일괄 마이그레이션 안 함 — `/wiki-lint`가 마이그레이션 후보로 점진 surface하면 그때 ingest.

**부작용**:
- [[index]] Workflow 섹션 갱신 — v2 적용 안내 + `/wiki-distill` 등재
- [[hot]] 5번 미완 작업 추가됨 (옛 procedural 흔적 점검) — 다음 lint 실행으로 처리

**검증**:
- 슬래시 커맨드 4종 등록 확인 (skill listing에 wiki-distill 등장)
- exemplar 페이지 frontmatter parse 가능 (Obsidian Dataview 호환)

**보류 (Phase 3)**:
- 하이브리드 검색 (BM25+vector+graph) — 현 ~111 페이지가 임계점 미달, 200+에서 재검토
- 이벤트 훅 (on-session-end → hot 자동 갱신, on-write → index 재생성) — Claude Code hooks 활용 가능하지만 안정화 후

## [2026-04-20] lint | 전체 — 124 files, v2 transition 상태

**Scope**: `wiki/` 전체 (124 .md). v2 schema overhaul 직후 baseline.

### 🔴 즉시 조치 (3)
- **끊어진 wikilink** `[[BrainCortex]]`, `[[Subcortical]]` — `wiki/hot.md:39-40`. 직전 cleanup commit으로 stub 파일 삭제됨. `.tsx` 실제 경로로 교체 권장 (`[BrainCortex.tsx](../src/components/canvas/BrainCortex.tsx)`)
- **끊어진 wikilink** `[[llm-wiki]]` — `wiki/log.md:29`. llm-wiki.md가 wiki/ 가 아니라 repo root에 있음. 옛 세션 기록이라 외부 markdown link로 교체 권장

### 🟡 검토 권장

**v1→v2 마이그레이션 후보 (121 / 124 페이지, 97.6%)** — v2 필드 미적용:
- `confidence` legacy 문자열 (`high|medium|low`) — 12 페이지 (concepts/* 6, syntheses/* 6). 수치 매핑 (`high→0.85`, `medium→0.6`, `low→0.3`)
- `confidence` 자체 누락 — 97 entities + decisions 4 + sources 2 + pipeline 2 + inbox README 등
- `last_confirmed` 누락 — 121 페이지 (overview·dopamine·CLAUDE-WIKI 제외)
- `sources_count` 누락 — 121 페이지 동일

**비대 페이지 (1)**:
- `log.md` — 686줄. 300줄 임계 초과지만 1000줄 archive 임계 미달. 시간순 이벤트라 분리 보류. 분기 말 (Q2 종료) `log-archive/2026-Q1.md` + `log-archive/2026-Q2.md` 후보

### 🟢 참고
- **끊어진 링크 외 구조 오류 0** — index 정합·orphan 없음 (97 entities는 3 canon 허브로 색인됨)
- **inbox 적체 0** — README.md만 존재
- **hot.md 신선도 OK** — 당일 갱신 (2026-04-20)
- **승격/contradiction/supersession 미전파 검사**: v2 필드 미적용 페이지가 다수라 검출 데이터 부족. 마이그레이션 후 재실행 권장

### 제안 액션 (우선순위)
1. **`wiki/hot.md` + `wiki/log.md` 끊어진 링크 즉시 패치** (5분)
2. **legacy confidence 12개 일괄 마이그레이션** — 문자열 → 수치 (스크립트 또는 수동 sed). 위험도 낮음 (수치 매핑 결정적). 사용자 승인 필요
3. **점진 마이그레이션** — 향후 `/wiki-ingest`로 페이지 reinforce할 때마다 v2 필드 추가. 일괄 시도 비추천 (`last_confirmed`·`sources_count`가 페이지마다 다르므로 자동화 어려움)
4. **분기 말 log archive** — 6월 말경 `log-archive/2026-Q1.md` 분리

**메모**: relations·supersession·contradiction·승격 후보 검사는 v2 필드가 보편화되어야 의미 있음. 현재는 baseline 측정만 가능.

## [2026-04-20] distill | doc system overhaul — 6 events → synthesis

**Scope**: 같은 날 진행된 4개 commit (`458e6b7` AGENTS overhaul, `bfa4e34` stub cleanup, `472a505` wiki v2, lint 결과)을 단일 synthesis로 응축.

**산물**: [[doc-system-overhaul-2026-04|syntheses/doc-system-overhaul-2026-04.md]]
- Question 1개, Findings 6개, Files touched 13건, Lessons 6개, Open questions 5개
- confidence 0.95 (모든 출처가 같은 작업 흐름에서 일관)
- v2 frontmatter 적용 (sources_count: 6, relations.depends_on: [[../llm-wiki-v2]])

**부수 갱신**:
- [[index]] syntheses 섹션에 등재
- [[hot]] "현재 초점" 응축, 미완 작업에 v2 마이그레이션 항목 추가

**가치**: 다음 세션에서 "왜 AGENTS가 이 모양이고 wiki schema가 v2인가"를 chat history 없이 알 수 있게 됨. handbook의 6 lessons는 다른 프로젝트로 transfer 가능한 형태로 추출됨.

## [2026-04-20] ingest | concept page — PET measurement physics

**발단**: 사용자 질문 3개 (소뇌 자체의 receptor 측정법 / 511 keV 광자가 뇌 통과 가능한가 / TOF 시간차로 위치 잡으면 오차 큰가) → 각자 깊이 파면 PET 전체 측정 chain을 한 자리에 정리할 가치 있음.

**산물**: [[pet-measurement-physics|concepts/pet-measurement-physics.md]]
- 한 문단 요약 + 핵심 사실 6개
- 10개 세부 섹션 (tracer 화학 / 양전자 소멸 / coincidence detection / TOF / attenuation / reconstruction / BPND 정의 / V_ND 두 가지 길 / reference region 가정 / cerebellum 자체 측정법)
- caveats 6종 + 참고링크 10개
- v2 frontmatter (confidence 0.9, sources_count 8)

**핵심 수치 검증**:
- 연부조직 511 keV 선형감쇠계수 μ ≈ 0.096 cm⁻¹ → HVL 7.2 cm → 뇌 15cm 통과 시 24% 통과
- Coincidence window 6-12 ns vs TOF resolution 200-500 ps — 두 시간 개념 분리
- TOF 위치 FWHM = c·Δt/2 → 500ps→7.5cm, 200ps→3cm (점이 아닌 가우시안)
- 511 keV에서 99.7% Compton scattering — 광자 흡수 안 됨 → attenuation correction 필수

**부수 갱신**:
- [[index]] Concepts 섹션에 등재
- [[neurotransmitter-atlas-research]] 가 sources에 등록되어 양방향 참조

**가치**: SeeBrain의 cerebellum 빈칸 caveat을 "PET이 reference region을 쓰는 본질적 이유"까지 거슬러 설명할 수 있게 됨. 추후 ReceptorPanel UI 캡션·tooltip 작성 시 신뢰 출처로 활용 가능.

## [2026-04-20] feat | voxel-level PET overlay (Hansen 2022 NIfTI 직접 사용)

**발단**: 사용자 질문 "현재 PET 데이터의 정확한 위치는?" → SeeBrain의 표시 정밀도가 cortex DK parcel 1개·subcortex 구조 1개 단위(~5cm linear, ~30 cm² 면적)임을 발견. Hansen scale033 평균화로 voxel 정보 손실. → "더 세밀한 3차원 시각화로 변환" 결정. cerebellum은 Hansen에서 PET reference 영역으로 제외돼 회색 처리하기로.

**3 phase 구현** (commits `5c0701b`, `ff3f0a9`, `58a23e3`):

**Phase 1 — 데이터 파이프라인** (`scripts/build-pet-voxels.py`):
- Hansen NIfTI 18 receptor (39 파일 중 필요분) 다운로드 → tracer별 z-score → Hansen `make_receptor_matrix.py` 로직으로 weighted average → 2mm MNI152 grid (91×109×91) 재샘플 → uint8 양자화 (per-receptor scale/offset, 0.5~99.5 percentile clipping) → 단일 binary blob
- 산출: `public/data/pet_voxels.bin` (15.5 MB raw / ~5 MB gzip) + `pet_voxels_meta.json`
- 채널 18개: 5HT1a 5HT1b 5HT2a 5HT4 5HT6 5HTT A4B2 CB1 D1 D2 DAT GABAa H3 M1 mGluR5 MOR NET VAChT
- `VAChT_feobv_hc3_spreng`은 Hansen repo에 NIfTI 미발표 (CSV만) — 제외하고 나머지 3 tracer 평균

**Phase 2 — Cortex 3D texture shader** (`BrainCortex.tsx` + `pet-voxels.ts`):
- `loadPetVoxels()` lazy singleton 로더, voxel mode 첫 활성 시 fetch
- `getReceptorTexture()`: int8 → uint8(+128 shift) → Three.js `Data3DTexture` (RedFormat, UnsignedByteType, LinearFilter). shift는 dequantization offset에 fold
- BrainCortex shader: vertex `vMni = position * 10.0` (mm/10 → mm), fragment에 `sampler3D` + `mniToVoxelUVW`(FSL 2mm affine inverse) → viridis. parcel/voxel 분기 (mutually exclusive)
- Store: `petVoxels` slot + `receptorMode: 'parcel' | 'voxel'`
- ReceptorPanel: 모드 토글 UI + cerebellum caveat 캡션

**Phase 3 — Subcortex shader + cerebellum gray-out** (`Subcortical.tsx`):
- `<meshPhysicalMaterial>` JSX → 명시적 imperative material (sampler3D 부착 위해). 17 piece, GPU program 1번만 컴파일 (Three 캐시)
- 동일 mniToVoxelUVW + viridis 패턴
- `noPetData` flag: `activeReceptor !== null && !subcortexRowByRegionId.has(p.regionId)` → cerebellum L/R는 PET 활성 시 회색 처리 (parcel·voxel 둘 다)
- emissive override: `totalEmissiveRadiance = 0.04` when voxel/noPetData active — anatomical color emissive가 viridis 가리는 문제 해결
- `heatmapColorByIndex`가 voxel mode에서 null 반환 (viridis on viridis mix 방지)

**라이선스**: Hansen 데이터 CC BY-NC-SA 4.0 (parcellated CSV와 동일, 새 이슈 없음).

**시각 검증** (Claude Preview MCP, dev server):
- voxel + D2 → cortex에 부드러운 purple→pink→yellow gradient (DK 경계 사라짐). striatum spillover yellow
- voxel + D2 → subcortex 안에서 continuous variation (striatum bright, thalamus baseline)
- cerebellum → parcel·voxel 둘 다 명확한 회색
- parcel ↔ voxel toggle 깨끗 (GPU program 재컴파일 없음, 단순 uniform swap)

**효과**: SeeBrain의 PET 위치 정밀도가 cortex parcel(~5cm)에서 voxel(2mm) 으로 ~25× 향상. cortex parcel boundary 사라지고 subcortex 안에서도 receptor 분포 차이 시각화.

**보완 필요**:
- Cortex bundle gzip 5MB 추가 — 빌드 사이즈 영향 (chunk warning 1.4MB → 1.45MB JS, brain.glb는 변동 없음)
- AHBA gene proxy로 cerebellum 보강은 [doc-system-overhaul-2026-04 — open question 1]에 등록된 후속

## [2026-04-20] push | dev → origin

3 PET voxel commit (5c0701b, ff3f0a9, 58a23e3) origin/dev에 push. dev 브랜치 sync 완료.

## [2026-04-20] migration | 8 pages → v2 schema (decisions·pipeline·sources)

Wiki v2 schema 점진 마이그레이션 wave 2. 처음 12개(legacy confidence) 자동 변환에 이어 metadata-rich 작은 dirs를 수동 (관계·confidence는 페이지별 판단 필요).

**대상 (8 파일)**:
- `decisions/001~004` — D001(0.95, 2 src), D002(0.97, 2 src), D003(0.95, 2 src), D004(0.85, 1 src). ADR이라 confidence 높게, last_confirmed 2026-04-20 (문서 정확함을 확인했으므로)
- `pipeline/asset-pipeline.md` — 0.92, 3 src (fsaverage6/icbm152/dk-atlas)
- `pipeline/render-architecture.md` — 0.85, 2 src
- `sources/external-data-sources.md` — 0.95, sources 0 (이게 source의 소스라 self-referential 안 함)
- `sources/reference-platforms.md` — 0.75 (curated list, 시간 따라 stale 가능)

**typed relations 추가**:
- D001 uses fsaverage6/icbm152
- D002 uses coordinate-systems
- D003 uses brain-shading-techniques
- D004 uses mesh-compression-options
- pipeline/asset-pipeline uses gifti-format/freesurfer-annot-format, depends_on external-data-sources
- pipeline/render-architecture uses asset-pipeline/coordinate-systems

**보류**:
- `inbox/README.md` — folder-readme 타입은 lifecycle 필드 무의미 (실제 콘텐츠 페이지 아님)
- `entities/*` 95 files — 대부분 receptor/transmitter canon hub로 색인됨. organic /wiki-ingest reinforce 시점에 v2 필드 추가가 적절. 일괄 마이그레이션은 confidence/sources_count가 의미 없는 default로 가득 차게 만듦

**총계 (누적)**:
- v2 frontmatter 적용: 25 / 124 페이지 (20%)
- legacy confidence 잔존: 0 (이전 wave에서 모두 정리됨)
- 다음 wiki-lint 실행 시 entity migration 후보가 surface될 것

## [2026-04-21] feat | subcortex gross split — 간뇌 / 중뇌 / 교뇌 / 연수 분리

**발단**: 사용자 "지금 subcortex의 간뇌/연수 등이 분리가 안되어있는데 분리해줘" — 기존 SeeBrain은 Brainstorm 원본 `Brainstem` primitive 1개를 사실상 `pons` 대표값으로만 매핑하고 있어, 간뇌·중뇌·연수의 gross anatomy가 한 덩어리로 보였다.

**핵심 수정**:
- `scripts/gifti-to-glb.mjs`
  - Brainstorm 원본 `Brainstem` mesh를 build 단계에서 **MNI Z slab clipping + cap** 으로 절개
  - cut: `-0.8 / -1.8 / -4.8` (scene units = mm/10)
  - 결과 primitive: `Diencephalon`, `Midbrain`, `Pons`, `Medulla`
- `src/data/brain-regions.ts`
  - coarse mesh에 대응하는 authored region `diencephalon`, `midbrain` 추가
  - 기존 `pons`, `medulla`는 real mesh에 계속 매핑
- `src/components/canvas/Subcortical.tsx`
  - real-mesh suppress 세트에 `diencephalon`, `midbrain` 추가
  - brainstem nuclei blob suppress 규칙은 유지해서 gross mesh 가독성 보존
- `public/meshes/brain.glb`, `public/meshes/atlas.json` 재생성

**검증**:
- `node scripts/gifti-to-glb.mjs` 성공
- 산출물 크기: `brain.glb` **7.50MB** (<8MB gate 통과)
- `pnpm exec tsc -b --noEmit` 통과
- `pnpm lint`는 실패했지만 **기존 코드베이스의 React hook lint 오류들** 때문이며, 이번 변경 영역의 신규 오류는 아님
- Playwright 시각 검증:
  - macro: `Diencephalon / Midbrain / Pons / Medulla` 라벨이 독립 primitive로 노출됨
  - meso: `prefrontal_L` 강제 진입으로 meso overlay/단면 렌더 정상 확인 (이번 변경 회귀 없음)

**해부학적 범위**:
- 이 분리는 **원본 atlas upgrade가 아니라 SeeBrain build-stage approximation** 이다.
- thalamus는 별도 원본 mesh가 있으므로 그대로 유지
- hypothalamus·colliculus·PAG·LC 등 finer nucleus는 여전히 개별 gross mesh가 없다

## [2026-04-21] fix | subcortex split cut-face hollow/transparent look

**발단**: 직후 사용자 피드백 "지금 분리된 단면이 투명하게 보여서 시각적으로 안좋은데" — 첫 구현은 brainstem face를 segment별로 centroid 분류만 해서, 각 조각의 절단면이 열린 shell로 남아 내부가 비쳐 보였다.

**수정**:
- `scripts/gifti-to-glb.mjs`
  - centroid assign 방식 제거
  - 각 segment를 **horizontal slab clipping** 으로 재구성
  - 절단 plane의 intersection segment를 모아 **cap face** 생성
- 결과적으로 `diencephalon / midbrain / pons / medulla`가 모두 **닫힌 mesh**가 되어 단면이 고체처럼 보이게 수정

**검증**:
- `node scripts/gifti-to-glb.mjs` 성공
- `brain.glb` 크기 `7.52MB`로 여전히 `<8MB`
- Playwright macro 시각 확인: split cut face의 hollow/translucent 인상 해소

## [2026-04-20] research+ingest | PET landscape 2024-2026 — 12 sources

**발단**: 사용자 "pet데이터 최신 자료에 대해 더 심층적으로 조사해" → Hansen 2022 이후 PET 데이터·하드웨어·방법론 변화 6개 영역 평행 web research.

**핵심 발견**:
- **SV2A 시냅스 atlas (Tuncel 2024, J Neurosci)** — HRRT 1.22mm voxel, 33 healthy, **cerebellum 포함 + 절대 정량화 (pmol/mL)**, [xtra.nru.dk/SV2A-atlas](https://xtra.nru.dk/SV2A-atlas/) 다운로드 가능, CC BY-NC-SA. SeeBrain의 cerebellum 빈칸 직접 해결책
- **neuromaps 확장** — Hansen 19 → 25+ 맵, malen2022-raclopride N=156(D2 대체), kappa-opioid 등 추가
- **NeuroEXPLORER (2024 SNMMI Image of the Year)** — 뇌 전용 PET, 1.64-2.51mm transverse resolution, 7 healthy × 7 tracer 첫 결과. 향후 atlas의 effective resolution 6mm → 3mm 임박
- **신규 tracer 클래스**: SV2A·tau (MK6240/PI2620/RO948/GTP1)·M4 muscarinic·COX-1/2 신경염증
- **Total-body PET**: Quadra (106cm), uExplorer (194cm) — 혈장 input function 동시 측정 가능
- **AI 재구성**: 5% dose로 full-dose 영상 (Eur Radiol 2024)
- **OpenNeuroPET BIDS-PET 표준화**, Jülich Brain Atlas Release 3.1 (2026-02, autoradiography)

**산물**: [[pet-landscape-2024-2026|syntheses/pet-landscape-2024-2026.md]]
- Question + 8 Findings + Files touched + 6 Lessons + 5 Open questions
- confidence 0.9, sources 12 (Hansen·SV2A·NeuroEXPLORER·neuromaps·OpenNeuroPET·Jülich + Tuncel·Beliveau·Tokala 등 papers)
- v2 frontmatter (relations: uses pet-measurement-physics, depends_on neurotransmitter-atlas-research)

**부수 갱신**:
- [[index]] Syntheses 섹션에 등재
- 잠재 후속 작업 5개 식별 (SV2A 통합, D2 교체, modality 분리 UI 등)

**가치**: SeeBrain이 Hansen 2022만 보던 시야를 2024-2026 PET 생태계 전체로 확장. 특히 SV2A atlas는 cerebellum 회색 처리(우리 직전 작업)를 데이터화로 대체할 수 있는 즉시 가용 자산.

## [2026-04-20] feat | multi-modality overlay infrastructure (Hansen + malen-D2 + SV2A)

**발단**: [[pet-landscape-2024-2026]] research에서 SV2A atlas (cerebellum 포함, 절대 정량) + malen-D2 (N=156, Hansen N=49 대체 후보) 식별. 사용자: "neuromaps는 나중에 하고 별도로 다 연결해보자. 거기서 배우는 게 또 있으니까. malen-D2로 업그레이드, SV2A부터 추가해서 시각화해보자."

**구현 — 6 layer 통합 작업**:

**1. Build pipeline (Python plugin pattern)**
- `scripts/atlases/base.py` — AtlasBlob/ChannelMeta dataclass, MNI152 2mm canonical grid, 공용 download/load/zscore/quantize 유틸
- `scripts/atlases/hansen_2022.py` — 기존 build-pet-voxels.py 로직 포팅, 18 receptor weighted z-score
- `scripts/atlases/malen_2022_d2.py` — OSF (4mw3a/6690204a44dc2402248cb51c) 직접 다운로드, raclopride N=156
- `scripts/atlases/tuncel_2024_sv2a.py` — xtra.nru.dk/SV2A-atlas/data/SV2A_atlas.zip 다운로드 + Bmax.mean.MNI152.sm5.nii.gz 추출, **pmol/mL 절대값 보존 (z-score 안 함)**
- `scripts/build-overlays.py` — 메인 runner, `public/data/overlays/{manifest.json, <id>.bin, <id>.json}` 출력

**2. Browser loader** (`src/utils/overlays.ts`)
- `loadManifest()` lazy singleton, `loadOverlay(id)` per-overlay lazy fetch+캐시
- `getChannelTexture(dataset, channelId)` — int8→uint8 +128 shift fold해서 dequant offset에 합침 → Three.js Data3DTexture
- `colormapToShaderId(c)` — 셰이더 분기용 정수 매핑 (viridis=0, inferno=1, plasma=2, magma=3, hot=4)

**3. Store** (`src/stores/brain-store.ts`)
- 신규: `overlayManifest`, `loadedOverlays: Map`, `activeOverlay: {overlayId, channelId}` + setters
- 기존 `petVoxels`/`activeReceptor` deprecated 표시, parcel mode legacy로 보존

**4. Shader — cortex + subcortex**
- 5종 colormap 함수 추가 (viridis/inferno/plasma/magma/hot) + `applyColormap(id, t)` dispatch
- `uColormapId` uniform 신규, voxel 분기에서 dispatch
- BrainCortex: 신규 useEffect (`activeOverlay` 변화 → 3D texture 교체 + colormap)
- Subcortical: `voxelTex` prop 양 형식(legacy ReceptorVoxelTexture + 신 ChannelTexture) 호환, `colormapId` prop 추가, cerebellum gray-out은 overlay coverage 기반으로 동적 (Hansen→회색, SV2A→데이터)

**5. UI** (`src/components/ui/OverlayPanel.tsx` 신규)
- modality 탭 (수용체 PET / 시냅스 밀도) — manifest 기반 자동 생성
- overlay 단위 그룹화 (Hansen 18ch / Malén 1ch / Tuncel 1ch)
- legend: 채널 단위·colormap gradient·coverage 안내 (소뇌 데이터 포함 ✓ vs 회색)
- ReceptorPanel은 legacy parcel mode용으로 보존

**6. Wiki entities** (사용자 5 페이지 작성)
- [[hansen-2022-pet-atlas]] [[sv2a-atlas-tuncel-2024]] [[neuromaps-toolbox]] [[julich-brain-atlas]] [[openneuropet]]
- [[index]] Entities 섹션에 PET/receptor 데이터셋 5종 등재
- [[pet-landscape-2024-2026]] sources/relations 풍부화

**시각 검증** (Claude Preview MCP, dev server):
- Hansen D2 (flb457): viridis, range -0.84~5.79
- Malén D2 (raclopride N=156): viridis, range -1.67~5.37 (다른 분포 — striatum 강조, cortex 약함)
- Tuncel SV2A: **inferno** (시각적 modality 구분 즉각적), range 0~656.50 pmol/mL, **소뇌 데이터 포함 ✓**

**라이선스**: 3 atlas 모두 CC BY-NC-SA 4.0 일관됨.

**의식적 결정**:
- neuromaps 통합 보류 (사용자 결정) — 직접 URL fetch로 학습 효과 + 의존성 최소화
- malen-D2를 Hansen D2 대체가 아니라 **별도 채널**로 추가 (raclopride vs flb457은 trade-off)
- 단일 active overlay 정책 (multi-overlay 동시 표시는 색맵 mixing 문제로 거부)
- OverlayPanel + ReceptorPanel 동시 마운트 (전환기 비교용. 안정화 후 ReceptorPanel 제거 예정)

**누적 효과**: Hansen 18 receptor → Hansen 18 + malen-D2 + SV2A = 20 채널, 2 modality. cerebellum 빈칸 SV2A로 해결됨. **인프라 추가 = atlas plugin 1 파일 + manifest 1줄**로 미래 tau/COX/FDG 확장 준비.
