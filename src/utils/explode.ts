import type { Lobe } from '../data/brain-regions';

/**
 * 분해도(explode) 공식. 중심거리 d에 지수적으로 비례하는 radial push —
 * 중앙 구조(시상 d≈2, 뇌간 중심)는 거의 안 움직이고, 피질 반구(d≈3.5)는
 * 이전 4.0의 약 2배(≈8.06 units = 80mm) 밀리며, 피질 극단부(d≈7)는 16+
 * units까지 벌어진다.
 *
 *   magnitude(d, factor) = factor × BASE × exp(d / D_SCALE)
 *
 * BrainCortex·White matter는 hemisphere centroid(D_HEMI)를 고정 대입해
 * 반구 전체가 rigid block으로 ±X 슬라이드된다. Subcortical piece는 각
 * piece bbox centroid로 radial push. Region marker / connection /
 * projection endpoint는 반드시 시각 앵커(피질 표면 또는 subcortical piece)와
 * **같은 변위**를 따라야 하므로 `visualExplodedOffset`로 lobe 기반 분기한다.
 */
const BASE = 4.0;
const D_SCALE = 5.0;

export function explodeMagnitude(d: number, factor: number): number {
  if (factor === 0) return 0;
  return factor * BASE * Math.exp(d / D_SCALE);
}

export function explodeOffset(
  pos: readonly [number, number, number],
  factor: number,
): [number, number, number] {
  if (factor === 0) return [0, 0, 0];
  const d = Math.hypot(pos[0], pos[1], pos[2]);
  if (d < 1e-6) return [0, 0, 0];
  const k = explodeMagnitude(d, factor) / d;
  return [pos[0] * k, pos[1] * k, pos[2] * k];
}

export function explodedPosition(
  pos: readonly [number, number, number],
  factor: number,
): [number, number, number] {
  const [dx, dy, dz] = explodeOffset(pos, factor);
  return [pos[0] + dx, pos[1] + dy, pos[2] + dz];
}

/** fsaverage6 pial 반구 centroid의 원점 거리 (MNI/10 units). */
export const HEMI_CENTROID_D = 3.5;
/** 반구가 solid block으로 밀리는 양. `factor × HEMI_EXPLODE_MAG`가 X축
 *  변위. `BASE × exp(D_HEMI/D_SCALE)` ≈ 8.055. */
export const HEMI_EXPLODE_MAG =
  BASE * Math.exp(HEMI_CENTROID_D / D_SCALE);

const CORTICAL_LOBES = new Set<Lobe>([
  'frontal', 'parietal', 'temporal', 'occipital', 'insular',
]);

/**
 * Region의 시각 앵커가 실제로 이동하는 변위.
 *
 *   - 피질 lobe → 소속 반구의 rigid ±X 슬라이드
 *   - 피질하/뇌간/소뇌 real mesh → piece bbox centroid로 radial push. piece는
 *     `<group position={explodeOffset(pieceCenter)}>`로 통째 이동하므로 region
 *     endpoint도 반드시 piece center로 계산해야 piece 내부에 붙어 있다.
 *     pieceCenter 미제공 시 region.position 근사 (blob marker 경로).
 *   - 그 외 (절차적 blob marker) → region.position radial push
 *
 * ConnectionLines/ProjectionPaths/BrainRegionMesh가 모두 이 함수를 통해 동일한
 * 앵커를 공유해야 분해도에서 끝점이 실제 해부 구조에 정확히 붙어 움직인다.
 */
export function visualExplodedOffset(
  position: readonly [number, number, number],
  lobe: Lobe,
  factor: number,
  pieceCenter?: readonly [number, number, number] | null,
): [number, number, number] {
  if (factor === 0) return [0, 0, 0];
  if (CORTICAL_LOBES.has(lobe)) {
    const hemiSign = position[0] >= 0 ? 1 : -1;
    const delta = factor * HEMI_EXPLODE_MAG;
    return [hemiSign * delta, 0, 0];
  }
  return explodeOffset(pieceCenter ?? position, factor);
}

export function visualExplodedPosition(
  position: readonly [number, number, number],
  lobe: Lobe,
  factor: number,
  pieceCenter?: readonly [number, number, number] | null,
): [number, number, number] {
  const [dx, dy, dz] = visualExplodedOffset(position, lobe, factor, pieceCenter);
  return [position[0] + dx, position[1] + dy, position[2] + dz];
}
