"use client";

import { useProgress } from "@react-three/drei";
import { useCar } from "@/cars/context";
import { useGarage } from "@/state/store";
import { heroLayout } from "../heroLayout";
import { useViewport } from "./useViewport";

/** Loading state: the stage (paper, type, UI) is already up; this sits where the car will be. */
export function Loader() {
  const car = useCar();
  const ready = useGarage((s) => s.ready);
  const modelError = useGarage((s) => s.modelError);
  const { progress } = useProgress();
  const { w, h } = useViewport();
  const pct = ready ? 100 : Math.min(99, Math.round(progress));

  return (
    <div
      role="status"
      aria-live="polite"
      className={`absolute left-1/2 w-44 -translate-x-1/2 transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
      style={{ top: heroLayout(car, w, h).groundY - (modelError ? 96 : 6) }}
    >
      <div className="h-px bg-ink/15">
        <div
          className="h-full origin-left bg-ink transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      <div className="label mt-3 flex justify-between text-ink-soft">
        <span>{modelError ? "Model unavailable" : ready ? "Ready" : "Loading model"}</span>
        {!modelError && <span className="tabular-nums">{String(pct).padStart(3, "0")}</span>}
      </div>
      {modelError && (
        <p className="mt-2 text-[0.6875rem] leading-snug text-ink-soft">
          This car&apos;s 3D model is not in this build. See docs/MODEL.md for how to add it.
        </p>
      )}
    </div>
  );
}
