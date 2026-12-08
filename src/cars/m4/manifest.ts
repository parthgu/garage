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
 * Explode choreography: the slider is split into overlapping windows so the car
 * comes apart in a readable order - wheels and aero first, then the skin, then
 * glass and roof lift off last.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "grille", info: "grille", explode: [1.7, 0.02, 0], window: [0, 0.7], viewDir: [1, 0.22, 0.45], viewDistance: 1.15 },
  { id: "bumper_front", explode: [1.05, 0, 0], window: [0.1, 0.85] },
  ...pair("headlight", {
    info: "headlights",
    explode: [1.35, 0.1, 0.38],
    window: [0.05, 0.8],
    viewDir: [1, 0.25, 0.7],
    viewDistance: 1.05,
  }),
  { id: "hood", info: "hood", explode: [0.5, 0.62, 0], window: [0.2, 1], viewDir: [0.75, 0.8, 0.5], viewDistance: 1.2 },
  ...pair("fender_f", { explode: [0.3, 0.04, 0.72], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { explode: [0, 0, 0.95], window: [0.15, 0.9] }),
  ...pair("mirror", { info: "mirrors", explode: [0.12, 0.16, 1.45], window: [0.05, 0.8], viewDir: [0.9, 0.3, 1], viewDistance: 1.9 }),
  ...pair("gill", { info: "gills", explode: [0.2, 0, 1.2], window: [0.05, 0.8], viewDir: [0.5, 0.2, 1], viewDistance: 2.4 }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.2 },
  { id: "glass_windshield", explode: [0.3, 0.62, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.3, 0.62, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [0, 0.5, 0.42], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "decklid", info: "decklid", explode: [-0.45, 0.62, 0], window: [0.2, 1], viewDir: [-0.9, 0.7, 0.55], viewDistance: 1.1 },
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  ...pair("taillight", {
    info: "taillights",
    explode: [-1.3, 0.12, 0.32],
    window: [0.05, 0.8],
    viewDir: [-1, 0.25, 0.6],
    viewDistance: 0.95,
  }),
  { id: "diffuser", info: "rear", explode: [-1.4, -0.02, 0], window: [0, 0.7], viewDir: [-1, 0.18, 0.4], viewDistance: 1.15 },
  { id: "exhaust", info: "rear", explode: [-1.9, 0, 0], window: [0, 0.7], viewDir: [-1, 0.18, 0.4], viewDistance: 2.3 },
];

export const m4: CarManifest = {
  id: "bmw-m4-competition-xdrive-g82",
  slug: "m4",
  make: "BMW",
  title: "M4",
  subtitle: "Competition xDrive",
  chassis: "G82",
  edgeWord: "Competition",
  fullName: "BMW M4 Competition xDrive Coupe",
  modelYear: "2025",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [4.8, 1.89, 1.39],
  description: "Twin-turbo straight-six, rear-biased all-wheel drive, carbon roof. Click the car to take it apart.",
  headline,
  overview,
  info,
  parts,
};
