import type { CarManifest, PartDef, Vec3 } from "../types";
import { headline, info, overview } from "./info";

/** Mirror a right-hand-side part definition to the left (flip Z). */
const flipZ = ([x, y, z]: Vec3): Vec3 => [x, y, -z];

/** `<base>_r` as written, plus a mirrored `<base>_l`. Bike space, as for the cars: +X nose, +Y up, +Z its right. */
function pair(base: string, def: Omit<PartDef, "id">, sep = "_"): PartDef[] {
  return [
    { ...def, id: `${base}${sep}r` },
    { ...def, id: `${base}${sep}l`, explode: flipZ(def.explode), viewDir: def.viewDir && flipZ(def.viewDir) },
  ];
}

/**
 * Parts of the model built by scripts/blender/build_bmw-s1000rr.py: the site's first
 * motorcycle. Ids follow the cars' where the bike has the same thing (`wheel_*`, `brake_*`,
 * `headlight_*`, `mirror_*`, `exhaust`, `radiator`, `engine`, `body`); the rest are a bike's
 * own. `_l` / `_r` are the rider's left and right.
 *
 * Explode choreography, at about a third of a car's distances: the bike is under half a car's
 * length, and the viewer frames it closer (src/components/scene/staging.ts). In order:
 * the wheels roll out fore and aft first, taking their brake discs and calipers with them,
 * which slide out sideways; the fork, the swingarm and the exhaust follow; then the side
 * fairings open like a car's doors, the nose and its headlights go forward, and the tank,
 * seat, tail and windscreen lift off last. The frame and the engine stay: they are the bike.
 */
const parts: PartDef[] = [
  // --- static core ---------------------------------------------------------------------
  { id: "body", explode: [0, 0, 0] },
  { id: "frame", info: "frame", explode: [0, 0, 0], viewDir: [0.25, 0.75, 1], viewDistance: 1.05 },
  { id: "engine", info: "engine", explode: [0, 0, 0], viewDir: [0.35, 0.25, 1], viewDistance: 1.15 },

  // --- wheels and brakes ---------------------------------------------------------------
  { id: "wheel_f", info: "wheels", explode: [0.59, 0, 0], window: [0, 0.6], viewDir: [0.3, 0.15, 1], viewDistance: 1.3 },
  { id: "wheel_r", info: "wheels", explode: [-0.59, 0, 0], window: [0, 0.6], viewDir: [-0.3, 0.15, 1], viewDistance: 1.3 },
  ...pair("brake_f", { info: "brakes", explode: [0.59, 0, 0.26], window: [0, 0.6], viewDir: [0.45, 0.15, 1], viewDistance: 1.5 }, ""),
  { id: "brake_r", info: "brakes", explode: [-0.59, 0, 0.26], window: [0, 0.6], viewDir: [-0.35, 0.15, 1], viewDistance: 1.6 },

  // --- front end -----------------------------------------------------------------------
  { id: "fork", info: "fork", explode: [0.34, 0.06, 0], window: [0.1, 0.8], viewDir: [0.6, 0.25, 1], viewDistance: 1.1 },
  { id: "mudguard", explode: [0.48, 0.14, 0], window: [0.05, 0.75] },
  { id: "radiator", explode: [0.26, 0.02, 0], window: [0.15, 0.85] },
  { id: "fairing_front", explode: [0.34, 0.19, 0], window: [0.2, 0.95] },
  ...pair("headlight", { info: "headlights", explode: [0.5, 0.16, 0.07], window: [0.2, 0.95], viewDir: [1, 0.3, 0.45], viewDistance: 2.4 }),
  { id: "windscreen", explode: [0.28, 0.37, 0], window: [0.3, 1] },
  { id: "dash", info: "cockpit", explode: [0.19, 0.38, 0], window: [0.3, 1], viewDir: [-0.5, 0.9, 0.25], viewDistance: 1.3 },
  { id: "handlebars", explode: [0.09, 0.26, 0], window: [0.2, 1] },
  ...pair("mirror", { explode: [0.15, 0.24, 0.25], window: [0.15, 0.9] }),

  // --- sides ---------------------------------------------------------------------------
  ...pair("fairing", { explode: [0, 0.01, 0.36], window: [0.12, 0.9] }),

  // --- top -----------------------------------------------------------------------------
  { id: "tank", info: "tank", explode: [0, 0.31, 0], window: [0.25, 1], viewDir: [0.35, 1, 0.65], viewDistance: 1.2 },
  { id: "seat", info: "seat", explode: [-0.06, 0.41, 0], window: [0.3, 1], viewDir: [-0.2, 1, 0.6], viewDistance: 1.5 },
  { id: "tail", explode: [-0.28, 0.26, 0], window: [0.2, 0.95] },

  // --- rear ----------------------------------------------------------------------------
  { id: "swingarm", info: "swingarm", explode: [-0.31, 0, 0], window: [0.1, 0.8], viewDir: [-0.25, 0.35, 1], viewDistance: 1.1 },
  { id: "exhaust", info: "exhaust", explode: [-0.14, 0, 0.31], window: [0.05, 0.75], viewDir: [-0.35, 0.2, 1], viewDistance: 1.15 },
  { id: "taillight", info: "taillight", explode: [-0.5, 0.28, 0], window: [0.2, 1], viewDir: [-1, 0.35, 0.45], viewDistance: 1.8 },
  { id: "plate", explode: [-0.48, 0.09, 0], window: [0.15, 0.9] },
];

export const bmwS1000rr: CarManifest = {
  id: "bmw-s1000rr-k67-2019",
  kind: "motorcycle",
  slug: "bmw-s1000rr",
  make: "BMW",
  title: "S 1000 RR",
  subtitle: "Superbike",
  chassis: "K67",
  fullName: "BMW S 1000 RR",
  modelYear: "2019",
  // length x width x height, metres (see docs/SOURCES.md): width over the mirrors, height without them
  dimensions: [2.073, 0.848, 1.151],
  headline,
  overview,
  info,
  parts,
};
