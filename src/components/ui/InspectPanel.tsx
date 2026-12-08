"use client";

import { useState } from "react";
import { car, infoForPart } from "@/cars";
import type { PartInfo } from "@/cars/types";
import { useGarage } from "@/state/store";

const INFO_ORDER = Object.keys(car.info);

/** Next / previous inspectable group, staying on the same side of the car where there is one. */
function neighbour(partId: string, step: 1 | -1) {
  const current = infoForPart(partId)!;
  const next = INFO_ORDER[(INFO_ORDER.indexOf(current.id) + step + INFO_ORDER.length) % INFO_ORDER.length];
  // "fr" / "rl" / "r" ... -> which side of the car we are looking at
  const side = partId.match(/_(?:[fr]?)([lr])$/)?.[1];
  const candidates = car.parts.filter((p) => p.info === next);
  const same = side ? candidates.find((p) => p.id.endsWith(side)) : undefined;
  return (same ?? candidates[0]).id;
}

/**
 * Side panel for the inspected part (bottom sheet on narrow screens).
 * Content comes from the manifest's PartInfo; `info.Figure` can inject any
 * React content (e.g. an illustrated mechanical explainer) under the specs.
 */
export function InspectPanel() {
  const focus = useGarage((s) => s.focus);
  const mode = useGarage((s) => s.mode);
  const inspect = useGarage((s) => s.inspect);
  const open = mode === "inspect" && !!focus;

  // keep showing the last part while the panel slides out (state derived during render)
  const [shown, setShown] = useState<{ partId: string; info: PartInfo } | null>(null);
  const focusInfo = infoForPart(focus);
  if (focus && focusInfo && shown?.partId !== focus) setShown({ partId: focus, info: focusInfo });

  const info = shown?.info;
  const index = info ? INFO_ORDER.indexOf(info.id) + 1 : 0;

  return (
    <aside
      aria-hidden={!open}
      inert={!open}
      aria-label={info ? `${info.name} details` : undefined}
      className={`pointer-events-auto absolute flex flex-col border-ink/10 bg-paper-hi/95 backdrop-blur-md transition-[translate,opacity] duration-500 ease-snap max-[759px]:inset-x-0 max-[759px]:bottom-0 max-[759px]:h-[46%] max-[759px]:border-t min-[760px]:inset-y-0 min-[760px]:right-0 min-[760px]:w-[400px] min-[760px]:border-l ${
        open ? "delay-200" : "pointer-events-none opacity-0 max-[759px]:translate-y-full min-[760px]:translate-x-full"
      }`}
    >
      {info && shown && (
        <>
          <div
            key={shown.partId}
            className="flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-6 select-text min-[760px]:px-9 min-[760px]:pt-24"
          >
            <p className="label flex items-center gap-3 text-accent">
              <span className="tabular-nums">
                {String(index).padStart(2, "0")}/{String(INFO_ORDER.length).padStart(2, "0")}
              </span>
              <span className="h-px w-6 bg-accent" />
              {info.kicker}
            </p>
            <h2 className="mt-4 font-display text-[2rem] leading-[0.92] tracking-[-0.04em] text-balance text-ink uppercase min-[760px]:text-[2.625rem]">
              {info.name}
            </h2>
            <p className="mt-5 text-[0.9375rem] leading-[1.55] text-ink/85 [font-stretch:96%]">{info.blurb}</p>

            {info.specs.length > 0 && (
              <dl className="mt-7 border-t border-ink/15">
                {info.specs.map((s) => (
                  <div key={s.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-ink/15 py-3">
                    <dt className="label leading-snug text-ink-soft">{s.label}</dt>
                    <dd className="text-right font-display text-[1.0625rem] leading-none tracking-[-0.02em] text-ink">
                      {s.value}
                      {s.unit && (
                        <span className="ml-1 font-mono text-[0.625rem] font-medium tracking-wider text-ink-soft uppercase">{s.unit}</span>
                      )}
                    </dd>
                    {s.note && <p className="col-span-2 mt-1.5 text-[0.75rem] leading-snug text-ink-soft">{s.note}</p>}
                  </div>
                ))}
              </dl>
            )}

            {info.Figure && (
              <div className="mt-7">
                <info.Figure info={info} />
              </div>
            )}
          </div>

          <nav className="flex shrink-0 border-t border-ink/10" aria-label="Other parts">
            <button
              type="button"
              onClick={() => inspect(neighbour(shown.partId, -1))}
              className="label flex-1 cursor-pointer px-6 py-4 text-left text-ink transition-colors hover:bg-ink hover:text-paper-hi min-[760px]:px-9"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={() => inspect(neighbour(shown.partId, 1))}
              className="label flex-1 cursor-pointer border-l border-ink/10 px-6 py-4 text-right text-ink transition-colors hover:bg-ink hover:text-paper-hi min-[760px]:px-9"
            >
              Next →
            </button>
          </nav>
        </>
      )}
    </aside>
  );
}
