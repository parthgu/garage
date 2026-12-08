"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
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
  const inViewer = useGarage((s) => s.mode !== "lineup");
  // Models load one at a time, in order, staying a row ahead of what has been on screen.
  const firstPending = cars.findIndex((car) => !status[car.slug] || status[car.slug] === "idle");
  const limit = Math.max(reach + 1, firstPending < 0 ? cars.length : firstPending);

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
          i <= limit && (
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
