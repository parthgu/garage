"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { Airflow } from "./Airflow";
import { Car } from "./Car";
import { DebugBridge } from "./DebugBridge";
import { releaseModel } from "./loadModel";
import { ModelBoundary } from "./ModelBoundary";
import { Outline } from "./Outline";
import { Render } from "./Render";
import { Rig } from "./Rig";
import { StudioLights } from "./StudioLights";

const DEBUG =
  process.env.NODE_ENV !== "production" || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));

/** how many rows beyond the screen a model is loaded ahead of time: it is usually there before its row scrolls in */
const LOAD_AHEAD = 1;
/**
 * How many rows beyond the screen a loaded car is kept. Further away, it is unloaded and its
 * memory freed (a long lineup would otherwise hold every car scrolled past). More than
 * LOAD_AHEAD, so a row at the edge of that range doesn't load and unload over and over.
 */
const KEEP = 2;

/**
 * The single WebGL canvas, for the lineup and the viewer alike: the car you pick
 * from the lineup is the car you then orbit, so getting from one to the other is a
 * camera move. It is transparent: the paper and the big type are DOM layers behind
 * it, the UI is DOM in front of it. Renders on demand - nothing is drawn while
 * nothing moves.
 */
export default function Scene() {
  const status = useGarage((s) => s.status);
  const rows = useGarage((s) => s.rows);
  const active = useGarage((s) => s.active);
  const pending = useGarage((s) => s.pending);
  const swooping = useGarage((s) => s.swooping);
  const inViewer = useGarage((s) => s.mode !== "lineup");

  // Only the cars near the rows on screen are in the scene. Models load one at a time, so the
  // one on screen gets the whole connection instead of sharing it with the rows around it: the
  // car waiting to open first, then the car in the viewer, then the rows nearest the screen.
  // A car that ends up more than KEEP rows away is unloaded - not while a car is on its way in
  // or out (the rows are moving then), not the car in the viewer, and not a model still
  // loading (it is let go once it has arrived). A car whose model is missing stays: it costs
  // nothing, and trying again would only fail again.
  const [mounted, setMounted] = useState<number[]>([]);
  const distance = (i: number) => (i < rows.first ? rows.first - i : i > rows.last ? i - rows.last : 0);
  const state = (i: number) => status[cars[i].slug] ?? "idle";
  const opened = (i: number) => i === pending || (i === active && (inViewer || swooping));
  const kept = swooping ? mounted : mounted.filter((i) => state(i) !== "ready" || opened(i) || distance(i) <= KEEP);
  let next = kept;
  if (kept.every((i) => state(i) !== "idle")) {
    const wanted = [...cars.keys()].filter((i) => distance(i) <= LOAD_AHEAD).sort((a, b) => distance(a) - distance(b) || a - b);
    const first = [pending, inViewer ? active : null, ...wanted].find((i) => i !== null && !kept.includes(i));
    if (first != null) next = [...kept, first];
  }
  if (next.length !== mounted.length || next.some((i, k) => i !== mounted[k])) setMounted(next);

  // free the models of the cars that have just left the scene (their <Car> has unmounted by now)
  const previous = useRef<number[]>([]);
  useEffect(() => {
    for (const i of previous.current) if (!mounted.includes(i)) releaseModel(cars[i].slug);
    previous.current = mounted;
  }, [mounted]);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 20, near: 0.1, far: 300, position: [0, 1.4, 16] }}
      // in the lineup the rows (DOM, in front) take the pointer and the page scrolls; in the viewer the canvas has both
      style={{ touchAction: inViewer ? "none" : "auto" }}
      onPointerMissed={() => {
        const s = useGarage.getState();
        if (s.mode === "inspect") s.back();
      }}
    >
      <Rig />
      <AdaptiveResolution />
      <StudioLights />
      {cars.map(
        (car, i) =>
          mounted.includes(i) && (
            <ModelBoundary key={car.slug} slug={car.slug}>
              <Suspense fallback={null}>
                <Car car={car} index={i} />
              </Suspense>
            </ModelBoundary>
          ),
      )}
      {/* per car: the streamlines are built around the shape of the car in the viewer */}
      <Airflow key={cars[active].slug} />
      <Render />
      <Outline />
      {DEBUG && <DebugBridge />}
    </Canvas>
  );
}
