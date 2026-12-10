import { useGLTF } from "@react-three/drei";
import { type BufferGeometry, type Material, type Mesh, type Object3D, Texture } from "three";
import type { CarManifest, ModelBinding } from "@/cars/types";
import { type BoundCar, bindModel } from "./bindModel";
import { runtime } from "./runtime";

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

/** The models in the scene, by car slug: what `releaseModel` has to free. */
const held = new Map<string, { url: string; bound: BoundCar }>();

/** A car's model is in the scene (called when its <Car> mounts). */
export function holdModel(slug: string, url: string, bound: BoundCar) {
  held.set(slug, { url, bound });
}

/**
 * Free a car's model once its <Car> has unmounted: its geometry, materials and textures on
 * the GPU, and the loaded glTF (the loader keeps every file it has loaded until told
 * otherwise). Mounting the car again loads it again, from the browser's cache.
 *
 * The few materials every car shares (`userData.shared`) are left alone.
 */
export function releaseModel(slug: string) {
  const model = held.get(slug);
  if (!model) return;
  held.delete(slug);

  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  model.bound.root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(m);
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) {
    if (m.userData.shared) continue;
    for (const value of Object.values(m)) if (value instanceof Texture) value.dispose();
    m.dispose();
  }
  useGLTF.clear(model.url);
  // the last car in the viewer, if it was this one: let it go too (it is set again when a car is opened)
  if (runtime.car === model.bound) runtime.car = null;
}
