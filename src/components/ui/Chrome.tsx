"use client";

import { useGarage } from "@/state/store";
import { CarMenu } from "./CarMenu";
import { Controls } from "./Controls";
import { CornerLabel } from "./CornerLabel";
import { DebugHud } from "./DebugHud";
import { InspectPanel } from "./InspectPanel";

/** The viewer's DOM UI. Sits above the canvas; only the actual controls take pointer events. */
export function Chrome() {
  const mode = useGarage((s) => s.mode);
  const specs = useGarage((s) => s.specs);
  const back = useGarage((s) => s.back);
  const inLineup = mode === "lineup";
  const panelOpen = mode === "inspect" || (mode === "explore" && specs);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <CornerLabel />
      <Controls />
      <InspectPanel />

      {/* top right: another car, or back */}
      <div
        inert={inLineup}
        className={`absolute top-5 right-6 flex items-center gap-2 transition-[opacity,translate] duration-300 ease-snap sm:top-6 sm:right-7 ${
          inLineup ? "translate-x-3 opacity-0" : "opacity-100 delay-500"
        }`}
      >
        {/* (not over an open panel: that corner is the panel's own) */}
        {!panelOpen && <CarMenu variant="pill" />}
        <button
          type="button"
          onClick={back}
          aria-label={panelOpen ? "Close the panel" : "Back to all cars"}
          className="label pointer-events-auto flex h-9 cursor-pointer items-center gap-3 rounded-full bg-ink pr-2.5 pl-4 text-paper-hi transition-colors duration-300 hover:bg-ink/80"
        >
          <span>{panelOpen ? "Close" : "Back"}</span>
          <kbd className="rounded-full border border-paper-hi/30 px-2 py-1 font-display text-[0.625rem] leading-none tracking-wider max-sm:hidden">
            Esc
          </kbd>
        </button>
      </div>

      <DebugHud />
    </div>
  );
}
