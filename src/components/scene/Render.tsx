"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, MathUtils, type Mesh, type PerspectiveCamera, ShaderMaterial } from "three";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";
import { facing, lineupLayout, rowTop } from "../lineup/layout";
import { applyPose, rowPose } from "./poses";
import { FloorReflection } from "./reflection";
import { rig } from "./Rig";
import { runtime } from "./runtime";
import { COLORS, frameListeners, stage } from "./stage";
import { MAX_RING, stagingFor } from "./staging";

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
 *  - a soft reflection (see ./reflection), laid over the screen under the cars;
 *    skipped when the camera looks down (it would be hidden under the car);
 *  - in the viewer, the ground ring with tick marks that the car is orbited on.
 *    It grows with the exploded view.
 *
 * A frame is drawn in two runs: first every car's reflection into one mask, then
 * the screen, start to finish. (Switching back and forth between the two for every
 * car is what a phone's GPU is slowest at: each time, it has to put the whole
 * screen aside and fetch it back.)
 */

/** the floor is only as big as the largest ring can get, with its ticks (the ring's size is the vehicle's: see ./staging) */
const FLOOR_SIZE = 2 * (MAX_RING + 0.5);
/** the ring a car stands on: its tick marks are drawn in proportion to the ring they are on */
const CAR_RING = 2.95;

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
  uniform float uRing;
  uniform float uTickScale;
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
    float inner = uRing + 0.07 * uTickScale;
    float outer = inner + mix(0.07, 0.2, major) * uTickScale;
    float band = smoothstep(inner - px, inner + px, d) * (1.0 - smoothstep(outer - px, outer + px, d));
    float ticks = line * band * uTicks * mix(0.55, 1.0, major);

    float mark = max(ring * 0.5, ticks * 0.42) * uOpacity;
    gl_FragColor = vec4(uInk, mark);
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
  const floor = useRef<Mesh>(null);

  const r = useMemo(() => {
    const reflection = new FloorReflection();
    const material = new ShaderMaterial({
      vertexShader: floorVertex,
      fragmentShader: floorFragment,
      uniforms: {
        uRing: { value: CAR_RING },
        uTickScale: { value: 1 },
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

    /** what one car on screen needs: its index, how much ring it stands on, and its camera */
    const passes: { index: number; ring: number; aim: () => void }[] = [];
    const show = (index: number) => {
      const slot = runtime.cars[index]!;
      for (const other of runtime.cars) if (other) other.group.visible = other === slot;
      return slot;
    };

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
        passes.push({ index: i, ring: 0, aim: () => applyPose(camera, pose, w, h) });
      }
    }

    // ---- the car in the viewer, last: its camera is the one the pointer is read against ----
    if (viewer && runtime.cars[state.active]) passes.push({ index: state.active, ring: smoothstep(0.35, 1, swoop), aim: rig.apply! });

    // ---- 1. the reflections, all into one mask ----
    r.reflection.begin();
    for (const p of passes) {
      const slot = show(p.index);
      p.aim();
      // how much of the reflection can be seen: all of it from the side, none from above
      const up = camera.position.y / Math.max(camera.position.length(), 1e-3);
      const visible = (1 - smoothstep(0.42, 0.86, up)) * (1 - slot.bound.staticPart.ghost);
      const exploded = viewer && p.index === state.active && stage.explode > 0.001;
      if (visible >= 0.01) r.reflection.add(gl, scene, camera, slot.group, visible, exploded);
    }
    const reflection = r.reflection.finish(gl);

    // ---- 2. the screen ----
    // The canvas is transparent. Say so on every frame: the studio's environment render
    // leaves its own (opaque) clear colour behind, and nothing else resets it.
    gl.setRenderTarget(null);
    gl.setClearColor(0x000000, 0);
    gl.autoClear = false;
    gl.clear();
    if (reflection) r.reflection.draw(gl);
    for (const p of passes) {
      const slot = show(p.index);
      // a car that stood on the right of the lineup has the studio turned round with its camera
      scene.environmentRotation.y = facing(p.index) > 0 ? 0 : Math.PI;
      p.aim();
      const { ring, ringGrowth } = stagingFor(cars[p.index]);
      u.uRing.value = ring + stage.explode * ringGrowth;
      u.uTickScale.value = ring / CAR_RING;
      u.uOpacity.value = p.ring * (1 - 0.6 * slot.bound.staticPart.ghost);
      floor.current!.visible = u.uOpacity.value > 0.002;
      gl.clearDepth();
      gl.render(scene, camera);
    }
    gl.autoClear = true;

    if (moving) invalidate();
    for (const listener of frameListeners) listener();
  }, 1);

  return (
    <mesh ref={floor} rotation-x={-Math.PI / 2} renderOrder={-10} material={r.material} frustumCulled={false}>
      <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
    </mesh>
  );
}
