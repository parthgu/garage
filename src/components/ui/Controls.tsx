"use client";

import { useMemo, useState } from "react";
import { useCar } from "@/cars/context";
import { useGarage } from "@/state/store";

const pill = "label shrink-0 cursor-pointer px-4 transition-colors";

/** Explore-mode controls: exploded-view slider, airflow toggle, parts list, spec sheet. */
export function Controls() {
  const mode = useGarage((s) => s.mode);
  const explode = useGarage((s) => s.explode);
  const airflow = useGarage((s) => s.airflow);
  const specs = useGarage((s) => s.specs);
  const setExplode = useGarage((s) => s.setExplode);
  const toggleAirflow = useGarage((s) => s.toggleAirflow);
  const setSpecs = useGarage((s) => s.setSpecs);
  const inspect = useGarage((s) => s.inspect);
  const [partsOpen, setPartsOpen] = useState(false);
  const car = useCar();
  // one representative part per inspectable group, for the keyboard / touch-friendly parts list
  const partIndex = useMemo(
    () =>
      Object.values(car.info).flatMap((info) => {
        const part = car.parts.find((p) => p.info === info.id);
        return part ? [{ info, partId: part.id }] : [];
      }),
    [car],
  );

  const shown = mode === "explore";
  const pct = Math.round(explode * 100);

  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className={`absolute bottom-6 left-1/2 w-[min(43rem,calc(100%-2rem))] -translate-x-1/2 transition-[opacity,translate] duration-500 ease-snap sm:bottom-7 ${
        shown ? "opacity-100 delay-500" : "pointer-events-none translate-y-3 opacity-0"
      } ${specs ? "min-[760px]:-translate-x-[calc(50%+200px)] min-[760px]:w-[min(43rem,calc(100%-432px))] max-[759px]:opacity-0" : ""}`}
    >
      {partsOpen && shown && (
        <ul className="pointer-events-auto mb-2 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink/10 bg-ink/10 sm:grid-cols-3">
          {partIndex.map(({ info, partId }) => (
            <li key={info.id}>
              <button
                type="button"
                onClick={() => {
                  setPartsOpen(false);
                  inspect(partId);
                }}
                className="label w-full cursor-pointer bg-paper-hi px-3.5 py-3.5 text-left leading-snug text-ink transition-colors hover:bg-ink hover:text-paper-hi"
              >
                {info.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="pointer-events-auto flex items-stretch overflow-hidden rounded-xl border border-ink/10 bg-paper-hi/95 max-sm:flex-wrap">
        <label className="flex min-w-0 flex-1 items-center gap-4 py-2 pr-4 pl-4 max-sm:basis-full max-sm:border-b max-sm:border-ink/10">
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
          className={`${pill} flex items-center gap-2.5 border-ink/10 max-sm:h-11 max-sm:flex-1 max-sm:justify-center sm:border-l ${
            airflow ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/5"
          }`}
        >
          <span className={`block size-1.5 rounded-full transition-colors ${airflow ? "bg-paper-hi" : "bg-ink/25"}`} />
          Airflow
        </button>
        <button
          type="button"
          aria-expanded={partsOpen}
          onClick={() => setPartsOpen((v) => !v)}
          className={`${pill} border-l border-ink/10 max-sm:h-11 max-sm:flex-1 ${partsOpen ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/5"}`}
        >
          Parts
        </button>
        <button
          type="button"
          aria-pressed={specs}
          onClick={() => {
            setPartsOpen(false);
            setSpecs(!specs);
          }}
          className={`${pill} border-l border-ink/10 max-sm:h-11 max-sm:flex-1 ${specs ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/5"}`}
        >
          Specs
        </button>
      </div>

      <p className="label mt-3 text-center text-[0.6875rem] text-ink-soft max-sm:hidden">
        Drag to orbit · Scroll to zoom · Click a highlighted part
      </p>
    </div>
  );
}
