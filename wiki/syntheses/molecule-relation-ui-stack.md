---
type: synthesis
id: S-molrel-ui-stack
status: active
date: 2026-04-21
updated: 2026-04-21
last_confirmed: 2026-04-21
confidence: 0.9
sources_count: 7
sources:
  - "[[005-molecule-viewer-3dmol]]"
  - "https://3dmol.csb.pitt.edu/doc/tutorial-embeddable.html"
  - "https://github.com/vasturiano/react-force-graph"
  - "https://reactrouter.com/"
  - "https://docs.pmnd.rs/zustand/integrations/persisting-store-data"
  - "https://iupac.github.io/WFChemCookbook/datasources/pubchem_pugrest1.html"
  - "https://www.rcsb.org/docs/programmatic-access/file-download-services"
relations:
  uses:
    - "[[005-molecule-viewer-3dmol]]"
tags: [ui, library, 3dmol, react-router, zustand, force-graph, synthesis]
---

# 분자 뷰어 + 관계도 UI 스택 — 라이브러리·기법 요약

신경전달물질 3D 분자 뷰어와 관계도 페이지를 구현하면서 사용한 라이브러리와
기법을 한 문서에 모아 둔다. 다음 사람이 비슷한 UI를 짤 때 같은 함정을
다시 파지 않도록.

---

## 1. 3Dmol.js — 분자 3D 렌더링

### 왜 선택

D005에 상세. 요약: 번들 ~180KB gzipped (Mol\*의 1/10), SDF/PDB 1급 지원,
TS 타입 포함, 활발히 유지보수. 우리 쓰임새(소분자 위주 + 소수의 펩타이드)에
딱 맞음.

### 지연 로드 패턴

main bundle 오염을 피하려고 모달/타일 컴포넌트가 실제로 열릴 때만
dynamic import:

```ts
const [structure, mod] = await Promise.all([
  fetchStructure(source),
  import('3dmol'),
]);
const $3Dmol = (mod as any).default ?? mod;  // UMD interop
const viewer = $3Dmol.createViewer(hostDiv, { backgroundColor: 'rgb(14,17,22)' });
viewer.addModel(structure.data, structure.format);
viewer.zoomTo();
viewer.render();
```

### 스타일 API

`setStyle({selector}, {styleSpec})`는 **대체(replace)**, `addStyle`는 **누적(append)**.
교과서식 리본 표현은 두 호출을 조합:

```ts
// 백본은 cartoon, 측쇄만 stick — disulfide·Phe 페닐 등 가시화
viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
viewer.addStyle(
  { not: { atom: ['N', 'C', 'O', 'H', 'HN', 'HA', 'CA'] } },
  { stick: { radius: 0.14, colorscheme: 'Jmol' } },
);
```

`colorscheme: 'Jmol'`는 CPK 색 (C 회색, O 빨강, N 파랑, S 노랑).

### 스크롤 줌 방향 반전

3Dmol 기본은 wheel up = zoom in. 사용자 기대와 반대일 때 **capture phase**
리스너로 선점해서 기본 핸들러를 `stopImmediatePropagation`으로 차단:

```ts
const handler = (e: WheelEvent) => {
  e.preventDefault();
  e.stopImmediatePropagation();
  const factor = e.deltaY > 0 ? 1.1 : 1 / 1.1;
  viewer.zoom(factor);
};
host.addEventListener('wheel', handler, { capture: true, passive: false });
```

일반(bubble-phase) 리스너로는 3Dmol의 기본 핸들러가 이미 실행된 뒤라
무효. `{ capture: true }`가 핵심.

### GL 컨텍스트 한계

브라우저는 페이지당 WebGL 컨텍스트 ≈16개로 제한. 갤러리/허브 뷰가 타일
수를 제한하는 이유(HUB_MAX_NEIGHBORS = 8). 초과 시 가장 오래된 컨텍스트가
강제로 파기돼 다른 뷰어까지 터짐.

---

## 2. react-force-graph-2d — 관계 그래프

### 내부 구조

d3-force 시뮬레이션 + HTML Canvas 렌더. DOM 노드 생성 없어 33개 노드는
물론 수백 개도 60fps. `force-graph` 핵심을 React로 래핑한 얇은 레이어.

### 레이아웃을 건드리지 않고 필터링

**안티패턴**: 관계 유형 토글 시 `graphData.links`에서 링크를 빼버리면
force-graph가 시뮬레이션을 매번 재가열(reheat)해 반발력만 누적되는
상황에서 노드가 계속 드리프트.

**해결**: `linkVisibility={(l) => enabledTypes.has(l.type)}`로 시각만
감추고 force 계산에는 참여. 레이아웃 불변.

```tsx
<ForceGraph2D
  linkVisibility={(l) => enabledTypes.has(l.type)}
  linkWidth={(l) => enabledTypes.has(l.type) ? (hl.has(l) ? 2.4 : 1) : 0}
  linkDirectionalArrowLength={(l) =>
    enabledTypes.has(l.type) && isDirected(l.type) ? 5 : 0
  }
/>
```

### d3Force 런타임 튜닝

사용자 슬라이더가 `distance`·`strength`를 조정할 때 force 객체를 얻어
재설정 후 reheat:

```ts
const fg = fgRef.current!;
const linkForce = fg.d3Force('link') as { distance?: (d:number)=>unknown };
const chargeForce = fg.d3Force('charge') as { strength?: (s:number)=>unknown };
linkForce.distance?.(linkDistance);
chargeForce.strength?.(charge);
fg.d3ReheatSimulation();
```

### 드래그 고정(pin)

`onNodeDragEnd`에서 `n.fx = n.x; n.fy = n.y`로 채우면 d3-force가 해당
노드를 고정 위치로 취급. 슬라이더 변경 등으로 **재배치**가 필요할 땐
`fx = fy = null`로 풀어주고 reheat. (ESLint `react-hooks/immutability`가
이 mutation을 경고하지만 d3-force 설계상 의도된 패턴 — disable 주석.)

### 커스텀 라벨과 툴팁

`nodeLabel`/`linkLabel`는 문자열 반환 시 innerHTML로 들어감 — 기본 툴팁은
흰 배경이라 다크 테마에선 안 보임. 인라인 스타일 감싼 HTML을 반환해
외관 직접 제어:

```ts
linkLabel={(l) => `<div style="color:#fff;background:rgba(20,24,34,0.95);
  padding:6px 10px;border-radius:6px;...">
  <b style="color:${RELATION_COLOR[l.type]}">${RELATION_LABEL[l.type]}</b>
  ...
</div>`}
```

### 좌표 변환

- `fg.graph2ScreenCoords(worldX, worldY) → {x, y}` — 월드 → 캔버스 픽셀
- `fg.screen2GraphCoords(x, y) → {x, y}` — 역변환
- `fg.zoom(factor?, duration?)` — factor 생략 시 현재 줌 읽기
- `fg.centerAt(x?, y?, ms?)` — 카메라 중심 get/set
- `fg.getGraphBbox()` — 시뮬레이션 결과 bbox
- `fg.zoomToFit(durationMs, padding)` — bbox에 카메라 맞춤

### `ref` 타입

```ts
const fgRef = useRef<
  ForceGraphMethods<NodeDatum, LinkDatum> | undefined
>(undefined);
```

`null` 대신 `undefined`. 라이브러리 TS 정의 때문.

---

## 3. React Router — URL-as-state

### 왜 Zustand 상태 대신 router?

"별도 페이지"는 UX 계약이 새로고침·북마크·브라우저 뒤로가기까지 포함.
Zustand `appView` 스위치로는 URL이 `/`에 머물러 이 계약 못 지킴.
`react-router-dom`의 비용(~12KB gzipped) 대비 이득이 크다고 판단.

### 최소 셋업

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<BrainView />} />
    <Route path="/relations" element={<RelationsView />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
</BrowserRouter>
```

`useNavigate()` 훅으로 프로그래매틱 이동:

```ts
const navigate = useNavigate();
navigate('/relations');   // 버튼 클릭 시
```

Vite 개발 서버는 SPA fallback이 기본. 프로덕션 배포 시 `/relations` 새로고침
→ 서버가 `index.html` 반환하도록 rewrite 필요 (Vercel·Netlify는 자동, 직접
Nginx면 `try_files $uri /index.html;`).

---

## 4. Zustand persist — localStorage 영속화

### 구조

`zustand/middleware`의 `persist`를 중간에 끼워 setter 호출 때마다
localStorage에 JSON 직렬화.

```ts
export const useBrainStore = create<BrainState>()(
  persist(
    (set) => ({ ...stateAndActions }),
    {
      name: 'seebrain-prefs',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cortexMode: state.cortexMode,
        graphNodeScale: state.graphNodeScale,
        // ... 사용자 설정만
      }),
      version: 1,
    },
  ),
);
```

### partialize의 역할

`Set<Lobe>`·`Map<string, OverlayDataset>` 등은 JSON으로 왕복 불가(깨짐).
런타임 대용량 상태(선택된 region, 오버레이 데이터)도 저장 불필요.
`partialize`로 **저장 대상만** 추려 내보냄.

### TS 사용 시 주의

`create<State>()(middleware(creator))` **이중 호출** 형태가 필요.
`create<State>(middleware(creator))` 쓰면 타입 추론 깨짐 — 공식 문서
권장 패턴.

### 버전 관리

`version: 1`로 시작. 스키마 변경 시 `migrate` 함수로 이전 JSON을 신규
shape로 마이그레이션.

---

## 5. PubChem PUG REST — 분자 데이터 소스

무료·키 없음. 주요 엔드포인트:

| 용도 | URL |
|------|-----|
| 3D SDF | `/compound/cid/{CID}/record/SDF?record_type=3d` |
| 2D SDF fallback | `/compound/cid/{CID}/record/SDF?record_type=2d` |
| 2D PNG | `/compound/cid/{CID}/PNG?image_size=300x300` |
| 분자식·분자량 | `/compound/cid/{CID}/property/MolecularFormula,MolecularWeight/JSON` |
| 이름으로 CID 조회 | `/compound/name/{URI-encoded}/cids/JSON` |

베이스: `https://pubchem.ncbi.nlm.nih.gov/rest/pug`.

### 주의

1. **3D 좌표 없는 화합물 많음** — 대형 펩타이드, 많은 신경펩타이드.
   404 반환. 2D fallback 또는 PDB로 우회.
2. **CID 신뢰도** — "CID 5311101 is enkephalin"처럼 메모리로 쓰면 틀림
   (그건 fluticasone). 항상 `/description/JSON`로 실제 title 확인.
3. **Rate limit** — 공개 서비스라 초당 수 요청 이상 연타 지양. 우리는
   `Map` 캐시로 세션 내 재요청 방지.

---

## 6. RCSB PDB — 펩타이드 fallback

대형 펩타이드는 PubChem에 3D 없음. RCSB의 PDB 파일 직접 fetch:

```
https://files.rcsb.org/view/{PDB_ID}.pdb
```

4자 ID 대문자. 예: `1R02` (Orexin-A NMR), `6TUB` (β-endorphin 섬유),
`7WQ3` (galanin-GALR1 복합체).

3Dmol에 그대로 넣으면 자동 파싱:

```ts
viewer.addModel(pdbText, 'pdb');
viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
```

### PDB ID 찾기의 함정

AI에게 "이 펩타이드의 PDB ID는?"라고 물으면 그럴듯한 4자 코드를 지어낸다.
실제로 RCSB에 없는 경우가 많음. 반드시 `https://www.rcsb.org/structure/{ID}`로
존재 확인. 없으면 "수용체 결합 복합체라도 OK" 같은 완화된 조건으로 재검색.

---

## 7. React 패턴들

### Portal로 backdrop-filter containing block 탈출

`backdrop-filter: blur(...)`를 쓰는 요소는 자식의 `position: fixed`에 대해
containing block이 된다. 결과: 모달이 뷰포트가 아니라 패널 박스 크기로
잡힘.

```tsx
return createPortal(
  <div style={{ position: 'fixed', inset: 0, zIndex: ... }}>...</div>,
  document.body,
);
```

body 직속으로 쏘아 올려 containing block 우회.

### drei `<Html>` z-index 충돌

`@react-three/drei`의 `<Html>`는 라벨을 z-index ~15,024,583 (의도적 초대형)에
그린다. 일반 z-index 200 모달은 이 라벨에 덮임. 모달 z-index를
`20_000_000`으로 올려야 깨끗하게 위에 뜸. 관찰 결과이지 공식 문서에 없는
버전-의존적 값 — 드레이 업데이트 시 재확인 필요.

### DOM mutation으로 60fps 추적 오버레이

"허브 뷰"에서 선택 노드 + 이웃을 그래프 위 3D 타일로 띄울 때:

- React 리렌더로 매 프레임 타일 위치 업데이트하면 state churn.
- 대신 `ref.current.style.transform`을 `requestAnimationFrame`에서 직접
  변경. React는 레이아웃에 관여 안 함.

```ts
const tileRefs = useRef(new Map<string, HTMLDivElement>());
useEffect(() => {
  let raf = 0;
  const tick = () => {
    for (const n of hubNodes) {
      const el = tileRefs.current.get(n.id);
      if (!el || n.x == null) continue;
      const s = fg.graph2ScreenCoords(n.x, n.y);
      el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}, [hubNodes]);
```

`willChange: 'transform'`를 CSS로 걸어 두면 브라우저가 해당 레이어를
compositor로 올려 GPU 가속.

### ResizeObserver로 정적 오버레이 좌표 계산

갤러리 타일 간 SVG 연결선은 rAF까지 필요 없음 — 타일이 새로 레이아웃될
때만 갱신되면 됨. `ResizeObserver`를 타일 하나하나에 붙여 bounding rect
변화 시에만 setState:

```ts
const ro = new ResizeObserver(() => {
  const next = new Map();
  for (const [id, el] of tileRefs.current) {
    const r = el.getBoundingClientRect();
    next.set(id, { x: r.left - gridR.left + r.width/2, y: ... });
  }
  setTileCenters(next);
});
```

---

## 8. 하위 호환 메모

- **React 19 엄격 규칙** — `react-hooks/immutability`·`react-hooks/purity`·
  `react-hooks/set-state-in-effect`가 새로 추가돼 d3-force 스타일의 직접
  mutation이 경고됨. disable-next-line으로 **의도**를 주석과 함께 표시.
- **3Dmol UMD 번들** — Vite가 import하면 `default` 래핑 형태로 들어옴.
  `(mod as any).default ?? mod` 패턴으로 양쪽 대응.
- **Zustand persist v5** — `createJSONStorage(() => localStorage)` 형태가
  v4와 다름. 과거 코드 카피 시 확인.

---

## 9. 같이 읽을 것

- [[005-molecule-viewer-3dmol]] — 3Dmol vs Mol\*/NGL 비교표와 선정 근거
- [CLAUDE.md](../../CLAUDE.md) — 프로젝트 규칙 (새 dep는 "Ask first")
- 소스 코드
  - `src/components/ui/MoleculeModal.tsx`
  - `src/components/ui/MoleculeTile.tsx`
  - `src/components/ui/RelationGraphPage.tsx`
  - `src/utils/molecule-source.ts` — 공유 fetch·스타일 헬퍼
  - `src/stores/brain-store.ts` — persist 미들웨어 사용처
  - `src/App.tsx` — 라우터 셋업
