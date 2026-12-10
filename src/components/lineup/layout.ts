/**
 * The lineup (home page): one row per car. The cars alternate sides - the first
 * stands on the left with its nose pointing right, the next on the right with its
 * nose pointing left - and each is cropped by its edge of the screen so only the
 * front of the car shows. The giant model word stands on the other side of the row,
 * its near end tucked behind the nose.
 *
 * Everything is derived from the size of the stage and shared by the canvas (which
 * draws the cars) and the DOM layers around it, so the two stay registered at any size.
 * Positions are for a car on the LEFT; a car on the right is the mirror image.
 */

import type { CarManifest } from "@/cars/types";
import { stagingFor } from "../scene/staging";

/** share of a car's length that is on screen */
const SHOW = 0.6;
/** a typical car, metres: every car is drawn at the same scale, sized for this one */
const REF_LENGTH = 4.8;
const REF_HEIGHT = 1.4;

export interface LineupLayout {
  portrait: boolean;
  margin: number;
  /** space above the first row, px */
  intro: number;
  rowH: number;
  /** space below the last row, px */
  footer: number;
  /** pixels per metre */
  ppm: number;
  /** the ground line, px below the top of a row */
  groundY: number;
  /** where the nose ends, px from the left edge */
  noseX: number;
  /**
   * The giant word: it may span x0..x1 and is `cap` px tall at most (it shrinks to fit the width).
   * `hug` says which end of that span it starts from: the car's nose, or the far edge of the screen.
   */
  word: { x0: number; x1: number; hug: "car" | "edge"; baseline: number; cap: number };
  /** name, numbers and the way in: x0..x1, starting `top` px below the top of the row */
  caption: { x0: number; x1: number; top: number };
}

export function lineupLayout(w: number, h: number): LineupLayout {
  const portrait = w / h < 0.8 || w < 640;

  if (portrait) {
    // The car takes most of the width. The word stands above and behind it, on the far side;
    // the caption goes underneath.
    const margin = 24;
    const noseX = 0.84 * w;
    const ppm = noseX / (SHOW * REF_LENGTH);
    const carH = REF_HEIGHT * ppm;
    const cap = Math.min(0.2 * h, 0.46 * w);
    const baseline = 20 + cap;
    const groundY = Math.round(baseline + 0.56 * carH);
    const top = groundY + 44;
    return {
      portrait,
      margin,
      intro: 84,
      rowH: top + 156,
      footer: 190,
      ppm,
      groundY,
      noseX,
      word: { x0: 0.24 * w, x1: w - margin, hug: "edge", baseline, cap },
      caption: { x0: margin, x1: w - margin, top },
    };
  }

  const margin = 28;
  const rowH = Math.max(400, Math.round(0.8 * h));
  const ppm = Math.min((0.52 * w) / (SHOW * REF_LENGTH), (0.5 * rowH) / REF_HEIGHT);
  // short, wide windows: the car is limited by the height, so let more of it in
  const noseX = Math.max(SHOW * REF_LENGTH * ppm, 0.4 * w);
  const groundY = Math.round(0.74 * rowH);
  // The word stands a little way behind the car. The camera looks slightly down, so that
  // puts its foot a little above the car's ground line.
  const baseline = groundY - 0.2 * ppm;
  return {
    portrait,
    margin,
    intro: 96,
    rowH,
    footer: 150,
    ppm,
    groundY,
    noseX,
    word: { x0: noseX - 0.62 * ppm, x1: w - margin, hug: "car", baseline, cap: baseline - 0.07 * rowH },
    caption: { x0: noseX + 0.3 * ppm, x1: w - margin, top: groundY + Math.round(0.045 * rowH) },
  };
}

/**
 * The layout of one vehicle's row. A car's nose stands at the lineup's nose line, and its own
 * length decides how much of it the edge crops: this is `layout` itself. A motorcycle is drawn
 * at the same scale, so standing there it would be under half a car long and float whole in the
 * row, with paper between it and the edge. Instead it moves towards its edge until the staging's
 * share of its length is on screen - cropped by the edge like the cars - and the word and the
 * caption, which hang off the nose, move with it.
 */
export function rowLayout(layout: LineupLayout, car: CarManifest): LineupLayout {
  const show = stagingFor(car).lineupShow;
  if (show === null) return layout;
  const noseX = Math.min(layout.noseX, show * car.dimensions[0] * layout.ppm);
  const dx = noseX - layout.noseX;
  // (on a phone the word hangs off the far edge and the caption spans the row: only the vehicle moves)
  if (layout.portrait) return { ...layout, noseX };
  return {
    ...layout,
    noseX,
    word: { ...layout.word, x0: layout.word.x0 + dx },
    caption: { ...layout.caption, x0: layout.caption.x0 + dx },
  };
}

/** Top of row `index`, px below the top of the stage, at a given scroll position. */
export function rowTop(layout: LineupLayout, index: number, scroll: number) {
  return layout.intro + index * layout.rowH - scroll;
}

/** Where a row is on its way through the viewport: +1 a screen below the middle, 0 centred, -1 a screen above. */
export function rowTravel(layout: LineupLayout, index: number, scroll: number, h: number) {
  return Math.min(1, Math.max(-1, (rowTop(layout, index, scroll) + layout.rowH / 2 - h / 2) / h));
}

/** Even rows have their car on the left, nose to the right (+1); odd rows are mirrored (-1). */
export const facing = (index: number) => (index % 2 === 0 ? 1 : -1);
