import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRegionById } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';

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

// Animated signal particle along a path
function SignalParticle({ points, strength, color }: {
  points: THREE.Vector3[];
  strength: number;
  color: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const speed = 0.25 + strength * 0.4;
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
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.95} />
    </mesh>
  );
}

export function ConnectionLines() {
  const { selectedRegion, regionActivations } = useBrainStore();

  const connections = useMemo(() => {
    if (!selectedRegion) return [];

    return selectedRegion.connections
      .map((conn) => {
        const target = getRegionById(conn.targetId);
        if (!target) return null;
        const points = createCurve(selectedRegion.position, target.position);
        return { ...conn, points, source: selectedRegion, target };
      })
      .filter(Boolean) as any[];
  }, [selectedRegion]);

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
            <line>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  args={[new Float32Array(conn.points.flatMap((p: THREE.Vector3) => [p.x, p.y, p.z])), 3]}
                />
              </bufferGeometry>
              <lineBasicMaterial
                color={color}
                transparent
                opacity={lineOpacity}
              />
            </line>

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
