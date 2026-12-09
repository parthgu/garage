/**
 * Per-frame scene state that must NOT go through React (it changes every
 * frame). Written by the camera rig / input handlers, read inside `useFrame`
 * and by the DOM layers that move with the scene.
 */
export const stage = {
  /** 0 = lineup, 1 = viewer. Driven by the rig's transition tween. */
  swoop: 0,
  /** smoothed exploded-view amount actually applied to the car, 0..1 */
  explode: 0,
  /** true while the user is dragging to orbit */
  dragging: false,
  /** true while a camera transition tween is running */
  transitioning: false,
  /** lineup row under the pointer (or holding focus), -1 for none: its car edges forward */
  row: -1,
  /** the element the lineup scrolls in: the scene reads its position every frame */
  scroller: null as HTMLElement | null,
  /** asks the canvas for a frame; null until it has mounted */
  invalidate: null as (() => void) | null,
};

/**
 * Called at the end of every rendered frame. DOM layers that follow the scene
 * (the lineup's words and rows) subscribe here, so they move in the same frame
 * as the canvas and - like it - do nothing while idle.
 */
export const frameListeners = new Set<() => void>();

/** Monochrome. The black car is the only heavy dark mass. */
export const COLORS = {
  paper: "#ededeb",
  ink: "#0b0b0c",
  white: "#ffffff",
} as const;

/** three.js layers used by the mask passes (outline, reflection, shadow bake) */
export const LAYER_CAR = 1;
export const LAYER_OUTLINE = 2;
/** the car minus what can't show in its floor reflection while it is in one piece (the cabin, behind the body and glass) */
export const LAYER_REFLECT = 3;
