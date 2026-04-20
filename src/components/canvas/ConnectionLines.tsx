import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRegionById } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';
import { explodedPosition } from '../../utils/explode';

function createCurve(
  start: [number, number, number],
  end: [number, number, number],
  segments: number = 40
): THREE.Vector3[] {
  const s = new THREE.Vector3(...start);
  const e = new THREE.Vector3(...end);
  const mid = new THREE.Vector3().addVectors(s, e).multiplyScalar(0.5);
  const dist = s.distanceTo(e);
  // Arc height proportional to distance
  mid.y += dist * 0.25;
  mid.z += dist * 0.1;

  const curve = new THREE.QuadraticBezierCurve3(s, mid, e);
  return curve.getPoints(segments);
}

// Bezier curve rendered as a three.js Line. Wrapper lets us set renderOrder
// via ref (the JSX `<line>` intrinsic collides with SVG's line element type).
function ConnectionLine({
  points,
  color,
  opacity,
}: {
  points: THREE.Vector3[];
  color: string;
  opacity: number;
}) {
  const ref = useRef<THREE.Line>(null);
  useEffect(() => {
    if (ref.current) ref.current.renderOrder = 5;
  }, []);
  const positions = useMemo(
    () => new Float32Array(points.flatMap((p) => [p.x, p.y, p.z])),
    [points]
  );
  return (
    <line ref={ref as never}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <lineBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthTest={false}
        depthWrite={false}
      />
    </line>
  );
}

/** Reference polyline length (SeeBrain units) — speed scales with
 *  actualLength / L_REF so on-screen flow stays consistent when explode
 *  stretches the connection curves. */
const L_REF = 10;
const PARTICLE_DENSITY_PER_UNIT = 0.45;
const MIN_PARTICLES_PER_CONN = 3;
const MAX_PARTICLES_PER_CONN = 8;

function polylineLength(points: THREE.Vector3[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += points[i].distanceTo(points[i - 1]);
  return len;
}

/**
 * Connection signal stream — N particles sharing one curve, phase-staggered
 * so the flow reads continuously. Count scales with curve length so 분해도가
 * 커져도 spacing이 일정하게 유지된다. 각 입자는 sin-stagger 중첩으로 pulse
 * 밝기를 바꿔 단조롭지 않게, additive blending으로 부드러운 glow.
 */
function SignalStream({ points, strength, color }: {
  points: THREE.Vector3[];
  strength: number;
  color: string;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { count, lenScale } = useMemo(() => {
    const len = polylineLength(points);
    const c = Math.max(
      MIN_PARTICLES_PER_CONN,
      Math.min(MAX_PARTICLES_PER_CONN, Math.ceil(len * PARTICLE_DENSITY_PER_UNIT)),
    );
    return { count: c, lenScale: len / L_REF };
  }, [points]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(color), [color]);
  const sampleColor = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const speed = (0.25 + strength * 0.4) * lenScale;
    const lastIdx = points.length - 1;
    for (let i = 0; i < count; i++) {
      const phase = (t * speed + i / count) % 1;
      const p = phase * lastIdx;
      const k = Math.floor(p);
      const frac = p - k;
      const a = points[k];
      const b = points[Math.min(k + 1, lastIdx)];
      // Lerp without allocating a Vector3 each frame.
      dummy.position.set(
        a.x + (b.x - a.x) * frac,
        a.y + (b.y - a.y) * frac,
        a.z + (b.z - a.z) * frac,
      );
      // Head emphasis — bright tight dot, softer body across the particle.
      const sweep = Math.sin(phase * Math.PI);
      const head = Math.pow(sweep, 1.6);
      dummy.scale.setScalar(0.045 + 0.11 * head);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      sampleColor.copy(tmpColor).multiplyScalar(0.55 + 0.65 * head);
      mesh.setColorAt(i, sampleColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      renderOrder={6}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial
        transparent
        opacity={0.95}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </instancedMesh>
  );
}

export function ConnectionLines() {
  const { selectedRegion, regionActivations, explodeFactor } = useBrainStore();

  const connections = useMemo(() => {
    if (!selectedRegion) return [];

    return selectedRegion.connections
      .map((conn) => {
        const target = getRegionById(conn.targetId);
        if (!target) return null;
        const points = createCurve(
          explodedPosition(selectedRegion.position, explodeFactor),
          explodedPosition(target.position, explodeFactor)
        );
        return { ...conn, points, source: selectedRegion, target };
      })
      .filter(Boolean) as any[];
  }, [selectedRegion, explodeFactor]);

  if (connections.length === 0) return null;

  return (
    <group>
      {connections.map((conn: any, i: number) => {
        const isStructural = conn.type === 'structural';
        const color = isStructural ? '#66aaff' : '#ffaa55';
        const activation = regionActivations.get(conn.target.id) ?? 0;
        const lineOpacity = 0.15 + conn.strength * 0.35 + activation * 0.3;

        return (
          <group key={`conn-${conn.source.id}-${conn.targetId}-${i}`}>
            {/* Connection line */}
            {/* 반투명 cortex가 depth를 기록해 뒤쪽 연결선이 보이지 않는
                문제를 depthTest=false로 우회 — 선/입자는 renderOrder로
                cortex 다음에 항상 덮어 그린다. (JSX `<line>`에 직접 renderOrder
                prop을 넣으면 SVG 타입과 충돌하므로 ref+useEffect로 설정.) */}
            <ConnectionLine
              points={conn.points}
              color={color}
              opacity={lineOpacity}
            />

            {/* Staggered multi-particle stream — count ∝ length, additive
                glow, head-emphasized size/brightness. */}
            <SignalStream
              points={conn.points}
              strength={conn.strength}
              color="#ffffff"
            />
          </group>
        );
      })}
    </group>
  );
}
