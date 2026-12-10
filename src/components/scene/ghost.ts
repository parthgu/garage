import { type Material, Mesh, MeshBasicMaterial, type Side } from "three";
import type { BoundPart } from "./bindModel";
import { baseOpacity } from "./materials";

/**
 * Ghosting: in inspect mode every part but the one being inspected becomes an x-ray of
 * itself, each surface blended at GHOST_OPACITY with no depth writes, so the inspected part
 * shows through all of it.
 *
 * Fading between solid and ghosted can't be done by turning the opacity up and down: with
 * no depth writes, a car at 80% opacity shows its insides, the backs of its panels and its
 * far side through its near side, in whatever order its meshes sort, and then pops back
 * when it turns opaque again. So while a part is on its way (0 < ghost < 1) it is drawn
 * twice and the two looks cross-fade: the x-ray at GHOST_OPACITY, and over it the solid
 * part at `1 - ghost` - a depth-only prepass of its opaque surfaces, those surfaces blended
 * where they are the nearest, then its glass. That is what the solid part looks like, only
 * partly there. At either end the copies are hidden and the part is drawn once, as before.
 */

export const GHOST_OPACITY = 0.05;

/** draw order, after the car itself (5) and before the airflow (8) */
const ORDER = { prepass: 6, solid: 6.5, glass: 7 };

/** fills a slot of a multi-material copy that has nothing to draw there */
const SKIP = new MeshBasicMaterial({ visible: false });
// (shared by every car: it is not freed with one of them, see `releaseModel`)
SKIP.userData.shared = true;

const depthOnly = new Map<Side, Material>();

/** Writes the depth of what the solid part would show, nothing else. */
function prepassFor(m: Material): Material {
  // cut-outs have to discard the same pixels as the material itself, so they bring its shader along
  if (m.alphaTest > 0 || m.alphaHash) return asPrepass(cloneMaterial(m));
  if (!depthOnly.has(m.side)) {
    const shared = asPrepass(new MeshBasicMaterial({ side: m.side }));
    shared.userData.shared = true;
    depthOnly.set(m.side, shared);
  }
  return depthOnly.get(m.side)!;
}

function asPrepass(m: Material) {
  m.colorWrite = false;
  m.depthWrite = true;
  // drawn in the blended pass, by render order: after the x-ray, before the solid look
  m.transparent = true;
  // A different shader may put the same surface a hair nearer; push the depth back by the
  // smallest step so the solid look still passes. Not by slope: at grazing angles that lets
  // the surface just behind a panel edge through as well.
  m.polygonOffset = true;
  m.polygonOffsetFactor = 0;
  m.polygonOffsetUnits = 1;
  return m;
}

/** A copy of a material that keeps any shader patch (the paint's flakes). */
function cloneMaterial(m: Material) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}

const isGlass = (m: Material) => m.userData.baseTransparent as boolean;

/** Give a bound part the extra copies its fades are drawn with. Call once its materials are final. */
export function addFadeCopies(part: BoundPart) {
  const solid = new Map<Material, Material>();
  const solidFor = (m: Material) => {
    if (!solid.has(m)) {
      baseOpacity(m);
      const c = cloneMaterial(m);
      c.transparent = true;
      c.depthWrite = false;
      solid.set(m, c);
    }
    return solid.get(m)!;
  };

  for (const mesh of part.meshes) {
    const slots = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const copy = (pick: (m: Material) => Material | null, order: number) => {
      const materials = slots.map((m) => pick(m) ?? SKIP);
      if (materials.every((m) => m === SKIP)) return;
      const c = new Mesh(mesh.geometry, Array.isArray(mesh.material) ? materials : materials[0]);
      c.name = `${mesh.name}:fade`;
      c.renderOrder = order;
      c.visible = false;
      // the pointer and the mask passes (other layers) only ever see the mesh itself
      c.raycast = () => {};
      mesh.add(c);
      part.fade.meshes.push(c);
    };
    copy((m) => (isGlass(m) ? null : prepassFor(m)), ORDER.prepass);
    copy((m) => (isGlass(m) ? null : solidFor(m)), ORDER.solid);
    copy((m) => (isGlass(m) ? solidFor(m) : null), ORDER.glass);
  }
  part.fade.materials = [...solid.values()];
}

/** Draw a part at a ghost value: 0 solid, 1 ghosted, in between a cross-fade. */
export function applyGhost(part: BoundPart, ghost: number) {
  const ghosted = ghost > 0;
  for (const m of part.materials) {
    m.opacity = baseOpacity(m) * (ghosted ? GHOST_OPACITY : 1);
    const transparent = ghosted || isGlass(m);
    if (m.transparent !== transparent) {
      // opaque and blended are different shader variants; both stay cached per material
      m.transparent = transparent;
      m.needsUpdate = true;
    }
    m.depthWrite = ghosted ? false : (m.userData.baseDepthWrite as boolean);
  }

  const fading = ghost > 0 && ghost < 1;
  for (const mesh of part.fade.meshes) mesh.visible = fading;
  if (fading) for (const m of part.fade.materials) m.opacity = baseOpacity(m) * (1 - ghost);
}
