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
 * Parts of the model built by scripts/blender/build_pagani-utopia.py.
 *
 * The Utopia's body is two big clamshells on a carbon tub: `hood` is the whole front
 * clamshell (bonnet, front fenders and nose, with the headlights set in it) and
 * `decklid` the whole rear one (engine cover and rear fenders, with the upper tail
 * lamps). `bumper_front` is the lower nose and splitter under the front clamshell,
 * `wing` the two active flaps in the tail. There are no separate front fenders or
 * grille, and the roof is part of the tub (cut out of it here so it can lift off).
 *
 * Explode choreography: wheels and aero first, then the doors and the two clamshells
 * open up what is under them - the V12 behind the cabin rises a little last.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", explode: [1.05, -0.04, 0], window: [0.1, 0.85] },
  { id: "hood", info: "frontclam", explode: [0.6, 0.78, 0], window: [0.2, 1], viewDir: [0.8, 0.85, 0.5], viewDistance: 1.2 },
  // set in the front clamshell, so they leave with it and then a little further
  ...pair("headlight", {
    info: "headlights",
    explode: [0.85, 0.9, 0.3],
    window: [0.2, 1],
    viewDir: [1, 0.3, 0.7],
    viewDistance: 1.6,
  }),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  // the doors open upwards: up and out
  ...pair("door", { info: "doors", explode: [0, 0.55, 0.85], window: [0.15, 0.9], viewDir: [0.2, 0.35, 1], viewDistance: 1.15 }),
  ...pair("mirror", { info: "doors", explode: [0.12, 0.3, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.25 },
  { id: "glass_windshield", explode: [0.35, 0.65, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.3, 0.8, 0], window: [0.3, 1] },

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "aero", explode: [-0.45, 1.15, 0], window: [0.05, 0.75], viewDir: [-0.8, 0.7, 0.6], viewDistance: 1.3 },
  { id: "decklid", info: "rearclam", explode: [-0.55, 0.85, 0], window: [0.25, 1], viewDir: [-0.75, 1, 0.5], viewDistance: 1.2 },
  // the V12 sits behind the cabin; it only rises a little so the clamshell can clear it
  { id: "engine", info: "engine", explode: [-0.08, 0.22, 0], window: [0.55, 1], viewDir: [-0.6, 1, 0.45], viewDistance: 1.5 },
  ...pair("taillight", {
    info: "taillights",
    explode: [-1.15, 0.2, 0.3],
    window: [0.05, 0.8],
    viewDir: [-1, 0.25, 0.6],
    viewDistance: 1.6,
  }),
  { id: "bumper_rear", explode: [-1.05, -0.02, 0], window: [0.1, 0.85] },
  { id: "diffuser", explode: [-1.4, -0.06, 0], window: [0, 0.7] },
  { id: "exhaust", info: "exhaust", explode: [-1.9, 0, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.4], viewDistance: 2.6 },
];

export const paganiUtopia: CarManifest = {
  id: "pagani-utopia",
  slug: "pagani-utopia",
  make: "Pagani",
  title: "Utopia",
  subtitle: "Coupé",
  chassis: "C10",
  fullName: "Pagani Utopia",
  modelYear: "2023",
  // length x width x height, metres. Pagani published none for the coupé: Car and Driver's figures (see docs/SOURCES.md)
  dimensions: [4.638, 2.035, 1.176],
  headline,
  overview,
  info,
  parts,
};
