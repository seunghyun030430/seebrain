# SeeBrain — Project Philosophy & Agent Guide

## 핵심 철학

SeeBrain은 **인간 뇌의 3D 디지털 트윈**이다.
"보이지 않는 뇌를 눈으로 볼 수 있게" — 이것이 존재 이유다.

### 정확성이 최우선

- **해부학적 좌표계는 MNI152를 따른다.** 모든 뇌 영역의 위치, 크기, 연결은 실제 신경과학 데이터 기반이어야 한다.
- **뇌 형태는 실제 뇌처럼 보여야 한다.** 풍선, 공, 장난감이 아니다. 종열(longitudinal fissure)로 좌우 반구가 나뉘고, 표면에 이랑(gyri)과 고랑(sulci) 주름이 있는 호두 모양이어야 한다.
- **Three.js 좌표계 주의**: R3F에서 Y축=위(superior), Z축=앞(anterior). 내부 해부학 계산(x=lateral, y=AP, z=SI)과 Three.js 출력 사이에 반드시 축 변환 필요: `pos.setXYZ(i, x, z, -y)`.
- 뇌 영역 이름은 한국어(nameKo)와 영어(nameEn) 모두 지원한다.
- Brodmann area, 신경전달물질, 기능 설명은 신경과학 교과서 수준의 정확도를 목표로 한다.

### 멀티스케일 시맨틱 줌

3단계 스케일을 오가며 뇌를 탐색한다:

1. **Macro** — 65개 뇌 영역을 3D 공간에서 조망. 영역 간 연결(structural/functional) 시각화. 더블클릭으로 Meso 진입.
2. **Meso** — 선택한 영역의 피질 6층(Layer I~VI + 백질) 구조. 각 층별 뉴런 밀도, 신호 흐름, 활성화 패턴.
3. **Micro** (계획 중) — 개별 뉴런과 시냅스 수준. WebGPU 컴퓨트 셰이더 기반 뉴런 시뮬레이션.

### 기술 스택

| 레이어 | 기술 | 역할 |
|--------|------|------|
| 렌더링 | React Three Fiber (R3F) + Three.js | 3D 뇌 시각화 |
| UI | React 18 + TypeScript | 컨트롤 패널, 정보 패널 |
| 상태 | Zustand | 단일 진실 원천 (brain-store.ts) |
| 빌드 | Vite | HMR 개발, 프로덕션 번들링 |
| 포스트프로세싱 | @react-three/postprocessing | Bloom 글로우 효과 |
| 지오메트리 | Procedural (brain-geometry.ts) | FBM 노이즈 기반 피질 표면 |

## 아키텍처 — 레고 블록 구조

```
App.tsx
├── BrainScene.tsx (Canvas + 조명 + 포스트프로세싱)
│   ├── BrainCortex (프로시저럴 뇌 껍질 메쉬)
│   ├── BrainRegionMesh × 65 (각 뇌 영역)
│   ├── ConnectionLines (영역 간 연결선)
│   └── MesoView (피질 6층 — meso 스케일 전용)
├── ControlPanel.tsx (검색, 로브 토글, 시뮬레이션)
├── InfoPanel.tsx (선택된 영역 상세 정보)
└── MesoOverlay.tsx (meso 뷰 네비게이션 UI)
```

### 상태 흐름

```
사용자 인터랙션
    ↓
Zustand Store (brain-store.ts) — 단일 진실 원천
    ↓
모든 컴포넌트가 구독하여 반응적 업데이트
```

핵심 상태:
- `selectedRegion` / `hoveredRegion` — 선택/호버된 영역
- `viewScale: 'macro' | 'meso' | 'micro'` — 현재 줌 레벨
- `mesoRegion` — meso 뷰에서 보고 있는 영역
- `regionActivations: Map<string, number>` — 각 영역의 활성화 수준
- `visibleLobes: Set<Lobe>` — 표시할 엽(lobe) 필터

### 데이터 구조

`brain-regions.ts`에 65개 영역이 정의됨. 각 영역:
```typescript
{
  id: string,
  nameKo: string, nameEn: string,
  abbreviation: string,
  lobe: Lobe,
  brodmannAreas: number[],
  position: [x, y, z],     // MNI152 좌표
  size: [w, h, d],
  color: string,            // 엽별 색상
  connections: Connection[],
  functions: string[],
  neurotransmitters: string[],
  layerThickness: number[], // 피질 6층 두께
  defaultActivity: number,
}
```

## 코딩 규칙

### 반드시 지킬 것

1. **좌표계를 섞지 마라.** 해부학 계산은 (x=lateral, y=AP, z=SI), Three.js 출력은 (X, Y=up, Z=forward). 변환을 잊으면 뇌가 눕는다.
2. **Zustand store를 통해서만 상태를 변경하라.** 컴포넌트 로컬 state는 순수 UI용(애니메이션, 호버 등)으로만 쓴다.
3. **프로시저럴 지오메트리의 성능을 고려하라.** FBM 옥타브 수, 세그먼트 수는 GPU 부담에 직결. SwiftShader(소프트웨어 렌더러) 환경에서는 `?lowpoly=1` 쿼리 파라미터로 저해상도 모드 사용.
4. **한국어 우선.** UI 텍스트, 영역 이름, 설명은 한국어가 기본. 영어는 보조.

### 파일 역할

| 파일 | 역할 | 수정 시 주의 |
|------|------|-------------|
| `brain-store.ts` | 전역 상태 | 새 상태 추가 시 타입도 같이 업데이트 |
| `brain-regions.ts` | 65개 영역 데이터 | MNI152 좌표 정확도 확인 |
| `brain-geometry.ts` | 프로시저럴 메쉬 | 축 변환(Y↔Z), 성능 프로파일링 |
| `BrainScene.tsx` | 3D 씬 루트 | 조명 6개, Bloom, OrbitControls |
| `BrainRegionMesh.tsx` | 개별 영역 렌더링 | useFrame 퍼포먼스, 더블클릭→meso |
| `MesoView.tsx` | 피질 6층 뷰 | 층별 뉴런/신호 파티클 |
| `ConnectionLines.tsx` | 영역 간 연결 | Bezier 커브, 신호 파티클 |

## 향후 계획

- **Micro 스케일**: WebGPU 컴퓨트 셰이더로 개별 뉴런 시뮬레이션
- **실제 뇌 메쉬**: Brainder.org FreeSurfer OBJ 파일 로딩 (Desikan-Killiany atlas)
- **백질 섬유 시각화**: DTI 트랙토그래피 기반 fiber tract 렌더링
- **86개 영역 확장**: 현재 65개 → 소뇌 영역 추가
- **EEG/fMRI 데이터 연동**: 실시간 뇌 활동 시각화
