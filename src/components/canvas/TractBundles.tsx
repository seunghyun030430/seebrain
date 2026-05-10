import { useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { useBrainStore } from '../../stores/brain-store';
import { bundlesForRegion, TRACT_BUNDLE_BY_ID } from '../../data/tract-bundles';
import { FacingLabel } from './FacingLabel';
import { useLowPoly } from '../../utils/perf-mode';

/**
 * White-matter fiber bundles from the HCP1065 population-averaged
 * tractography atlas (Yeh 2022 — ICBM 2009a Nonlinear Asymmetric / MNI152).
 * Streamlines are pre-baked into /meshes/tracts.bin by `scripts/trk-to-tracts.mjs`,
 * already in scene units (mm/10).
 *
 * Rendering: per bundle, a `LineSegments2` (three/examples) with per-vertex
 * direction-based RGB colour — the standard tractography convention where
 * |X|=red (left↔right commissural fibers), |Y|=green (anterior↔posterior),
 * |Z|=blue (superior↔inferior projections).
 *
 * Why LineSegments2 over THREE.LineSegments: the latter draws 1px-wide GL
 * lines (most platforms ignore linewidth), so on retina displays fibers vanish
 * into single-pixel hairlines.  LineSegments2 instances quads for each
 * segment with a screen-space width via LineMaterial — readable on mobile
 * and 4K alike.  Resolution uniform must track canvas size.
 */

interface BundleMeta {
  id: string;
  nameKo: string;
  nameEn: string;
  color: [number, number, number];
  numStreamlines: number;
  numPoints: number;
}
interface TractsManifest {
  bundles: BundleMeta[];
}

interface ParsedBundle {
  id: string;
  positions: Float32Array;     // line-segment vertex pairs, scene units
  colors: Float32Array;        // RGB per vertex
  fallbackColor: THREE.Color;  // bundle's atlas-assigned color (unused for now)
  centroid: THREE.Vector3;     // 평균 정점 위치 — 라벨 / 카메라 포커스용
}

const TRCT_MAGIC = 0x54435254; // 'TRCT' (LE)

function parseTracts(buf: ArrayBuffer): ParsedBundle[] {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== TRCT_MAGIC) throw new Error('bad TRCT magic');
  const version = dv.getUint32(4, true);
  if (version !== 1) throw new Error(`unsupported TRCT version ${version}`);
  const numBundles = dv.getUint32(8, true);

  const bundles: ParsedBundle[] = [];
  let p = 12;
  const td = new TextDecoder();

  // Pass 1: read bundle table
  type BundleHeader = {
    id: string;
    color: [number, number, number];
    numStreamlines: number;
    numPoints: number;
    lengthsOff: number;
    pointsOff: number;
  };
  const headers: BundleHeader[] = [];
  for (let i = 0; i < numBundles; i++) {
    const nameLen = dv.getUint32(p, true); p += 4;
    // Names are 4-byte padded for ArrayBuffer alignment (see writer); strip
    // trailing zero bytes.
    let nameEnd = p + nameLen;
    while (nameEnd > p && new Uint8Array(buf, nameEnd - 1, 1)[0] === 0) nameEnd--;
    const id = td.decode(new Uint8Array(buf, p, nameEnd - p));
    p += nameLen;
    const r = dv.getFloat32(p, true); p += 4;
    const g = dv.getFloat32(p, true); p += 4;
    const b = dv.getFloat32(p, true); p += 4;
    const numStreamlines = dv.getUint32(p, true); p += 4;
    const numPoints = dv.getUint32(p, true); p += 4;
    const lengthsOff = dv.getUint32(p, true); p += 4;
    const pointsOff = dv.getUint32(p, true); p += 4;
    headers.push({ id, color: [r, g, b], numStreamlines, numPoints, lengthsOff, pointsOff });
  }

  // Pass 2: build LineSegments arrays per bundle.  For each polyline of N
  // points we emit (N-1) segments = 2*(N-1) vertices.
  for (const h of headers) {
    const lengths = new Uint32Array(buf, h.lengthsOff, h.numStreamlines);
    const points = new Float32Array(buf, h.pointsOff, h.numPoints * 3);

    let totalSegVerts = 0;
    for (let i = 0; i < h.numStreamlines; i++) totalSegVerts += (lengths[i] - 1) * 2;

    const positions = new Float32Array(totalSegVerts * 3);
    const colors = new Float32Array(totalSegVerts * 3);

    let ptCursor = 0;
    let segCursor = 0;
    for (let i = 0; i < h.numStreamlines; i++) {
      const n = lengths[i];
      for (let k = 0; k < n - 1; k++) {
        const ax = points[(ptCursor + k) * 3];
        const ay = points[(ptCursor + k) * 3 + 1];
        const az = points[(ptCursor + k) * 3 + 2];
        const bx = points[(ptCursor + k + 1) * 3];
        const by = points[(ptCursor + k + 1) * 3 + 1];
        const bz = points[(ptCursor + k + 1) * 3 + 2];

        positions[segCursor * 3]     = ax;
        positions[segCursor * 3 + 1] = ay;
        positions[segCursor * 3 + 2] = az;
        positions[(segCursor + 1) * 3]     = bx;
        positions[(segCursor + 1) * 3 + 1] = by;
        positions[(segCursor + 1) * 3 + 2] = bz;

        // direction-based color (absolute tangent components)
        const dx = bx - ax;
        const dy = by - ay;
        const dz = bz - az;
        const len = Math.hypot(dx, dy, dz) || 1;
        const cr = Math.abs(dx) / len;
        const cg = Math.abs(dy) / len;
        const cb = Math.abs(dz) / len;
        colors[segCursor * 3]     = cr;
        colors[segCursor * 3 + 1] = cg;
        colors[segCursor * 3 + 2] = cb;
        colors[(segCursor + 1) * 3]     = cr;
        colors[(segCursor + 1) * 3 + 1] = cg;
        colors[(segCursor + 1) * 3 + 2] = cb;

        segCursor += 2;
      }
      ptCursor += n;
    }

    // 라벨 배치용 중심점.  bounding sphere center 보다 streamline 분포에
     // 가까운 평균 정점 위치를 쓴다 — 곡선이 한쪽으로 치우치면 bbox 중심은
     // 빈 공간에 떨어지지만 mean 은 fiber 위에 자연스럽게 앉는다.
    let cx = 0, cy = 0, cz = 0;
    const N = positions.length / 3;
    for (let i = 0; i < positions.length; i += 3) {
      cx += positions[i];
      cy += positions[i + 1];
      cz += positions[i + 2];
    }
    const centroid = new THREE.Vector3(cx / N, cy / N, cz / N);

    bundles.push({
      id: h.id,
      positions,
      colors,
      fallbackColor: new THREE.Color(h.color[0], h.color[1], h.color[2]),
      centroid,
    });
  }
  return bundles;
}

export function TractBundles() {
  const showTracts = useBrainStore((s) => s.showTracts);
  const showLabels = useBrainStore((s) => s.showLabels);
  const tractBundleVisibility = useBrainStore((s) => s.tractBundleVisibility);
  const selectedRegionId = useBrainStore((s) => s.selectedRegion?.id ?? null);
  const highlightedBundleId = useBrainStore((s) => s.highlightedBundleId);
  const hoveredBundleId = useBrainStore((s) => s.hoveredBundleId);
  const setHoveredBundle = useBrainStore((s) => s.setHoveredBundle);
  const setHighlightedBundle = useBrainStore((s) => s.setHighlightedBundle);
  const lowPoly = useLowPoly();
  const raycaster = useThree((s) => s.raycaster);

  // Line2 / LineSegments2 는 자체 raycast 메서드를 갖지만 raycaster 의
  // params.Line2.threshold 가 0 (기본) 이면 어떤 점도 안 잡힌다.  scene unit
  // 0.05 (= 0.5mm) 정도면 fiber 굵기 + 약간의 여유로 픽킹 자연스러움.
  // (lint: 의도적으로 three 의 raycaster 내부 상태를 변경한다.)
  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const params = raycaster.params as any;
    params.Line2 = params.Line2 ?? {};
    params.Line2.threshold = 0.05;
  }, [raycaster]);
  /* eslint-enable react-hooks/immutability */
  const [bundles, setBundles] = useState<ParsedBundle[] | null>(null);
  const [manifest, setManifest] = useState<TractsManifest | null>(null);

  useEffect(() => {
    if (!showTracts) return;
    if (bundles) return;
    let cancelled = false;
    (async () => {
      try {
        const [binRes, jsonRes] = await Promise.all([
          fetch('/meshes/tracts.bin'),
          fetch('/meshes/tracts.json'),
        ]);
        if (!binRes.ok || !jsonRes.ok) throw new Error('tracts asset missing');
        const buf = await binRes.arrayBuffer();
        const meta = (await jsonRes.json()) as TractsManifest;
        if (cancelled) return;
        setBundles(parseTracts(buf));
        setManifest(meta);
      } catch (err) {
        console.warn('[TractBundles] load failed:', err);
      }
    })();
    return () => { cancelled = true; };
  }, [showTracts, bundles]);

  // Build one LineSegments2 per bundle.  Reuse across renders — only
  // material.opacity changes when selection toggles.
  const segments = useMemo(() => {
    if (!bundles) return null;
    return bundles.map((b) => {
      const geom = new LineSegmentsGeometry();
      geom.setPositions(b.positions);
      geom.setColors(b.colors);
      const mat = new LineMaterial({
        vertexColors: true,
        // 픽셀 단위 두께. 너무 굵으면 화면 가득 차서 형태가 뭉개지고,
        // 너무 얇으면 직전 LineSegments 와 다를 게 없음. 1.5 가 균형점.
        linewidth: 1.5,
        transparent: true,
        // Normal alpha blend.  AdditiveBlending + Bloom 으로는 12 번들이
        // 겹치는 영역에서 화면이 완전히 하얗게 blowout 되었다.  alpha blend
        // 로 바꾸고 toneMapped:true 로 bloom 패스도 정상 톤매핑 통과.
        opacity: 0.32,
        // 솔리드/반투명 cortex 모드에서도 fiber 가 보여야 한다.  cortex 가
        // depth 를 쓰면 그 뒤의 fiber 가 가려지는데, 시각화 목적상 fiber 는
        // 항상 위에 보여주는 게 의도.  renderOrder=4 로 cortex 다음에 그리고
        // depthTest 는 끈다.
        depthTest: false,
        depthWrite: false,
        toneMapped: true,
        worldUnits: false,
      });
      const seg = new LineSegments2(geom, mat);
      seg.frustumCulled = false;
      seg.computeLineDistances();
      seg.renderOrder = 4;
      // segCount = positions vertices / 2 (각 segment 는 2 정점).  lowpoly
      // 모드에서 instanceCount 를 절반으로 줄여 GPU 부담 ↓ — streamline 은
      // TRK 에서 거의 무작위 순서라 앞쪽 절반도 통계적으로 대표.
      const segCount = b.positions.length / 6;
      return { id: b.id, object: seg, material: mat, geometry: geom, centroid: b.centroid, segCount };
    });
  }, [bundles]);

  // lowpoly toggle: 각 bundle 의 instanceCount 를 segCount 또는 segCount/2 로
  // 갱신한다. 모바일·SwiftShader 에서 12 × 1.5k = 18k segment quad instance 가
  // GPU 부담이 큼.
  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    if (!segments) return;
    for (const s of segments) {
      const factor = lowPoly ? 0.5 : 1.0;
      s.geometry.instanceCount = Math.max(2, Math.floor(s.segCount * factor));
      // lowpoly 에선 약간 두껍게 — 줄어든 라인 수를 시각적 두께로 보정.
      s.material.linewidth = lowPoly ? 1.8 : 1.5;
    }
  }, [segments, lowPoly]);
  /* eslint-enable react-hooks/immutability */

  // LineMaterial needs the framebuffer resolution to compute screen-space
  // line width.  Track canvas size and update each material's resolution
  // uniform whenever it changes.
  const size = useThree((s) => s.size);
  useEffect(() => {
    if (!segments) return;
    for (const s of segments) s.material.resolution.set(size.width, size.height);
  }, [segments, size.width, size.height]);

  // Manifest carries the human-readable bundle metadata; the raw bundles
  // already hold rendering data, so the manifest is currently consumed only
  // by the UI side — keep the variable referenced so the hook stays alive.
  void manifest;

  // 강조 우선순위: 번들 자체를 사용자가 focus 했으면 그걸 hot, 다른 모든
  // 번들 dim. 그 다음 region 선택 → bundlesForRegion. 둘 다 아니면 균등.
  const { hotSet, hasHighlight } = useMemo(() => {
    if (highlightedBundleId) {
      return { hotSet: new Set([highlightedBundleId]), hasHighlight: true };
    }
    const fromRegion = bundlesForRegion(selectedRegionId);
    return { hotSet: fromRegion, hasHighlight: fromRegion.size > 0 };
  }, [highlightedBundleId, selectedRegionId]);

  // selection / visibility 상태가 바뀌면 LineSegments2 객체는 재생성하지 말고
  // material 의 opacity 만 in-place 갱신한다 — geometry 재할당은 대용량 자산
  // 에서 비용이 크다.  (lint: 의도적으로 THREE 객체 내부 상태를 변경한다 —
  // segments 참조 자체는 그대로 둔다.)
  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    if (!segments) return;
    for (const s of segments) {
      const visible = tractBundleVisibility[s.id] ?? true;
      const dimmed = hasHighlight && !hotSet.has(s.id);
      const isHot = hasHighlight && hotSet.has(s.id);
      const isHovered = hoveredBundleId === s.id;
      s.object.visible = visible;
      // alpha blend 로 바뀌면서 값 재조정.  default 0.32, dim 0.05, hot 0.7.
      // hover 는 기본값과 hot 사이로 가볍게 부각 — 다른 번들은 그대로.
      let op = isHot ? 0.7 : dimmed ? 0.05 : 0.32;
      if (isHovered && !isHot) op = Math.max(op, 0.55);
      s.material.opacity = op;
    }
  }, [segments, tractBundleVisibility, hasHighlight, hotSet, hoveredBundleId]);
  /* eslint-enable react-hooks/immutability */

  if (!showTracts || !segments) return null;

  return (
    <group renderOrder={4}>
      {segments.map((s) => (
        <primitive
          key={s.id}
          object={s.object}
          onPointerOver={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            setHoveredBundle(s.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredBundle(null);
            document.body.style.cursor = 'auto';
          }}
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            // 3D 클릭 → 패널 클릭과 동일한 의미: focus 토글.
            setHighlightedBundle(highlightedBundleId === s.id ? null : s.id);
          }}
        />
      ))}
      {showLabels && (() => {
        // 라벨 표시 정책 (12 번들이 모두 켜진 비강조 모드에선 화면 중앙이
        // 라벨로 도배되므로 자동 stagger):
        //   - 강조 모드 → 부각된 번들 (+ 호버 중이면 호버 번들도)
        //   - 비강조 모드 + 보이는 번들 ≤ 2 → 모두 (사용자가 좁혀놓은 상태)
        //   - 비강조 모드 + > 2 → 호버 중인 번들만 (마우스 프리뷰)
        const visibleCount = segments.filter(
          (s) => tractBundleVisibility[s.id] ?? true,
        ).length;
        const showInIdle = !hasHighlight && visibleCount <= 2;
        return segments.map((s) => {
          const visible = tractBundleVisibility[s.id] ?? true;
          if (!visible) return null;
          const isHot = hasHighlight && hotSet.has(s.id);
          const isHovered = hoveredBundleId === s.id;
          // 표시 결정 — hot 이거나 hover 중이거나 idle ≤2 모드일 때만.
          if (hasHighlight) {
            if (!isHot && !isHovered) return null;
          } else {
            if (!showInIdle && !isHovered) return null;
          }
          const def = TRACT_BUNDLE_BY_ID[s.id];
          if (!def) return null;
          const swatch = `rgb(${Math.round(def.color[0] * 255)}, ${Math.round(def.color[1] * 255)}, ${Math.round(def.color[2] * 255)})`;
          return (
            <FacingLabel
              key={`label-${s.id}`}
              anchor={[s.centroid.x, s.centroid.y, s.centroid.z]}
              color={swatch}
              nameEn={def.nameEn}
              nameKo={def.nameKo}
              abbreviation={def.id}
              emphasized={isHot || isHovered}
              distanceFactor={20}
            />
          );
        });
      })()}
    </group>
  );
}
