import { bmwM3GtrE46 } from "./bmw-m3-gtr-e46/manifest";
import { bmwS1000rr } from "./bmw-s1000rr/manifest";
import { bugattiTourbillon } from "./bugatti-tourbillon/manifest";
import { ferrariLaFerrari } from "./ferrari-laferrari/manifest";
import { lamborghiniAventadorSvj } from "./lamborghini-aventador-svj/manifest";
import { lamborghiniUrus } from "./lamborghini-urus/manifest";
import { m4 } from "./m4/manifest";
import { mclarenSenna } from "./mclaren-senna/manifest";
import { mercedesAmgGt3Evo } from "./mercedes-amg-gt3-evo/manifest";
import { paganiUtopia } from "./pagani-utopia/manifest";
import { porsche911Gt3Rs } from "./porsche-911-gt3-rs/manifest";
import { rollsRoyceGhost } from "./rolls-royce-ghost/manifest";
import type { CarManifest } from "./types";

/**
 * Every car on the site, in display order: the rows of the lineup on the home page (`/`),
 * top to bottom. Each car has its own page at `/<slug>`.
 *
 * Adding a car = adding its manifest here (see "Adding a car" in the README).
 */
export const cars: CarManifest[] = [
  m4,
  porsche911Gt3Rs,
  mercedesAmgGt3Evo,
  bmwM3GtrE46,
  mclarenSenna,
  ferrariLaFerrari,
  lamborghiniAventadorSvj,
  paganiUtopia,
  bugattiTourbillon,
  lamborghiniUrus,
  rollsRoyceGhost,
  bmwS1000rr,
];

export const defaultCar = cars[0];

export function carBySlug(slug: string | undefined) {
  return cars.find((c) => c.slug === slug);
}

/** Folder under /public holding a car's `binding.json` (and usually its GLB). */
export function modelDirFor(car: CarManifest) {
  // NEXT_PUBLIC_MODEL_DIR swaps the model of the first car only (e.g. to the stand-in); see docs/MODEL.md
  const override = car === defaultCar ? process.env.NEXT_PUBLIC_MODEL_DIR : undefined;
  return (override ?? `/models/${car.slug}`).replace(/\/$/, "");
}

// ---------------------------------------------------------------------------------
// The car in the viewer. The store's `open` sets it, before anything renders, when a
// car is picked from the lineup. Browser-only code (the 3D scene, event handlers) reads
// it here; code that also runs while prerendering (the DOM components) must NOT - use
// `useCar()` from ./context there.
// ---------------------------------------------------------------------------------

let current: CarManifest = defaultCar;
let partById = new Map(current.parts.map((p) => [p.id, p]));

export function setCurrentCar(car: CarManifest) {
  if (car === current) return;
  current = car;
  partById = new Map(car.parts.map((p) => [p.id, p]));
}

/** The car in the viewer - browser-only code (the 3D scene, event handlers, the store). */
export function getCar() {
  return current;
}

export function infoForPart(partId: string | null | undefined, car: CarManifest = current) {
  if (!partId) return undefined;
  const infoId = (car === current ? partById.get(partId) : car.parts.find((p) => p.id === partId))?.info;
  return infoId ? car.info[infoId] : undefined;
}
