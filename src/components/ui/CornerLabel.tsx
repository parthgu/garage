"use client";

import { useCar } from "@/cars/context";
import { useActiveMeta, useGarage } from "@/state/store";
import { WORD_STYLE } from "./displayMetrics";

/** Which car is in the viewer: the model word again, small, with the rest of its name. */
export function CornerLabel() {
  const car = useCar();
  const shown = useGarage((s) => s.mode !== "lineup");
  const standIn = useActiveMeta()?.standIn;

  return (
    <div
      aria-hidden={!shown}
      className={`absolute top-6 left-6 transition-[opacity,translate] duration-500 ease-snap sm:top-7 sm:left-7 ${
        shown ? "delay-500" : "-translate-y-1 opacity-0"
      }`}
    >
      <p className="font-display leading-none text-ink" style={{ ...WORD_STYLE, fontSize: 34 }}>
        {car.title}
      </p>
      <div className="mt-1.5 space-y-1.5">
        <p className="label text-ink">
          <span className="text-ink-soft">{car.make}</span> {car.subtitle}
        </p>
        <p className="label text-ink-soft">
          {car.modelYear} · {car.chassis}
        </p>
        {standIn && (
          <p
            className="label mt-3 inline-block rounded-sm bg-ink px-1.5 py-1 text-[0.625rem] text-paper-hi"
            title="The 3D model is a temporary stand-in, not this car. See docs/MODEL.md."
          >
            Stand-in model
          </p>
        )}
      </div>
    </div>
  );
}
