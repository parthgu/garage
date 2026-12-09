"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, MathUtils, type PerspectiveCamera, ShaderMaterial, Vector2 } from "three";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";
import { facing, lineupLayout, rowTop } from "../lineup/layout";
import { applyPose, RING_RADIUS, rowPose } from "./poses";
import { FloorReflection, REFLECTION_STRENGTH } from "./reflection";
import { rig } from "./Rig";
import { runtime } from "./runtime";
import { COLORS, frameListeners, stage } from "./stage";

/**
 * The one place that draws. The canvas is transparent (the paper and the big
 * type are DOM, behind it) and pinned to the viewport; nothing in it scrolls.
 *
 * Every car stands at the origin, so a frame is a series of passes, each
 * showing one car through one camera:
 *
 *  - lineup: one pass per row on screen, with that row's camera (see `rowPose`:
 *    the picture is shifted to where the row currently is). A car on the right
 *    is seen from its other side, and the studio is turned round with the
 *    camera so that it is lit the same.
 *  - viewer: one pass, the rig's camera. While a car is on its way in or out,
 *    the other rows are still drawn, sliding off the top and bottom.
 *
 * The floor only draws what a car adds to it:
 *  - a soft reflection (see ./reflection), laid on the floor in screen space;
 *    skipped when the camera looks down (it would be hidden under the car);
 *  - in the viewer, the ground ring with tick marks that the car is orbited on.
 *    It grows with the exploded view.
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

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Render() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);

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
        uTicks: { value: 1 },
        uOpacity: { value: 0 },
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

  // Priority 1: this takes over rendering. The rig (-1) and the cars (0: explode, ghosting,
  // shadow bakes) have run by now; the hover outline (1.5) draws over the result.
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const { width: w, height: h } = size;
    const state = useGarage.getState();
    const u = r.material.uniforms;
    const viewer = rig.apply !== null;
    const swoop = stage.swoop;
    let moving = false;

    /** one car, through the camera as it stands */
    const pass = (index: number, ring: number) => {
      const slot = runtime.cars[index]!;
      for (const other of runtime.cars) if (other) other.group.visible = other === slot;
      // a car that stood on the right of the lineup has the studio turned round with its camera
      scene.environmentRotation.y = facing(index) > 0 ? 0 : Math.PI;

      const ghost = slot.bound.staticPart.ghost;
      u.uRing.value = RING_RADIUS + stage.explode * 1.55;
      u.uOpacity.value = ring * (1 - 0.6 * ghost);
      // how much of the reflection can be seen: all of it from the side, none from above
      const up = camera.position.y / Math.max(camera.position.length(), 1e-3);
      const visible = (1 - smoothstep(0.42, 0.86, up)) * (1 - ghost);
      u.uReflection.value = visible * REFLECTION_STRENGTH;
      if (visible >= 0.01) r.reflection.render(gl, scene, camera, slot.group);

      gl.clearDepth();
      gl.render(scene, camera);
    };

    // The canvas is transparent. Say so on every frame: the studio's environment render
    // leaves its own (opaque) clear colour behind, and nothing else resets it.
    gl.setRenderTarget(null);
    gl.setClearColor(0x000000, 0);
    gl.autoClear = false;
    gl.clear();

    // ---- the lineup's rows (all of them, or the ones making way for the car being opened) ----
    if (!viewer || swoop < 1) {
      const layout = lineupLayout(w, h);
      const scroll = stage.scroller?.scrollTop ?? 0;
      const still = state.reducedMotion;
      const away = smoothstep(0, 1, swoop);
      for (let i = 0; i < cars.length; i++) {
        const slot = runtime.cars[i];
        if (!slot || (viewer && i === state.active)) continue;

        const goal = state.mode === "lineup" && stage.row === i ? 1 : 0;
        if (slot.nudge !== goal) {
          const next = still ? goal : MathUtils.damp(slot.nudge, goal, 7, dt);
          slot.nudge = Math.abs(next - goal) < 0.003 ? goal : next;
          moving = true;
        }

        // how far the car reaches above its ground line (a tall wing) and below it (the shadow), px
        const { max, min } = slot.bound.bounds;
        const above = (max.y + 0.4) * layout.ppm;
        const below = (max.z - min.z) * 0.5 * layout.ppm;
        const offScreen = (y: number) => y - above > h || y + below < 0;
        const ground = rowTop(layout, i, scroll) + layout.groundY;

        // Rows above the car being opened leave upwards, rows below it downwards. Only the rows
        // whose car is on screen (not just its reflection): the car may be opened from far away
        // (the Cars menu), and the rows in between would be pushed into view, then stop there
        // until the viewer took over. Each goes far enough to clear the screen, whichever edge
        // it starts from.
        let shift = 0;
        if (viewer) {
          if (ground <= 0 || ground - above >= h) continue;
          const down = i > state.active;
          shift = (down ? 1 : -1) * away * Math.max(h * 1.15, down ? h - ground + above : ground + below);
        }
        const oy = ground + shift;
        // off screen: nothing to draw
        if (offScreen(oy)) continue;

        const pose = rowPose(i, layout, scroll, w, h, still);
        pose.sy -= shift / h;
        applyPose(camera, pose, w, h);
        pass(i, 0);
      }
    }

    // ---- the car in the viewer, last: its camera is the one the pointer is read against ----
    if (viewer && runtime.cars[state.active]) {
      rig.apply!();
      pass(state.active, smoothstep(0.35, 1, swoop));
    }
    gl.autoClear = true;

    if (moving) invalidate();
    for (const listener of frameListeners) listener();
  }, 1);

  return (
    <mesh rotation-x={-Math.PI / 2} renderOrder={-10} material={r.material} frustumCulled={false}>
      <planeGeometry args={[80, 80]} />
    </mesh>
  );
}
