#!/usr/bin/env node
// Lists every mesh node of a GLB (name, triangles, materials, bounding box) so
// you can write a binding.json for it, and (with --binding) checks an existing
// binding against the model.
//
//   node scripts/inspect-model.mjs <model.glb> [--binding path/to/binding.json]

import { readFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--binding");
const bindingPath = args.includes("--binding") ? args[args.indexOf("--binding") + 1] : null;
if (!file) {
  console.error("usage: inspect-model.mjs <model.glb> [--binding binding.json]");
  process.exit(1);
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(file);
const root = doc.getRoot();

const f = (n) => n.toFixed(2).padStart(6);
const rows = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const prims = mesh.listPrimitives();
  const tris = prims.reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0);
  const mats = [...new Set(prims.map((p) => p.getMaterial()?.getName() ?? "(none)"))];
  const { min, max } = getBounds(node);
  rows.push({ name: node.getName(), tris, mats, min, max });
}
rows.sort((a, b) => a.name.localeCompare(b.name));

const scene = root.getDefaultScene() ?? root.listScenes()[0];
const { min, max } = getBounds(scene);
console.log(`file: ${file}`);
console.log(`scene bounds: x[${f(min[0])},${f(max[0])}] y[${f(min[1])},${f(max[1])}] z[${f(min[2])},${f(max[2])}]  (glTF is +Y up)`);
console.log(`mesh nodes: ${rows.length}, triangles: ${Math.round(rows.reduce((n, r) => n + r.tris, 0)).toLocaleString()}`);
console.log(
  `materials: ${root
    .listMaterials()
    .map((m) => m.getName())
    .join(", ")}\n`,
);
for (const r of rows) {
  console.log(
    `${r.name.padEnd(30)} ${String(Math.round(r.tris)).padStart(7)} tris  x[${f(r.min[0])},${f(r.max[0])}] y[${f(r.min[1])},${f(r.max[1])}] z[${f(r.min[2])},${f(r.max[2])}]  ${r.mats.join(", ")}`,
  );
}

if (bindingPath) {
  const binding = JSON.parse(readFileSync(bindingPath, "utf8"));
  const toRegex = (pattern) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`, "i");
  const claimed = new Map();
  console.log(`\nbinding: ${bindingPath}`);
  for (const [partId, patterns] of Object.entries(binding.parts ?? {})) {
    const hits = rows.filter((r) => patterns.some((p) => toRegex(p).test(r.name)));
    for (const h of hits) claimed.set(h.name, [...(claimed.get(h.name) ?? []), partId]);
    console.log(`${hits.length ? "ok  " : "MISS"} ${partId.padEnd(18)} -> ${hits.map((h) => h.name).join(", ") || "(no nodes matched)"}`);
  }
  const unbound = rows.filter((r) => !claimed.has(r.name)).map((r) => r.name);
  const dupes = [...claimed].filter(([, ids]) => ids.length > 1);
  console.log(`\nunbound nodes (static, not explodable): ${unbound.join(", ") || "none"}`);
  if (dupes.length) console.log(`nodes bound to several parts: ${dupes.map(([n, ids]) => `${n} (${ids.join("/")})`).join(", ")}`);
  const materials = root.listMaterials().map((m) => m.getName());
  const unmapped = materials.filter((name) => !Object.keys(binding.materials ?? {}).some((p) => toRegex(p).test(name)));
  console.log(`materials without a role (fall back to "${binding.defaultRole ?? "paint"}"): ${unmapped.join(", ") || "none"}`);
}
