"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useGarage } from "@/state/store";
import { Backdrop } from "./ui/Backdrop";
import { Chrome } from "./ui/Chrome";

// three.js needs a browser: the canvas is client-only and code-split from the shell
const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

/**
 * Three stacked layers, back to front:
 *   1. Backdrop - paper, faded edge text, the giant model word (DOM)
 *   2. Scene    - the transparent WebGL canvas: car, ground ring, shadow, reflection
 *   3. Chrome   - the UI (DOM)
 */
export function Experience() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") useGarage.getState().back();
    };
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => useGarage.getState().setReducedMotion(mq.matches);
    onMotion();
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMotion);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <main className="paper fixed inset-0 overflow-hidden select-none">
      <Backdrop />
      <div className="absolute inset-0 z-10">
        <Scene />
      </div>
      <Chrome />
    </main>
  );
}
