import {
  Box3,
  DoubleSide,
  Group,
  type Material,
  Matrix3,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  type Object3D,
  Sphere,
  Vector3,
} from "three";
import type { CarManifest, MaterialRole, ModelBinding, PartDef } from "@/cars/types";
import { addFadeCopies } from "./ghost";
import { baseOpacity, makeMaterial, ROLES } from "./materials";
import { LAYER_CAR, LAYER_REFLECT } from "./stage";

/** A manifest part resolved against a concrete model. */
export interface BoundPart {
  def: PartDef;
  /** top-level nodes that move together when the part explodes */
  nodes: { object: Object3D; rest: Vector3; offset: Vector3 }[];
  meshes: Mesh[];
  materials: Material[];
  /** rest-pose bounds in car space */
  center: Vector3;
  radius: number;
  /** 0 = solid, 1 = ghosted (animated) */
  ghost: number;
  /** copies of the meshes, drawn only while the part fades between solid and ghosted (see ./ghost) */
  fade: { meshes: Mesh[]; materials: Material[] };
}

export interface BoundCar {
  /** add this to the scene: the model, normalised into car space */
  root: Group;
  parts: Map<string, BoundPart>;
  /** meshes that no part claimed: static, never inspectable */
  staticPart: BoundPart;
  /** every part incl. the static one */
  all: BoundPart[];
  bounds: Box3;
  triangles: number;
  /** manifest part ids for which the model has no geometry */
  missing: string[];
}

const YAW: Record<NonNullable<ModelBinding["forward"]>, number> = {
  "+x": 0,
  "-x": Math.PI,
  "+z": Math.PI / 2,
  "-z": -Math.PI / 2,
};

export function patternToRegex(pattern: string) {
  return new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`, "i");
}

/**
 * A model material named `pick` marks a surface that is never drawn and only catches the
 * pointer for its part: e.g. a face across a grille's openings, so pointing into its gaps
 * picks the grille instead of what is behind it. One shared instance; it never ghosts.
 */
const PICK_MATERIAL = "pick";
const pickOnly = new MeshBasicMaterial({ visible: false });
// (shared by every car: it is not freed with one of them, see `releaseModel`)
pickOnly.userData.shared = true;

/** GLTFLoader sanitises node names; the original is kept in userData.name. */
const nameOf = (o: Object3D) => (typeof o.userData?.name === "string" ? o.userData.name : o.name) as string;

function roleFor(materialName: string, binding: ModelBinding, rules: [RegExp, MaterialRole][]): MaterialRole {
  for (const [re, role] of rules) if (re.test(materialName)) return role;
  // convention: a material literally named after a role
  if ((ROLES as string[]).includes(materialName)) return materialName as MaterialRole;
  return binding.defaultRole ?? "paint";
}

/**
 * Normalise a loaded glTF scene into car space and resolve the manifest's
 * parts against its nodes. Mutates `scene` (it is single-use).
 */
export function bindModel(scene: Object3D, binding: ModelBinding, car: CarManifest): BoundCar {
  const root = new Group();
  root.name = "car";
  root.add(scene);

  // --- hide unwanted nodes ------------------------------------------------------
  const hide = (binding.hide ?? []).map(patternToRegex);
  if (hide.length) {
    scene.traverse((o) => {
      if (hide.some((re) => re.test(nameOf(o)))) o.visible = false;
    });
  }

  // --- normalise: nose -> +X, on the ground, centred, scaled to real length -----
  root.rotation.y = YAW[binding.forward ?? "+z"];
  root.updateMatrixWorld(true);
  const raw = new Box3().setFromObject(root);
  const rawSize = raw.getSize(new Vector3());
  const scale = (binding.length ?? car.dimensions[0]) / rawSize.x;
  const rawCenter = raw.getCenter(new Vector3());
  root.scale.setScalar(scale);
  root.position.set(-rawCenter.x * scale, -raw.min.y * scale, -rawCenter.z * scale);
  root.updateMatrixWorld(true);

  // --- resolve parts ---------------------------------------------------------------
  const matchers = car.parts.map((def) => ({
    def,
    res: (binding.parts?.[def.id] ?? [def.id, `${def.id}__*`]).map(patternToRegex),
  }));
  const mkPart = (def: PartDef): BoundPart => ({
    def,
    nodes: [],
    meshes: [],
    materials: [],
    center: new Vector3(),
    radius: 0,
    ghost: 0,
    fade: { meshes: [], materials: [] },
  });
  const parts = new Map<string, BoundPart>(car.parts.map((def) => [def.id, mkPart(def)]));
  const staticPart = mkPart({ id: "__static", explode: [0, 0, 0] });

  const carToWorld = new Matrix4(); // car space == world space (root's parent is the scene)
  const claim = (object: Object3D, part: BoundPart) => {
    // explode offsets are authored in car space; convert once into the node's parent space
    const toLocal = new Matrix3().setFromMatrix4(new Matrix4().copy(object.parent!.matrixWorld).invert().multiply(carToWorld));
    const offset = new Vector3(...part.def.explode).applyMatrix3(toLocal);
    part.nodes.push({ object, rest: object.position.clone(), offset });
    object.traverse((o) => {
      if ((o as Mesh).isMesh) part.meshes.push(o as Mesh);
    });
  };
  const walk = (object: Object3D) => {
    if (!object.visible) return;
    const name = nameOf(object);
    const hit = name ? matchers.find((m) => m.res.some((re) => re.test(name))) : undefined;
    if (hit) return claim(object, parts.get(hit.def.id)!);
    if ((object as Mesh).isMesh) staticPart.meshes.push(object as Mesh);
    for (const child of object.children) walk(child);
  };
  walk(scene);

  // --- materials: one instance per (part, role) so parts can ghost independently ----
  const rules = Object.entries(binding.materials ?? {}).map(([p, role]) => [patternToRegex(p), role] as [RegExp, MaterialRole]);
  let triangles = 0;
  const all = [...parts.values(), staticPart];
  for (const part of all) {
    const cache = new Map<string, Material>();
    const box = new Box3();
    for (const mesh of part.meshes) {
      mesh.userData.partId = part.def.id;
      if (!Array.isArray(mesh.material) && mesh.material.name === PICK_MATERIAL) {
        // raycasting ignores visibility, so this still takes the pointer; it adds nothing to the
        // part's bounds or triangle count
        mesh.material = pickOnly;
        continue;
      }
      let cabin = true;
      const convert = (m: Material) => {
        const role = roleFor(m.name, binding, rules);
        if (role !== "interior") cabin = false;
        const key = role === "keep" ? `keep:${m.uuid}` : role;
        if (!cache.has(key)) {
          const made = makeMaterial(role, m);
          if (binding.doubleSided && role !== "keep") made.side = DoubleSide;
          baseOpacity(made);
          cache.set(key, made);
        }
        return cache.get(key)!;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material);
      mesh.layers.enable(LAYER_CAR);
      // The mirrored car goes into a blurred mask in which the body and the glass (opaque there)
      // already cover the cabin: drawing it too would only cost the GPU its triangles.
      if (!cabin) mesh.layers.enable(LAYER_REFLECT);
      // transparent bits of the car draw after the type + shadow behind it
      mesh.renderOrder = 5;
      const g = mesh.geometry;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      box.expandByObject(mesh);
    }
    part.materials = [...cache.values()];
    addFadeCopies(part);
    if (!box.isEmpty()) {
      const sphere = box.getBoundingSphere(new Sphere());
      part.center.copy(sphere.center);
      part.radius = sphere.radius;
    }
  }

  const missing = car.parts.filter((p) => parts.get(p.id)!.meshes.length === 0).map((p) => p.id);

  return {
    root,
    parts,
    staticPart,
    all,
    bounds: new Box3().setFromObject(root),
    triangles: Math.round(triangles),
    missing,
  };
}

/** Slider value -> this part's 0..1 travel, eased, honouring its window. */
export function partTravel(def: PartDef, explode: number) {
  const [a, b] = def.window ?? [0, 1];
  const t = Math.min(1, Math.max(0, (explode - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Current (exploded) centre of a part in car space. */
export function partCenter(part: BoundPart, explode: number, out = new Vector3()) {
  const t = partTravel(part.def, explode);
  return out
    .set(...part.def.explode)
    .multiplyScalar(t)
    .add(part.center);
}
