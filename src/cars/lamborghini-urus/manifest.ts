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
 * Parts of the model built by scripts/blender/build_lamborghini-urus.py. Same ids as the
 * other cars where the Urus has the part; it adds four doors (`door_fl` / `door_fr` /
 * `door_rl` / `door_rr`), and the model's carbon kit brings `skirt_*`, `diffuser` and a
 * rear `wing` (the kit's, not Lamborghini's: those three are not inspectable). `decklid`
 * is the tailgate. The door glass moves with its door; the fixed quarter glass stays
 * with the body.
 *
 * Explode choreography: wheels and aero first, then the skin, the doors swinging out
 * front pair forward and rear pair back, then glass, roof and wing lift off last.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "grille", info: "grille", explode: [1.7, 0.02, 0], window: [0, 0.7], viewDir: [1, 0.15, 0.35], viewDistance: 1.25 },
  {
    id: "bumper_front",
    info: "aero",
    explode: [1.15, -0.04, 0],
    window: [0.1, 0.85],
    viewDir: [1, 0.25, 0.6],
    viewDistance: 1.1,
  },
  ...pair("headlight", { explode: [1.35, 0.12, 0.4], window: [0.05, 0.8] }),
  { id: "hood", info: "hood", explode: [0.5, 0.75, 0], window: [0.2, 1], viewDir: [0.75, 0.85, 0.45], viewDistance: 1.2 },
  ...pair("fender_f", { explode: [0.35, 0.04, 0.78], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.3], window: [0, 0.6], viewDir: [0.45, 0.15, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.65], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door_f", { info: "doors", explode: [0.2, 0, 1.0], window: [0.15, 0.9], viewDir: [0.1, 0.3, 1], viewDistance: 2.1 }, ""),
  ...pair("door_r", { info: "doors", explode: [-0.2, 0, 1.0], window: [0.15, 0.9], viewDir: [-0.1, 0.3, 1], viewDistance: 2.1 }, ""),
  ...pair("mirror", { explode: [0.15, 0.18, 1.5], window: [0.05, 0.8] }),
  ...pair("skirt", { explode: [0, -0.04, 0.62], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.25 },
  { id: "glass_windshield", explode: [0.35, 0.65, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.35, 0.65, 0], window: [0.3, 1] },

  // --- rear ------------------------------------------------------------------
  {
    id: "decklid",
    info: "tailgate",
    explode: [-0.75, 0.45, 0],
    window: [0.2, 1],
    viewDir: [-1, 0.5, 0.5],
    viewDistance: 1.2,
  },
  { id: "wing", explode: [-0.55, 1.25, 0], window: [0.05, 0.75] },
  { id: "bumper_rear", explode: [-1.1, -0.02, 0], window: [0.1, 0.85] },
  ...pair("taillight", { explode: [-1.3, 0.1, 0.32], window: [0.05, 0.8] }),
  { id: "diffuser", explode: [-1.5, -0.06, 0], window: [0, 0.7] },
  { id: "exhaust", info: "rear", explode: [-1.9, -0.04, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.45], viewDistance: 1.3 },
];

export const lamborghiniUrus: CarManifest = {
  id: "lamborghini-urus-2018",
  slug: "lamborghini-urus",
  make: "Lamborghini",
  title: "Urus",
  subtitle: "Super SUV",
  chassis: "Twin-turbo V8",
  fullName: "Lamborghini Urus",
  modelYear: "2018",
  // length x width (excluding mirrors) x height, metres (see docs/SOURCES.md)
  dimensions: [5.112, 2.016, 1.638],
  headline,
  overview,
  info,
  parts,
};
