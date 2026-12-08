import fs from "node:fs";
import path from "node:path";
import { preload } from "react-dom";
import { modelDirFor } from ".";
import type { CarManifest, ModelBinding } from "./types";

/**
 * Server-only: ask the browser to start downloading a car's model while it is still
 * reading the page, instead of after the scripts have loaded and the canvas has mounted.
 * For the car a page opens on, that is most of the wait before it appears.
 *
 * The hints are fetched the way the app fetches them later (same-origin CORS requests),
 * so the downloads are reused, not repeated.
 */
export function preloadModel(car: CarManifest) {
  const dir = modelDirFor(car);
  preload(`${dir}/binding.json`, { as: "fetch", crossOrigin: "anonymous" });
  try {
    const binding = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", dir, "binding.json"), "utf8")) as ModelBinding;
    const file = binding.file.startsWith("/") ? binding.file : `${dir}/${binding.file}`;
    // only a model that is really in the build: hinting at a missing file would be a wasted request
    if (fs.existsSync(path.join(process.cwd(), "public", file))) preload(file, { as: "fetch", crossOrigin: "anonymous" });
  } catch {
    // no binding in this build: the row says the model is not there
  }
}
