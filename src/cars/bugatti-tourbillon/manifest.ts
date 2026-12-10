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
 * Explode choreography for a mid-engined car. Wheels, wing and the tail go
 * first, then the skin; the canopy (roof with its A-pillars), the glass and the
 * rear deck go last and uncover the cabin and the V16 behind it.
 *
 * The nose is the horseshoe `grille` in a separate `bumper_front`; the hood is
 * the panel between the two fender ridges, with the raised spine down its
 * middle. The rear lamp is one full-width piece, so `taillight` is a single part,
 * and the central spine on the rear deck (with the third brake light in it) goes
 * with `decklid`. The rear quarters stay with the body.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", explode: [1.1, 0, 0], window: [0.1, 0.85] },
  { id: "grille", info: "grille", explode: [1.5, 0.05, 0], window: [0.1, 0.85], viewDir: [1, 0.2, 0.35], viewDistance: 1.6 },
  { id: "hood", explode: [0.3, 0.75, 0], window: [0.25, 1] },
  // the headlights sit in the tips of the front fenders, so they leave with them
  ...pair("headlight", {
    info: "headlights",
    explode: [0.62, 0.22, 0.85],
    window: [0.1, 0.85],
    viewDir: [1, 0.3, 0.6],
    viewDistance: 1.6,
  }),
  ...pair("fender_f", { explode: [0.22, 0.06, 0.72], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { info: "doors", explode: [0, 0.35, 0.95], window: [0.15, 0.9], viewDir: [0.15, 0.3, 1], viewDistance: 1.15 }),
  ...pair("mirror", { info: "doors", explode: [0.12, 0.16, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),
  ...pair("skirt", { explode: [0, -0.02, 0.6], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.2 },
  { id: "glass_windshield", explode: [0.3, 0.62, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [0, 0.5, 0.42], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "wing", explode: [-0.35, 0.9, 0], window: [0.05, 0.75], viewDir: [-0.8, 0.7, 0.65], viewDistance: 1.05 },
  { id: "decklid", info: "spine", explode: [-0.15, 0.7, 0], window: [0.25, 1], viewDir: [-0.6, 1, 0.45], viewDistance: 1.2 },
  // the V16 sits behind the cabin; it only rises a little, once the deck has cleared it
  { id: "engine", info: "engine", explode: [-0.05, 0.3, 0], window: [0.55, 1], viewDir: [-0.5, 1, 0.4], viewDistance: 1.6 },
  { id: "taillight", info: "taillights", explode: [-1.2, 0.14, 0], window: [0.05, 0.8], viewDir: [-1, 0.22, 0.42], viewDistance: 1.0 },
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  { id: "diffuser", info: "diffuser", explode: [-1.4, -0.02, 0], window: [0, 0.7], viewDir: [-1, 0.05, 0.4], viewDistance: 1.15 },
  { id: "exhaust", explode: [-1.9, 0, 0], window: [0, 0.7] },
];

export const bugattiTourbillon: CarManifest = {
  id: "bugatti-tourbillon",
  slug: "bugatti-tourbillon",
  make: "Bugatti",
  title: "Tourbillon",
  subtitle: "V16 hybrid",
  chassis: "Hybrid hypercar",
  fullName: "Bugatti Tourbillon",
  modelYear: "2026",
  // length x width (without mirrors) x height, metres (see docs/SOURCES.md)
  dimensions: [4.671, 2.051, 1.189],
  headline,
  overview,
  info,
  parts,
};
