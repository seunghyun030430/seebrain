# SeeBrain — Agent Guide

웹 브라우저용 3D 인간 뇌 디지털 트윈. fsaverage6 피질 + ICBM152 피질하 메쉬에 Desikan-Killiany 파셀레이션을 vertex 단위로 페인팅한 실제 해부학 뷰어. 한국어 우선, R3F + TypeScript + Zustand. 프로젝트 비전·라이선스·재현 수순은 [README.md](README.md), 향후 계획은 [ROADMAP.md](ROADMAP.md).

## Quick commands

```bash
pnpm dev                         # http://localhost:5173
pnpm build                       # tsc -b && vite build → dist/
pnpm lint                        # eslint .
pnpm exec tsc -b --noEmit        # 타입 체크 단독

# 에셋 파이프 재생성 (원본 데이터 → public/meshes/brain.glb)
/usr/bin/python3 scripts/extract-subcortical.py
node scripts/gifti-to-glb.mjs

# 저폴리 모드 (SwiftShader / 모바일 디버그)
http://localhost:5173?lowpoly=1
```

Node 22+ 필수. 패키지 매니저는 pnpm 10 (package.json `packageManager` 필드).

## Architecture map (file → role)

```
src/
  App.tsx                                  Canvas + 4 UI 패널 마운트
  main.tsx                                 React 19 루트
  components/canvas/
    BrainScene.tsx                         Canvas, 6-light rig, OrbitControls, macro↔meso 스위치
    BrainCortex.tsx                        brain.glb 로드 + 커스텀 셰이더 (DK paint·sulc shading·hover/select uniforms)
    Subcortical.tsx                        17개 피질하 primitive 개별 hover/select
    BrainRegionMesh.tsx                    65개 region 마커 (procedural patch — 실제 cortex 위 오버레이)
    ConnectionLines.tsx                    region간 Bezier 연결선 + 신호 파티클
    ProjectionPaths.tsx                    neuromodulator projection 경로
    MesoView.tsx                           피질 6층 단면 (meso 스케일 전용, 로컬 좌표계)
  components/ui/
    ControlPanel.tsx                       검색·로브 토글·시뮬·overlay (가장 큰 UI 파일)
    InfoPanel.tsx                          선택된 region 상세
    DkHoverLabel.tsx                       DK hover 툴팁
    MesoOverlay.tsx                        meso 뷰 네비
    NeurotransmitterPanel.tsx              transmitter 선택 + region 하이라이트
    ReceptorPanel.tsx                      PET receptor density 오버레이 (Hansen 2022)
  data/
    brain-regions.ts                       65+ region DB (1.8k줄). MNI 좌표·연결·layer·transmitter
    dk-meta.ts / dk-korean.ts              DK 36 parcel 메타·한글명
    dk-to-region.ts                        DK parcel ↔ BrainRegion 매핑 (34/30 authored)
    neurotransmitters.ts                   40 canonical transmitter
    projections.ts                         neuromodulator projection 정의
  stores/brain-store.ts                    Zustand 단일 진실 원천
  utils/brain-geometry.ts                  procedural patch 생성 (region 마커 전용)
  hooks/useIsMobile.ts                     반응형 분기

scripts/
  extract-subcortical.py                   Brainstorm .mat → subcortical.json
  gifti-to-glb.mjs                         GIfTI + annot + subcortical.json → brain.glb (Meshopt 압축)
  build-pet-receptors.mjs                  Hansen 2022 PET → pet_receptors.json
  parse-annot.mjs / inspect-glb.mjs        디버그 유틸

public/meshes/
  brain.glb                                7.5MB Meshopt 압축. pial + white + 17 subcortical
  atlas.json                               DK + subcortical 메타 사이드카
```

## Non-obvious rules (코드만으론 알 수 없는 것)

- **좌표계는 fsaverage6 RAS (FreeSurfer 가 MNI305 위에 만든 surface frame) 직접 사용, 축 변환 없음.** X=right, Y=anterior, Z=superior, mm/10 스케일. `camera.up=[0,0,1]`. cortex GLB·region 좌표·카메라 모두 같은 frame. **외부 MNI152 자산** (HCP1065 tractography, 향후 BIDS/fMRIPrep 결과물 등) 은 들이는 단계에서 Eickhoff/Lancaster MNI152→MNI305 affine 으로 fsaverage frame 에 맞춰 저장 (예: `scripts/trk-to-tracts.mjs`). 런타임엔 모든 자산이 같은 frame 이라고 간주, 그릴 때 변환 없음. 옛 procedural 시절의 `setXYZ(x, z, -y)` 변환은 더 이상 쓰지 않음 ([decisions/002-coordinate-convention.md](wiki/decisions/002-coordinate-convention.md)).
- **GIfTI "GZipBase64Binary"는 zlib이지 gzip이 아니다.** `inflateSync` 사용. 헷갈리면 디코딩 전부 깨짐.
- **FreeSurfer .annot 헤더**: vertex 블록 직후 int32는 `1`(플래그), 그 다음 `-2`가 버전.
- **GLTFLoader는 attribute 이름을 소문자로 변환.** `_REGION` → `_region` 으로 읽어야 함.
- **MesoView는 별도 좌표계** (locally centered) — MNI convention 안 씀.
- **두 종류의 "메쉬"가 공존**: BrainCortex는 진짜 fsaverage6 mesh, BrainRegionMesh는 procedural blob 마커. 둘이 같은 좌표 위에 겹쳐 있음.
- **DPR cap 2** — 레티나 iPhone(=3)은 fragment shader 부담 3배라 막아둠.

## Boundaries

✅ **Always**
- 새 사실/소스/결정은 [wiki/](wiki/)에 ingest. 신경과학 데이터는 출처(MNI 논문·FreeSurfer·Hansen 2022 등) 명시.
- Zustand store를 통해서만 전역 상태 변경. 컴포넌트 로컬 state는 순수 UI(애니메이션, 호버)에만.
- 좌표·축 관련 변경은 [BrainScene.tsx](src/components/canvas/BrainScene.tsx) 상단 주석부터 읽고.

⚠️ **Ask first**
- `data/brain-regions.ts` 의 좌표·연결 수정 (해부학 정확도 영향).
- `scripts/gifti-to-glb.mjs` 등 에셋 파이프라인 변경 (재빌드 80MB 원본 필요).
- 새 의존성 추가, three.js·R3F major 업그레이드.
- public/meshes/ 산출물 교체.

🚫 **Never**
- 축 변환 재도입 (옛 procedural 시절 코드 패턴 카피 금지).
- `dist/` 커밋, `node_modules/` 커밋.
- `git commit --no-verify`, `--force` push.
- Three.js 컴포넌트 안에 fetch/store-mutation 직접 작성 (useFrame 내 setState 금지).

## Language policy

- 사용자 응답·UI 문자열·`nameKo`·커밋 메시지 본문·코드 주석의 "왜": **한국어**.
- 식별자·타입명·파일명·로그 키·`nameEn`: **영문**.
- 코드 주석에서 "무엇을" 설명하는 건 쓰지 말고, 비자명한 "왜"만 한국어로.

## Verification

코드 변경 후 항상:
1. `pnpm exec tsc -b --noEmit` (타입)
2. `pnpm lint` (스타일)
3. **렌더 변경이면 dev 서버 띄우고 macro·meso 양쪽 시각 확인** — Claude Preview MCP 사용 가능. 실제 뇌 모양(좌우 반구 분리, gyri/sulci, 호두 형태)이 유지되는지가 1차 게이트.
4. 에셋 파이프 변경이면 `public/meshes/brain.glb` 크기 회귀(<8MB) 체크.

## Pointers

- [wiki/CLAUDE-WIKI.md](wiki/CLAUDE-WIKI.md) — wiki 스키마·운영 규칙
- [wiki/index.md](wiki/index.md) — 97 entities + concepts/syntheses/decisions 카탈로그
- [wiki/hot.md](wiki/hot.md) — 세션 시작 시 silently 읽기 (최근 focus·미완 작업·재발 방지)
- [wiki/overview.md](wiki/overview.md) — 현 시스템 상태 synthesis
- [wiki/log.md](wiki/log.md) — 시간순 작업 로그
- [.claude/commands/wiki-ingest.md](.claude/commands/wiki-ingest.md) · [wiki-query.md](.claude/commands/wiki-query.md) · [wiki-lint.md](.claude/commands/wiki-lint.md) — wiki 운영 슬래시 커맨드
- [llm-wiki-v2.md](llm-wiki-v2.md) — wiki 시스템 향후 방향성 (lifecycle·typed graph·자동화)

## 작업 완료 후 — Next-3 브리핑

요청한 작업이 끝나면 사용자에게 보고하기 직전에 **다음에 할 만한 작업 3개를 선정해 브리핑**한다. 자동 진행은 하지 말고 사용자가 고르도록 제시.

선정 기준 (우선순위 순):
1. **방금 작업이 만든 후속 작업** — 직접 노출된 TODO·미해결 엣지 케이스·임시방편 부채
2. **[ROADMAP.md](ROADMAP.md) 단기 항목** + **[wiki/hot.md](wiki/hot.md)의 미완 작업**
3. **방금 건드린 영역의 stale wiki 갱신** — 사실이 바뀐 entity/concept/decision 페이지 발견 시

브리핑 포맷:

```
## 다음 작업 후보
1. [한 줄 제목] — 왜 지금 할 만한지(1문장) · 예상 규모(S/M/L)
2. [한 줄 제목] — …
3. [한 줄 제목] — …

어떤 작업을 할까요?
```

규칙:
- 방금 끝낸 작업과 무관한 일반론(예: "테스트 추가") 금지. 구체적·맥락적이어야.
- 3개를 억지로 채우지 않음 — 진짜 후보가 1~2개면 그만큼만.
- 사용자가 "응" 하기 전엔 어떤 것도 시작하지 않음.
