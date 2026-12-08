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
 * Parts of the model built by scripts/blender/build_bmw-m3-gtr-e46.py. Same ids as the
 * M4 where the car has the same part; this car adds a separate rear `wing` and has
 * no diffuser (its rear bumper runs down to the tailpipes).
 *
 * Explode choreography: wheels and aero first, then the skin, then glass, roof and
 * wing lift off last.
 */
const parts: PartDef[] = [
  // --- static core -----------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "grille", info: "grille", explode: [1.55, 0.05, 0], window: [0, 0.7], viewDir: [1, 0.2, 0.4], viewDistance: 1.3 },
  {
    id: "bumper_front",
    info: "aprons",
    explode: [1.05, -0.02, 0],
    window: [0.1, 0.85],
    viewDir: [1, 0.25, 0.6],
    viewDistance: 1.1,
  },
  ...pair("headlight", { explode: [1.3, 0.1, 0.36], window: [0.05, 0.8] }),
  { id: "hood", info: "hood", explode: [0.45, 0.62, 0], window: [0.2, 1], viewDir: [0.75, 0.85, 0.45], viewDistance: 1.2 },
  ...pair("fender_f", { explode: [0.3, 0.04, 0.72], window: [0.15, 0.9] }, ""),
  ...pair("gill", { explode: [0.2, 0, 1.2], window: [0.05, 0.8] }),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.2], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.6], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { explode: [0, 0, 0.95], window: [0.15, 0.9] }),
  ...pair("mirror", { explode: [0.12, 0.16, 1.45], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.0, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.25 },
  { id: "glass_windshield", explode: [0.3, 0.62, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.3, 0.62, 0], window: [0.3, 1] },
  ...pair("glass_side", { explode: [0, 0.5, 0.42], window: [0.3, 1] }),

  // --- rear ------------------------------------------------------------------
  { id: "decklid", explode: [-0.45, 0.6, 0], window: [0.2, 1] },
  { id: "wing", info: "wing", explode: [-0.6, 1.2, 0], window: [0.2, 1], viewDir: [-0.9, 0.6, 0.6], viewDistance: 1.15 },
  {
    id: "bumper_rear",
    info: "aprons",
    explode: [-1.05, -0.02, 0],
    window: [0.1, 0.85],
    viewDir: [-1, 0.25, 0.6],
    viewDistance: 1.1,
  },
  ...pair("taillight", { explode: [-1.25, 0.12, 0.3], window: [0.05, 0.8] }),
  { id: "exhaust", info: "rear", explode: [-1.8, -0.02, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.45], viewDistance: 2.4 },
];

export const bmwM3GtrE46: CarManifest = {
  id: "bmw-m3-gtr-e46-road",
  slug: "bmw-m3-gtr-e46",
  make: "BMW",
  title: "M3",
  subtitle: "GTR",
  chassis: "E46",
  edgeWord: "Homologation",
  fullName: "BMW M3 GTR (E46) road version",
  modelYear: "2001",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [4.617, 1.784, 1.345],
  description:
    "The road version of BMW's 2001 ALMS race car: a 4.0-litre V8 M3, built in a small series by BMW M. Click the car to take it apart.",
  headline,
  overview,
  info,
  parts,
};
