import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import type { BrainRegion, CorticalLayer } from '../../data/brain-regions';
import { useBrainStore } from '../../stores/brain-store';

// Cortical layer data
const LAYERS: {
  id: CorticalLayer;
  nameEn: string;
  nameKo: string;
  color: string;
  description: string;
  dominantCells: string;
  function: string;
}[] = [
  {
    id: 'I',
    nameEn: 'Molecular Layer',
    nameKo: '분자층',
    color: '#a8d8ea',
    description: '수상돌기와 축삭의 연접부',
    dominantCells: 'Cajal-Retzius cells',
    function: '피질 간 연결 통합',
  },
  {
    id: 'II',
    nameEn: 'External Granular Layer',
    nameKo: '외과립층',
    color: '#aa96da',
    description: '소형 피라미드 세포 밀집',
    dominantCells: 'Small pyramidal, Stellate',
    function: '피질 내 단거리 연결',
  },
  {
    id: 'III',
    nameEn: 'External Pyramidal Layer',
    nameKo: '외추체층',
    description: '중형 피라미드 세포 — 피질-피질 연결의 주요 출발점',
    color: '#fcbad3',
    dominantCells: 'Medium pyramidal',
    function: '다른 피질 영역으로 신호 전달 (cortico-cortical)',
  },
  {
    id: 'IV',
    nameEn: 'Internal Granular Layer',
    nameKo: '내과립층',
    color: '#ffffd2',
    description: '성상세포 밀집 — 시상으로부터 감각 입력 수신',
    dominantCells: 'Stellate (spiny)',
    function: '시상 입력 수용 (감각 피질에서 특히 두꺼움)',
  },
  {
    id: 'V',
    nameEn: 'Internal Pyramidal Layer',
    nameKo: '내추체층',
    color: '#ff8474',
    description: '대형 피라미드 세포 — 피질하 구조로 출력',
    dominantCells: 'Large pyramidal (Betz cells in M1)',
    function: '기저핵, 뇌간, 척수로 운동 명령 출력',
  },
  {
    id: 'VI',
    nameEn: 'Multiform/Polymorphic Layer',
    nameKo: '다형층',
    color: '#c3aed6',
    description: '다양한 형태의 뉴런 — 시상으로 피드백',
    dominantCells: 'Fusiform, Modified pyramidal',
    function: '시상으로 피드백 투사 (corticothalamic)',
  },
];

// White matter (below Layer VI)
const WHITE_MATTER = {
  nameKo: '백질',
  nameEn: 'White Matter',
  color: '#e8e8f0',
  description: '수초화된 축삭 다발 — 영역 간 장거리 연결',
};

// Neuron-like particle effect for a layer
function NeuronParticles({ yOffset, thickness, activation, regionColor }: {
  layer: CorticalLayer;
  yOffset: number;
  thickness: number;
  activation: number;
  regionColor: string;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = Math.floor(30 + activation * 120);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spread within the layer slab
      arr[i * 3] = (Math.random() - 0.5) * 5;     // x
      arr[i * 3 + 1] = yOffset + Math.random() * thickness; // y (within layer)
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5; // z
    }
    return arr;
  }, [count, yOffset, thickness]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    const t = state.clock.elapsedTime;
    // Pulse opacity based on activation
    mat.opacity = 0.3 + activation * 0.5 + Math.sin(t * 3 + yOffset * 2) * 0.1;
    mat.size = 0.04 + activation * 0.06;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={activation > 0.5 ? '#ffffff' : regionColor}
        size={0.05}
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// Individual cortical layer slab
function CorticalLayerSlab({ layer, index, yOffset, thickness, isSelected, onClick, activation, regionColor }: {
  layer: typeof LAYERS[number];
  index: number;
  yOffset: number;
  thickness: number;
  isSelected: boolean;
  onClick: () => void;
  activation: number;
  regionColor: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshPhysicalMaterial;
    const t = state.clock.elapsedTime;

    // Glow on activation
    if (activation > 0.3) {
      mat.emissiveIntensity = activation * (0.6 + Math.sin(t * 4 + index) * 0.2);
    } else {
      mat.emissiveIntensity = 0.05;
    }

    // Hover/select scale
    const targetScaleY = isSelected ? 1.15 : 1;
    meshRef.current.scale.y += (targetScaleY - meshRef.current.scale.y) * 0.1;
  });

  const layerColor = new THREE.Color(layer.color);

  return (
    <group>
      {/* Layer slab */}
      <mesh
        ref={meshRef}
        position={[0, yOffset + thickness / 2, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <boxGeometry args={[5.5, thickness, 5.5]} />
        <meshPhysicalMaterial
          color={layerColor}
          emissive={layerColor}
          emissiveIntensity={0.05}
          transparent
          opacity={isSelected ? 0.85 : 0.55}
          roughness={0.4}
          metalness={0.05}
          clearcoat={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Layer separator line */}
      <mesh position={[0, yOffset, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.6, 5.6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.06} side={THREE.DoubleSide} />
      </mesh>

      {/* Label on side */}
      <Html
        position={[3.2, yOffset + thickness / 2, 0]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div style={{
          color: isSelected ? '#fff' : '#888',
          fontSize: 11,
          fontFamily: 'system-ui',
          whiteSpace: 'nowrap',
          background: isSelected ? 'rgba(0,0,0,0.8)' : 'transparent',
          padding: isSelected ? '2px 8px' : '0',
          borderRadius: 4,
          borderLeft: `3px solid ${layer.color}`,
          paddingLeft: 8,
          transition: 'all 0.3s',
        }}>
          <span style={{ fontWeight: 600 }}>Layer {layer.id}</span>
          <span style={{ opacity: 0.6, marginLeft: 6, fontSize: 10 }}>{layer.nameKo}</span>
        </div>
      </Html>

      {/* Neuron particles */}
      <NeuronParticles
        layer={layer.id}
        yOffset={yOffset}
        thickness={thickness}
        activation={activation}
        regionColor={regionColor}
      />
    </group>
  );
}

// Signal flow arrow between layers
function SignalFlow({ fromY, toY, active }: { fromY: number; toY: number; active: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current || !active) return;
    const t = state.clock.elapsedTime;
    const progress = (t * 2) % 1;
    const y = fromY + (toY - fromY) * progress;
    meshRef.current.position.y = y;
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.8 * (1 - Math.abs(progress - 0.5) * 2);
  });

  if (!active) return null;

  return (
    <mesh ref={meshRef} position={[0, fromY, 0]}>
      <sphereGeometry args={[0.08, 8, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
    </mesh>
  );
}

interface MesoViewProps {
  region: BrainRegion;
}

export function MesoView({ region }: MesoViewProps) {
  const { regionActivations } = useBrainStore();
  const [selectedLayer, setSelectedLayer] = React.useState<number | null>(null);
  const groupRef = useRef<THREE.Group>(null);

  const activation = regionActivations.get(region.id) ?? region.defaultActivity;

  // Calculate layer thicknesses from region data or defaults
  const layerThicknesses = useMemo(() => {
    const defaults: Record<CorticalLayer, number> = {
      I: 0.08, II: 0.07, III: 0.24, IV: 0.12, V: 0.20, VI: 0.29,
    };
    const t = region.layerThickness ?? defaults;
    const totalHeight = 6; // Total column height in scene units
    return LAYERS.map(l => t[l.id] * totalHeight);
  }, [region]);

  // Y offsets for each layer (stacked bottom to top)
  const yOffsets = useMemo(() => {
    const offsets: number[] = [];
    let y = -3; // Start from bottom
    // White matter at bottom
    y += 0.8; // white matter thickness
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      offsets[i] = y;
      y += layerThicknesses[i];
    }
    return offsets;
  }, [layerThicknesses]);

  // Per-layer activation pattern based on signal type
  const layerActivations = useMemo(() => {
    // Different regions have different layer activation patterns
    if (activation < 0.3) return LAYERS.map(() => activation * 0.3);

    // Sensory input: Layer IV lights up first, then II/III, then V/VI
    if (region.lobe === 'occipital' || region.lobe === 'parietal' || region.lobe === 'temporal') {
      return [
        activation * 0.3, // I
        activation * 0.6, // II
        activation * 0.7, // III
        activation * 1.0, // IV (main input)
        activation * 0.5, // V
        activation * 0.4, // VI
      ];
    }
    // Motor output: Layer V lights up strongest
    if (region.lobe === 'frontal') {
      return [
        activation * 0.2, // I
        activation * 0.5, // II
        activation * 0.8, // III (cortico-cortical)
        activation * 0.3, // IV (thin in motor)
        activation * 1.0, // V (main output)
        activation * 0.6, // VI
      ];
    }
    // Default
    return LAYERS.map(() => activation * 0.6);
  }, [activation, region.lobe]);

  // Entry animation
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    // Gentle floating
    groupRef.current.position.y = Math.sin(t * 0.5) * 0.1;
  });

  return (
    <group ref={groupRef}>
      {/* Title */}
      <Html position={[0, 4, 0]} center style={{ pointerEvents: 'none' }}>
        <div style={{
          textAlign: 'center',
          color: '#fff',
          fontFamily: 'system-ui',
        }}>
          <div style={{
            fontSize: 18,
            fontWeight: 700,
            textShadow: '0 0 20px rgba(100,150,255,0.5)',
          }}>
            {region.nameKo} — 피질 단면
          </div>
          <div style={{ fontSize: 12, opacity: 0.5, marginTop: 4 }}>
            {region.nameEn} · Cortical Layers
          </div>
        </div>
      </Html>

      {/* Cortical layers (stacked) */}
      {LAYERS.map((layer, i) => (
        <CorticalLayerSlab
          key={layer.id}
          layer={layer}
          index={i}
          yOffset={yOffsets[i]}
          thickness={layerThicknesses[i]}
          isSelected={selectedLayer === i}
          onClick={() => setSelectedLayer(selectedLayer === i ? null : i)}
          activation={layerActivations[i]}
          regionColor={region.color}
        />
      ))}

      {/* White matter base */}
      <mesh position={[0, -2.6, 0]}>
        <boxGeometry args={[5.5, 0.8, 5.5]} />
        <meshPhysicalMaterial
          color={WHITE_MATTER.color}
          transparent
          opacity={0.3}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>
      <Html position={[3.2, -2.6, 0]} style={{ pointerEvents: 'none' }}>
        <div style={{
          color: '#666',
          fontSize: 10,
          fontFamily: 'system-ui',
          borderLeft: `3px solid ${WHITE_MATTER.color}`,
          paddingLeft: 8,
        }}>
          백질 (White Matter)
        </div>
      </Html>

      {/* Signal flow indicators */}
      {activation > 0.4 && (
        <>
          {/* Thalamic input → Layer IV */}
          <SignalFlow fromY={-3} toY={yOffsets[3]} active={true} />
          {/* Layer IV → II/III */}
          <SignalFlow fromY={yOffsets[3]} toY={yOffsets[1]} active={activation > 0.5} />
          {/* Layer V → output */}
          <SignalFlow fromY={yOffsets[4]} toY={-3} active={activation > 0.6} />
        </>
      )}

      {/* Selected layer info panel */}
      {selectedLayer !== null && (
        <Html position={[-3.5, yOffsets[selectedLayer] + layerThicknesses[selectedLayer] / 2, 0]}>
          <div style={{
            background: 'rgba(10,10,30,0.92)',
            border: `1px solid ${LAYERS[selectedLayer].color}60`,
            borderRadius: 10,
            padding: '10px 14px',
            color: '#e0e0e0',
            fontFamily: 'system-ui',
            width: 220,
            backdropFilter: 'blur(8px)',
          }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: LAYERS[selectedLayer].color }}>
              Layer {LAYERS[selectedLayer].id} · {LAYERS[selectedLayer].nameKo}
            </div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
              {LAYERS[selectedLayer].nameEn}
            </div>
            <div style={{ fontSize: 11, marginTop: 8, lineHeight: 1.5 }}>
              {LAYERS[selectedLayer].description}
            </div>
            <div style={{ fontSize: 10, marginTop: 6, opacity: 0.6 }}>
              주요 세포: {LAYERS[selectedLayer].dominantCells}
            </div>
            <div style={{
              fontSize: 10, marginTop: 4, padding: '3px 8px',
              background: `${LAYERS[selectedLayer].color}15`,
              borderRadius: 4,
              color: LAYERS[selectedLayer].color,
            }}>
              {LAYERS[selectedLayer].function}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// Need React import for useState
import React from 'react';
