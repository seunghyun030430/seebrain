---
type: concept
aka: [Draco, Meshopt, KHR_draco_mesh_compression, EXT_meshopt_compression]
updated: 2026-04-17
last_confirmed: 2026-04-17
confidence: 0.85
sources_count: 0
tags: [compression, glb, performance]
---

# Mesh Compression Options

GLB를 웹에 배포할 때 사실상 표준 두 가지: Draco와 Meshopt. 둘 다 glTF 2.0 확장으로 명세화되어 있고 Three.js `GLTFLoader`가 decoder를 plug-in하면 자동으로 해독한다.

## 개요 비교

| 항목 | **Draco** (`KHR_draco_mesh_compression`) | **Meshopt** (`EXT_meshopt_compression`) |
|---|---|---|
| 개발 | Google | zeux (meshoptimizer) |
| 연도 | 2017 | 2019 |
| 기법 | 엔트로피 코딩 + 양자화 (edge-breaker) | vertex stream 재정렬 + index delta + 양자화 |
| 압축률 | 5–10× | 5–10× (Draco와 비등, 가끔 더 좋음) |
| 디코더 크기 (WASM) | ~200 KB | ~20 KB |
| 디코드 속도 | 보통 | **5–10× 빠름** |
| GPU 업로드 적합성 | decode 후 별도 버퍼 업로드 | vertex 버퍼를 그대로 GPU로 전송 가능 (더 효율적) |
| WebGPU 친화 | △ | ○ |
| 업계 채택 | 오래됨, 많음 | 최근 급증 (Blender, gltfpack, Three.js 공식 예제) |

**결론 (SeeBrain 권장)**: Meshopt. [[004-compression-plan|D004]].

## 양자화 (Quantization)

별개 개념이지만 두 압축 모두와 조합 가능. `@gltf-transform/functions`의 `quantize()` 프리-패스.

| attribute | float32 | 양자화 권장 | 정밀도 손실 |
|---|---|---|---|
| POSITION | 32-bit | 14-bit | ±70mm 범위에서 0.008mm. 무시 가능 |
| NORMAL | 32-bit | 10-bit (octahedral) | 각도 오차 ~0.5° |
| COLOR_0 | 32-bit | 8-bit uint | 색 256단계 — sRGB 수준 |
| _REGION 커스텀 | 32-bit float | 8-bit uint | 정수 0–35 표현에 충분 |
| UV, TANGENT 등 | 32-bit | 16-bit | UV는 해상도 의존 |

조합: **Quantize → Meshopt**. quantize만으로도 30–40% 줄고, 그 위에 Meshopt 걸면 5×.

## 계획: 현재 15.78MB → 예상 2.5–3.5MB

상세 코드와 예상 결과는 [[004-compression-plan|D004 · Compression Plan]]. 요약:

1. 설치: `npm i meshoptimizer` (이미 `@gltf-transform/*`는 있음)
2. 변환 파이프에 추가:
   ```js
   import { dedup, quantize } from '@gltf-transform/functions';
   import { EXTMeshoptCompression } from '@gltf-transform/extensions';
   await doc.transform(dedup(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeGeneric: 8 }));
   doc.createExtension(EXTMeshoptCompression).setRequired(true);
   ```
3. 런타임 (`BrainCortex.tsx` / `Subcortical.tsx` 중 먼저 import 되는 곳):
   ```ts
   import { MeshoptDecoder } from 'meshoptimizer';
   useGLTF.setMeshoptDecoder(MeshoptDecoder);
   ```

## 참고

- Draco: [Google Draco](https://google.github.io/draco/)
- Meshopt: [meshoptimizer](https://github.com/zeux/meshoptimizer), [gltfpack](https://github.com/zeux/meshoptimizer/tree/master/gltf)
- glTF 확장 명세:
  - [KHR_draco_mesh_compression](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_draco_mesh_compression)
  - [EXT_meshopt_compression](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Vendor/EXT_meshopt_compression)
- 내부 관련: [[004-compression-plan|D004 Compression Plan]], [[asset-pipeline|Asset Pipeline]]
