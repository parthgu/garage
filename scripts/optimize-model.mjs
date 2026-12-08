#!/usr/bin/env node
// Repeatable GLB optimisation: dedup -> weld -> simplify -> reorder -> quantize
// -> Meshopt compression (level "high"), with textures resized and re-encoded as WebP.
//
//   node scripts/optimize-model.mjs <in.glb> <out.glb> [options]
//
//   --ratio 0.6                 default share of triangles to keep
//   --part-ratio "brake_*=0.2"  per-node override (node-name pattern, * wildcard); repeatable,
//                               first match wins. Use it to spend triangles where they show.
//   --error 0.0004              simplification error bound (fraction of the mesh size)
//   --texture-size 1024         longest texture edge
//
// Node names and the node hierarchy are preserved on purpose (no join/flatten):
// the part binding maps logical parts to node names.

import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, quantize, reorder, simplifyPrimitive, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const args = process.argv.slice(2);
const VALUE_FLAGS = ["--ratio", "--part-ratio", "--error", "--texture-size"];
const positional = args.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(args[i - 1]));
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : Number(args[i + 1]);
};

const [input, output] = positional;
if (!input || !output) {
  console.error(
    'usage: optimize-model.mjs <in.glb> <out.glb> [--ratio 0.6] [--part-ratio "pattern=ratio"]... [--error 0.0004] [--texture-size 1024]',
  );
  process.exit(1);
}
const ratio = flag("ratio", 0.6);
const error = flag("error", 0.0004);
const textureSize = flag("texture-size", 1024);
const toRegex = (pattern) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`, "i");
const partRatios = args
  .map((a, i) => (a === "--part-ratio" ? args[i + 1] : null))
  .filter(Boolean)
  .map((spec) => {
    const [pattern, value] = spec.split("=");
    return [toRegex(pattern), Number(value)];
  });
const ratioFor = (name) => partRatios.find(([re]) => re.test(name))?.[1] ?? ratio;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

const count = (prim) => (prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION").getCount()) / 3;
const triangles = (doc) =>
  doc
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((n, p) => n + count(p), 0);

const doc = await io.read(input);
doc.setLogger(new (await import("@gltf-transform/core")).Logger(2)); // warnings only
const before = triangles(doc);

await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepLeaves: false, keepAttributes: false }), weld());

// simplify per node, so each part can have its own budget
const rows = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const r = ratioFor(node.getName());
  const was = mesh.listPrimitives().reduce((n, p) => n + count(p), 0);
  if (r < 1)
    for (const prim of mesh.listPrimitives()) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: r, error, lockBorder: true });
  rows.push([node.getName(), was, mesh.listPrimitives().reduce((n, p) => n + count(p), 0)]);
}

const transforms = [
  prune({ keepLeaves: false, keepAttributes: false }),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 10 }),
];
if (doc.getRoot().listTextures().length > 0) {
  const { default: sharp } = await import("sharp");
  transforms.push(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [textureSize, textureSize] }));
}
// "high" adds Meshopt's filters (8-bit octahedral normals): about a third fewer bytes over the
// wire after Brotli, with no difference you can see in the clearcoat's reflections.
transforms.push(meshopt({ encoder: MeshoptEncoder, level: "high" }));
await doc.transform(...transforms);
await io.write(output, doc);

if (args.includes("--verbose")) {
  for (const [name, was, now] of rows.sort((a, b) => b[2] - a[2]))
    console.log(`  ${name.padEnd(36)} ${String(Math.round(was)).padStart(7)} -> ${String(Math.round(now)).padStart(7)}`);
}
const mb = (p) => (statSync(p).size / 1024 / 1024).toFixed(2);
console.log(`triangles: ${Math.round(before).toLocaleString()} -> ${Math.round(triangles(doc)).toLocaleString()}`);
console.log(`size:      ${mb(input)} MB -> ${mb(output)} MB`);
console.log(
  `nodes:     ${doc.getRoot().listNodes().length}, materials: ${doc.getRoot().listMaterials().length}, textures: ${doc.getRoot().listTextures().length}`,
);
