import { Color, DoubleSide, type Material, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { MaterialRole } from "@/cars/types";

/**
 * The look of the car lives here, not in the model. Everything is black
 * (blacked-out; real badges are kept), but each role keeps its own surface response so the
 * car still reads: metallic paint, rubber, tinted glass, bare-metal discs, and a
 * little light from the lamps.
 */

type Recipe = () => Material;

const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => () => new MeshStandardMaterial(p);
const phys = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => () => new MeshPhysicalMaterial(p);

/** Size of one metallic flake cell, metres. */
const FLAKE_SIZE = 0.0022;

/**
 * Metallic paint with flakes. Every cell of a fine 3D grid tilts the base coat's normal a
 * little, so close up the paint sparkles the way metallic paint does. The clearcoat keeps
 * the smooth geometric normal, so reflections stay crisp. The tilt fades out as the cells
 * shrink below a pixel (from a distance the flakes average into the base coat's roughness),
 * which is also what keeps it from shimmering.
 */
function metallicPaint() {
  const m = new MeshPhysicalMaterial({
    // a metal reflects with its base colour: dark, but not so dark that the flake layer goes dead
    color: "#282a2e",
    metalness: 1,
    roughness: 0.44,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uFlakeScale = { value: 1 / FLAKE_SIZE };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFlakePos;")
      // Mesh-local position, in metres: it travels with the part (so flakes don't swim when the car
      // explodes), and the scale is read off the model matrix because compressed meshes store
      // positions in arbitrary quantised units.
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlakePos = position * length(modelMatrix[0].xyz);");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vFlakePos;
        uniform float uFlakeScale;
        vec3 flakeHash(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.xxy + p.yxx) * p.zyx);
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 fp = vFlakePos * uFlakeScale;
          vec3 fw = fwidth(fp);
          float footprint = max(fw.x, max(fw.y, fw.z));        // cells per pixel
          float visible = 1.0 - smoothstep(0.45, 1.6, footprint);
          vec3 tilt = flakeHash(floor(fp)) * 2.0 - 1.0;
          normal = normalize(normal + tilt * 0.22 * visible);
        }`,
      );
  };
  m.customProgramCacheKey = () => "metallic-paint";
  return m;
}

const RECIPES: Record<Exclude<MaterialRole, "keep">, Recipe> = {
  // Black metallic. Two layers, like the real thing: a dark metallic base coat (the flake
  // layer - a broad, soft sheen that lifts the panels out of pure black) under a glossy
  // clearcoat (the sharp reflections of the studio's light strips). See `metallicPaint`.
  paint: metallicPaint,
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
