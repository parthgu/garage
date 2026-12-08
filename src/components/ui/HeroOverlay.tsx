"use client";

import { car } from "@/cars";
import { useGarage } from "@/state/store";

/** The little there is of UI in the hero: wordmark, small print, headline numbers, and the way in. */
export function HeroOverlay() {
  const mode = useGarage((s) => s.mode);
  const ready = useGarage((s) => s.ready);
  const standIn = useGarage((s) => s.standIn);
  const enterExplore = useGarage((s) => s.enterExplore);
  const shown = mode === "hero";

  return (
    <div
      aria-hidden={!shown}
      className={`absolute inset-0 transition-opacity duration-300 ${shown ? "opacity-100 delay-500" : "opacity-0"}`}
    >
      <header className="absolute top-6 left-6 flex items-baseline gap-3 sm:top-7 sm:left-7">
        <p className="font-display text-[0.9375rem] leading-none tracking-[-0.02em] text-ink">
          GARAGE<span className="text-accent">/</span>
        </p>
        <p className="label text-ink-soft">No. 01</p>
      </header>

      <footer className="absolute right-6 bottom-6 left-6 grid grid-cols-2 items-end gap-x-6 gap-y-5 sm:right-7 sm:bottom-7 sm:left-7 md:grid-cols-[1fr_auto_1fr]">
        <div className="max-md:order-2">
          <p className="label text-ink">{car.fullName}</p>
          <p className="label mt-1.5 text-ink/70">Satin black · Exterior study{standIn && ready ? " · Stand-in model" : ""}</p>
        </div>

        <button
          type="button"
          onClick={enterExplore}
          disabled={!ready || !shown}
          tabIndex={shown ? 0 : -1}
          className={`label group pointer-events-auto flex cursor-pointer items-center gap-3 justify-self-center text-ink transition-opacity duration-500 max-md:order-1 max-md:col-span-2 ${
            ready && shown ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <span className="h-px w-7 bg-ink transition-[width,background-color] duration-300 ease-snap group-hover:w-11 group-hover:bg-accent" />
          Click the car
          <span className="h-px w-7 bg-ink transition-[width,background-color] duration-300 ease-snap group-hover:w-11 group-hover:bg-accent" />
        </button>

        <dl className="flex justify-end gap-6 max-md:order-3 sm:gap-8">
          {car.headline.map((s) => (
            <div key={s.label} className="text-right">
              <dd className="font-display text-[1.375rem] leading-none tracking-[-0.03em] text-ink sm:text-[1.625rem]">
                {s.value}
                {s.unit && (
                  <span className="ml-1 font-mono text-[0.625rem] font-medium tracking-wider text-ink-soft uppercase">{s.unit}</span>
                )}
              </dd>
              <dt className="label mt-2 text-ink-soft">{s.label}</dt>
            </div>
          ))}
        </dl>
      </footer>
    </div>
  );
}
