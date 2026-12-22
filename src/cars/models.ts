import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { preload } from "react-dom";
import { cars, modelDirFor } from ".";
import type { CarManifest, ModelBinding, ModelSource, ModelSources } from "./types";

/** (a model is read once per version, not once per page that names it) */
const hashes = new Map<string, string>();

function sourceOf(car: CarManifest): ModelSource | null {
  const dir = modelDirFor(car);
  const onDisk = (url: string) => path.join(process.cwd(), "public", url);
  try {
    const binding = JSON.parse(fs.readFileSync(onDisk(`${dir}/binding.json`), "utf8")) as ModelBinding;
    const file = binding.file.startsWith("/") ? binding.file : `${dir}/${binding.file}`;
    const { size, mtimeMs } = fs.statSync(onDisk(file));
    const key = `${file}:${size}:${mtimeMs}`;
    if (!hashes.has(key))
      hashes.set(
        key,
        createHash("sha256")
          .update(fs.readFileSync(onDisk(file)))
          .digest("hex")
          .slice(0, 12),
      );
    return { url: `${file}?v=${hashes.get(key)}`, bytes: size, binding };
  } catch {
    // no binding or no model in this build: the row says the model is not there
    return null;
  }
}

/**
 * Server-only: where every car's model is, and how it binds. Handed to the page as a prop, so
 * the browser knows all of it from the start instead of asking for one `binding.json` per car.
 *
 * The address carries a hash of the file's contents. That is what lets the browser keep a model
 * for good (see `headers` in next.config.ts): a rebuilt model has a new address.
 */
export function modelSources(): ModelSources {
  return Object.fromEntries(cars.map((car) => [car.slug, sourceOf(car)]));
}

/**
 * Server-only: ask the browser to start downloading models while it is still reading the page,
 * instead of after the scripts have run. For the cars a page opens on.
 *
 * The hints are fetched the way the app fetches them later (same-origin CORS requests),
 * so the downloads are reused, not repeated.
 */
export function preloadModels(models: ModelSources, slugs: string[]) {
  for (const slug of slugs) {
    const source = models[slug];
    // (low: after the page's own scripts, which nothing can be shown without)
    if (source) preload(source.url, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  }
}
