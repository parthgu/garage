#!/usr/bin/env node
// Repeatable GLB optimisation: dedup -> weld -> simplify -> reorder -> quantize
// -> Meshopt compression (+ WebP textures when the model has any).
//
//   node scripts/optimize-model.mjs <in.glb> <out.glb> [--ratio 0.6] [--error 0.0004] [--texture-size 2048]
//
// Node names and the node hierarchy are preserved on purpose (no join/flatten):
// the part binding maps logical parts to node names.

import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, quantize, reorder, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const args = process.argv.slice(2);
const positional = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : Number(args[i + 1]);
};

const [input, output] = positional;
if (!input || !output) {
  console.error("usage: optimize-model.mjs <in.glb> <out.glb> [--ratio 0.6] [--error 0.0004] [--texture-size 2048]");
  process.exit(1);
}
const ratio = flag("ratio", 0.6);
const error = flag("error", 0.0004);
const textureSize = flag("texture-size", 2048);

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

const triangles = (doc) =>
  doc
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0);

const doc = await io.read(input);
const before = triangles(doc);

const transforms = [
  dedup({ keepUniqueNames: true }),
  prune({ keepLeaves: false, keepAttributes: false }),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio, error, lockBorder: true }),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 10 }),
];

if (doc.getRoot().listTextures().length > 0) {
  const { default: sharp } = await import("sharp");
  transforms.push(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [textureSize, textureSize] }));
}

transforms.push(meshopt({ encoder: MeshoptEncoder, level: "medium" }));

await doc.transform(...transforms);
await io.write(output, doc);

const mb = (p) => (statSync(p).size / 1024 / 1024).toFixed(2);
console.log(`triangles: ${Math.round(before).toLocaleString()} -> ${Math.round(triangles(doc)).toLocaleString()}`);
console.log(`size:      ${mb(input)} MB -> ${mb(output)} MB`);
console.log(
  `nodes:     ${doc.getRoot().listNodes().length}, materials: ${doc.getRoot().listMaterials().length}, textures: ${doc.getRoot().listTextures().length}`,
);
