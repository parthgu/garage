"use client";

import { useGarage } from "@/state/store";
import { Controls } from "./Controls";
import { CornerLabel } from "./CornerLabel";
import { HeroOverlay } from "./HeroOverlay";
import { InspectPanel } from "./InspectPanel";
import { Loader } from "./Loader";

/** All DOM UI. Sits above the canvas; only the actual controls take pointer events. */
export function Chrome() {
  const mode = useGarage((s) => s.mode);
  const back = useGarage((s) => s.back);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <HeroOverlay />
      <CornerLabel />

      <button
        type="button"
        onClick={back}
        aria-label={mode === "inspect" ? "Back to the whole car" : "Back to the start"}
        tabIndex={mode === "hero" ? -1 : 0}
        className={`label pointer-events-auto absolute top-6 right-6 flex h-9 cursor-pointer items-center gap-3 bg-ink pr-3 pl-3.5 text-paper-hi transition-[opacity,translate,background-color] duration-300 ease-snap hover:bg-accent sm:top-7 sm:right-7 ${
          mode === "hero" ? "pointer-events-none translate-x-3 opacity-0" : "opacity-100 delay-500"
        }`}
      >
        <span>{mode === "inspect" ? "Close" : "Back"}</span>
        <kbd className="border border-paper-hi/30 px-1.5 py-1 font-mono text-[0.5625rem] leading-none tracking-wider max-sm:hidden">
          Esc
        </kbd>
      </button>

      <Controls />
      <InspectPanel />
      <Loader />
    </div>
  );
}
