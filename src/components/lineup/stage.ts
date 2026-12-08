/**
 * Per-frame state of the lineup that must not go through React. The page (DOM)
 * writes the inputs; the canvas smooths them and draws; both read the result.
 */
export const lineupStage = {
  /** the element that scrolls: the canvas reads its position every frame */
  scroller: null as HTMLElement | null,
  /** raw pointer position, -1..1 (x right, y up) */
  pointer: { x: 0, y: 0 },
  /** smoothed pointer used for parallax */
  parallax: { x: 0, y: 0 },
  /** row under the pointer (or holding focus), -1 for none */
  hover: -1,
  reducedMotion: false,
  /** asks the canvas for a frame; null until it has mounted */
  invalidate: null as (() => void) | null,
};

/** Called by the canvas at the end of every frame it draws, so the DOM layers move in the same frame. */
export const lineupFrame = new Set<() => void>();

/** parallax travel of the giant words at full pointer deflection, px (the cars move about twice that) */
export const PARALLAX_WORD = 20;
/** how far a word lags behind its row while it scrolls through the viewport, px per screen of travel */
export const WORD_LAG = 46;
