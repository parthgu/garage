import type { CarManifest } from "@/cars/types";

/**
 * Where the car sits in the hero, shared by the camera rig (which frames the
 * car there) and the DOM layers (giant word, pill, hint) that are composed
 * around it. Everything is derived from the viewport, so the 3D and DOM
 * layers stay registered at any size.
 */

/** hero camera: looking very slightly down, so the ground ring reads as a thin ellipse */
export const HERO_ELEVATION = 0.1; // radians above the horizon
/** radius of the ground ring, metres */
export const RING_RADIUS = 2.95;

export function heroFraming(aspect: number) {
  // fill   = share of the viewport width the car's length takes
  // ground = share of the viewport height below the car's ground line
  if (aspect < 0.8) return { fill: 0.92, ground: 0.5, portrait: true };
  if (aspect < 1.3) return { fill: 0.78, ground: 0.34, portrait: false };
  return { fill: 0.56, ground: 0.27, portrait: false };
}

export function heroLayout(car: CarManifest, w: number, h: number, carHeight = car.dimensions[2]) {
  const LENGTH = car.dimensions[0];
  const { fill, ground, portrait } = heroFraming(w / h);
  const carWidth = fill * w;
  const pxPerMetre = carWidth / LENGTH;
  const carHeightPx = carHeight * pxPerMetre;
  const groundY = h * (1 - ground);
  const roofY = groundY - carHeightPx;
  // the giant word stands behind the car: its baseline is hidden a little below the roofline
  const baseline = groundY - 0.42 * carHeightPx;
  const cap = Math.max(48, Math.min(h * (portrait ? 0.3 : 0.42), baseline - (portrait ? 104 : 88)));
  return {
    portrait,
    carWidth,
    pxPerMetre,
    groundY,
    roofY,
    /** giant word: baseline y and cap height, px (the word may still be narrowed to fit the width) */
    word: { baseline, cap },
    /** front edge of the ground ring, px below the top */
    ringFrontY: groundY + RING_RADIUS * Math.sin(HERO_ELEVATION) * pxPerMetre,
  };
}
