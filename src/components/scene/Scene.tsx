"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { useGarage } from "@/state/store";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { Airflow } from "./Airflow";
import { Car } from "./Car";
import { DebugBridge } from "./DebugBridge";
import { Floor } from "./Floor";
import { ModelBoundary } from "./ModelBoundary";
import { Outline } from "./Outline";
import { Rig } from "./Rig";
import { StudioLights } from "./StudioLights";

const DEBUG =
  process.env.NODE_ENV !== "production" || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));

/**
 * The single WebGL canvas. It is transparent: the paper and the big type are
 * DOM layers behind it, the UI is DOM in front of it. Renders on demand -
 * nothing is drawn while nothing moves.
 */
export default function Scene() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 20, near: 0.1, far: 300, position: [0, 1.4, 14] }}
      style={{ touchAction: "none" }}
      onPointerMissed={() => {
        const s = useGarage.getState();
        if (s.mode === "inspect") s.back();
      }}
    >
      <Rig />
      <AdaptiveResolution />
      <StudioLights />
      <Floor />
      <ModelBoundary>
        <Suspense fallback={null}>
          <Car />
        </Suspense>
      </ModelBoundary>
      <Airflow />
      <Outline />
      {DEBUG && <DebugBridge />}
    </Canvas>
  );
}
