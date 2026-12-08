import type { CarManifest, PartDef, Vec3 } from "../types";
import { dimensions, headline, info, overview } from "./info";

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
 * Explode choreography, same order as the M4: wheels and aero first, then the
 * skin, then glass, roof and the wing lift off last. The doors carry their
 * glass (a race car's door is one unit with its window).
 */
const parts: PartDef[] = [
  // --- static core: shell, cage, interior, underbody ----------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "grille", info: "grille", explode: [1.7, 0.02, 0], window: [0, 0.7], viewDir: [1, 0.2, 0.45], viewDistance: 1.15 },
  { id: "splitter", info: "splitter", explode: [1.2, -0.12, 0], window: [0, 0.7], viewDir: [1, 0.35, 0.8], viewDistance: 1.05 },
  { id: "bumper_front", explode: [1.05, 0, 0], window: [0.1, 0.85] },
  ...pair("headlight", {
    info: "headlights",
    explode: [1.35, 0.1, 0.38],
    window: [0.05, 0.8],
    viewDir: [1, 0.25, 0.7],
    viewDistance: 1.05,
  }),
  { id: "hood", info: "hood", explode: [0.5, 0.65, 0], window: [0.2, 1], viewDir: [0.75, 0.85, 0.5], viewDistance: 1.2 },
  ...pair("fender_f", { explode: [0.3, 0.04, 0.72], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { explode: [0, 0.05, 0.95], window: [0.15, 0.9] }),
  ...pair("mirror", { explode: [0.12, 0.16, 1.45], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "roof", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.2 },
  { id: "glass_windshield", explode: [0.3, 0.62, 0], window: [0.3, 1] },
  { id: "glass_rear", explode: [-0.3, 0.75, 0], window: [0.3, 1] },

  // --- rear ------------------------------------------------------------------
  { id: "decklid", explode: [-0.45, 0.55, 0], window: [0.2, 1] },
  { id: "wing", info: "wing", explode: [-0.55, 1.1, 0], window: [0.05, 0.85], viewDir: [-0.9, 0.75, 0.6], viewDistance: 1.1 },
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  ...pair("taillight", {
    info: "taillights",
    explode: [-1.3, 0.12, 0.32],
    window: [0.05, 0.8],
    viewDir: [-1, 0.25, 0.6],
    viewDistance: 0.95,
  }),
  { id: "diffuser", info: "rear", explode: [-1.4, -0.04, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.4], viewDistance: 1.15 },
  { id: "exhaust", info: "rear", explode: [-1.9, 0, 0], window: [0, 0.7], viewDir: [-1, 0.15, 0.4], viewDistance: 2.3 },
];

export const mercedesAmgGt4: CarManifest = {
  id: "mercedes-amg-gt4",
  slug: "mercedes-amg-gt4",
  make: "Mercedes-AMG",
  title: "GT4",
  subtitle: "Race car",
  chassis: "Customer Racing",
  edgeWord: "Customer Racing",
  fullName: "Mercedes-AMG GT4",
  modelYear: "2020",
  dimensions,
  description: "A GT4-class customer race car built on the AMG GT R. Click the car to take it apart.",
  headline,
  overview,
  info,
  parts,
};
