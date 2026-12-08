import type { Object3D } from "three";
import type { CarManifest, ModelBinding } from "@/cars/types";
import { type BoundCar, bindModel } from "./bindModel";

const bindings = new Map<string, Promise<ModelBinding>>();

/** A model folder's `binding.json`, fetched once. */
export function loadBinding(dir: string) {
  if (!bindings.has(dir)) {
    const url = `${dir}/binding.json`;
    bindings.set(
      dir,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${url} (${r.status}). See docs/MODEL.md.`);
        return r.json() as Promise<ModelBinding>;
      }),
    );
  }
  return bindings.get(dir)!;
}

/** URL of the GLB a binding names: relative to its folder, or an absolute site path. */
export function modelUrl(dir: string, binding: ModelBinding) {
  return binding.file.startsWith("/") ? binding.file : `${dir}/${binding.file}`;
}

const boundCache = new WeakMap<Object3D, BoundCar>();

/** `bindModel` mutates the loaded scene, so each scene is bound exactly once. */
export function bindOnce(scene: Object3D, binding: ModelBinding, car: CarManifest) {
  let bound = boundCache.get(scene);
  if (!bound) {
    bound = bindModel(scene, binding, car);
    boundCache.set(scene, bound);
    if (bound.missing.length && process.env.NODE_ENV !== "production") {
      console.warn(`[garage] ${car.slug}: model has no geometry for parts: ${bound.missing.join(", ")}`);
    }
  }
  return bound;
}
