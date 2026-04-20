# SeeBrain

Human Brain Digital Twin — 보이지 않는 뇌를 눈으로 보게.

SeeBrain은 웹 브라우저에서 돌아가는 3D 뇌 아틀라스 뷰어입니다. FreeSurfer의
`fsaverage6` 피질 템플릿과 Brainstorm의 ICBM152 피질하 tessellation을
합쳐, Desikan-Killiany 파셀레이션을 피질 표면에 직접 페인팅한 실제 해부학
기반 인터랙티브 3D 모델을 제공합니다.

- 피질 클릭 → DK 영역 식별, 한국어 명칭·Brodmann·기능 노출
- 피질하·뇌간·소뇌 mesh 개별 hover/select
- 3-state cortex 토글 (솔리드 / 반투명 / 숨김) + 레이어별 가시성 트리
- MNI152 RAS direct 좌표계, camera.up = +Z

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/
```

Node 22+ 필요 (Vite / gltf-transform 요구사항).

## 구조

```
src/
  components/
    canvas/         React Three Fiber 씬 (BrainScene, BrainCortex, Subcortical, …)
    ui/             ControlPanel, InfoPanel, DkHoverLabel, MesoOverlay
  data/             brain-regions.ts (65개 region DB), dk-meta, dk-korean, dk-to-region
  stores/           Zustand store (brain-store.ts)
public/meshes/
  brain.glb         Meshopt 압축 GLB — pial + white + 17 subcortical primitives
  atlas.json        DK + subcortical 메타 사이드카
scripts/
  extract-subcortical.py   Brainstorm .mat → subcortical.json (Python / numpy)
  gifti-to-glb.mjs         GIfTI + annot + subcortical.json → brain.glb (Node)
  parse-annot.mjs          FreeSurfer .annot 파서
wiki/                      LLM-maintained 지식 베이스 — 의사결정·포맷·파이프라인
```

## 데이터 파이프라인 재생성 (optional)

`public/meshes/brain.glb`는 빌드 산출물이지만 레포에 포함되어 있어 바로 돌릴
수 있습니다. 원본 데이터로부터 재생성하려면:

1. 원본 자료 다운로드 → `tmp/`
   - [fsaverage6 GIfTI](https://osf.io/jzxyr/download) (OSF nilearn 미러, 8.4 MB)
   - [Desikan-Killiany annot (CBIG)](https://github.com/ThomasYeoLab/CBIG) —
     `fsaverage6/label/{lh,rh}.aparc.annot`
   - [Brainstorm ICBM152_2023b](https://neuroimage.usc.edu/bst/getupdate.php?t=ICBM152_2023b) (82 MB)

   상세 URL·라이선스는 [wiki/sources/external-data-sources.md](wiki/sources/external-data-sources.md) 참고.

2. 변환:
   ```bash
   /usr/bin/python3 scripts/extract-subcortical.py      # numpy, scipy 필요
   node scripts/gifti-to-glb.mjs
   ```

## 문서

- [AGENTS.md](AGENTS.md) — LLM 에이전트 작업 가이드 (CLAUDE.md 심볼릭 링크). Quick commands·아키텍처 맵·gotcha·boundaries
- [ROADMAP.md](ROADMAP.md) — 완료/단기/중기/장기 로드맵
- [wiki/](wiki/) — 엔티티·포맷·파이프라인·의사결정 지식 베이스
  - [wiki/index.md](wiki/index.md)부터 읽기 시작
  - [wiki/overview.md](wiki/overview.md) — 현 시스템 상태 synthesis
  - [wiki/log.md](wiki/log.md) — 시간순 작업 로그

## 기술 스택

| 레이어 | 선택 |
|---|---|
| 렌더링 | React Three Fiber + three.js 0.183 |
| 압축 | EXT_meshopt_compression (meshoptimizer) |
| 상태 | Zustand |
| 빌드 | Vite 8 |
| 포스트프로세싱 | @react-three/postprocessing (Bloom) |

## 라이선스

코드: MIT (예정). 원본 데이터의 라이선스는 각 소스 참고:
- FreeSurfer fsaverage6: FreeSurfer license (비상업 연구·교육 자유)
- Desikan-Killiany annot: CBIG MIT-like
- Brainstorm ICBM152_2023b: GPL v3 + ICBM152 2009 Asymmetric
