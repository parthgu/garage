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
 * Explode choreography for a mid-engined car whose body is a set of carbon
 * panels "clipped on" to a carbon tub. Wheels, the wing and the nose go first,
 * then the skin (fenders, dihedral doors, side skirts), and last the roof
 * snorkel, the clear engine cover and the rear clamshell, which open up the V8
 * behind the cabin.
 *
 * There is no grille and no gills (the nose has a central intake instead). The
 * rear fenders, with the big side intakes, are separate panels on this car,
 * so they are parts of their own (`fender_rl` / `fender_rr`); the headlights
 * sit between the bumper and the front fenders and leave with the bumper.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", info: "front", explode: [1.15, -0.02, 0], window: [0.1, 0.85], viewDir: [1, 0.25, 0.55], viewDistance: 1.1 },
  { id: "hood", info: "hood", explode: [0.35, 0.8, 0], window: [0.25, 1], viewDir: [0.75, 1, 0.45], viewDistance: 1.25 },
  ...pair("headlight", {
    info: "headlights",
    explode: [0.95, 0.12, 0.55],
    window: [0.1, 0.85],
    viewDir: [1, 0.3, 0.75],
    viewDistance: 2.4,
  }),
  ...pair(
    "fender_f",
    { info: "fenders", explode: [0.25, 0.08, 0.75], window: [0.15, 0.9], viewDir: [0.5, 0.75, 1], viewDistance: 1.5 },
    "",
  ),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  // dihedral doors: out and up, the way they open
  ...pair("door", { info: "doors", explode: [0.1, 0.45, 0.95], window: [0.15, 0.9], viewDir: [0.15, 0.3, 1], viewDistance: 1.15 }),
  ...pair("mirror", { info: "doors", explode: [0.12, 0.2, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),
  ...pair("skirt", { explode: [0, -0.02, 0.6], window: [0.05, 0.8] }),
  ...pair(
    "fender_r",
    { info: "rearfenders", explode: [-0.2, 0.05, 0.85], window: [0.15, 0.9], viewDir: [-0.35, 0.45, 1], viewDistance: 1.3 },
    "",
  ),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [-0.45, 1, 0.55], viewDistance: 1.3 },
  { id: "glass_windshield", explode: [0.35, 0.62, 0], window: [0.3, 1] },
  // the clear engine cover over the plenum, behind the cabin
  { id: "glass_rear", explode: [-0.15, 0.85, 0], window: [0.3, 1] },

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "wing", explode: [-0.3, 1.1, 0], window: [0.05, 0.75], viewDir: [-0.8, 0.7, 0.65], viewDistance: 1.05 },
  { id: "decklid", info: "decklid", explode: [-0.35, 0.6, 0], window: [0.25, 1], viewDir: [-0.75, 1, 0.45], viewDistance: 1.2 },
  // the V8 sits behind the cabin; it only rises a little so the deck can clear it
  { id: "engine", info: "engine", explode: [-0.08, 0.2, 0], window: [0.55, 1], viewDir: [-0.65, 1, 0.4], viewDistance: 1.5 },
  ...pair("taillight", {
    info: "taillights",
    explode: [-1.2, 0.18, 0.3],
    window: [0.05, 0.8],
    viewDir: [-1, 0.3, 0.5],
    viewDistance: 3,
  }),
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  { id: "diffuser", info: "rear", explode: [-1.4, -0.05, 0], window: [0, 0.7], viewDir: [-1, 0.1, 0.4], viewDistance: 1.15 },
  // the deck-exit exhaust leaves up and back, out of the rear deck
  { id: "exhaust", info: "rear", explode: [-1.1, 0.7, 0], window: [0, 0.7], viewDir: [-1, 0.5, 0.4], viewDistance: 2.6 },
];

export const mclarenSenna: CarManifest = {
  id: "mclaren-senna",
  slug: "mclaren-senna",
  make: "McLaren",
  title: "Senna",
  subtitle: "Ultimate Series",
  chassis: "Monocage III",
  fullName: "McLaren Senna",
  modelYear: "2018",
  // length x width (widest point) x height (doors closed), metres (see docs/SOURCES.md)
  dimensions: [4.744, 2.153, 1.195],
  headline,
  overview,
  info,
  parts,
};
