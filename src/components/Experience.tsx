"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useGarage } from "@/state/store";
import { Chrome } from "./ui/Chrome";

// three.js needs a browser: the canvas is client-only and code-split from the shell
const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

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
    <main className="fixed inset-0 overflow-hidden bg-paper select-none">
      <div className="absolute inset-0">
        <Scene />
      </div>
      <Chrome />
    </main>
  );
}
