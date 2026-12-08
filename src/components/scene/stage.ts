import { Vector3 } from "three";

/**
 * Per-frame scene state that must NOT go through React (it changes every
 * frame). Written by the camera rig / input handlers, read inside `useFrame`.
 */
export const stage = {
  /** 0 = hero pose, 1 = explore pose. Driven by the rig's transition tween. */
  swoop: 0,
  /** raw pointer position, -1..1 (x right, y up) */
  pointer: { x: 0, y: 0 },
  /** smoothed pointer used for parallax */
  parallax: { x: 0, y: 0 },
  /** decaying impulse from wheel/scroll input in the hero, -1..1 */
  scroll: 0,
  /** smoothed exploded-view amount actually applied to the car, 0..1 */
  explode: 0,
  /** true while the user is dragging to orbit */
  dragging: false,
  /** true while a camera transition tween is running */
  transitioning: false,
  /** bumps whenever car geometry moved (explode) so the baked shadow can refresh */
  shadowVersion: 0,
};

/** Studio layout, metres. Car sits at the origin facing +X; the camera starts on +Z. */
export const STUDIO = {
  /** back wall of the cyclorama */
  wallZ: -8,
  /** radius of the floor-to-wall cove */
  coveRadius: 2.6,
  /** plane the giant type stands on */
  typeZ: -3.4,
} as const;

export const COLORS = {
  paper: "#dddbd6",
  accent: "#e3311d",
  ink: "#0b0b0c",
  type: "#f7f6f2",
} as const;

/** three.js layers used by the outline mask pass */
export const LAYER_CAR = 1;
export const LAYER_OUTLINE = 2;

export const CAR_CENTER = new Vector3(0, 0.62, 0);
