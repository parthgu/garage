"use client";

import { Canvas } from "@react-three/fiber";
import { use } from "react";
import { browser } from "react-dom";
import { cars } from "@/cars";
import type { ModelSources } from "@/cars/types";
import { useGarage } from "@/state/store";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { Airflow } from "./Airflow";
import { Cars } from "./Cars";
import { DebugBridge } from "./DebugBridge";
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
export function Scene({ models }: { models: ModelSources }) {
  // the page is prerendered without it: three.js needs a browser
  use(browser());
  const active = useGarage((s) => s.active);
  const inViewer = useGarage((s) => s.mode !== "lineup");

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
      <Cars models={models} />
      {/* per car: the streamlines are built around the shape of the car in the viewer */}
      <Airflow key={cars[active].slug} />
      <Render />
      <Outline />
      {DEBUG && <DebugBridge />}
    </Canvas>
  );
}
