"use client";

import { useState } from "react";
import { infoForPart } from "@/cars";
import { useCar } from "@/cars/context";
import type { CarManifest, PartInfo } from "@/cars/types";
import { useGarage } from "@/state/store";

/** The inspectable groups this car actually has parts for, in manifest order. */
const infoOrder = (car: CarManifest) => Object.keys(car.info).filter((id) => car.parts.some((p) => p.info === id));

/** Next / previous inspectable group, staying on the same side of the car where there is one. */
function neighbour(car: CarManifest, partId: string, step: 1 | -1) {
  const order = infoOrder(car);
  const current = infoForPart(partId, car)!;
  const next = order[(order.indexOf(current.id) + step + order.length) % order.length];
  // "fr" / "rl" / "r" ... -> which side of the car we are looking at
  const side = partId.match(/_(?:[fr]?)([lr])$/)?.[1];
  const candidates = car.parts.filter((p) => p.info === next);
  const same = side ? candidates.find((p) => p.id.endsWith(side)) : undefined;
  return (same ?? candidates[0]).id;
}

/**
 * Side panel (bottom sheet on narrow screens). Shows either the inspected part
 * or the whole-car spec sheet. Content comes from the manifest's PartInfo;
 * `info.Figure` can inject any React content (e.g. an illustrated mechanical
 * explainer) under the specs.
 */
export function InspectPanel() {
  const car = useCar();
  const INFO_ORDER = infoOrder(car);
  const firstPart = car.parts.find((p) => p.info === INFO_ORDER[0])?.id;
  const focus = useGarage((s) => s.focus);
  const mode = useGarage((s) => s.mode);
  const specs = useGarage((s) => s.specs);
  const credit = useGarage((s) => s.credit);
  const inspect = useGarage((s) => s.inspect);
  const sheet = mode === "explore" && specs;
  const open = sheet || (mode === "inspect" && !!focus);

  // keep showing the last content while the panel slides out (state derived during render)
  const [shown, setShown] = useState<{ key: string; partId: string | null; info: PartInfo } | null>(null);
  const focusInfo = infoForPart(focus, car);
  if (sheet && shown?.key !== "overview") setShown({ key: "overview", partId: null, info: car.overview });
  else if (!sheet && mode === "inspect" && focus && focusInfo && shown?.key !== focus)
    setShown({ key: focus, partId: focus, info: focusInfo });

  const info = shown?.info;
  const partId = shown?.partId ?? null;
  const index = info && partId ? INFO_ORDER.indexOf(info.id) + 1 : 0;

  return (
    <aside
      aria-hidden={!open}
      inert={!open}
      aria-label={info ? `${info.name} details` : undefined}
      className={`pointer-events-auto absolute flex flex-col border-ink/10 bg-paper-hi transition-[translate,opacity] duration-500 ease-snap max-[759px]:inset-x-0 max-[759px]:bottom-0 max-[759px]:h-[46%] max-[759px]:rounded-t-2xl max-[759px]:border-t min-[760px]:inset-y-0 min-[760px]:right-0 min-[760px]:w-[400px] min-[760px]:border-l ${
        open ? "delay-150" : "pointer-events-none opacity-0 max-[759px]:translate-y-full min-[760px]:translate-x-full"
      }`}
    >
      {info && shown && (
        <>
          <div
            key={shown.key}
            className="flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-6 select-text min-[760px]:px-9 min-[760px]:pt-24"
          >
            <p className="label flex items-center gap-3 text-ink-soft">
              {partId && (
                <>
                  <span className="text-ink tabular-nums">
                    {String(index).padStart(2, "0")}/{String(INFO_ORDER.length).padStart(2, "0")}
                  </span>
                  <span className="h-px w-6 bg-ink/30" />
                </>
              )}
              {info.kicker}
            </p>
            <h2 className="display mt-4 text-[2.5rem] font-medium text-balance text-ink min-[760px]:text-[3.25rem]">{info.name}</h2>
            <p className="mt-5 text-[0.9375rem] leading-[1.6] text-ink/80">{info.blurb}</p>

            {info.specs.length > 0 && (
              <dl className="mt-7 border-t border-ink/12">
                {info.specs.map((s) => (
                  <div key={s.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-ink/12 py-3">
                    <dt className="text-[0.8125rem] leading-snug text-ink-soft">{s.label}</dt>
                    <dd
                      className="text-right font-display text-[1.25rem] leading-none font-semibold text-ink"
                      style={{ fontStretch: "80%" }}
                    >
                      {s.value}
                      {s.unit && <span className="ml-1.5 text-[0.875rem] font-medium text-ink/60">{s.unit}</span>}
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

            {!partId && (
              <p className="mt-6 text-[0.6875rem] leading-relaxed text-ink-soft">
                Figures: BMW press material and the US EPA; every number is quoted in{" "}
                <a
                  className="underline underline-offset-2 hover:text-ink"
                  href="https://github.com/parthgu/garage/blob/main/docs/SOURCES.md"
                >
                  the sources
                </a>
                .
                {credit && (
                  <>
                    {" "}
                    3D model:{" "}
                    <a className="underline underline-offset-2 hover:text-ink" href={credit.url}>
                      {credit.title}
                    </a>{" "}
                    by{" "}
                    {credit.authorUrl ? (
                      <a className="underline underline-offset-2 hover:text-ink" href={credit.authorUrl}>
                        {credit.author}
                      </a>
                    ) : (
                      credit.author
                    )}
                    {credit.basedOn && (
                      <>
                        , based on{" "}
                        <a className="underline underline-offset-2 hover:text-ink" href={credit.basedOn.url}>
                          {credit.basedOn.title}
                        </a>{" "}
                        by{" "}
                        {credit.basedOn.authorUrl ? (
                          <a className="underline underline-offset-2 hover:text-ink" href={credit.basedOn.authorUrl}>
                            {credit.basedOn.author}
                          </a>
                        ) : (
                          credit.basedOn.author
                        )}
                        {credit.basedOn.license !== credit.license && ` (${credit.basedOn.license})`}
                      </>
                    )}
                    , licensed under{" "}
                    {credit.licenseUrl ? (
                      <a className="underline underline-offset-2 hover:text-ink" href={credit.licenseUrl}>
                        {credit.license}
                      </a>
                    ) : (
                      credit.license
                    )}
                    {credit.changes ? `; ${credit.changes}.` : "."}
                  </>
                )}
              </p>
            )}
          </div>

          <nav className="flex shrink-0 border-t border-ink/10" aria-label="Other parts">
            {partId ? (
              <>
                <button
                  type="button"
                  onClick={() => inspect(neighbour(car, partId, -1))}
                  className="label flex-1 cursor-pointer px-6 py-4 text-left text-ink transition-colors hover:bg-ink hover:text-paper-hi min-[760px]:px-9"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={() => inspect(neighbour(car, partId, 1))}
                  className="label flex-1 cursor-pointer border-l border-ink/10 px-6 py-4 text-right text-ink transition-colors hover:bg-ink hover:text-paper-hi min-[760px]:px-9"
                >
                  Next →
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => firstPart && inspect(firstPart)}
                className="label flex-1 cursor-pointer px-6 py-4 text-right text-ink transition-colors hover:bg-ink hover:text-paper-hi min-[760px]:px-9"
              >
                Part by part →
              </button>
            )}
          </nav>
        </>
      )}
    </aside>
  );
}
