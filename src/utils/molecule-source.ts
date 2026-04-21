/**
 * Shared loaders + types for 3Dmol.js molecule rendering.
 *
 * Two viewer surfaces (MoleculeModal, MoleculeTile in RelationGraph) rely
 * on the same PubChem/RCSB fetch logic — centralised here so bug fixes and
 * cache reuse happen once.
 */

import type { Neurotransmitter } from '../data/neurotransmitters';

const PUBCHEM_3D = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/record/SDF?record_type=3d`;
const PUBCHEM_2D = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/record/SDF?record_type=2d`;
export const PUBCHEM_PNG = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?image_size=300x300`;
const PUBCHEM_PROPS = (cid: number) =>
  `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight/JSON`;
const RCSB_PDB = (id: string) =>
  `https://files.rcsb.org/view/${id.toUpperCase()}.pdb`;

export type StructureFormat = 'sdf' | 'pdb';

export type Source =
  | { kind: 'cid'; cid: number }
  | { kind: 'pdb'; pdbId: string };

export interface LoadedStructure {
  data: string;
  format: StructureFormat;
  /** true iff genuine 3D coords (PubChem 3D or RCSB PDB). 2D fallback is
   *  coplanar — still parseable but looks flat. */
  is3d: boolean;
}

export interface ChemProps {
  formula: string;
  weight: number;
}

const structCache = new Map<string, LoadedStructure>();
const propsCache = new Map<number, ChemProps>();

export function sourceFor(nt: Neurotransmitter): Source | null {
  if (nt.pubchemCid) return { kind: 'cid', cid: nt.pubchemCid };
  if (nt.pdbId) return { kind: 'pdb', pdbId: nt.pdbId };
  return null;
}

export async function fetchStructure(source: Source): Promise<LoadedStructure> {
  const key = source.kind === 'cid' ? `cid:${source.cid}` : `pdb:${source.pdbId}`;
  const hit = structCache.get(key);
  if (hit) return hit;

  if (source.kind === 'pdb') {
    const r = await fetch(RCSB_PDB(source.pdbId));
    if (!r.ok) throw new Error(`RCSB ${source.pdbId} HTTP ${r.status}`);
    const loaded: LoadedStructure = {
      data: await r.text(),
      format: 'pdb',
      is3d: true,
    };
    structCache.set(key, loaded);
    return loaded;
  }

  const r3d = await fetch(PUBCHEM_3D(source.cid));
  if (r3d.ok) {
    const loaded: LoadedStructure = {
      data: await r3d.text(),
      format: 'sdf',
      is3d: true,
    };
    structCache.set(key, loaded);
    return loaded;
  }
  const r2d = await fetch(PUBCHEM_2D(source.cid));
  if (!r2d.ok) throw new Error(`PubChem ${source.cid} HTTP ${r2d.status}`);
  const loaded: LoadedStructure = {
    data: await r2d.text(),
    format: 'sdf',
    is3d: false,
  };
  structCache.set(key, loaded);
  return loaded;
}

export async function fetchProps(cid: number): Promise<ChemProps | null> {
  const hit = propsCache.get(cid);
  if (hit) return hit;
  try {
    const r = await fetch(PUBCHEM_PROPS(cid));
    if (!r.ok) return null;
    const j = (await r.json()) as {
      PropertyTable?: {
        Properties?: {
          MolecularFormula?: string;
          MolecularWeight?: string | number;
        }[];
      };
    };
    const p = j.PropertyTable?.Properties?.[0];
    if (!p?.MolecularFormula) return null;
    const out: ChemProps = {
      formula: p.MolecularFormula,
      weight: Number(p.MolecularWeight ?? NaN),
    };
    propsCache.set(cid, out);
    return out;
  } catch {
    return null;
  }
}

// ── 3Dmol viewer helpers ─────────────────────────────────────────
// 중복 타입 정의를 피하기 위해 최소한의 surface만 선언하고, 내부 구현을
// 공유해서 MoleculeModal과 MoleculeTile이 같은 스타일 규칙을 쓰도록 한다.

export interface GLViewer {
  addModel: (data: string, format: string) => void;
  setStyle: (sel: object, style: object) => void;
  zoomTo: () => void;
  zoom: (factor?: number, duration?: number) => void;
  render: () => void;
  clear: () => void;
  addStyle?: (sel: object, style: object) => void;
}

export type StyleId = 'ball-stick' | 'stick' | 'sphere' | 'cartoon';

export function applyStyle(viewer: GLViewer, style: StyleId) {
  viewer.setStyle({}, {});
  switch (style) {
    case 'ball-stick':
      viewer.setStyle(
        {},
        {
          stick: { radius: 0.16, colorscheme: 'Jmol' },
          sphere: { scale: 0.25, colorscheme: 'Jmol' },
        },
      );
      break;
    case 'stick':
      viewer.setStyle({}, { stick: { radius: 0.2, colorscheme: 'Jmol' } });
      break;
    case 'sphere':
      viewer.setStyle({}, { sphere: { colorscheme: 'Jmol' } });
      break;
    case 'cartoon': {
      const backboneAtoms = ['N', 'C', 'O', 'H', 'HN', 'HA', 'CA'];
      viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
      if (viewer.addStyle) {
        viewer.addStyle(
          { not: { atom: backboneAtoms } },
          { stick: { radius: 0.14, colorscheme: 'Jmol' } },
        );
      } else {
        viewer.setStyle(
          {},
          {
            cartoon: { color: 'spectrum' },
            stick: { radius: 0.12, colorscheme: 'Jmol' },
          },
        );
      }
      break;
    }
  }
  viewer.render();
}

export function defaultStyleFor(format: StructureFormat): StyleId {
  return format === 'pdb' ? 'cartoon' : 'ball-stick';
}

/** Attach inverted-scroll zoom to a 3Dmol viewer. Returns cleanup fn.
 *  User requested: wheel down → zoom in (opposite of 3Dmol default). */
export function attachInvertedWheelZoom(
  host: HTMLElement,
  viewer: GLViewer,
): () => void {
  const handler = (e: WheelEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const mag = Math.min(Math.abs(e.deltaY) / 100, 1);
    const step = 1 + 0.1 * mag;
    const factor = e.deltaY > 0 ? step : 1 / step;
    viewer.zoom(factor);
  };
  host.addEventListener('wheel', handler, { capture: true, passive: false });
  return () => host.removeEventListener('wheel', handler, { capture: true });
}
