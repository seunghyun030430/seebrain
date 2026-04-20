---
type: concept
aka: [annot, aparc.annot, FreeSurfer annotation]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.95
sources_count: 0
tags: [format, parcellation, parser]
---

# FreeSurfer Annot Format (`.annot`)

FreeSurfer의 피질 파셀레이션 포맷. vertex별 영역 라벨 + Color Lookup Table(CTAB)을 담는 바이너리 파일. Big-endian.

## 파일 구조 (Version 2 CTAB, 현재 표준)

```
┌─────────────────────────────────────────────────────────────┐
│ int32_be   numVertices                                      │
│ (vertexId:int32, rgbaLabel:int32) × numVertices             │  ← 8 × N 바이트
│ int32_be   hasCtab       = 1  (CTAB present)                │
│ int32_be   ctabVersion   = -2 (version 2)                   │
│ int32_be   maxStructIndex                                   │
│ int32_be   fnameLen                                         │
│ char       fname[fnameLen]  (CTAB 원본 파일 이름, 무시 가능) │
│ int32_be   numEntries                                       │
│ numEntries ×                                                │
│   int32_be  structIndex                                     │
│   int32_be  nameLen                                         │
│   char      name[nameLen]   (null-terminated)               │
│   int32_be  r                                               │
│   int32_be  g                                               │
│   int32_be  b                                               │
│   int32_be  flag         (alpha, 대개 0)                    │
└─────────────────────────────────────────────────────────────┘
```

### 함정 — Tag/Version 읽기

많은 문서에서 "tag = -2"로 설명하지만 실제 파일에서 vertex 블록 직후 int32는 **`1`**. 이어서 `-2`가 나온다.

- 첫 int32 = `1` → CTAB 존재 플래그 (0이면 CTAB 없음)
- 둘째 int32 = `-2` → CTAB 버전 (음수 = version 2, 양수 = version 1 — 서로 레이아웃 다름)

우리 파서가 이걸 `tag === -2`로 오해하고 있다가 고쳤음. 히스토리는 `scripts/parse-annot.mjs`.

### 함정 — per-vertex 라벨은 RGBA-packed

`rgbaLabel` 32bit = `r | (g<<8) | (b<<16) | (flag<<24)`. **structIndex가 아님**. 라벨을 해석하려면:

1. CTAB에서 각 엔트리의 RGBA 정수를 계산
2. vertex의 rgbaLabel을 CTAB의 엔트리와 매칭해 structIndex 획득

구현:
```js
const byRgba = new Map(entries.map(e => [e.rgba, e]));
for (let i = 0; i < N; i++) {
  const entry = byRgba.get(vertexLabels[i] >>> 0);
  // entry.structIndex, entry.name, entry.r/g/b
}
```

## 우리 파서

`scripts/parse-annot.mjs` 단일 ESM 모듈. 주요 API:

```js
const annot = parseAnnot('tmp/lh.aparc.annot');
// annot.numVertices      = 40962
// annot.vertexLabels     = Int32Array[40962]  (RGBA-packed 라벨)
// annot.entries          = [{ structIndex, name, r, g, b, a, rgba }, ...]
// annot.byRgba           = Map<rgba, entry>
```

테스트 CLI:
```bash
node scripts/parse-annot.mjs tmp/lh.aparc.annot
# Vertices: 40962  Entries: 36
# [ 0] unknown        rgb(25,5,25)    3379 verts
# [28] superiorfrontal rgb(20,220,160) 3038 verts
# ...
```

## 어떤 아틀라스가 이 포맷을 쓰나

FreeSurfer가 제공·호환하는 모든 cortical parcellation:

- **`?h.aparc.annot`** — [[desikan-killiany-atlas|Desikan-Killiany]] (SeeBrain이 사용)
- **`?h.aparc.a2009s.annot`** — Destrieux (74 영역)
- **`?h.aparc.DKTatlas.annot`** — DKT (DK 변종)
- **Schaefer 100/400/1000** — 동일 포맷으로 재배포
- **Yeo 7/17 networks**

같은 파서로 모두 읽힘.

## 참고

- FreeSurfer 포맷 개요: [FreeSurfer Wiki — FileFormats](https://surfer.nmr.mgh.harvard.edu/fswiki/FsTutorial/AnatomicalROI)
- Python 레퍼런스 구현: [nibabel.freesurfer.io.read_annot](https://nipy.org/nibabel/reference/nibabel.freesurfer.io.html)
- 내부 관련: [[desikan-killiany-atlas|Desikan-Killiany Atlas]], [[asset-pipeline|Asset Pipeline]]
