import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { BrainRegion, Connection } from '../../data/brain-regions'
import { getRegionById } from '../../data/brain-regions'
import { useBrainStore } from '../../stores/brain-store'
import { visualExplodedPosition } from '../../utils/explode'
import { useSubcorticalPieceCenters } from '../../utils/subcortical-centers'

const Y_AXIS = new THREE.Vector3(0, 1, 0)
const STRUCTURAL_COLOR = '#4dc7ff'
const FUNCTIONAL_COLOR = '#ff9b47'

const L_REF = 10
const STREAK_DENSITY_PER_UNIT = 0.28
const MIN_STREAKS_PER_CONN = 2
const MAX_STREAKS_PER_CONN = 6

const FLUX_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const FLUX_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uBandScale;
  uniform float uPhase;
  uniform float uCoreBias;
  uniform float uRimBoost;
  uniform float uBrightness;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  float cyclicDistance(float a, float b) {
    float d = abs(a - b);
    return min(d, 1.0 - d);
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(normalize(vWorldNormal), viewDir), 0.0), 1.8);
    float flow = fract(vUv.x * uBandScale - uTime * uSpeed + uPhase);
    float pulseA = exp(-110.0 * pow(cyclicDistance(flow, 0.16), 2.0));
    float pulseB = exp(-70.0 * pow(cyclicDistance(flow, 0.58), 2.0));
    float carrier = 0.5 + 0.5 * sin(vUv.x * 20.0 - uTime * (uSpeed * 4.0) + uPhase * 6.2831853);
    float intensity = uCoreBias + pulseA * 1.3 + pulseB * 0.9 + carrier * 0.32 + fresnel * uRimBoost;
    float alpha = uOpacity * clamp(0.22 + pulseA * 0.58 + pulseB * 0.34 + fresnel * 0.42, 0.0, 1.0);

    gl_FragColor = vec4(uColor * intensity * uBrightness, alpha);
  }
`

function createCurve(
  start: [number, number, number],
  end: [number, number, number],
  segments: number = 48
): THREE.Vector3[] {
  const s = new THREE.Vector3(...start)
  const e = new THREE.Vector3(...end)
  const mid = new THREE.Vector3().addVectors(s, e).multiplyScalar(0.5)
  const dist = s.distanceTo(e)

  mid.y += dist * 0.25
  mid.z += dist * 0.1

  const curve = new THREE.QuadraticBezierCurve3(s, mid, e)
  return curve.getPoints(segments)
}

function polylineLength(points: THREE.Vector3[]): number {
  let len = 0
  for (let i = 1; i < points.length; i++) len += points[i].distanceTo(points[i - 1])
  return len
}

function samplePolyline(
  points: THREE.Vector3[],
  phase: number,
  position: THREE.Vector3,
  tangent: THREE.Vector3
) {
  const lastIdx = points.length - 1
  const p = phase * lastIdx
  const k = Math.floor(p)
  const frac = p - k
  const a = points[k]
  const b = points[Math.min(k + 1, lastIdx)]

  position.set(
    a.x + (b.x - a.x) * frac,
    a.y + (b.y - a.y) * frac,
    a.z + (b.z - a.z) * frac
  )
  tangent.subVectors(b, a).normalize()
}

function mixColor(base: string, target: string, alpha: number): string {
  return new THREE.Color(base).lerp(new THREE.Color(target), alpha).getStyle()
}

function FluxTube({
  points,
  color,
  radius,
  opacity,
  speed,
  bandScale,
  phase,
  coreBias,
  rimBoost,
  brightness,
}: {
  points: THREE.Vector3[]
  color: string
  radius: number
  opacity: number
  speed: number
  bandScale: number
  phase: number
  coreBias: number
  rimBoost: number
  brightness: number
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points), [points])
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uSpeed: { value: speed },
      uBandScale: { value: bandScale },
      uPhase: { value: phase },
      uCoreBias: { value: coreBias },
      uRimBoost: { value: rimBoost },
      uBrightness: { value: brightness },
    }),
    [bandScale, brightness, color, coreBias, opacity, phase, rimBoost, speed]
  )

  useFrame((state) => {
    if (!materialRef.current) return
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
  })

  return (
    <mesh renderOrder={5} frustumCulled={false}>
      <tubeGeometry args={[curve, 96, radius, 12, false]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={FLUX_VERTEX_SHADER}
        fragmentShader={FLUX_FRAGMENT_SHADER}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

function FluxStreaks({
  points,
  strength,
  activation,
  color,
}: {
  points: THREE.Vector3[]
  strength: number
  activation: number
  color: string
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const samplePosition = useMemo(() => new THREE.Vector3(), [])
  const sampleTangent = useMemo(() => new THREE.Vector3(), [])
  const baseColor = useMemo(() => new THREE.Color(color), [color])
  const sampleColor = useMemo(() => new THREE.Color(), [])
  const lenScale = useMemo(() => polylineLength(points) / L_REF, [points])
  const count = useMemo(() => {
    const len = polylineLength(points)
    return Math.max(
      MIN_STREAKS_PER_CONN,
      Math.min(MAX_STREAKS_PER_CONN, Math.ceil(len * STREAK_DENSITY_PER_UNIT))
    )
  }, [points])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return

    const t = state.clock.elapsedTime
    const speed = (0.12 + strength * 0.15 + activation * 0.08) * lenScale

    for (let i = 0; i < count; i++) {
      const phase = (t * speed + i / count) % 1
      samplePolyline(points, phase, samplePosition, sampleTangent)

      dummy.position.copy(samplePosition)
      dummy.quaternion.setFromUnitVectors(Y_AXIS, sampleTangent)

      const glow = Math.pow(Math.sin(phase * Math.PI), 1.5)
      const radius = 0.03 + glow * 0.025 + activation * 0.01
      const stretch = 0.16 + glow * 0.24 + strength * 0.08
      dummy.scale.set(radius, stretch, radius)
      dummy.updateMatrix()

      mesh.setMatrixAt(i, dummy.matrix)
      sampleColor.copy(baseColor).lerp(new THREE.Color('#ffffff'), 0.3 + glow * 0.45)
      sampleColor.multiplyScalar(0.85 + glow * 0.55 + activation * 0.2)
      mesh.setColorAt(i, sampleColor)
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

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
  )
}

type ConnectionVisual = Connection & {
  points: THREE.Vector3[]
  source: BrainRegion
  target: BrainRegion
  activation: number
  color: string
  radius: number
  opacity: number
  speed: number
}

export function ConnectionLines() {
  const { selectedRegion, regionActivations, explodeFactor } = useBrainStore()
  const pieceCenters = useSubcorticalPieceCenters()

  const connections = useMemo<ConnectionVisual[]>(() => {
    if (!selectedRegion) return []

    return selectedRegion.connections.flatMap((conn) => {
      const target = getRegionById(conn.targetId)
      if (!target) return []

      const activation = regionActivations.get(target.id) ?? 0
      const color = conn.type === 'structural' ? STRUCTURAL_COLOR : FUNCTIONAL_COLOR
      const opacity = 0.2 + conn.strength * 0.28 + activation * 0.32
      const radius = 0.04 + conn.strength * 0.025 + activation * 0.015
      const speed = 0.22 + conn.strength * 0.24 + activation * 0.08

      return [{
        ...conn,
        points: createCurve(
          visualExplodedPosition(
            selectedRegion.position,
            selectedRegion.lobe,
            explodeFactor,
            pieceCenters.get(selectedRegion.id),
          ),
          visualExplodedPosition(
            target.position,
            target.lobe,
            explodeFactor,
            pieceCenters.get(target.id),
          ),
        ),
        source: selectedRegion,
        target,
        activation,
        color,
        radius,
        opacity,
        speed,
      }]
    })
  }, [explodeFactor, pieceCenters, regionActivations, selectedRegion])

  if (connections.length === 0) return null

  return (
    <group>
      {connections.map((conn, i) => {
        const outerColor = mixColor(conn.color, '#9fe5ff', conn.type === 'structural' ? 0.22 : 0.1)
        const coreColor = mixColor(conn.color, '#ffffff', conn.type === 'structural' ? 0.34 : 0.24)

        return (
          <group key={`conn-${conn.source.id}-${conn.targetId}-${i}`}>
            {/* cortex xray에서도 연결의 흐름이 묻히지 않게 depth를 끄고 bloom에 실어 보낸다 */}
            <FluxTube
              points={conn.points}
              color={outerColor}
              radius={conn.radius * 1.8}
              opacity={conn.opacity * 0.42}
              speed={conn.speed * 0.85}
              bandScale={4.2}
              phase={i * 0.17}
              coreBias={0.12}
              rimBoost={1.15}
              brightness={0.78}
            />
            <FluxTube
              points={conn.points}
              color={coreColor}
              radius={conn.radius}
              opacity={conn.opacity}
              speed={conn.speed}
              bandScale={6.0}
              phase={0.2 + i * 0.11}
              coreBias={0.34}
              rimBoost={0.35}
              brightness={1.15}
            />
            <FluxStreaks
              points={conn.points}
              strength={conn.strength}
              activation={conn.activation}
              color={coreColor}
            />
          </group>
        )
      })}
    </group>
  )
}
