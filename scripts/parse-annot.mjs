#!/usr/bin/env node
/**
 * FreeSurfer annotation (.annot) parser.
 *
 * File format (big-endian, binary):
 *   int32  numVertices
 *   [vertexId:int32, rgbaLabel:int32] × numVertices
 *   int32  tag                // -2 means a color table follows
 *   int32  ctabVersion        // if < 0, version 2 follows
 *   int32  maxStructIndex
 *   int32  fnameLen
 *   char   fname[fnameLen]
 *   int32  numEntries
 *   numEntries ×
 *     int32  structureIndex
 *     int32  nameLen
 *     char   name[nameLen]    // null-terminated
 *     int32  r
 *     int32  g
 *     int32  b
 *     int32  flag             // alpha
 *
 * The per-vertex label is an RGBA-packed integer (r + g<<8 + b<<16 + a<<24)
 * which we look up in the color table to resolve the structure.
 */

import { readFileSync } from 'node:fs';

export function parseAnnot(path) {
  const buf = readFileSync(path);
  let offset = 0;

  const readInt32 = () => {
    const v = buf.readInt32BE(offset);
    offset += 4;
    return v;
  };
  const readString = (len) => {
    const s = buf.slice(offset, offset + len).toString('utf8').replace(/\0+$/, '');
    offset += len;
    return s;
  };

  const numVertices = readInt32();
  const vertexLabels = new Int32Array(numVertices); // RGBA-packed label per vertex

  for (let i = 0; i < numVertices; i++) {
    const vid = readInt32();
    const label = readInt32();
    if (vid !== i) {
      // Vertex indices should be sequential for fsaverage
      // but store by index just in case
    }
    vertexLabels[vid] = label;
  }

  // CTAB presence flag (1 = present)
  const hasCtab = readInt32();
  if (hasCtab !== 1) throw new Error(`Expected CTAB presence flag 1, got ${hasCtab}`);

  // Version marker (negative = version 2, positive = version 1)
  const ctabVersion = readInt32();
  if (ctabVersion >= 0) {
    throw new Error('Version 1 CTAB not supported yet');
  }

  // Version 2 layout
  readInt32(); // maxStructIndex (ignored)
  const fnameLen = readInt32();
  readString(fnameLen); // colortable filename, ignored
  const numEntries = readInt32();

  const entries = []; // { structIndex, name, r, g, b, a, rgba }
  for (let i = 0; i < numEntries; i++) {
    const structIndex = readInt32();
    const nameLen = readInt32();
    const name = readString(nameLen);
    const r = readInt32();
    const g = readInt32();
    const b = readInt32();
    const flag = readInt32();
    const rgba = (r & 0xff) | ((g & 0xff) << 8) | ((b & 0xff) << 16) | ((flag & 0xff) << 24);
    entries.push({ structIndex, name, r, g, b, a: flag, rgba });
  }

  // Build lookup: rgba → entry
  const byRgba = new Map();
  for (const e of entries) byRgba.set(e.rgba >>> 0, e);

  return { numVertices, vertexLabels, entries, byRgba };
}

// CLI — print summary
if (import.meta.url === `file://${process.argv[1]}`) {
  const path = process.argv[2];
  if (!path) {
    console.error('Usage: parse-annot.mjs <file.annot>');
    process.exit(1);
  }
  const annot = parseAnnot(path);
  console.log(`Vertices: ${annot.numVertices}`);
  console.log(`Entries: ${annot.entries.length}`);

  // Count per-region vertex coverage
  const counts = new Map();
  for (let i = 0; i < annot.vertexLabels.length; i++) {
    const rgba = annot.vertexLabels[i] >>> 0;
    counts.set(rgba, (counts.get(rgba) || 0) + 1);
  }
  for (const e of annot.entries) {
    const n = counts.get(e.rgba >>> 0) || 0;
    console.log(
      `  [${String(e.structIndex).padStart(2)}] ${e.name.padEnd(30)} ` +
      `rgb(${e.r},${e.g},${e.b})  ${n} verts`
    );
  }
  const unknown = Array.from(counts.entries())
    .filter(([rgba]) => !annot.byRgba.has(rgba))
    .reduce((s, [, n]) => s + n, 0);
  if (unknown) console.log(`  Unknown rgba labels: ${unknown} verts`);
}
