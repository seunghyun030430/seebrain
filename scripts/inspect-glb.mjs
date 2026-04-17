#!/usr/bin/env node
import { NodeIO } from '@gltf-transform/core';

const io = new NodeIO();
const doc = await io.read('public/meshes/brain.glb');
const meshes = doc.getRoot().listMeshes();
for (const mesh of meshes) {
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION').getArray();
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      minX = Math.min(minX, pos[i]);     maxX = Math.max(maxX, pos[i]);
      minY = Math.min(minY, pos[i + 1]); maxY = Math.max(maxY, pos[i + 1]);
      minZ = Math.min(minZ, pos[i + 2]); maxZ = Math.max(maxZ, pos[i + 2]);
    }
    const n = pos.length / 3;
    console.log(`${mesh.getName()} · ${n} verts`);
    console.log(`  X: ${minX.toFixed(2)} ~ ${maxX.toFixed(2)}`);
    console.log(`  Y: ${minY.toFixed(2)} ~ ${maxY.toFixed(2)}`);
    console.log(`  Z: ${minZ.toFixed(2)} ~ ${maxZ.toFixed(2)}`);
  }
}
