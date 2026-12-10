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
 * Explode choreography for a mid-engined car, after the 911 GT3 RS's. Wheels, wing
 * and the side intakes go first, then the skin, and last the front bonnet, the roof
 * and the engine bonnet.
 *
 * The side air intakes ahead of the rear wheels are their own part (`intake_l/r`), as
 * they are on the real car. The door glass moves with the doors; `glass_side_*` are
 * the small fixed windows ahead of and behind them. There is no engine in the model,
 * so nothing is under the engine bonnet.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", info: "front", explode: [1.15, -0.02, 0], window: [0.1, 0.85], viewDir: [1, 0.25, 0.5], viewDistance: 1.1 },
  { id: "hood", info: "frontlid", explode: [0.3, 0.8, 0], window: [0.25, 1], viewDir: [0.75, 1, 0.45], viewDistance: 1.25 },
  // the headlights sit between the bonnet and the fenders; they leave forwards with the bumper
  ...pair("headlight", { explode: [0.85, 0.12, 0.35], window: [0.1, 0.85] }),
  ...pair(
    "fender_f",
    { info: "frontlid", explode: [0.22, 0.08, 0.75], window: [0.15, 0.9], viewDir: [0.5, 0.75, 1], viewDistance: 1.6 },
    "",
  ),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.3], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { info: "mirrors", explode: [0, 0.1, 0.95], window: [0.15, 0.9], viewDir: [0.15, 0.3, 1], viewDistance: 1.15 }),
  ...pair("mirror", { info: "mirrors", explode: [0.12, 0.2, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),
  ...pair("skirt", { info: "rocker", explode: [0, -0.03, 0.62], window: [0.05, 0.8], viewDir: [0.2, 0.15, 1], viewDistance: 1.1 }),
  ...pair("intake", { info: "intakes", explode: [0, 0.3, 0.85], window: [0.05, 0.75], viewDir: [-0.3, 0.45, 1], viewDistance: 1.5 }),

  // --- top -------------------------------------------------------------------
  { id: "roof", explode: [0, 1.05, 0], window: [0.3, 1] },
  { id: "glass_windshield", explode: [0.35, 0.65, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [0, 0.5, 0.45], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "wing", explode: [-0.25, 1.05, 0], window: [0.05, 0.75], viewDir: [-0.8, 0.7, 0.65], viewDistance: 1.05 },
  { id: "decklid", info: "decklid", explode: [-0.3, 0.7, 0], window: [0.25, 1], viewDir: [-0.75, 1, 0.45], viewDistance: 1.2 },
  ...pair("taillight", { explode: [-1.2, 0.14, 0.1], window: [0.05, 0.8] }),
  { id: "bumper_rear", info: "rear", explode: [-1.05, 0, 0], window: [0.1, 0.85], viewDir: [-1, 0.2, 0.42], viewDistance: 1.1 },
  { id: "diffuser", info: "rear", explode: [-1.4, -0.03, 0], window: [0, 0.7], viewDir: [-1, 0.12, 0.4], viewDistance: 1.15 },
  { id: "exhaust", info: "rear", explode: [-1.9, 0, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.4], viewDistance: 2.6 },
];

export const lamborghiniAventadorSvj: CarManifest = {
  id: "lamborghini-aventador-svj",
  slug: "lamborghini-aventador-svj",
  make: "Lamborghini",
  title: "Aventador",
  subtitle: "SVJ",
  chassis: "Coupé",
  fullName: "Lamborghini Aventador SVJ",
  modelYear: "2019",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [4.943, 2.098, 1.136],
  headline,
  overview,
  info,
  parts,
};
