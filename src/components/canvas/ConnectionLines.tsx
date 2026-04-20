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

function polylineLength(points: THREE.Vector3[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += points[i].distanceTo(points[i - 1]);
  return len;
}

// Animated signal particle along a path
function SignalParticle({ points, strength, color }: {
  points: THREE.Vector3[];
  strength: number;
  color: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const lenScale = useMemo(() => polylineLength(points) / L_REF, [points]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const speed = (0.25 + strength * 0.4) * lenScale;
    const progress = (t * speed) % 1;
    const idx = Math.floor(progress * (points.length - 1));
    const nextIdx = Math.min(idx + 1, points.length - 1);
    const frac = progress * (points.length - 1) - idx;
    const pos = new THREE.Vector3().lerpVectors(points[idx], points[nextIdx], frac);
    meshRef.current.position.copy(pos);

    // Pulse size
    const pulse = 0.06 + Math.sin(t * 8) * 0.02;
    meshRef.current.scale.setScalar(pulse / 0.06);
  });

  return (
    <mesh ref={meshRef} renderOrder={6}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.95}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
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

            {/* Animated signal particle */}
            <SignalParticle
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
