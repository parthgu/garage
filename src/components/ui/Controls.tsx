"use client";

import { useState } from "react";
import { car } from "@/cars";
import { useGarage } from "@/state/store";

/** One representative part per inspectable group, for the keyboard / touch-friendly parts list. */
const PART_INDEX = Object.values(car.info).map((info) => ({
  info,
  partId: car.parts.find((p) => p.info === info.id)!.id,
}));

/** Explore-mode controls: exploded-view slider, airflow toggle, parts list. */
export function Controls() {
  const mode = useGarage((s) => s.mode);
  const explode = useGarage((s) => s.explode);
  const airflow = useGarage((s) => s.airflow);
  const setExplode = useGarage((s) => s.setExplode);
  const toggleAirflow = useGarage((s) => s.toggleAirflow);
  const inspect = useGarage((s) => s.inspect);
  const [partsOpen, setPartsOpen] = useState(false);

  const shown = mode === "explore";
  const pct = Math.round(explode * 100);

  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className={`absolute bottom-6 left-1/2 w-[min(40rem,calc(100%-3rem))] -translate-x-1/2 transition-[opacity,translate] duration-500 ease-snap sm:bottom-7 ${
        shown ? "opacity-100 delay-500" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      {partsOpen && shown && (
        <ul className="pointer-events-auto mb-2 grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 sm:grid-cols-3">
          {PART_INDEX.map(({ info, partId }) => (
            <li key={info.id}>
              <button
                type="button"
                onClick={() => {
                  setPartsOpen(false);
                  inspect(partId);
                }}
                className="label w-full cursor-pointer bg-paper-hi/95 px-3 py-3 text-left leading-snug text-ink transition-colors hover:bg-ink hover:text-paper-hi"
              >
                {info.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="pointer-events-auto flex items-stretch border border-ink/10 bg-paper-hi/90 backdrop-blur-md">
        <label className="flex min-w-0 flex-1 items-center gap-4 py-2 pr-4 pl-4">
          <span className="label shrink-0 text-ink">Explode</span>
          <input
            type="range"
            className="slider"
            min={0}
            max={1}
            step={0.001}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            aria-valuetext={`${pct}% exploded`}
            style={{ "--fill": `${pct}%` } as React.CSSProperties}
          />
          <span className="label w-8 shrink-0 text-right text-ink-soft tabular-nums">{String(pct).padStart(3, "0")}</span>
        </label>

        <button
          type="button"
          role="switch"
          aria-checked={airflow}
          onClick={toggleAirflow}
          className={`label flex shrink-0 cursor-pointer items-center gap-2.5 border-l border-ink/10 px-4 transition-colors ${
            airflow ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/5"
          }`}
        >
          <span className={`block size-2 -skew-x-12 transition-colors ${airflow ? "bg-accent" : "bg-ink/25"}`} />
          Airflow
        </button>

        <button
          type="button"
          aria-expanded={partsOpen}
          onClick={() => setPartsOpen((v) => !v)}
          className={`label shrink-0 cursor-pointer border-l border-ink/10 px-4 transition-colors ${partsOpen ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/5"}`}
        >
          Parts
        </button>
      </div>

      <p className="mt-2 text-center max-sm:hidden">
        <span className="label inline-block bg-paper-hi/80 px-2 py-1.5 text-ink/70">
          Drag to orbit · Scroll to zoom · Click a highlighted part
        </span>
      </p>
    </div>
  );
}
