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
 * Explode choreography for a rear-engined car. The order reads front to back
 * and outside in: wheels and the swan-neck wing go first, then the skin, and
 * last the two lids, which open up what is under them - the central radiator
 * under the front lid and the flat-six behind the rear axle under the louvred
 * engine lid.
 *
 * There is no grille and no gills on this car (the nose has a central intake
 * under the front lid instead), and the rear lamps are one full-width light
 * strip, so `taillight` is a single part.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", info: "front", explode: [1.1, 0, 0], window: [0.1, 0.85], viewDir: [1, 0.22, 0.5], viewDistance: 1.1 },
  { id: "hood", info: "frontlid", explode: [0.3, 0.78, 0], window: [0.25, 1], viewDir: [0.75, 1, 0.45], viewDistance: 1.25 },
  // rises out of the nose after the lid has gone, so it can be seen and inspected
  { id: "radiator", info: "frontlid", explode: [0.12, 0.42, 0], window: [0.5, 1], viewDir: [0.6, 1, 0.5], viewDistance: 2.4 },
  // on a 911 the headlights sit in the front fenders, so they leave with them
  ...pair("headlight", {
    info: "headlights",
    explode: [0.62, 0.22, 0.85],
    window: [0.1, 0.85],
    viewDir: [1, 0.3, 0.75],
    viewDistance: 1.1,
  }),
  ...pair(
    "fender_f",
    { info: "fenders", explode: [0.22, 0.06, 0.72], window: [0.15, 0.9], viewDir: [0.5, 0.75, 1], viewDistance: 1.6 },
    "",
  ),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { info: "doors", explode: [0, 0, 0.95], window: [0.15, 0.9], viewDir: [0.15, 0.3, 1], viewDistance: 1.15 }),
  ...pair("mirror", { info: "doors", explode: [0.12, 0.16, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),
  ...pair("skirt", { explode: [0, -0.02, 0.6], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.2 },
  { id: "glass_windshield", explode: [0.3, 0.62, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.3, 0.62, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [0, 0.5, 0.42], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "wing", explode: [-0.2, 1.05, 0], window: [0.05, 0.75], viewDir: [-0.8, 0.7, 0.65], viewDistance: 1.05 },
  { id: "decklid", info: "decklid", explode: [-0.35, 0.6, 0], window: [0.25, 1], viewDir: [-0.75, 1, 0.45], viewDistance: 1.2 },
  // the flat-six sits behind the rear axle; it only shifts a little so the lid can clear it
  { id: "engine", info: "engine", explode: [-0.12, 0.18, 0], window: [0.55, 1], viewDir: [-0.65, 1, 0.4], viewDistance: 1.5 },
  { id: "taillight", info: "taillights", explode: [-1.2, 0.14, 0], window: [0.05, 0.8], viewDir: [-1, 0.22, 0.42], viewDistance: 1.0 },
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  { id: "diffuser", info: "rear", explode: [-1.4, -0.02, 0], window: [0, 0.7], viewDir: [-1, 0.12, 0.4], viewDistance: 1.15 },
  { id: "exhaust", info: "rear", explode: [-1.9, 0, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.4], viewDistance: 2.6 },
];

export const porsche911Gt3Rs: CarManifest = {
  id: "porsche-911-gt3-rs-992",
  slug: "porsche-911-gt3-rs",
  make: "Porsche",
  title: "911",
  subtitle: "GT3 RS",
  chassis: "992",
  edgeWord: "GT3 RS",
  fullName: "Porsche 911 GT3 RS",
  modelYear: "2023",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [4.572, 1.9, 1.322],
  description:
    "A naturally aspirated flat-six that revs to 9,000 rpm, and a rear wing that stands taller than the roof. Click the car to take it apart.",
  headline,
  overview,
  info,
  parts,
};
