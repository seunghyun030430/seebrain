---
type: decision
id: D005
status: active
date: 2026-04-21
updated: 2026-04-21
last_confirmed: 2026-04-21
confidence: 0.9
sources_count: 6
sources:
  - "https://www.npmjs.com/package/3dmol"
  - "https://www.npmjs.com/package/molstar"
  - "https://www.npmjs.com/package/ngl"
  - "https://github.com/molstar/molstar/issues/226"
  - "https://3dmol.csb.pitt.edu/doc/tutorial-embeddable.html"
  - "https://iupac.github.io/WFChemCookbook/datasources/pubchem_pugrest1.html"
tags: [molecule-viewer, dependency, ui, decision]
---

# D005 · Molecule Viewer — 3Dmol.js 채택

## 상황

신경전달물질 패널에서 "화학식 3D 렌더링" 뷰 모달 추가 요청. 대상은 33종 신경전달물질:
- 27종 소분자 (dopamine, GABA, serotonin 등) — PubChem에 3D SDF 있음
- 6종 대형 펩타이드 (β-endorphin, CRH, orexin, NPY, VIP, galanin) — PubChem에 3D 없음 → PDB fallback 필요

기존 스택: React 19 + R3F v9 + three.js 0.183 + TypeScript + Vite. MIT.

## 비교 검토 (2026-04 기준)

| 옵션 | 번들(gzip) | 유지보수 | SDF | PDB | TS | 비고 |
|------|-----------|---------|-----|-----|-----|------|
| **3Dmol.js** v2.5.4 (2026-01) | ~180 KB | 활발 (issue #636 context 공유) | 1급 | 1급 | ✓ | 자체 WebGL canvas (R3F와 분리) |
| **Mol\*** v5.8.0 (2026-04) | ~2 MB | 가장 활발 | 2급 | 1급 | ✓ | PDB 거대분자가 happy path — 소분자엔 과함. React 래퍼(`molstar-react`) 2023년 이후 방치 |
| **NGL** v2.4.0 (2024-09) | ~300 KB | GitHub 마지막 릴리스 2016, 205 오픈 이슈 — **사실상 미유지** | 1급 | 1급 | ✓ | RCSB도 Mol\*로 이주 |
| **R3F 자작 + openchemlib** | +200 KB | 직접 관리 | 파서 직접 | 없음 | ✓ | 펩타이드 cartoon 불가 → 대형 펩타이드 stick-only로 추함 |

## 결정

**3Dmol.js 채택.**

### 이유

1. **번들 최소** — 소분자 40개 모달이 목적인데 Mol\*의 2 MB는 과투자. 지연 import(`import('3dmol')`)로 모달 열 때만 580 KB 다운로드.
2. **SDF 1급 시민** — PubChem URL을 `addModel(data, 'sdf')`에 바로 먹임. 별도 파싱 없음.
3. **PDB fallback 동일 API** — 펩타이드 6종은 RCSB에서 PDB 가져와 `addModel(data, 'pdb')` 같은 코드 경로. Cartoon/ribbon 스타일 무료.
4. **R3F와 간섭 없음** — 별도 `<div>` + 별도 WebGL context. Portal로 body에 모달을 그려서 ControlPanel의 `backdrop-filter`가 만드는 containing block 이슈도 회피([컴포넌트 주석](src/components/ui/MoleculeModal.tsx) 참조).

### Reject 이유 요약

- **Mol\*** — 거대분자 PDB가 주특기. 도파민·GABA처럼 20원자짜리 분자엔 10배 오버헤드.
- **NGL** — 죽어감. RCSB 본진이 Mol\*로 떠났고 releases가 2016년 멈춤.
- **자작** — dep 0의 매력 있으나 cartoon/ribbon 없이는 orexin·VIP 같은 30aa 펩타이드를 봐줄 만하게 그릴 수 없음. 1~2일 구현 ≫ dep 1개.

## 구현 메모

- 소스 우선순위: `pubchemCid` → `pdbId` → "구조 미제공"
- PubChem 3D 실패 시 2D SDF로 graceful fallback (coplanar지만 파싱은 됨)
- 스타일 4종: 볼·스틱(기본, 소분자) / 스틱 / 공간 채움 / 리본(기본, 펩타이드)
- 리본 스타일은 SDF엔 무의미하므로 PDB 로드시만 표시
- 캐시: `Map<cacheKey, LoadedStructure>` — 세션 내 재-fetch 방지
- Galanin은 단독 구조 없음 → `7WQ3` (GALR1 수용체 결합) 사용, note에 명시

## 후속

- 6종 펩타이드 PDB ID 큐레이션: `2026-04-21` 완료 (`6TUB`, `1GO9`, `1R02`, `1RON`, `2RRI`, `7WQ3`)
- 추후 옵션: surface 렌더 (리셉터 결합 가시화), multi-model animation (NMR 앙상블)

## 확인 수순

```bash
pnpm dev
# → 분자 탭 → Dopamine row의 🧪 버튼 → 3D ball-and-stick
# → Orexin row의 🧪 → PDB 리본 구조 (두 disulfide bond 가시)
```
