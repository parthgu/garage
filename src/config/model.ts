/**
 * Which model the app loads. A model is a folder under /public containing a
 * `binding.json` (see `ModelBinding` in src/cars/types.ts) and the GLB it names.
 *
 * Default: the M4 (`/models/m4`, built by scripts/build-m4.sh).
 * Other folders that ship with the repo:
 *   /models/standin   the CC0 stand-in car (not an M4) - the fallback
 * To switch, or to use a local git-ignored model, create `.env.local` with e.g.
 *
 *   NEXT_PUBLIC_MODEL_DIR=/models/standin
 *   NEXT_PUBLIC_MODEL_DIR=/models/local/my-model
 *
 * See docs/MODEL.md.
 */
export const MODEL_DIR = (process.env.NEXT_PUBLIC_MODEL_DIR ?? "/models/m4").replace(/\/$/, "");

export const BINDING_URL = `${MODEL_DIR}/binding.json`;
