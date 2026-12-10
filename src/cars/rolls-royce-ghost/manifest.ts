import type { CarManifest, PartDef, Vec3 } from "../types";
import { headline, info, overview } from "./info";

/** Mirror a right-hand-side part definition to the left (flip Z). */
const flipZ = ([x, y, z]: Vec3): Vec3 => [x, y, -z];

/** `<base>_r` as written, plus a mirrored `<base>_l`. Car space: +Z is the car's right. */
function pair(base: string, def: Omit<PartDef, "id">, sep = "_"): PartDef[] {
  return [
    { ...def, id: `${base}${sep}r` },
    { ...def, id: `${base}${sep}l`, explode: flipZ(def.explode), viewDir: def.viewDir && flipZ(def.viewDir) },
  ];
}

/** Four corners: written for front-right, mirrored to the others. */
function corners(base: string, def: Omit<PartDef, "id">): PartDef[] {
  const rearDir = def.viewDir && ([-def.viewDir[0], def.viewDir[1], def.viewDir[2]] as Vec3);
  return [
    { ...def, id: `${base}_fr` },
    { ...def, id: `${base}_fl`, explode: flipZ(def.explode), viewDir: def.viewDir && flipZ(def.viewDir) },
    { ...def, id: `${base}_rr`, viewDir: rearDir },
    { ...def, id: `${base}_rl`, explode: flipZ(def.explode), viewDir: rearDir && flipZ(rearDir) },
  ];
}

/**
 * Explode choreography for a front-engined four-door saloon, 5.4 m long. The order
 * reads outside in: wheels go first, then the nose (bumper, grille, lamps, wings) and
 * the four doors, and last the bonnet, the roof and the boot lid, which open up what
 * is under them - the V12 under the long bonnet, and the cabin.
 *
 * The rear doors are hinged at their rear edge (coach doors), so they are their own
 * parts (`door_rl` / `door_rr`) rather than one `door_l` / `door_r` per side; their
 * windows move with them. The fixed quarter windows behind them are `glass_side_*`.
 * There is no diffuser and no wing.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", explode: [1.25, 0, 0], window: [0.1, 0.85] },
  // the grille stands proud of the bumper with the Spirit of Ecstasy on top; it leaves furthest
  { id: "grille", info: "grille", explode: [1.7, 0.18, 0], window: [0.1, 0.85], viewDir: [1, 0.35, 0.45], viewDistance: 1.25 },
  { id: "hood", info: "bonnet", explode: [0.35, 0.95, 0], window: [0.25, 1], viewDir: [0.75, 1, 0.45], viewDistance: 1.2 },
  // the V12 sits behind the front axle; it rises a little once the bonnet has gone
  { id: "engine", info: "engine", explode: [0.1, 0.45, 0], window: [0.5, 1], viewDir: [0.6, 1, 0.5], viewDistance: 1.6 },
  ...pair("headlight", {
    info: "headlights",
    explode: [0.95, 0.15, 0.55],
    window: [0.1, 0.85],
    viewDir: [1, 0.25, 0.7],
    viewDistance: 1.1,
  }),
  ...pair("fender_f", { explode: [0.3, 0.05, 0.85], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.3], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.65], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door_f", { info: "doors", explode: [0.2, 0, 1.0], window: [0.15, 0.9], viewDir: [0.2, 0.3, 1], viewDistance: 1.4 }, ""),
  ...pair("door_r", { info: "doors", explode: [-0.2, 0, 1.0], window: [0.15, 0.9], viewDir: [-0.2, 0.3, 1], viewDistance: 1.4 }, ""),
  ...pair("mirror", { explode: [0.12, 0.16, 1.55], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  // the roof is cut out of the shell (the real one has no seam) and takes the sunroof and headlining with it
  { id: "roof", explode: [0, 1.1, 0], window: [0.3, 1] },
  { id: "glass_windshield", explode: [0.35, 0.7, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.35, 0.7, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [-0.1, 0.45, 0.55], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "decklid", explode: [-0.45, 0.7, 0], window: [0.25, 1] },
  ...pair("taillight", { explode: [-1.25, 0.14, 0.2], window: [0.05, 0.8] }),
  { id: "bumper_rear", explode: [-1.15, 0, 0], window: [0.1, 0.85] },
  { id: "exhaust", explode: [-1.75, 0, 0], window: [0, 0.7] },
];

export const rollsRoyceGhost: CarManifest = {
  id: "rolls-royce-ghost-series-ii",
  slug: "rolls-royce-ghost",
  make: "Rolls-Royce",
  title: "Ghost",
  subtitle: "Series II",
  chassis: "First generation",
  fullName: "Rolls-Royce Ghost Series II",
  modelYear: "2014",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [5.399, 1.948, 1.55],
  headline,
  overview,
  info,
  parts,
};
