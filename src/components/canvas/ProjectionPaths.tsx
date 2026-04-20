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
import { explodedPosition } from '../../utils/explode';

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

// Per-particle-per-path. Keeps the global particle cap ~ 4k which is fine
// at 60fps even on mid-range mobiles.
const PARTICLES_PER_PATH = 28;
const TUBE_RADIUS_BASE = 0.05;
const PARTICLE_RADIUS = 0.09;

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

// 분해(explode) 시 projection endpoint도 cortex/subcortex/region marker와
// 동일한 radial push 공식(utils/explode.ts)을 적용해 region과 붙어 벌어진다.
function regionPosition(id: string, explodeFactor: number): THREE.Vector3 | null {
  const r = BRAIN_REGIONS.find((x) => x.id === id);
  if (!r) return null;
  const [x, y, z] = explodedPosition(r.position, explodeFactor);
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

function buildPathGeoms(projections: Projection[], explodeFactor: number): PathGeom[] {
  const out: PathGeom[] = [];
  for (const p of projections) {
    const src = regionPosition(p.sourceId, explodeFactor);
    if (!src) continue;
    const color = transmitterColor(p.transmitter);
    for (const tid of p.targetIds) {
      const tgt = regionPosition(tid, explodeFactor);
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

  const paths = useMemo(() => buildPathGeoms(visible, explodeFactor), [visible, explodeFactor]);

  // Phase buffer — one float per particle, storing current t in [0,1).
  // Offset by path index so particles don't all start at the same point.
  const phases = useMemo(() => {
    const n = paths.length * PARTICLES_PER_PATH;
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = (i * 0.137) % 1; // quasi-random
    return arr;
  }, [paths]);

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
      // Longer curve → more loops/sec so on-screen flow stays constant.
      const lenScale = path.length / L_REF;
      const speed = speedBase * (0.7 + 0.3 * path.strength) * lenScale;
      for (let k = 0; k < PARTICLES_PER_PATH; k++, idx++) {
        phases[idx] = (phases[idx] + delta * speed) % 1;
        const t = phases[idx];
        path.curve.getPointAt(t, tmpPos);
        dummy.position.copy(tmpPos);
        // Size modulation: grows then shrinks across the path so the
        // motion reads as a pulse rather than a conveyor belt.
        const s = PARTICLE_RADIUS * (0.6 + 0.4 * Math.sin(t * Math.PI));
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        particlesRef.current.setMatrixAt(idx, dummy.matrix);
        tmpColor.copy(path.color).multiplyScalar(0.85 + 0.15 * Math.sin(t * Math.PI));
        particlesRef.current.setColorAt(idx, tmpColor);
      }
    }
    particlesRef.current.instanceMatrix.needsUpdate = true;
    if (particlesRef.current.instanceColor) {
      particlesRef.current.instanceColor.needsUpdate = true;
    }
  });

  if (paths.length === 0) return null;

  const totalParticles = paths.length * PARTICLES_PER_PATH;

  return (
    <group>
      {/* Static tubes — faint, acts as the "road". */}
      {paths.map((p, i) => (
        <mesh key={`tube-${i}`} geometry={p.tubeGeom} renderOrder={5}>
          <meshBasicMaterial
            color={p.color}
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Flowing particles. InstancedMesh keeps draw calls at 1. */}
      <instancedMesh
        ref={particlesRef}
        args={[undefined, undefined, totalParticles]}
        renderOrder={6}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}  // keep emissive-looking particles at full brightness
        />
      </instancedMesh>
    </group>
  );
}
