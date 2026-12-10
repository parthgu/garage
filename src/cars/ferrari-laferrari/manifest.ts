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
 * Parts of the model built by scripts/blender/build_ferrari-laferrari.py. Explode
 * choreography for a mid-engined car: wheels and the rear aero go first, then the
 * skin, and last the glass engine cover and the roof, which open up the V12 behind
 * the cabin. The doors swing up and out, as the real car's butterfly doors do, and
 * carry their glass. The rear fenders and the deck around the engine cover are one
 * piece in the model and stay with the body.
 *
 * The headlights and taillights, mirrors and tailpipes explode but are not
 * inspectable: no Ferrari source describes them.
 */
const parts: PartDef[] = [
  // --- static core: shell, tub, cabin, underbody -------------------------------
  { id: "body", explode: [0, 0, 0] },

  // --- front -----------------------------------------------------------------
  { id: "bumper_front", info: "front", explode: [1.1, 0, 0], window: [0.1, 0.85], viewDir: [1, 0.25, 0.55], viewDistance: 1.1 },
  { id: "hood", explode: [0.45, 0.7, 0], window: [0.2, 1] },
  ...pair("headlight", { explode: [1.3, 0.12, 0.4], window: [0.05, 0.8] }),
  ...pair("fender_f", { explode: [0.3, 0.05, 0.75], window: [0.15, 0.9] }, ""),

  // --- sides -----------------------------------------------------------------
  ...corners("wheel", { info: "wheels", explode: [0, 0, 1.25], window: [0, 0.6], viewDir: [0.45, 0.18, 1], viewDistance: 1.25 }),
  ...corners("brake", { info: "brakes", explode: [0, 0, 0.62], window: [0, 0.6], viewDir: [0.55, 0.2, 1], viewDistance: 1.6 }),
  ...pair("door", { info: "doors", explode: [0.15, 0.55, 0.85], window: [0.15, 0.9], viewDir: [0.2, 0.35, 1], viewDistance: 1.15 }),
  ...pair("mirror", { explode: [0.12, 0.2, 1.45], window: [0.05, 0.8] }),

  // --- top -------------------------------------------------------------------
  { id: "roof", info: "chassis", explode: [0, 1.05, 0], window: [0.3, 1], viewDir: [0.5, 1, 0.55], viewDistance: 1.2 },
  { id: "glass_windshield", explode: [0.35, 0.65, 0], window: [0.3, 1] },
  { id: "decklid", info: "engine", explode: [-0.2, 0.85, 0], window: [0.25, 1], viewDir: [-0.7, 1, 0.45], viewDistance: 1.25 },
  // the V12 sits behind the cabin, under the glass engine cover; it rises a little once the cover has gone
  { id: "engine", info: "engine", explode: [0, 0.3, 0], window: [0.55, 1], viewDir: [-0.6, 1, 0.4], viewDistance: 1.6 },

  // --- rear ------------------------------------------------------------------
  { id: "wing", info: "rear", explode: [-0.5, 0.75, 0], window: [0.05, 0.8], viewDir: [-1, 0.6, 0.5], viewDistance: 1.1 },
  { id: "bumper_rear", explode: [-1.05, 0, 0], window: [0.1, 0.85] },
  ...pair("taillight", { explode: [-1.3, 0.12, 0.3], window: [0.05, 0.8] }),
  { id: "diffuser", info: "rear", explode: [-1.4, -0.04, 0], window: [0, 0.7], viewDir: [-1, 0.12, 0.4], viewDistance: 1.15 },
  { id: "exhaust", explode: [-1.75, 0, 0], window: [0, 0.7] },
];

export const ferrariLaFerrari: CarManifest = {
  id: "ferrari-laferrari",
  slug: "ferrari-laferrari",
  make: "Ferrari",
  title: "LaFerrari",
  subtitle: "Coupé",
  chassis: "Limited series",
  fullName: "Ferrari LaFerrari",
  modelYear: "2013",
  // length x width x height, metres (see docs/SOURCES.md)
  dimensions: [4.702, 1.992, 1.116],
  headline,
  overview,
  info,
  parts,
};
