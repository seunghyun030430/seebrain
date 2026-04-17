import * as THREE from 'three';

/**
 * Procedural realistic brain mesh generator v2.
 *
 * Key improvements:
 * - Deep longitudinal fissure clearly splitting two hemispheres
 * - Much stronger gyri/sulci displacement (walnut-like wrinkles)
 * - Better overall brain proportions (wider, flatter, less spherical)
 * - High segment count for real GPU, adaptive for SwiftShader
 */

// ─── Noise functions ──────────────────────────────────────────

function hash3(x: number, y: number, z: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) / 2147483648;
}

function smoothNoise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  // Quintic interpolation for smoother results
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const sz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  return (
    n000 * (1-sx)*(1-sy)*(1-sz) + n100 * sx*(1-sy)*(1-sz) +
    n010 * (1-sx)*sy*(1-sz)     + n110 * sx*sy*(1-sz) +
    n001 * (1-sx)*(1-sy)*sz     + n101 * sx*(1-sy)*sz +
    n011 * (1-sx)*sy*sz         + n111 * sx*sy*sz
  );
}

/** Fractal Brownian Motion — organic surface detail */
function fbm(x: number, y: number, z: number, octaves: number = 4): number {
  let value = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (smoothNoise3D(x * freq, y * freq, z * freq) - 0.5) * 2;
    amp *= 0.5;
    freq *= 2.1;
  }
  return value;
}

/** Ridged noise — creates sharper grooves (sulci) */
function ridgedNoise(x: number, y: number, z: number, octaves: number = 3): number {
  let value = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(smoothNoise3D(x * freq, y * freq, z * freq) - 0.5) * 2;
    value += amp * n * n; // squaring makes ridges sharper
    amp *= 0.5;
    freq *= 2.0;
  }
  return value;
}

// ─── Anatomical fissures ──────────────────────────────────────

/**
 * Longitudinal fissure — the BIG split between left and right hemispheres.
 * This is the most visually important feature of a brain seen from above.
 */
function longitudinalFissure(nx: number, _ny: number, nz: number): number {
  // Visible from top of brain — deep, narrow groove at x ≈ 0
  const topFactor = Math.max(0, nz + 0.1); // active across most of superior surface
  // Very tight Gaussian — narrow but deep
  const width = 120; // tighter = narrower fissure
  const depth = 0.65; // much deeper than before
  const groove = Math.exp(-nx * nx * width) * topFactor * depth;

  // Also slightly visible on anterior and posterior poles
  const poleFactor = Math.max(0, Math.abs(_ny) - 0.4) * 0.5;
  const poleGroove = Math.exp(-nx * nx * 60) * poleFactor * 0.3;

  return groove + poleGroove;
}

/** Central sulcus (Rolando) — divides frontal from parietal lobe */
function centralSulcus(nx: number, ny: number, nz: number): number {
  if (nz < 0) return 0;
  const centerY = 0.12 + nx * 0.1; // slight diagonal
  const dist = Math.abs(ny - centerY);
  return Math.exp(-dist * dist * 500) * 0.15 * Math.max(0, nz) * (1 - Math.exp(-nx * nx * 8));
}

/** Lateral (Sylvian) fissure — the big horizontal groove on each side */
function lateralFissure(nx: number, ny: number, nz: number): number {
  const absX = Math.abs(nx);
  if (absX < 0.25) return 0;
  // Runs horizontally at about nz ≈ -0.05, from lateral to medial
  const centerZ = -0.05 - (absX - 0.5) * 0.1;
  const centerY = 0.05 + (absX - 0.5) * 0.15;
  const dz = nz - centerZ;
  const dy = ny - centerY;
  const dist = Math.sqrt(dz * dz * 2 + dy * dy);
  return Math.exp(-dist * dist * 300) * 0.12 * Math.min(1, absX * 1.5);
}

/** Parieto-occipital sulcus */
function parietoOccipitalSulcus(nx: number, ny: number, nz: number): number {
  if (nz < 0.1) return 0;
  const centerY = -0.5;
  const dist = Math.abs(ny - centerY);
  const lateral = 1 - Math.exp(-nx * nx * 8); // not on midline
  return Math.exp(-dist * dist * 400) * 0.08 * Math.max(0, nz - 0.1) * lateral;
}

/** Precentral sulcus */
function precentralSulcus(nx: number, ny: number, nz: number): number {
  if (nz < 0) return 0;
  const centerY = 0.28 + nx * 0.06;
  const dist = Math.abs(ny - centerY);
  return Math.exp(-dist * dist * 400) * 0.07 * Math.max(0, nz) * (1 - Math.exp(-nx * nx * 6));
}

/** Postcentral sulcus */
function postcentralSulcus(nx: number, ny: number, nz: number): number {
  if (nz < 0) return 0;
  const centerY = -0.02 + nx * 0.07;
  const dist = Math.abs(ny - centerY);
  return Math.exp(-dist * dist * 400) * 0.06 * Math.max(0, nz) * (1 - Math.exp(-nx * nx * 6));
}

/** Superior temporal sulcus */
function superiorTemporalSulcus(nx: number, ny: number, nz: number): number {
  const absX = Math.abs(nx);
  if (absX < 0.3) return 0;
  const centerZ = -0.2 - (absX - 0.5) * 0.08;
  const centerY = 0.0 + (absX - 0.5) * 0.1;
  const dz = nz - centerZ;
  const dy = ny - centerY;
  const dist = Math.sqrt(dz * dz * 2 + dy * dy);
  return Math.exp(-dist * dist * 250) * 0.06 * Math.min(1, absX * 1.2);
}

// ─── Main geometry builder ────────────────────────────────────

export function createRealisticBrainGeometry(segments: number = 80): THREE.BufferGeometry {
  const segsH = segments;
  const segsV = Math.max(12, Math.floor(segments * 0.6));
  const geo = new THREE.SphereGeometry(1, segsH, segsV);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // ── 1. Base brain proportions ──
    // x = lateral (left-right), y = anterior-posterior, z = superior-inferior
    let x = v.x * 6.8;   // wider laterally
    let y = v.y * 5.0;   // shorter AP
    let z = v.z * 5.2;   // moderate height

    // ── 2. Anatomical shape ──

    // Flatten inferior surface (bottom of brain)
    if (z < -0.3) {
      z *= 0.55 + 0.15 * Math.max(0, 1 + z); // more aggressive flattening
    }

    // Flatten slightly on top too (brain isn't perfectly round on top)
    if (z > 3.5) {
      z = 3.5 + (z - 3.5) * 0.7;
    }

    // Narrow frontal pole (anterior)
    const frontFactor = Math.max(0, y / 5.0);
    if (frontFactor > 0.35) {
      const narrow = (frontFactor - 0.35) * 0.45;
      x *= (1 - narrow);
      z *= (1 - narrow * 0.2);
    }

    // Round out the frontal lobe (more bulbous)
    if (y > 2) {
      const bulge = Math.max(0, (y - 2) * 0.04);
      x *= (1 + bulge * 0.5);
    }

    // Temporal lobe bulge
    const absX = Math.abs(x);
    if (absX > 3.5 && z < 0.5 && y > -1.5) {
      const bulge = Math.max(0, (absX - 3.5) * 0.06);
      x += Math.sign(x) * bulge;
      z -= bulge * 0.3; // temporal hangs down slightly
    }

    // Occipital pole narrowing (posterior)
    if (y < -3) {
      const occNarrow = Math.min(0.35, (-y - 3) * 0.08);
      x *= (1 - occNarrow);
      z *= (1 - occNarrow * 0.15);
    }

    // Occipital wider than frontal overall
    if (y < -1) {
      x *= 1 + Math.min(0.06, (-y - 1) * 0.015);
    }

    // Cerebellum hint (inferior posterior bulge)
    if (y < -2 && z < -1.5) {
      const cbFactor = Math.max(0, (-y - 2) * 0.1) * Math.max(0, (-z - 1.5) * 0.15);
      x *= (1 + cbFactor * 0.3);
      z -= cbFactor * 0.4;
    }

    // ── 3. Normalized coords for noise/fissures ──
    const nx = x / 6.8;
    const ny = y / 5.0;
    const nz = z / 5.2;
    const r = Math.sqrt(x * x + y * y + z * z);

    // ── 4. MAJOR FISSURES — these define the brain's identity ──
    const fLong = longitudinalFissure(nx, ny, nz);
    const fCentral = centralSulcus(nx, ny, nz);
    const fLateral = lateralFissure(nx, ny, nz);
    const fPO = parietoOccipitalSulcus(nx, ny, nz);
    const fPreC = precentralSulcus(nx, ny, nz);
    const fPostC = postcentralSulcus(nx, ny, nz);
    const fSTS = superiorTemporalSulcus(nx, ny, nz);

    const totalFissure = fLong + fCentral + fLateral + fPO + fPreC + fPostC + fSTS;

    if (r > 0.01 && totalFissure > 0.001) {
      norm.set(x, y, z).normalize();
      // Push vertices INWARD along normal — deep grooves
      x -= norm.x * totalFissure * 5.5;
      y -= norm.y * totalFissure * 5.5;
      z -= norm.z * totalFissure * 5.5;
    }

    // ── 5. GYRI / SULCI — wrinkled surface texture ──
    // Only apply on the outer surface (not deep in fissures)
    const fissureFade = Math.max(0.2, 1 - totalFissure * 3); // reduce wrinkles inside fissures

    // Large primary folds
    const g1 = fbm(nx * 5, ny * 5, nz * 5, 3) * 0.45;
    // Secondary folds (different offset for variety)
    const g2 = fbm(nx * 9 + 7.1, ny * 9 + 3.3, nz * 9 + 5.7, 3) * 0.25;
    // Ridged sulci — creates the sharp groove lines
    const g3 = ridgedNoise(nx * 7 + 2.1, ny * 7 + 8.3, nz * 7 + 4.2, 3) * 0.15;
    // Fine detail
    const g4 = smoothNoise3D(nx * 18 + 13, ny * 18 + 11, nz * 18 + 17) * 0.06;

    const totalGyri = (g1 + g2 - g3 + g4) * fissureFade;

    if (r > 0.01) {
      norm.set(x, y, z).normalize();
      x += norm.x * totalGyri;
      y += norm.y * totalGyri;
      z += norm.z * totalGyri;
    }

    // SWAP Y↔Z for Three.js coordinate system:
    // Internal: x=lateral, y=anterior-posterior, z=superior-inferior
    // Three.js: x=lateral, Y=UP (superior), Z=FORWARD (anterior)
    pos.setXYZ(i, x, z, -y);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Create an organically deformed region patch.
 * Smaller, flatter — sits like a marker zone on the cortex.
 */
export function createRegionPatch(
  _position: [number, number, number],
  size: [number, number, number],
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    let x = v.x * size[0] * 0.3;
    let y = v.y * size[1] * 0.3;
    let z = v.z * size[2] * 0.3;

    // Organic deformation
    const nx = v.x * 3 + seed * 0.1;
    const ny = v.y * 3 + seed * 0.07;
    const nz = v.z * 3 + seed * 0.13;
    const n = smoothNoise3D(nx, ny, nz) * 0.15;
    const s = 1 + n;
    x *= s;
    y *= s;
    z *= s;

    // Flatten bottom so it conforms to cortex surface
    if (v.y < -0.2) y *= 0.65;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}
