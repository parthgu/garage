#!/usr/bin/env -S npx tsx
// Checks that a car is completely wired in: registered, its manifest consistent, its model
// built and bound to every part, every number sourced, its model credited everywhere.
// Each line is ok / WARN / FAIL; any FAIL exits 1.
//
//   pnpm car:check <slug>      one car
//   pnpm car:check             every car in the registry
//
// This is the finish line of `/add-car` (.claude/skills/add-car/SKILL.md), and safe to run
// any time: it only reads.

import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { cars } from "../src/cars";
import type { CarManifest, ModelBinding, Spec } from "../src/cars/types";

/** budgets from docs/MODEL.md ("Optimising"): the shipped cars are 1-2.4 MB, 100k-330k triangles */
const MAX_TRIANGLES = 500_000;
const WARN_MB = 3;
const MAX_MB = 15;

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const toRegex = (pattern: string) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`, "i");

let failures = 0;
const ok = (msg: string) => console.log(`  ok   ${msg}`);
const warn = (msg: string) => console.log(`  WARN ${msg}`);
const fail = (msg: string) => {
  failures++;
  console.log(`  FAIL ${msg}`);
};
const check = (pass: boolean, good: string, bad: string) => (pass ? ok(good) : fail(bad));

/** `### \`id\` — Publisher` headings in docs/SOURCES.md, with whether their entry has a link (the Sources page needs one) */
function sourceDocs() {
  const lines = read("docs/SOURCES.md").split("\n");
  const docs = new Map<string, { url: boolean }>();
  for (let i = 0; i < lines.length; i++) {
    const heading = /^### `([^`]+)` — (.+)$/.exec(lines[i]);
    if (!heading) continue;
    let url = false;
    for (let j = i + 1; j < lines.length && !lines[j].startsWith("#") && !lines[j].startsWith("|"); j++) {
      if (/<https?:\/\/[^>]+>/.test(lines[j])) url = true;
    }
    docs.set(heading[1], { url });
  }
  return docs;
}

function checkManifest(car: CarManifest) {
  console.log(" manifest");
  check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(car.slug), `slug "${car.slug}"`, `slug "${car.slug}" must be lower-case words joined by "-"`);
  check(cars.filter((c) => c.slug === car.slug).length === 1, "slug is unique", `slug "${car.slug}" is registered twice`);
  check(cars.filter((c) => c.id === car.id).length === 1, "id is unique", `id "${car.id}" is used by another car`);
  for (const key of ["make", "title", "subtitle", "chassis", "fullName", "modelYear"] as const) {
    if (!car[key]?.trim()) fail(`${key} is empty`);
  }

  // what a vehicle of this kind measures, in metres (length, width, height): a typo or a model
  // in millimetres falls outside. A motorcycle's width is over the mirrors (or the bars).
  const kind = car.kind ?? "car";
  const [length, width, height] = car.dimensions;
  const sane =
    kind === "motorcycle"
      ? length > 1.6 && length < 2.7 && width > 0.5 && width < 1.1 && height > 0.8 && height < 1.6
      : length > 3 && length < 6.5 && width > 1.4 && width < 2.4 && height > 0.9 && height < 2;
  check(
    sane,
    `dimensions ${car.dimensions.join(" x ")} m (${kind})`,
    `dimensions ${car.dimensions.join(" x ")} do not look like a ${kind}'s, in metres (length, width, height)`,
  );

  // the same three headline numbers for every car, in this order
  const [sprint, top, power] = car.headline;
  check(
    car.headline.length === 3 && /^0[-–]/.test(sprint.label) && /top speed/i.test(top.label) && /^power$/i.test(power.label),
    `headline: ${car.headline.map((s) => s.label).join(", ")}`,
    `headline must be acceleration ("0-60 mph" / "0-100 km/h"), "Top speed", "Power" - got ${car.headline.map((s) => s.label).join(", ")}`,
  );

  // parts and the info they point at
  const ids = car.parts.map((p) => p.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  check(!dupes.length, `${ids.length} parts, ids unique`, `part ids used twice: ${[...new Set(dupes)].join(", ")}`);
  check(ids.includes("body"), `has the static "body" part`, `no "body" part (the static core: shell, interior, underbody)`);
  const badInfo = car.parts.filter((p) => p.info && !car.info[p.info]).map((p) => `${p.id} -> ${p.info}`);
  check(!badInfo.length, "every part's info exists", `parts point at info that does not exist: ${badInfo.join(", ")}`);
  const unused = Object.keys(car.info).filter((id) => !car.parts.some((p) => p.info === id));
  if (unused.length) warn(`info never used by a part (not reachable in the viewer): ${unused.join(", ")}`);
  for (const [key, info] of Object.entries(car.info)) if (info.id !== key) fail(`info "${key}" has id "${info.id}"`);
  const badVectors = car.parts.filter(
    (p) =>
      ![...p.explode, ...(p.viewDir ?? [1, 1, 1])].every(Number.isFinite) ||
      (p.viewDir && p.viewDir.every((v) => v === 0)) ||
      (p.window && !(p.window[0] >= 0 && p.window[1] <= 1 && p.window[0] < p.window[1])),
  );
  check(
    !badVectors.length,
    "explode / viewDir / window values are valid",
    `bad explode, viewDir or window on: ${badVectors.map((p) => p.id).join(", ")}`,
  );
  const inspectable = car.parts.filter((p) => p.info && !p.viewDir).map((p) => p.id);
  if (inspectable.length) warn(`inspectable parts without a viewDir (framed from a default direction): ${inspectable.join(", ")}`);
}

function checkSources(car: CarManifest) {
  console.log(" figures and sources");
  const docs = sourceDocs();
  const specs: [string, Spec][] = [
    ...car.headline.map((s) => ["headline", s] as [string, Spec]),
    ...car.overview.specs.map((s) => ["overview", s] as [string, Spec]),
    ...Object.values(car.info).flatMap((info) => info.specs.map((s) => [info.id, s] as [string, Spec])),
  ];
  const missing = [...new Set(specs.filter(([, s]) => !docs.has(s.source)).map(([, s]) => s.source))];
  check(
    !missing.length,
    `${specs.length} figures, every source id has an entry in docs/SOURCES.md`,
    `source ids with no "### \`id\` — Publisher" entry in docs/SOURCES.md: ${missing.join(", ")}`,
  );
  const noLink = [...new Set(specs.map(([, s]) => s.source))].filter((id) => docs.has(id) && !docs.get(id)!.url);
  if (noLink.length) warn(`SOURCES.md entries with no <https://…> link (the Sources page shows them unlinked): ${noLink.join(", ")}`);
  const emptyValue = specs.filter(([, s]) => !s.value.trim() || !s.label.trim());
  check(!emptyValue.length, "no empty labels or values", `empty label or value in: ${emptyValue.map(([where]) => where).join(", ")}`);
  const estimates = specs.filter(([, s]) => s.estimate);
  const unexplained = estimates.filter(([, s]) => !s.note?.trim());
  check(
    !unexplained.length,
    `${estimates.length} estimate(s), each with a note`,
    `estimates need a note saying so: ${unexplained.map(([where, s]) => `${where}/${s.label}`).join(", ")}`,
  );
}

async function checkModel(car: CarManifest) {
  console.log(" model");
  const dir = `public/models/${car.slug}`;
  const bindingFile = `${dir}/binding.json`;
  if (!existsSync(path.join(root, bindingFile))) return fail(`${bindingFile} is missing`);
  let binding: ModelBinding;
  try {
    binding = JSON.parse(read(bindingFile)) as ModelBinding;
  } catch (e) {
    return fail(`${bindingFile} is not valid JSON (no comments allowed): ${(e as Error).message}`);
  }
  ok(bindingFile);

  const credit = binding.credit;
  const creditFields = credit ? (["title", "author", "license", "url", "changes"] as const).filter((k) => !credit[k]?.trim()) : [];
  check(
    !!credit && !creditFields.length,
    `credit: "${credit?.title}" by ${credit?.author}, ${credit?.license}`,
    credit ? `credit is missing ${creditFields.join(", ")}` : "binding has no credit (the Sources page and the licence need it)",
  );
  if (credit?.url) {
    check(read("README.md").includes(credit.url), "README credits the model", "README.md (## Credits) does not mention the model's URL");
    check(
      read("docs/SOURCES.md").includes(credit.url),
      "SOURCES.md credits the model",
      "docs/SOURCES.md (## Assets) does not mention the model's URL",
    );
    check(
      read("docs/MODEL.md").includes(credit.url),
      "MODEL.md has the model's section",
      "docs/MODEL.md has no section with the model's URL",
    );
  }
  if (binding.standIn) warn("binding says standIn: the UI shows a stand-in badge");

  const glb = binding.file.startsWith("/") ? `public${binding.file}` : `${dir}/${binding.file}`;
  if (glb.startsWith("public/models/local/"))
    warn(`${glb} is in the git-ignored local folder: the deployed site will say the model is unavailable`);
  if (!existsSync(path.join(root, glb))) return fail(`${glb} is missing - build it (scripts/build-${car.slug}.sh)`);
  // binary megabytes, as docs/MODEL.md and optimize-model.mjs count them
  const mb = statSync(path.join(root, glb)).size / 2 ** 20;
  if (mb > MAX_MB) fail(`${glb} is ${mb.toFixed(2)} MB (budget ${MAX_MB} MB)`);
  else if (mb > WARN_MB) warn(`${glb} is ${mb.toFixed(2)} MB (the other cars are 1-2.9 MB)`);
  else ok(`${glb}: ${mb.toFixed(2)} MB`);
  check(
    existsSync(path.join(root, `scripts/build-${car.slug}.sh`)),
    `scripts/build-${car.slug}.sh`,
    `no build script scripts/build-${car.slug}.sh`,
  );

  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const doc = await io.read(path.join(root, glb));
  const nodes = doc
    .getRoot()
    .listNodes()
    .filter((n) => n.getMesh());
  const extensions = doc
    .getRoot()
    .listExtensionsUsed()
    .map((e) => e.extensionName);
  check(
    !extensions.includes("KHR_draco_mesh_compression"),
    "no Draco (the app decodes Meshopt only)",
    "uses Draco: run it through scripts/optimize-model.mjs",
  );
  if (!extensions.includes("EXT_meshopt_compression")) warn("not Meshopt-compressed: run it through scripts/optimize-model.mjs");
  const triangles = nodes.reduce(
    (n, node) =>
      n +
      node
        .getMesh()!
        .listPrimitives()
        .reduce((t, p) => t + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION")!.getCount()) / 3, 0),
    0,
  );
  check(
    triangles <= MAX_TRIANGLES,
    `${Math.round(triangles).toLocaleString()} triangles, ${nodes.length} mesh nodes`,
    `${Math.round(triangles).toLocaleString()} triangles (budget ${MAX_TRIANGLES.toLocaleString()})`,
  );

  // every part of the manifest has geometry: by the binding's map, or by the naming convention
  const names = nodes.map((n) => n.getName());
  const hidden = (binding.hide ?? []).map(toRegex);
  const visible = names.filter((n) => !hidden.some((re) => re.test(n)));
  const empty = car.parts.filter((part) => {
    const patterns = (binding.parts?.[part.id] ?? [part.id, `${part.id}__*`]).map(toRegex);
    return !visible.some((n) => patterns.some((re) => re.test(n)));
  });
  check(
    !empty.length,
    "every manifest part has geometry in the model",
    `manifest parts with no geometry (remove them from the manifest, or fix the build): ${empty.map((p) => p.id).join(", ")}`,
  );
  // nodes that look like parts but are not in the manifest: they stay put and cannot be inspected
  const partIds = new Set(car.parts.map((p) => p.id));
  const strays = [...new Set(visible.map((n) => n.split("__")[0]).filter((p) => !partIds.has(p) && !binding.parts))];
  if (strays.length) warn(`node prefixes not in the manifest (rendered, but static): ${strays.join(", ")}`);
}

async function main() {
  const slug = process.argv[2];
  const list = slug ? cars.filter((c) => c.slug === slug) : cars;
  if (slug && !list.length) {
    const folder = existsSync(path.join(root, `src/cars/${slug}`));
    console.log(`FAIL "${slug}" is not in \`cars\` in src/cars/index.ts${folder ? " (src/cars/" + slug + "/ exists: register it)" : ""}`);
    process.exit(1);
  }
  for (const car of list) {
    console.log(`\n${car.slug} (${car.make} ${car.title} ${car.subtitle})`);
    checkManifest(car);
    checkSources(car);
    await checkModel(car);
  }
  console.log(failures ? `\n${failures} failure(s)` : "\nall checks passed");
  process.exit(failures ? 1 : 0);
}

await main();
