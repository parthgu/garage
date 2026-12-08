"use client";

import { useProgress } from "@react-three/drei";
import { useGarage } from "@/state/store";

/** Loading state: the stage (stripes + type) is already up; this just says the car is on its way. */
export function Loader() {
  const ready = useGarage((s) => s.ready);
  const { progress } = useProgress();
  const pct = ready ? 100 : Math.min(99, Math.round(progress));

  return (
    <div
      role="status"
      aria-live="polite"
      className={`absolute bottom-[22%] left-1/2 w-44 -translate-x-1/2 transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
    >
      <div className="label flex justify-between text-ink">
        <span>{ready ? "Ready" : "Loading model"}</span>
        <span className="tabular-nums">{String(pct).padStart(3, "0")}</span>
      </div>
      <div className="mt-2.5 h-0.5 bg-ink/15">
        <div
          className="h-full origin-left bg-ink transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  );
}
