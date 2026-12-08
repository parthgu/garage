import { Color, DoubleSide, type Material, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { MaterialRole } from "@/cars/types";

/**
 * The look of the car lives here, not in the model. Everything is black
 * (blacked-out, de-badged), but each role keeps its own surface response so the
 * car still reads: satin paint, rubber, tinted glass, bare-metal discs, and a
 * little light from the lamps.
 */

type Recipe = () => Material;

const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => () => new MeshStandardMaterial(p);
const phys = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => () => new MeshPhysicalMaterial(p);

const RECIPES: Record<Exclude<MaterialRole, "keep">, Recipe> = {
  // "Frozen black": satin, next to no clearcoat. Non-metallic, so it stays black
  // face-on and only picks up the studio's soft panels towards grazing angles.
  paint: phys({ color: "#0a0a0b", roughness: 0.5, metalness: 0, ior: 1.6, clearcoat: 0.05, clearcoatRoughness: 0.55 }),
  // gloss carbon weave reads as near-black with a tighter highlight than the paint
  carbon: phys({ color: "#08080a", roughness: 0.32, metalness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  trim: std({ color: "#070708", roughness: 0.72, metalness: 0.1 }),
  // "shadow line": chrome deleted -> dark, glossier than trim
  chrome: std({ color: "#0a0a0b", roughness: 0.28, metalness: 0.9 }),
  rim: std({ color: "#0b0b0c", roughness: 0.42, metalness: 0.8 }),
  tire: std({ color: "#060606", roughness: 0.93, metalness: 0 }),
  disc: std({ color: "#8f9296", roughness: 0.38, metalness: 1 }),
  caliper: std({ color: "#0a0a0a", roughness: 0.45, metalness: 0.4 }),
  glass: phys({
    color: "#050607",
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    opacity: 0.86,
    side: DoubleSide,
    envMapIntensity: 1.3,
  }),
  light_glass: phys({ color: "#1a1c1f", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.38, envMapIntensity: 1.4 }),
  light_housing: std({ color: "#060607", roughness: 0.5, metalness: 0.3 }),
  light_reflector: std({ color: "#3a3c40", roughness: 0.18, metalness: 1 }),
  light_emissive_front: std({ color: "#111111", emissive: new Color("#e9f1ff"), emissiveIntensity: 1.6, roughness: 0.3 }),
  light_emissive_rear: std({ color: "#1a0303", emissive: new Color("#ff1a0a"), emissiveIntensity: 0.9, roughness: 0.35 }),
  interior: std({ color: "#050505", roughness: 0.9, metalness: 0 }),
};

export const ROLES = Object.keys(RECIPES) as MaterialRole[];

export function makeMaterial(role: MaterialRole, original: Material): Material {
  if (role === "keep") return original.clone();
  const m = RECIPES[role]();
  m.name = role;
  return m;
}

/** Remember each material's authored opacity so ghosting can scale from it. */
export function baseOpacity(m: Material): number {
  if (m.userData.baseOpacity === undefined) {
    m.userData.baseOpacity = m.opacity;
    m.userData.baseTransparent = m.transparent;
    m.userData.baseDepthWrite = m.depthWrite;
  }
  return m.userData.baseOpacity as number;
}
