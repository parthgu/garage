"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, DoubleSide, NoBlending, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { RING_RADIUS } from "../heroLayout";
import { FULLSCREEN_VERTEX, FullscreenPass } from "./fullscreen";
import { runtime } from "./runtime";
import { COLORS, LAYER_CAR, stage } from "./stage";

/**
 * The studio floor. The canvas is transparent (the paper and the big type are
 * DOM, behind it), so the floor only draws what the car adds to it:
 *
 *  - the ground ring: a thin ellipse under the car in the hero that becomes the
 *    orbit ring - with tick marks - once the camera swoops overhead. It grows
 *    with the exploded view.
 *  - a soft floor reflection: the car is rendered once more, mirrored, into a
 *    half-resolution mask (unlit, fading with height), blurred, and laid on
 *    the floor in screen space. Skipped entirely when the camera looks down
 *    (the reflection would be hidden under the car anyway).
 *
 * One quad, one draw call; the extra mirror pass only runs on frames that are
 * being rendered anyway.
 */

const REFLECTION_HEIGHT = 1.15; // metres of car that reflect before fading out
const REFLECTION_STRENGTH = 0.34;

const mirrorMaterial = new ShaderMaterial({
  vertexShader: /* glsl */ `
    varying float vY;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vY = world.y;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vY;
    uniform float uHeight;
    void main() {
      // mirrored geometry lives below the floor: fade with depth below it
      float f = 1.0 - smoothstep(0.0, uHeight, -vY);
      gl_FragColor = vec4(f * f, 0.0, 0.0, 1.0);
    }
  `,
  uniforms: { uHeight: { value: REFLECTION_HEIGHT } },
  side: DoubleSide,
  blending: NoBlending,
});

const blurFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap;
  uniform vec2 uStep;
  void main() {
    float sum = texture2D(tMap, vUv).r * 0.227;
    sum += (texture2D(tMap, vUv + uStep * 1.385).r + texture2D(tMap, vUv - uStep * 1.385).r) * 0.316;
    sum += (texture2D(tMap, vUv + uStep * 3.231).r + texture2D(tMap, vUv - uStep * 3.231).r) * 0.0703;
    gl_FragColor = vec4(sum, 0.0, 0.0, 1.0);
  }
`;

const floorVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const floorFragment = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  uniform sampler2D tReflection;
  uniform vec2 uResolution;
  uniform float uReflection;
  uniform float uRing;
  uniform float uTicks;
  uniform float uOpacity;
  uniform vec3 uInk;
  const float TAU = 6.2831853;

  void main() {
    float d = length(vWorld.xz);
    float px = max(fwidth(d), 1e-5);            // metres per pixel, radially

    // ---- ring: a constant ~1.5px line whatever the perspective ------------------
    float ring = 1.0 - smoothstep(0.55, 1.35, abs(d - uRing) / px);

    // ---- tick marks outside the ring (orbit view only) ---------------------------
    float turns = atan(vWorld.z, vWorld.x) / TAU;
    float a = turns * 72.0;                      // a tick every 5 degrees
    // analytic footprint (the derivative of atan has a seam)
    float aw = 72.0 / TAU * length(fwidth(vWorld.xz)) / max(d, 1e-3);
    float line = 1.0 - smoothstep(0.5, 1.2, abs(fract(a) - 0.5) / max(aw, 1e-5));
    float major = step(abs(fract(turns * 8.0) - 0.05556), 0.05);  // every ninth tick = 45 degrees
    float inner = uRing + 0.07;
    float outer = inner + mix(0.07, 0.2, major);
    float band = smoothstep(inner - px, inner + px, d) * (1.0 - smoothstep(outer - px, outer + px, d));
    float ticks = line * band * uTicks * mix(0.55, 1.0, major);

    float mark = max(ring * 0.5, ticks * 0.42) * uOpacity;

    // ---- reflection: screen-space lookup into the mirrored-car mask --------------
    float reflection = texture2D(tReflection, gl_FragCoord.xy / uResolution).r * uReflection;

    float alpha = 1.0 - (1.0 - mark) * (1.0 - reflection);
    gl_FragColor = vec4(uInk, alpha);
    #include <colorspace_fragment>
  }
`;

export function Floor() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const r = useMemo(() => {
    const a = new WebGLRenderTarget(4, 4, { depthBuffer: true });
    const b = new WebGLRenderTarget(4, 4, { depthBuffer: false });
    const blur = new FullscreenPass(
      new ShaderMaterial({
        vertexShader: FULLSCREEN_VERTEX,
        fragmentShader: blurFragment,
        uniforms: { tMap: { value: null }, uStep: { value: new Vector2() } },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      }),
    );
    const material = new ShaderMaterial({
      vertexShader: floorVertex,
      fragmentShader: floorFragment,
      uniforms: {
        tReflection: { value: a.texture },
        uResolution: { value: new Vector2(1, 1) },
        uReflection: { value: 0 },
        uRing: { value: RING_RADIUS },
        uTicks: { value: 0 },
        uOpacity: { value: 1 },
        uInk: { value: new Color(COLORS.ink) },
      },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { a, b, blur, material, texel: new Vector2() };
  }, []);

  useEffect(() => {
    const w = Math.max(2, Math.round(size.width * dpr));
    const h = Math.max(2, Math.round(size.height * dpr));
    (r.material.uniforms.uResolution.value as Vector2).set(w, h);
    // half resolution is plenty for something that gets blurred
    const rw = Math.max(2, Math.round(w / 2));
    const rh = Math.max(2, Math.round(h / 2));
    r.a.setSize(rw, rh);
    r.b.setSize(rw, rh);
    r.texel.set(1 / rw, 1 / rh);
  }, [size, dpr, r]);

  useEffect(
    () => () => {
      r.a.dispose();
      r.b.dispose();
      r.blur.dispose();
      r.material.dispose();
    },
    [r],
  );

  // after the car has been posed for this frame (priority 0), before the render (priority 1)
  useFrame(({ scene, camera }) => {
    const u = r.material.uniforms;
    const ghost = runtime.car?.staticPart.ghost ?? 0;
    u.uRing.value = RING_RADIUS + stage.explode * 1.55;
    u.uTicks.value = stage.swoop;
    u.uOpacity.value = 1 - 0.6 * ghost;

    // how much of the reflection can be seen: all of it from the side, none from above
    const up = camera.position.y / Math.max(camera.position.length(), 1e-3);
    const visible = (1 - smoothstep(0.42, 0.86, up)) * (1 - ghost);
    const group = runtime.car?.root.parent;
    if (!group || visible < 0.01) {
      u.uReflection.value = 0;
      return;
    }
    u.uReflection.value = visible * REFLECTION_STRENGTH;

    const layers = camera.layers.mask;
    const background = scene.background;
    const clearAlpha = gl.getClearAlpha();
    gl.getClearColor(savedColor);

    // mirror the car through the floor and draw it as a height-faded mask
    group.scale.y = -1;
    group.updateMatrixWorld(true);
    scene.background = null;
    scene.overrideMaterial = mirrorMaterial;
    camera.layers.set(LAYER_CAR);
    gl.setClearColor(0x000000, 1);
    gl.setRenderTarget(r.a);
    gl.clear();
    gl.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = background;
    camera.layers.mask = layers;
    group.scale.y = 1;
    group.updateMatrixWorld(true);
    gl.setClearColor(savedColor, clearAlpha);

    // soften it: a satin floor, not a mirror
    const b = r.blur.material.uniforms;
    b.tMap.value = r.a.texture;
    (b.uStep.value as Vector2).set(r.texel.x * 1.6, 0);
    r.blur.render(gl, r.b);
    b.tMap.value = r.b.texture;
    (b.uStep.value as Vector2).set(0, r.texel.y * 1.6);
    r.blur.render(gl, r.a);
    gl.setRenderTarget(null);
  }, 0.5);

  return (
    <mesh rotation-x={-Math.PI / 2} renderOrder={-10} material={r.material} frustumCulled={false}>
      <planeGeometry args={[80, 80]} />
    </mesh>
  );
}

const savedColor = new Color();
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
