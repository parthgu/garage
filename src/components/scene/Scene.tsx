"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { Airflow } from "./Airflow";
import { Car } from "./Car";
import { DebugBridge } from "./DebugBridge";
import { ModelBoundary } from "./ModelBoundary";
import { Outline } from "./Outline";
import { Render } from "./Render";
import { Rig } from "./Rig";
import { StudioLights } from "./StudioLights";

const DEBUG =
  process.env.NODE_ENV !== "production" || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));

/**
 * The single WebGL canvas, for the lineup and the viewer alike: the car you pick
 * from the lineup is the car you then orbit, so getting from one to the other is a
 * camera move. It is transparent: the paper and the big type are DOM layers behind
 * it, the UI is DOM in front of it. Renders on demand - nothing is drawn while
 * nothing moves.
 */
export default function Scene() {
  const status = useGarage((s) => s.status);
  const reach = useGarage((s) => s.reach);
  const active = useGarage((s) => s.active);
  const pending = useGarage((s) => s.pending);
  const inViewer = useGarage((s) => s.mode !== "lineup");
  // Models load one at a time, so the one on screen gets the whole connection instead of
  // sharing it with the rows below (a tall phone screen already reaches the next row): the
  // car waiting to open first, then the rows in order, staying a row ahead of what has been
  // on screen. A car, once started, stays mounted.
  const [started, setStarted] = useState<number[]>([]);
  const settled = (i: number) => status[cars[i].slug] === "ready" || status[cars[i].slug] === "missing";
  if (started.every(settled)) {
    const next = [pending, ...cars.keys()].find((i) => i !== null && i <= reach + 1 && !started.includes(i));
    if (next != null) setStarted([...started, next]);
  }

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
          started.includes(i) && (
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
