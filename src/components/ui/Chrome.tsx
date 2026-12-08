"use client";

import { useCar } from "@/cars/context";
import { useGarage } from "@/state/store";
import { Controls } from "./Controls";
import { CornerLabel } from "./CornerLabel";
import { DebugHud } from "./DebugHud";
import { HeroOverlay } from "./HeroOverlay";
import { InspectPanel } from "./InspectPanel";
import { Loader } from "./Loader";
import { Wordmark } from "./Wordmark";

/** All DOM UI. Sits above the canvas; only the actual controls take pointer events. */
export function Chrome() {
  const car = useCar();
  const mode = useGarage((s) => s.mode);
  const specs = useGarage((s) => s.specs);
  const back = useGarage((s) => s.back);
  const panelOpen = mode === "inspect" || (mode === "explore" && specs);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* the wordmark stays put in every mode (it steps aside for the panel on small screens) */}
      <p
        className={`absolute top-5 left-1/2 -translate-x-1/2 text-ink transition-opacity duration-300 sm:top-6 ${panelOpen ? "max-lg:opacity-0" : ""}`}
      >
        {/* back to the lineup, at this car's row (a fresh page, like every car) */}
        <a href={`/#${car.slug}`} aria-label="Garage: all cars" className="pointer-events-auto block">
          <Wordmark />
        </a>
      </p>

      <HeroOverlay />
      <CornerLabel />
      <Controls />
      <InspectPanel />

      <button
        type="button"
        onClick={back}
        aria-label={panelOpen ? "Close the panel" : "Back to the start"}
        tabIndex={mode === "hero" ? -1 : 0}
        className={`label pointer-events-auto absolute top-5 right-6 flex h-9 cursor-pointer items-center gap-3 rounded-full bg-ink pr-2.5 pl-4 text-paper-hi transition-[opacity,translate,background-color] duration-300 ease-snap hover:bg-ink/80 sm:top-6 sm:right-7 ${
          mode === "hero" ? "pointer-events-none translate-x-3 opacity-0" : "opacity-100 delay-500"
        }`}
      >
        <span>{panelOpen ? "Close" : "Back"}</span>
        <kbd className="rounded-full border border-paper-hi/30 px-2 py-1 font-display text-[0.625rem] leading-none tracking-wider max-sm:hidden">
          Esc
        </kbd>
      </button>

      <Loader />
      <DebugHud />
    </div>
  );
}
