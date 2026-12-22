import { type BufferGeometry, type Material, type Mesh, Texture } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { download } from "@/cars/download";
import type { CarManifest, ModelSource } from "@/cars/types";
import { type BoundCar, bindModel } from "./bindModel";
import { runtime } from "./runtime";

// Meshopt is decoded locally; there is no Draco, so nothing is fetched from a third-party CDN.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Download a car's model, unpack it and bind it to the car's parts. */
export async function loadModel(car: CarManifest, source: ModelSource): Promise<BoundCar> {
  const gltf = await loader.parseAsync(await download(source), "");
  const bound = bindModel(gltf.scene, source.binding, car);
  if (bound.missing.length && process.env.NODE_ENV !== "production") {
    console.warn(`[garage] ${car.slug}: model has no geometry for parts: ${bound.missing.join(", ")}`);
  }
  return bound;
}

const materialsOf = (mesh: Mesh) => (Array.isArray(mesh.material) ? mesh.material : [mesh.material]);

/** The textures a material uses. */
export const texturesOf = (m: Material) => Object.values(m).filter((value) => value instanceof Texture);

/**
 * Free a car's model once its <Car> has unmounted: its geometry, materials and textures on
 * the GPU. Mounting the car again loads it again, from the browser's cache.
 *
 * The few materials every car shares (`userData.shared`) are left alone.
 */
export function releaseModel(bound: BoundCar) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  bound.root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const m of materialsOf(mesh)) materials.add(m);
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) {
    if (m.userData.shared) continue;
    for (const texture of texturesOf(m)) texture.dispose();
    m.dispose();
  }
  // the last car in the viewer, if it was this one: let it go too (it is set again when a car is opened)
  if (runtime.car === bound) runtime.car = null;
}
