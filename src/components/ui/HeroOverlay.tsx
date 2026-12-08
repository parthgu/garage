"use client";

import { cars } from "@/cars";
import { useCar } from "@/cars/context";
import { REPO, SOURCES } from "@/site";
import { useGarage } from "@/state/store";
import { heroLayout } from "../heroLayout";
import { useViewport } from "./useViewport";

type Feature = "explore" | "explode" | "airflow" | "specs";
const FEATURES: { id: Feature; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "explode", label: "Exploded view" },
  { id: "airflow", label: "Airflow" },
  { id: "specs", label: "Specs" },
];

/** Swoop into the explore view and switch a feature on once the camera has arrived. */
function launch(feature: Feature) {
  const s = useGarage.getState();
  if (!s.ready || s.mode !== "hero") return;
  s.enterExplore();
  if (feature === "explore") return;
  window.setTimeout(
    () => {
      const now = useGarage.getState();
      if (now.mode !== "explore") return;
      if (feature === "explode") now.setExplode(0.72);
      if (feature === "airflow" && !now.airflow) now.toggleAirflow();
      if (feature === "specs") now.setSpecs(true);
    },
    s.reducedMotion ? 0 : 700,
  );
}

/** The hero's UI layer: nav, pill, functional edge labels, name + description, stat cards. */
export function HeroOverlay() {
  const car = useCar();
  const index = cars.indexOf(car);
  const previous = cars[(index - 1 + cars.length) % cars.length];
  const next = cars[(index + 1) % cars.length];
  const mode = useGarage((s) => s.mode);
  const ready = useGarage((s) => s.ready);
  const standIn = useGarage((s) => s.standIn);
  const credit = useGarage((s) => s.credit);
  const { w, h } = useViewport();
  const layout = heroLayout(car, w, h);
  const shown = mode === "hero";
  const tab = shown ? 0 : -1;

  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className={`absolute inset-0 transition-opacity duration-300 ${shown ? "opacity-100 delay-500" : "opacity-0"}`}
    >
      {/* ---- header: very few nav items ---- */}
      {/* which car, and the way to the others. Plain links: a car switch is a fresh page. */}
      <nav className="label absolute top-7 left-6 flex items-center gap-3 text-ink-soft sm:top-8 sm:left-7" aria-label="Cars">
        {/* back to the lineup, at this car's row. A plain link: like a car switch, it is a fresh page. */}
        <a className="pointer-events-auto -m-2 mr-1 p-2 transition-colors hover:text-ink" href={`/#${car.slug}`} tabIndex={tab}>
          All cars
        </a>
        {cars.length > 1 && (
          <a
            className="pointer-events-auto -m-2 p-2 transition-colors hover:text-ink"
            href={`/${previous.slug}`}
            aria-label={`Previous car: ${previous.make} ${previous.title}`}
            tabIndex={tab}
          >
            ←
          </a>
        )}
        <span>
          <span className="text-ink">{String(index + 1).padStart(2, "0")}</span> / {String(cars.length).padStart(2, "0")}
        </span>
        {cars.length > 1 && (
          <a
            className="pointer-events-auto -m-2 p-2 transition-colors hover:text-ink"
            href={`/${next.slug}`}
            aria-label={`Next car: ${next.make} ${next.title}`}
            tabIndex={tab}
          >
            →
          </a>
        )}
      </nav>
      <nav className="absolute top-7 right-6 flex gap-5 max-sm:hidden sm:top-8 sm:right-7" aria-label="Project">
        <a className="label pointer-events-auto text-ink-soft transition-colors hover:text-ink" href={SOURCES} tabIndex={tab}>
          Sources
        </a>
        <a className="label pointer-events-auto text-ink-soft transition-colors hover:text-ink" href={REPO} tabIndex={tab}>
          GitHub
        </a>
      </nav>

      {/* ---- pill above the giant word ---- */}
      <p
        className="label absolute left-1/2 -translate-x-1/2 rounded-full border border-ink/15 bg-paper-hi/70 px-3.5 py-2 whitespace-nowrap text-ink"
        style={{ top: "calc(var(--word-top, 22vh) - 3.25rem)" }}
      >
        {car.modelYear} · {car.chassis}
      </p>

      {/* ---- the way in, under the ground ring ---- */}
      <button
        type="button"
        onClick={() => launch("explore")}
        disabled={!ready}
        tabIndex={tab}
        className={`label group pointer-events-auto absolute left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-3 whitespace-nowrap text-ink-soft transition-[opacity,color] duration-500 hover:text-ink max-[759px]:hidden ${
          ready ? "opacity-100" : "opacity-0"
        } ${h < 720 ? "hidden" : ""}`}
        style={{ top: layout.ringFrontY + 22 }}
      >
        <span className="h-px w-6 bg-current transition-[width] duration-300 ease-snap group-hover:w-9" />
        Click the car
        <span className="h-px w-6 bg-current transition-[width] duration-300 ease-snap group-hover:w-9" />
      </button>

      {/* ---- right edge: small rotated labels, each one a way in ---- */}
      <ul className="absolute top-[19%] right-6 bottom-[31%] flex flex-col items-center justify-between max-[759px]:hidden sm:right-7">
        {FEATURES.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => launch(f.id)}
              disabled={!ready}
              tabIndex={tab}
              className="label group pointer-events-auto flex cursor-pointer items-center gap-2.5 py-1 text-ink-soft transition-colors hover:text-ink disabled:cursor-default"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              <span className="text-[0.625rem] text-ink/40 transition-colors group-hover:text-ink">0{i + 1}</span>
              {f.label}
              <span className="h-0 w-px bg-ink transition-[height] duration-300 ease-snap group-hover:h-5" />
            </button>
          </li>
        ))}
      </ul>

      {/* ---- bottom row: name + description, three stat cards ---- */}
      <footer className="absolute right-6 bottom-6 left-6 flex items-end justify-between gap-x-10 gap-y-5 max-[759px]:flex-col max-[759px]:items-stretch sm:right-7 sm:bottom-7 sm:left-7">
        <div className="max-w-[26rem]">
          <h1
            className="display text-[1.75rem] font-medium tracking-[0.01em] text-ink sm:text-[2.125rem]"
            style={{ textTransform: "none" }}
          >
            <span className="text-ink-soft">{car.make}</span> {car.title} {car.subtitle}
          </h1>
          <p className="mt-2.5 text-[0.8125rem] leading-[1.5] text-ink-soft">{car.description}</p>

          {/* the edge labels, as chips, where there is no edge to put them on */}
          <ul className="mt-4 flex flex-wrap gap-1.5 min-[760px]:hidden">
            {FEATURES.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => launch(f.id)}
                  disabled={!ready}
                  tabIndex={tab}
                  className="label pointer-events-auto cursor-pointer rounded-full border border-ink/15 bg-paper-hi/70 px-3 py-2 text-[0.6875rem] text-ink"
                >
                  {f.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-[760px]:text-right">
          <dl className="flex gap-2 sm:gap-2.5 min-[760px]:justify-end">
            {car.headline.map((s) => (
              <div
                key={s.label}
                className="min-w-0 flex-1 rounded-xl border border-ink/[0.07] bg-ink/[0.04] px-4 py-3.5 text-left min-[760px]:w-[8.25rem] min-[760px]:flex-none"
              >
                <dd
                  className="font-display text-[1.75rem] leading-none font-semibold whitespace-nowrap text-ink"
                  style={{ fontStretch: "75%" }}
                >
                  {s.value}
                  {s.unit && <span className="ml-1 text-[1rem] font-medium text-ink/70">{s.unit}</span>}
                </dd>
                <dt className="mt-2 text-[0.6875rem] leading-none text-ink-soft">{s.label}</dt>
              </div>
            ))}
          </dl>
          {credit && (
            <p className="mt-2.5 text-[0.625rem] leading-snug text-ink/45">
              {standIn ? "Stand-in model: " : "3D model: "}
              <a
                className="pointer-events-auto underline decoration-ink/20 underline-offset-2 hover:text-ink"
                href={credit.url}
                tabIndex={tab}
              >
                {credit.title}
              </a>{" "}
              by {credit.author}
              {credit.basedOn && (
                <>
                  , based on{" "}
                  <a
                    className="pointer-events-auto underline decoration-ink/20 underline-offset-2 hover:text-ink"
                    href={credit.basedOn.url}
                    tabIndex={tab}
                  >
                    {credit.basedOn.title}
                  </a>{" "}
                  by {credit.basedOn.author}
                  {credit.basedOn.license !== credit.license && ` (${credit.basedOn.license})`}
                </>
              )}
              , {credit.license}
              {credit.changes ? ` — ${credit.changes}` : ""}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
