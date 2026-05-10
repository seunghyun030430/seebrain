import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBrainStore } from '../../stores/brain-store';
import { BRAIN_REGIONS } from '../../data/brain-regions';
import { PROJECTIONS, type Projection } from '../../data/projections';
import {
  NEUROTRANSMITTERS,
  TRANSMITTER_CLASS_COLOR,
} from '../../data/neurotransmitters';
import { visualExplodedPosition } from '../../utils/explode';
import { useSubcorticalPieceCenters } from '../../utils/subcortical-centers';

/**
 * Tier C — canonical projection system animation.
 *
 * When the user picks a transmitter (Tier A), we draw the curated
 * source→target pathways from `projections.ts` as faint tubes with
 * flowing particles. PET heatmap (Tier B) takes visual priority — we
 * hide the tubes while a receptor is active because the receptor
 * heatmap is measured data and this layer is textbook curation; mixing
 * them on screen conflates evidence classes.
 *
 * Geometry strategy:
 *   - Each projection → N tubes (one per target), N matches targetIds.length
 *   - A single InstancedMesh (sphere) carries every flowing particle across
 *     all visible paths to keep draw calls flat.
 *
 * Curve shape:
 *   - Cubic Bezier via `CatmullRomCurve3` of [source, mid1, mid2, target]
 *     where the mid-points lift off the line-of-sight by 1/3 of the span
 *     perpendicular to the vertical axis. This looks like a fiber tract
 *     arch without looking like a straight pipe.
 */

// Max particles allocated per path. Active count scales with curve length
// (see `activeParticlesFor`); 슬롯이 남으면 scale=0으로 숨긴다.
const MAX_PARTICLES_PER_PATH = 60;
const PARTICLE_DENSITY = 2.8; // particles per SeeBrain unit of arc length
const MIN_PARTICLES_PER_PATH = 14;
const TUBE_RADIUS_BASE = 0.028; // 이전 0.05 → 얇게
const PARTICLE_RADIUS = 0.085;

function activeParticlesFor(length: number): number {
  const want = Math.ceil(length * PARTICLE_DENSITY);
  return Math.max(MIN_PARTICLES_PER_PATH, Math.min(MAX_PARTICLES_PER_PATH, want));
}

interface PathGeom {
  curve: THREE.CatmullRomCurve3;
  transmitter: string;
  strength: Projection['strength'];
  color: THREE.Color;
  tubeGeom: THREE.TubeGeometry;
  /** Arc length (SeeBrain units). 분해도가 켜지면 curve가 길어지는데
   *  particle의 loops/sec는 그대로라 유속이 느리게 보인다. 기준 길이
   *  대비로 speed를 스케일해 on-screen 흐름 속도를 일정하게 유지. */
  length: number;
}

/** Reference arc length — rough median of an un-exploded projection curve
 *  with an ~40mm arch lift. speed scale = length / L_REF. */
const L_REF = 10;

// 분해(explode) 시 projection endpoint는 해당 region의 시각 앵커와 동일 변위.
// 피질은 반구 rigid 슬라이드, subcortical real mesh는 piece centroid 기반
// radial push, 그 외 blob marker는 region.position radial push.
function regionPosition(
  id: string,
  explodeFactor: number,
  pieceCenters: Map<string, [number, number, number]>,
): THREE.Vector3 | null {
  const r = BRAIN_REGIONS.find((x) => x.id === id);
  if (!r) return null;
  const [x, y, z] = visualExplodedPosition(
    r.position,
    r.lobe,
    explodeFactor,
    pieceCenters.get(r.id),
  );
  return new THREE.Vector3(x, y, z);
}

function transmitterColor(id: string): THREE.Color {
  const nt = NEUROTRANSMITTERS.find((n) => n.id === id);
  if (!nt) return new THREE.Color('#ffffff');
  return new THREE.Color(TRANSMITTER_CLASS_COLOR[nt.class]);
}

function buildCurve(a: THREE.Vector3, b: THREE.Vector3): THREE.CatmullRomCurve3 {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  // Lift perpendicular to the line AB — arch the curve over (toward +Z so
  // it rises above the brain volume rather than cutting through it).
  const ab = b.clone().sub(a);
  const lift = Math.max(2, ab.length() * 0.35);
  const apex = mid.clone();
  apex.z += lift;
  // Two control points between source and target for a gentle S-less arch.
  const c1 = a.clone().lerp(apex, 0.55);
  const c2 = b.clone().lerp(apex, 0.55);
  return new THREE.CatmullRomCurve3([a, c1, c2, b], false, 'centripetal');
}

function buildPathGeoms(
  projections: Projection[],
  explodeFactor: number,
  pieceCenters: Map<string, [number, number, number]>,
): PathGeom[] {
  const out: PathGeom[] = [];
  for (const p of projections) {
    const src = regionPosition(p.sourceId, explodeFactor, pieceCenters);
    if (!src) continue;
    const color = transmitterColor(p.transmitter);
    for (const tid of p.targetIds) {
      const tgt = regionPosition(tid, explodeFactor, pieceCenters);
      if (!tgt) continue;
      const curve = buildCurve(src, tgt);
      const radius = TUBE_RADIUS_BASE * (0.6 + 0.2 * p.strength);
      const tube = new THREE.TubeGeometry(curve, 40, radius, 6, false);
      out.push({
        curve,
        transmitter: p.transmitter,
        strength: p.strength,
        color,
        tubeGeom: tube,
        length: curve.getLength(),
      });
    }
  }
  return out;
}

export function ProjectionPaths() {
  const highlightedTransmitter = useBrainStore((s) => s.highlightedTransmitter);
  const activeOverlay = useBrainStore((s) => s.activeOverlay);
  const explodeFactor = useBrainStore((s) => s.explodeFactor);

  // Which projections are visible? An active PET overlay wins → hide
  // everything (curves would clash with the voxel heatmap). Otherwise
  // filter by transmitter; no transmitter picked = no projections (the
  // curve overlay would clutter the anatomy view if always on).
  const visible = useMemo(() => {
    if (activeOverlay) return [];
    if (!highlightedTransmitter) return [];
    return PROJECTIONS.filter((p) => p.transmitter === highlightedTransmitter);
  }, [highlightedTransmitter, activeOverlay]);

  const pieceCenters = useSubcorticalPieceCenters();
  const paths = useMemo(
    () => buildPathGeoms(visible, explodeFactor, pieceCenters),
    [visible, explodeFactor, pieceCenters],
  );

  // Active particle count per path, scaled with curve length.
  const activeCounts = useMemo(
    () => paths.map((p) => activeParticlesFor(p.length)),
    [paths],
  );

  // Phase buffer — one float per slot, storing current t in [0,1).
  // 슬롯당 초기 phase를 path 내에서 균등 분포(+ path-별 퀘이시랜덤 오프셋)로
  // 깔면 particles가 equi-spaced하게 시작해 처음부터 매끈한 스트림처럼 보인다.
  const phases = useMemo(() => {
    const n = paths.length * MAX_PARTICLES_PER_PATH;
    const arr = new Float32Array(n);
    let i = 0;
    for (let pi = 0; pi < paths.length; pi++) {
      const active = activeCounts[pi] || 1;
      const pathOffset = (pi * 0.137) % 1;
      for (let k = 0; k < MAX_PARTICLES_PER_PATH; k++, i++) {
        // equi-distribute within [0,1); inactive slots still seeded so
        // activation on length change is seamless.
        arr[i] = (pathOffset + k / active) % 1;
      }
    }
    return arr;
  }, [paths, activeCounts]);

  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    if (!particlesRef.current || paths.length === 0) return;
    const speedBase = 0.18; // loops/sec of a reference-length path
    let idx = 0;
    for (let pi = 0; pi < paths.length; pi++) {
      const path = paths[pi];
      const active = activeCounts[pi];
      // Longer curve → more loops/sec so on-screen flow stays constant.
      const lenScale = path.length / L_REF;
      const speed = speedBase * (0.7 + 0.3 * path.strength) * lenScale;
      for (let k = 0; k < MAX_PARTICLES_PER_PATH; k++, idx++) {
        if (k >= active) {
          // Hide inactive slots without spending per-frame math on them.
          dummy.scale.setScalar(0);
          dummy.position.set(0, 0, 0);
          dummy.updateMatrix();
          particlesRef.current.setMatrixAt(idx, dummy.matrix);
          continue;
        }
        phases[idx] = (phases[idx] + delta * speed) % 1;
        const t = phases[idx];
        path.curve.getPointAt(t, tmpPos);
        dummy.position.copy(tmpPos);
        // Head-shape sweep: smoothstep-like taper — sharp leading dot with
        // soft trailing fall-off, feels less like a pulse and more like
        // travelling ion packets. Adds head-emphasis via a cubic bias.
        const sweep = Math.sin(t * Math.PI);
        const headBias = Math.pow(sweep, 1.6);
        const s = PARTICLE_RADIUS * (0.25 + 0.85 * headBias);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        particlesRef.current.setMatrixAt(idx, dummy.matrix);
        // Brighter at the head, cooler at the tail — mimics trail decay.
        tmpColor.copy(path.color).multiplyScalar(0.55 + 0.65 * headBias);
        particlesRef.current.setColorAt(idx, tmpColor);
      }
    }
    particlesRef.current.instanceMatrix.needsUpdate = true;
    if (particlesRef.current.instanceColor) {
      particlesRef.current.instanceColor.needsUpdate = true;
    }
  });

  if (paths.length === 0) return null;

  const totalParticles = paths.length * MAX_PARTICLES_PER_PATH;

  return (
    <group>
      {/* Static tubes — thin additive-blended core acts as a glowing
          "road" for the particle stream without dominating the frame. */}
      {paths.map((p, i) => (
        <mesh key={`tube-${i}`} geometry={p.tubeGeom} renderOrder={5}>
          <meshBasicMaterial
            color={p.color}
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Flowing particles. InstancedMesh keeps draw calls at 1. Additive
          blending + brighter head tint gives them a plasma-like glow. */}
      <instancedMesh
        ref={particlesRef}
        args={[undefined, undefined, totalParticles]}
        renderOrder={6}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial
          transparent
          opacity={0.95}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}
