/**
 * 분해도(explode) 공식. 중심거리 d에 지수적으로 비례하는 radial push —
 * 중앙 구조(시상 d≈2, 뇌간 중심)는 거의 안 움직이고, 피질 반구(d≈3.5)는
 * 이전 4.0의 약 2배(≈8.06 units = 80mm) 밀리며, 피질 극단부(d≈7)는 16+
 * units까지 벌어진다.
 *
 *   magnitude(d, factor) = factor × BASE × exp(d / D_SCALE)
 *
 * BrainCortex·White matter 셰이더는 hemisphere centroid(D_HEMI)를 고정
 * 대입해 반구 전체가 rigid block으로 슬라이드되게 한다. Subcortical /
 * region marker / connection line / projection path는 각 오브젝트의
 * 개별 center 좌표로 계산해 radial push한다.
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
