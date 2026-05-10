import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

type BrainGLTF = GLTF & { scene: THREE.Group };

/**
 * 뇌간 내부 "가상" nuclei → 이를 품고 있는 실제 GLB piece. Brainstorm ASEG
 * tessellation에는 LC·봉선핵·VTA·SN 같은 작은 핵이 개별 mesh로 없고
 * midbrain/pons/medulla 덩어리 안에 포함되어 있다. Projection source가 이들
 * 가상 nuclei일 때 endpoint를 부모 piece의 변위(rigid translate)에 맞춰야
 * 실제 시각적 출발점이 해당 brainstem 조각 안에 머문다.
 */
const BRAINSTEM_PARENT_PIECE: Record<string, string> = {
  locus_coeruleus: 'pons',
  raphe: 'midbrain',
  vta: 'midbrain',
  substantia_nigra: 'midbrain',
  sup_colliculus: 'midbrain',
  inf_colliculus: 'midbrain',
  red_nucleus: 'midbrain',
  pag: 'midbrain',
  tectum: 'midbrain',
  tegmentum: 'midbrain',
  cerebral_peduncle: 'midbrain',
};

/**
 * regionId → piece bbox centroid (MNI/10 frame) lookup. 실제 GLB piece가 있는
 * 영역은 그 piece의 bbox center를, brainstem 가상 nuclei는 부모 piece의 center를
 * 반환한다. ConnectionLines·ProjectionPaths가 끝점 분해 오프셋을
 * `explodeOffset(pieceCenter)`로 계산해야 실제 piece가 움직이는 방향과 정확히
 * 같은 변위를 공유한다. region.position을 그대로 쓰면 piece centroid와의 차이만큼
 * 끝점이 조각 밖으로 벗어난다 (특히 LC·raphe처럼 piece 자체가 없는 nuclei).
 */
export function useSubcorticalPieceCenters(): Map<string, [number, number, number]> {
  const gltf = useGLTF('/meshes/brain.glb', false, true) as unknown as BrainGLTF;
  return useMemo(() => {
    const raw = new Map<string, [number, number, number]>();
    const node = gltf.scene.getObjectByName('Subcortical');
    if (!node) return raw;
    node.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const meshExtras = (obj.userData ?? {}) as Record<string, unknown>;
      const geomExtras =
        (obj.geometry as { userData?: Record<string, unknown> }).userData ?? {};
      const regionId =
        (meshExtras.regionId as string | null | undefined) ??
        (geomExtras.regionId as string | null | undefined) ??
        null;
      if (!regionId) return;
      obj.geometry.computeBoundingBox();
      const c = new THREE.Vector3();
      obj.geometry.boundingBox?.getCenter(c);
      raw.set(regionId, [c.x, c.y, c.z]);
    });

    // 부모 piece로 맵핑된 가상 nuclei 항목도 동일 Map에 주입. 호출부는 하나의
    // `pieceCenters.get(regionId)`로 두 경우 모두 해결된다.
    const merged = new Map(raw);
    for (const [childId, parentId] of Object.entries(BRAINSTEM_PARENT_PIECE)) {
      const parent = raw.get(parentId);
      if (parent) merged.set(childId, parent);
    }
    return merged;
  }, [gltf]);
}
