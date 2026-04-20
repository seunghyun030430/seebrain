import { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D label with camera-facing fade.
 *
 * 뇌의 앞면·옆면 라벨은 선명히, 뒷면(반대쪽 반구) 라벨은 흐리게 페이드해
 * region marker 다수를 띄워도 화면이 덜 붐비게 한다. 판정은 "카메라와
 * label이 origin을 기준으로 같은 쪽이냐" — `(labelPos · cameraPos)` 내적.
 *
 * 반구별 displayPos는 부모가 `<group position>`으로 이미 넣어뒀으므로 이
 * 컴포넌트는 자신의 group에 `getWorldPosition`만 걸어 matrixWorld 변환을
 * 따라간다.
 */
interface Props {
  /** Local-space 위치. 부모 group(displayPos)을 기준으로 한 추가 offset. */
  anchor: [number, number, number];
  color: string;
  nameEn: string;
  nameKo: string;
  /** 약자 (e.g. HPC, PFC) — 있으면 English 바로 뒤에 `(ABBR)` 형식 삽입. */
  abbreviation?: string;
  /** Hover/select 상태면 배경·폰트 강조 + 뒷면에서도 최소 75% 가시. */
  emphasized?: boolean;
  distanceFactor?: number;
}

export function FacingLabel({
  anchor,
  color,
  nameEn,
  nameKo,
  abbreviation,
  emphasized = false,
  distanceFactor = 15,
}: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const labelDir = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (!groupRef.current || !divRef.current) return;
    groupRef.current.getWorldPosition(worldPos);
    const labelLen = worldPos.length();
    const camLen = state.camera.position.length();
    if (labelLen < 1e-4 || camLen < 1e-4) return;
    labelDir.copy(worldPos).divideScalar(labelLen);
    camDir.copy(state.camera.position).divideScalar(camLen);
    // facing > 0: 카메라와 같은 반구, 가깝게 보임 → full opacity.
    // facing < 0: 뇌 뒷면 → 흐리게.
    const facing = labelDir.dot(camDir);
    const t = Math.max(0, Math.min(1, (facing + 0.35) / 0.45));
    const smooth = t * t * (3 - 2 * t);
    const op = 0.08 + 0.92 * smooth;
    divRef.current.style.opacity = String(
      emphasized ? Math.max(op, 0.85) : op,
    );
  });

  return (
    <group ref={groupRef} position={anchor}>
      <Html
        center
        distanceFactor={distanceFactor}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div
          ref={divRef}
          style={{
            background: emphasized ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.55)',
            color: '#fff',
            padding: emphasized ? '5px 12px' : '3px 8px',
            borderRadius: 8,
            fontSize: emphasized ? 12 : 10,
            fontFamily: 'system-ui, sans-serif',
            whiteSpace: 'nowrap',
            border: `${emphasized ? 1.5 : 1}px solid ${color}`,
            boxShadow: emphasized ? `0 0 12px ${color}44` : 'none',
            lineHeight: 1.2,
          }}
        >
          <span style={{ fontWeight: emphasized ? 700 : 600 }}>{nameEn}</span>
          {abbreviation && (
            <span style={{ opacity: 0.75, marginLeft: 4 }}>({abbreviation})</span>
          )}
          <span style={{ opacity: 0.65, marginLeft: 5 }}>{nameKo}</span>
        </div>
      </Html>
    </group>
  );
}
