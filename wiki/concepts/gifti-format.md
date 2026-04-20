---
type: concept
aka: [GIfTI, .gii]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.95
sources_count: 0
tags: [format, neuroimaging, parser]
---

# GIfTI Format

NITRC에서 표준화한 표면·표면-스칼라 교환 포맷. `.gii` 확장자. XML + base64-인코딩된 바이너리 데이터 배열. FreeSurfer·MNE·FSL·nilearn이 공통으로 지원.

## 핵심 사실

- **컨테이너**: XML. DOCTYPE은 `gifti.projects.nitrc.org/gifti.dtd`
- **루트**: `<GIFTI Version="1.0" NumberOfDataArrays="N">`
- **데이터**: N개의 `<DataArray>` 요소. 각각 자기 `<Data>` 문자열에 base64로 인코딩된 값 배열
- **공통 Intent**:
  - `NIFTI_INTENT_POINTSET` — vertex 좌표 (float32, Dim0=N verts × Dim1=3)
  - `NIFTI_INTENT_TRIANGLE` — face index (int32, Dim0=N tris × Dim1=3, **0-indexed**)
  - `NIFTI_INTENT_SHAPE` / `NIFTI_INTENT_NONE` — per-vertex scalar (sulc, curv 등)
- **DataType**: `NIFTI_TYPE_FLOAT32`, `NIFTI_TYPE_INT32`, `NIFTI_TYPE_UINT32` 등

## 인코딩

`Encoding` attribute가 세 가지:

| 값 | 의미 |
|---|---|
| `ASCII` | 값을 텍스트로 나열 (드물게 쓰임) |
| `Base64Binary` | base64 decoded = 바이너리 그대로 |
| `GZipBase64Binary` | **이름은 gzip이지만 실제로는 zlib-wrapped deflate** — 우리가 쓰는 fsaverage6 파일이 이것 |
| `ExternalFileBinary` | `<DataArray>` 외부 파일 참조 |

### "GZipBase64Binary" 함정

GIfTI 명세상 `GZipBase64Binary`는 애매하게 정의돼 있는데, 대부분의 구현(FreeSurfer, nilearn 등)은 **zlib 헤더**를 쓴다 (RFC 1950). Node의 `gunzipSync`는 **gzip 파일 포맷** (RFC 1952, magic bytes `1f 8b`)만 읽으므로 이걸 쓰면 `incorrect header check` 오류.

정답:
```js
import { inflateSync } from 'node:zlib';
const decompressed = inflateSync(base64Decoded);
```

우리 구현은 `inflateSync` 시도 후 실패하면 `gunzipSync` fallback: `scripts/gifti-to-glb.mjs:loadGii`.

## 우리가 읽는 fsaverage6 GIfTI 예

```
pial_left.gii.gz   →   gzip 압축 래퍼 (이건 진짜 gzip)
  XML 내부:
    DataArray[0] Intent=POINTSET DataType=FLOAT32 Dim0=40962 Dim1=3
                 Encoding=GZipBase64Binary  (zlib-deflate)
    DataArray[1] Intent=TRIANGLE DataType=INT32  Dim0=81920 Dim1=3
                 Encoding=GZipBase64Binary
```

두 단계 decompression:
1. 파일 전체는 gzip (`.gii.gz`) → `gunzip` → XML
2. XML 안의 각 `<Data>`는 base64 → zlib inflate → Float32Array/Int32Array

## 파서 구현 요약

`scripts/gifti-to-glb.mjs:loadGii`:

```js
function loadGii(path) {
  const xml = gunzipSync(readFileSync(path)).toString('utf8');
  const arrays = xmlParser.parse(xml).GIFTI.DataArray;  // []|{}
  const result = {};
  for (const arr of asArray(arrays)) {
    let bin = Buffer.from(arr.Data, 'base64');
    if (arr.Encoding === 'GZipBase64Binary') {
      try { bin = inflateSync(bin); }        // zlib first
      catch { bin = gunzipSync(bin); }       // rarely: true gzip
    }
    const typed = dtypeMap[arr.DataType](bin);  // Float32Array | Int32Array | ...
    result[arr.Intent] = { data: typed, dim0: arr.Dim0, dim1: arr.Dim1 };
  }
  return result;
}
```

## 좌표계 & 단위

GIfTI는 좌표계를 강제하지 않지만, fsaverage6의 pial/white는 MNI152 RAS mm임이 관례적으로 보장. 우리는 그대로 믿고 `×0.1`만 해서 scene 단위로 매핑. [[coordinate-systems|Coordinate Systems]] 참고.

## 참고

- 공식 스펙: [GIfTI 1.0 Specification](https://www.nitrc.org/frs/download.php/2871/GIFTI_Surface_Format.pdf)
- DTD: `http://gifti.projects.nitrc.org/gifti.dtd`
- 내부 관련: [[fsaverage6]], [[asset-pipeline|Asset Pipeline]]
