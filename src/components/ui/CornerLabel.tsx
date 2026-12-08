"use client";

import { useCar } from "@/cars/context";
import { useGarage } from "@/state/store";
import { CORNER_WORD_ID, WORD_STYLE } from "./Backdrop";

/**
 * The collapsed type. The giant word (ui/Backdrop, behind the canvas) shrinks
 * onto exactly this element during the swoop; this copy sits above the canvas
 * and takes over when it arrives.
 */
export function CornerLabel() {
  const car = useCar();
  const mode = useGarage((s) => s.mode);
  const standIn = useGarage((s) => s.standIn);
  const shown = mode !== "hero";

  return (
    <div aria-hidden={!shown} className="absolute top-6 left-6 sm:top-7 sm:left-7">
      <p
        id={CORNER_WORD_ID}
        className={`font-display leading-none text-ink ${shown ? "opacity-100 transition-opacity delay-[940ms] duration-0" : "opacity-0"}`}
        style={{ ...WORD_STYLE, fontSize: 34 }}
      >
        {car.title}
      </p>
      <div
        className={`mt-1.5 space-y-1.5 transition-[opacity,translate] duration-500 ease-snap ${shown ? "delay-[1000ms]" : "-translate-y-1 opacity-0"}`}
      >
        <p className="label text-ink">{car.subtitle}</p>
        <p className="label text-ink-soft">
          {car.modelYear} · {car.chassis}
        </p>
        {standIn && (
          <p
            className="label mt-3 inline-block rounded-sm bg-ink px-1.5 py-1 text-[0.625rem] text-paper-hi"
            title="The 3D model is a temporary stand-in, not an M4. See docs/MODEL.md."
          >
            Stand-in model
          </p>
        )}
      </div>
    </div>
  );
}
