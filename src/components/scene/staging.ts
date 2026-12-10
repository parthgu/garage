import type { CarManifest } from "@/cars/types";

/**
 * How a vehicle is set out on the stage, by kind. Every scene number that is really
 * about the size of the thing on show lives here, so a 2 m motorcycle gets the same
 * experience as a 4.8 m car at its own proportions, instead of rattling around in a
 * stage built for a car.
 *
 * The car numbers are the ones the site was built with. They are deliberately constants,
 * not derived from each car's dimensions, so the cars look exactly as they always have.
 */
export interface Staging {
  /** the lineup: share of the vehicle's length that is on screen (the rest is cropped by the edge) */
  lineupShow: number | null;
  /** radius of the ground ring under the vehicle in the viewer, metres */
  ring: number;
  /** how far the ring grows with the exploded view, metres */
  ringGrowth: number;
  /** room the viewer's opening view leaves above the vehicle (and for the ring in front of it), metres */
  headroom: number;
  /** the baked contact shadow: length and width of the patch it covers, and how far above the floor still casts, metres */
  shadow: [number, number, number];
  /** airflow: metres of clean air shown in front of the nose, and of wake behind the tail */
  airAhead: number;
  airBehind: number;
}

const CAR: Staging = {
  // null: a car's nose stands at the lineup's nose line, and its length decides the crop
  lineupShow: null,
  ring: 2.95,
  ringGrowth: 1.55,
  headroom: 1,
  shadow: [9.6, 6.4, 1.25],
  airAhead: 3.2,
  airBehind: 5.8,
};

/**
 * A motorcycle is under half a car's length but nearly its height. It stands at the same
 * scale as the cars in the lineup (see layout.ts for its crop); in the viewer it is framed
 * closer, on a ring sized to it, so it fills the screen the way a car does. Its explode
 * vectors are about a third of a car's, hence the ring's smaller growth. The shadow patch is
 * half a car's: at the same resolution its blur is then half as wide in metres, in
 * proportion to the bike. The wake is scaled with the length.
 */
const MOTORCYCLE: Staging = {
  lineupShow: 0.78,
  ring: 1.35,
  ringGrowth: 0.5,
  headroom: 0.12,
  shadow: [4.8, 3.2, 1],
  airAhead: 1.6,
  airBehind: 2.8,
};

export function stagingFor(car: CarManifest): Staging {
  return car.kind === "motorcycle" ? MOTORCYCLE : CAR;
}

/** the largest stage any vehicle needs: the floor in the viewer is drawn this big */
export const MAX_RING = Math.max(CAR.ring + CAR.ringGrowth, MOTORCYCLE.ring + MOTORCYCLE.ringGrowth);
