---
type: decision
id: D004
status: partial
date: 2026-04-17
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.85
sources_count: 1
sources:
  - "[[mesh-compression-options]]"
relations:
  uses:
    - "[[mesh-compression-options]]"
tags: [compression, performance, decision]
---

# D004 · Compression Plan — Meshopt 채택

## 상황

현재 `public/meshes/brain.glb` = **15.78 MB** 비압축. 로컬 개발은 무리 없지만, 배포 시 초기 네트워크 페이로드가 커서 LCP 지연.

구성:
- cortex pial + white 양반구 = 10 MB
- subcortical 17 구조 = 5.78 MB

## 결정

**Meshopt (`EXT_meshopt_compression`) + Quantize 전처리** 채택. Draco는 백업 옵션.

근거는 [[mesh-compression-options|Mesh Compression Options]]에 상세. 한 줄 요약: 비슷한 압축률에 디코더는 1/10 크기, 디코드 속도 5–10배. WebGPU·모바일 친화.

## 실행 계획

### 1. 의존성

```bash
npm install meshoptimizer
# @gltf-transform/core, @gltf-transform/functions, @gltf-transform/extensions 이미 있음
```

### 2. 빌드 파이프 확장

`scripts/gifti-to-glb.mjs` 끝부분 (GLB 쓰기 전):

```js
import { dedup, quantize } from '@gltf-transform/functions';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

// doc 완성 이후
await doc.transform(
  dedup(),
  quantize({
    quantizePosition: 14,
    quantizeNormal: 10,
    quantizeColor: 8,
    quantizeGeneric: 8,   // _REGION 커스텀 attribute
  }),
);

await MeshoptEncoder.ready;
doc.createExtension(EXTMeshoptCompression)
   .setRequired(true)
   .setEncoderOptions({
     method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
   });
```

### 3. 런타임 decoder 연결

`src/components/canvas/BrainCortex.tsx` (또는 Subcortical — 둘 중 먼저 로드되는 곳) 최상단:

```ts
import { MeshoptDecoder } from 'meshoptimizer';
import { useGLTF } from '@react-three/drei';

useGLTF.setMeshoptDecoder(MeshoptDecoder);
useGLTF.preload('/meshes/brain.glb');
```

Three.js `GLTFLoader`가 자동으로 EXT_meshopt_compression 확장을 감지하고 decoder를 호출.

### 4. 예상 결과

| 단계 | 용량 | gzip 후 |
|---|---|---|
| 현재 (float32) | 15.78 MB | ~8 MB |
| Quantize only | ~6 MB | ~4 MB |
| Quantize + Meshopt | **~2.5 MB** | **~1.8 MB** |

### 5. 검증

- 시각적 diff: quantize 전/후 스크린샷 픽셀 비교 → 해부학적 구별 불가 수준 기대 (position 0.008mm 오차)
- `brain.glb` 크기 체크
- LCP / decode 시간 측정: Performance API → `transferStart` ~ `requestStart`

## 리스크

- **gltf-transform `quantize()`**는 `KHR_mesh_quantization` 확장 자동 추가. Three.js GLTFLoader가 이 확장도 지원하는지 재확인 필요 (대개 OK)
- `onBeforeCompile` 기반 셰이더가 quantized attribute (uint8 color, int16 position)과 호환되는지 확인 — Three.js가 내부에서 float으로 재캐스팅해주지만, 직접 작성한 커스텀 셰이더에서 문제 가능
- Meshopt의 primitive `extras.regionId`는 압축과 무관하게 유지됨 (확인 필요)

## Fallback 조건

다음 경우 Draco로 전환:
- Meshopt decoder가 특정 브라우저에서 작동 안 함 (모바일 Safari 오래된 버전 등)
- gltf-transform 전처리에서 `_REGION` custom attribute 손실됨

## 상태

**부분 적용 완료 (2026-04-17)**. Meshopt 단독 사용, Quantize 프리패스는 보류.

### 실제 결과
- **GLB 크기**: 15.78 MB → **7.49 MB** (52% 축소, 2.1×)
- 시각 회귀: 0. 피질 DK 색 페인팅·sulcal shading·피질하 17개 mesh 모두 그대로
- 런타임: `useGLTF('/meshes/brain.glb', false, true)` — drei가 MeshoptDecoder 자동 등록
- gzip 후 네트워크 전송 ≈ ~4MB 추정

### Quantize가 왜 보류됐나

`quantize()` + `@gltf-transform/functions`의 `prune` 부산물이 문제를 일으킴:

1. `quantize()`는 positions를 `[0, 2^14-1]` 정수로 만들고, 역정규화용 transform을 **per-mesh node에 추가**
2. `dedup()`은 좌/우 쌍의 균일 색 COLOR_0 accessor를 공유 시도 — vertex count가 다른데 공유되면 렌더 깨짐
3. `prune`은 63개 accessor를 "unused"로 제거. `_REGION` 커스텀 attribute + extras 기반 regionId 연결이 추적되지 않아 오판됨

우리 React 컴포넌트(`BrainCortex`, `Subcortical`)는 `gltf.scene.traverse`로 geometry만 꺼내 새 `<mesh>` 아래 두는 구조라, parent node의 dequantization transform이 소실됨. `matrixWorld`를 bake하려 했지만 quantized int 값을 float처럼 곱해 더 망가짐.

### 추가 압축 얻고 싶을 때 (TODO)

3가지 경로 중 하나 선택 필요:

1. **`<primitive object={gltf.scene.clone()}/>` 로 교체** — 전체 씬 통째로 렌더. Node transform 자동 적용. 단, primitive별 material/클릭 등 제어를 scene traverse로 재구성 필요
2. **Quantization 후 dequantize baking 수작업** — GLTFLoader가 `KHR_mesh_quantization`을 dequantize한 **이후** (즉 extension plugin이 positions를 float로 복원한 후)에 matrixWorld를 apply. `GLTFLoader.register(DRACOLoader)` 비슷한 경로에서 dequantize를 확정시킬 수 있는지 확인 필요
3. **Position만 quantize 제외** — normal/color/generic만 양자화. Meshopt이 positions까지 인코딩하므로 ~5.5MB 추정 (현재 7.49 → ~27% 추가 감소)

지금은 이 복잡도가 감소분(4~5MB)에 비해 과하다 판단. 7.49MB gzip 후 ~4MB는 배포 수용 가능 범위.

## 참고

- [[mesh-compression-options|Mesh Compression Options]]
- [gltf-transform 문서](https://gltf-transform.dev/)
- [Meshopt gltfpack 예제](https://github.com/zeux/meshoptimizer/tree/master/gltf)
