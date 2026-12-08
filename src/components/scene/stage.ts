/**
 * Per-frame scene state that must NOT go through React (it changes every
 * frame). Written by the camera rig / input handlers, read inside `useFrame`
 * and by the DOM layers that move with the scene.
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

/**
 * Called by the rig at the end of every rendered frame. DOM layers that follow
 * the scene (the giant word, the faded edge text) subscribe here, so they move
 * in the same frame as the canvas and - like it - do nothing while idle.
 */
export const frameListeners = new Set<() => void>();

/** Monochrome. The satin-black car is the only heavy dark mass. */
export const COLORS = {
  paper: "#ededeb",
  ink: "#0b0b0c",
  white: "#ffffff",
} as const;

/** three.js layers used by the mask passes (outline, reflection, shadow bake) */
export const LAYER_CAR = 1;
export const LAYER_OUTLINE = 2;
