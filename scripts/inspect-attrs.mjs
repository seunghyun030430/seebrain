#!/usr/bin/env node
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

const doc = await io.read('public/meshes/brain.glb');
for (const mesh of doc.getRoot().listMeshes()) {
  console.log(`Mesh "${mesh.getName()}":`);
  for (const prim of mesh.listPrimitives()) {
    const attrs = prim.listSemantics();
    const regionAcc = prim.getAttribute('_REGION');
    let regionInfo = 'none';
    if (regionAcc) {
      const arr = regionAcc.getArray();
      const min = Math.min(...Array.from(arr));
      const max = Math.max(...Array.from(arr));
      regionInfo = `count=${arr.length} range=${min}..${max}`;
    }
    console.log(`  prim: ${attrs.join(', ')}  —  _REGION: ${regionInfo}`);
  }
}
