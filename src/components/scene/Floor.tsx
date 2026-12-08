"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, ShaderMaterial, Vector2 } from "three";
import { RING_RADIUS } from "../heroLayout";
import { FloorReflection, REFLECTION_STRENGTH } from "./reflection";
import { runtime } from "./runtime";
import { COLORS, stage } from "./stage";

/**
 * The studio floor. The canvas is transparent (the paper and the big type are
 * DOM, behind it), so the floor only draws what the car adds to it:
 *
 *  - the ground ring: a thin ellipse under the car in the hero that becomes the
 *    orbit ring - with tick marks - once the camera swoops overhead. It grows
 *    with the exploded view.
 *  - a soft floor reflection (see ./reflection), laid on the floor in screen
 *    space. Skipped entirely when the camera looks down (the reflection would
 *    be hidden under the car anyway).
 *
 * One quad, one draw call; the extra mirror pass only runs on frames that are
 * being rendered anyway.
 */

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
    const reflection = new FloorReflection();
    const material = new ShaderMaterial({
      vertexShader: floorVertex,
      fragmentShader: floorFragment,
      uniforms: {
        tReflection: { value: reflection.texture },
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
    return { reflection, material };
  }, []);

  useEffect(() => {
    const w = Math.max(2, Math.round(size.width * dpr));
    const h = Math.max(2, Math.round(size.height * dpr));
    (r.material.uniforms.uResolution.value as Vector2).set(w, h);
    r.reflection.setSize(w, h);
  }, [size, dpr, r]);

  useEffect(
    () => () => {
      r.reflection.dispose();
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

    r.reflection.render(gl, scene, camera, group);
  }, 0.5);

  return (
    <mesh rotation-x={-Math.PI / 2} renderOrder={-10} material={r.material} frustumCulled={false}>
      <planeGeometry args={[80, 80]} />
    </mesh>
  );
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
