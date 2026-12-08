"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { useGarage } from "@/state/store";
import { Airflow } from "./Airflow";
import { Car } from "./Car";
import { Cyclorama } from "./Cyclorama";
import { DebugBridge } from "./DebugBridge";
import { HeroType } from "./HeroType";
import { Outline } from "./Outline";
import { Rig } from "./Rig";
import { COLORS } from "./stage";
import { StudioLights } from "./StudioLights";

const DEBUG =
  process.env.NODE_ENV !== "production" || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));

/** The single WebGL canvas. Renders on demand: nothing is drawn while nothing moves. */
export default function Scene() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 20, near: 0.1, far: 300, position: [0, 1.4, 14] }}
      style={{ touchAction: "none" }}
      onPointerMissed={() => {
        const s = useGarage.getState();
        if (s.mode === "inspect") s.back();
      }}
    >
      <color attach="background" args={[COLORS.paper]} />
      <Rig />
      <StudioLights />
      <Cyclorama />
      <HeroType />
      <Suspense fallback={null}>
        <Car />
      </Suspense>
      <Airflow />
      <Outline />
      {DEBUG && <DebugBridge />}
    </Canvas>
  );
}
