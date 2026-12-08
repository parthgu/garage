/**
 * Which model the app loads. A model is a folder under /public containing a
 * `binding.json` (see `ModelBinding` in src/cars/types.ts) and the GLB it names.
 *
 * Default: the committed, redistributable stand-in.
 * To use a local (git-ignored) model instead, create `.env.local` with
 *
 *   NEXT_PUBLIC_MODEL_DIR=/models/local/m4
 *
 * and drop `binding.json` + the GLB into `public/models/local/m4/`.
 * See docs/MODEL.md.
 */
export const MODEL_DIR = (process.env.NEXT_PUBLIC_MODEL_DIR ?? "/models/standin").replace(/\/$/, "");

export const BINDING_URL = `${MODEL_DIR}/binding.json`;
