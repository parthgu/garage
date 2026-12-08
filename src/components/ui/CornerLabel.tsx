"use client";

import { car } from "@/cars";
import { useGarage } from "@/state/store";

/**
 * The collapsed type. The 3D word flies to exactly this spot during the swoop
 * (see LABEL in scene/HeroType.tsx - same left/top/cap-height), then this DOM
 * copy takes over so the label is crisp, selectable and readable by assistive tech.
 */
export function CornerLabel() {
  const mode = useGarage((s) => s.mode);
  const standIn = useGarage((s) => s.standIn);
  const shown = mode !== "hero";

  return (
    <div
      aria-hidden={!shown}
      className={`absolute top-7 left-7 transition-opacity ${shown ? "opacity-100 delay-[900ms] duration-150" : "opacity-0 duration-0"}`}
    >
      <p
        className="origin-bottom-left -skew-x-[11.31deg] font-display leading-none tracking-[-0.045em] text-ink [text-box:trim-both_cap_alphabetic]"
        style={{ fontSize: "calc(22px / 0.7)" }}
      >
        {car.title}
      </p>
      <div
        className={`mt-3 space-y-1.5 transition-[opacity,translate] duration-500 ease-snap ${shown ? "delay-[1000ms]" : "-translate-y-1 opacity-0"}`}
      >
        <p className="label text-ink">{car.subtitle}</p>
        <p className="label text-ink-soft">
          {car.chassis} · {car.modelYear}
        </p>
        {standIn && (
          <p
            className="label mt-3 inline-block bg-ink px-1.5 py-1 text-[0.5625rem] text-paper-hi"
            title="The 3D model is a temporary stand-in, not an M4. See docs/MODEL.md."
          >
            Stand-in model
          </p>
        )}
      </div>
    </div>
  );
}
