"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useGarage } from "@/state/store";
import { runtime } from "./runtime";
import { stage } from "./stage";

declare global {
  interface Window {
    __garage?: {
      store: typeof useGarage;
      stage: typeof stage;
      runtime: typeof runtime;
      /** the R3F root state getter (scene, camera, ...) */
      three: () => unknown;
      /** frames rendered since load - should stand still while nothing moves */
      frames: number;
      /** timestamps (ms) of the most recent frames, newest last */
      times: number[];
      /** main-thread time spent producing the last frame (ms), smoothed; excludes GPU execution */
      cpu: number;
      /** per-frame main-thread times (ms), newest last */
      cpus: number[];
      /** three.js renderer counters for the last frame */
      info: () => { calls: number; triangles: number; dpr: number; programs: number; geometries: number; textures: number };
      /** project a car-space point to CSS pixels (for automated tests) */
      project: (x: number, y: number, z: number) => [number, number];
    };
  }
}

/**
 * Tiny window hook used by the perf HUD (`?debug`) and by automated checks.
 * Mounted in development and when the URL has `?debug`.
 */
export function DebugBridge() {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);

  useEffect(() => {
    // read counters across all render calls of a frame (main + mask + overlay), reset manually
    gl.info.autoReset = false;
    window.__garage = {
      store: useGarage,
      stage,
      runtime,
      three: get,
      frames: 0,
      times: [],
      cpu: 0,
      cpus: [],
      info: () => ({
        calls: last.calls,
        triangles: last.triangles,
        dpr: get().viewport.dpr,
        programs: gl.info.programs?.length ?? 0,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      }),
      project: (x, y, z) => {
        const { camera, size } = get();
        const v = camera.position.clone().set(x, y, z).project(camera);
        return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
      },
    };
    return () => {
      gl.info.autoReset = true;
      delete window.__garage;
    };
  }, [gl, get]);

  // first thing in the frame (before the rig at -1)...
  useFrame(() => {
    frameStart = performance.now();
  }, -2);

  // ...and after the render (priority 2 > the outline's 1)
  useFrame(() => {
    const g = window.__garage;
    if (!g) return;
    last.calls = gl.info.render.calls;
    last.triangles = gl.info.render.triangles;
    gl.info.reset();
    const now = performance.now();
    const cost = now - frameStart;
    g.cpu = g.cpu ? g.cpu * 0.9 + cost * 0.1 : cost;
    g.cpus.push(cost);
    g.frames++;
    g.times.push(now);
    if (g.times.length > 600) g.times.splice(0, g.times.length - 600);
    if (g.cpus.length > 600) g.cpus.splice(0, g.cpus.length - 600);
  }, 2);

  return null;
}

const last = { calls: 0, triangles: 0 };
let frameStart = 0;
