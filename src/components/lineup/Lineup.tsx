"use client";

import dynamic from "next/dynamic";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { cars, modelDirFor } from "@/cars";
import type { ModelCredit } from "@/cars/types";
import { REPO, SOURCES } from "@/site";
import { loadBinding } from "../scene/loadModel";
import { WORD_STYLE } from "../ui/Backdrop";
import { displayMetrics } from "../ui/displayMetrics";
import { Wordmark } from "../ui/Wordmark";
import { facing, lineupLayout, rowTravel } from "./layout";
import { lineupFrame, lineupStage, PARALLAX_WORD, WORD_LAG } from "./stage";
import { useLineup } from "./store";

// three.js needs a browser: the canvas is client-only and code-split from the shell
const LineupScene = dynamic(() => import("./LineupScene"), { ssr: false });

const two = (n: number) => String(n).padStart(2, "0");
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** where the lineup was scrolled to when the page was left (session storage; it may be unavailable) */
const SCROLL_KEY = "garage:lineup-scroll";
const read = (key: string) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // private mode, storage disabled: the page just starts at the top
  }
};

/** What the giant words need from the font: its vertical metrics, and each word's width per px of font size. */
interface Metrics {
  capRatio: number;
  baselineRatio: number;
  widths: number[];
}

/**
 * The home page: every car, one per row, alternating sides. Pick one to open its page.
 *
 * The page scrolls natively, but nothing you see is in the scrolling flow: a stage is
 * pinned to the viewport and holds three layers, back to front -
 *   1. the giant model words (DOM)
 *   2. the transparent WebGL canvas with the cars
 *   3. the rows themselves: one link per car, with its name and numbers (DOM)
 * - and all three are moved by the scroll position in the same frame. (Letting the DOM
 * scroll natively under a pinned canvas would put the type a frame ahead of the cars.)
 */
export function Lineup() {
  const scroller = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const counter = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const placed = useRef(false);

  // the server (and the first client render) lay out for a typical desktop; the real size follows on mount
  const [size, setSize] = useState({ w: 1440, h: 900, measured: false });
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [hover, setHover] = useState(-1);
  const [credits, setCredits] = useState<(ModelCredit | null)[]>([]);
  const status = useLineup((s) => s.status);

  const layout = lineupLayout(size.w, size.h);
  const total = layout.intro + cars.length * layout.rowH + layout.footer;

  // ---- measure: the stage, and the font the words are set in -------------------------
  useEffect(() => {
    const el = stage.current!;
    const measureStage = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((s) => (s.measured && s.w === w && s.h === h ? s : { w, h, measured: true }));
    };
    const measureFont = () => {
      const first = words.current[0];
      if (!first) return;
      const widths = words.current.map((word) => (word ? word.offsetWidth / parseFloat(getComputedStyle(word).fontSize) : 1));
      setMetrics({ ...displayMetrics(getComputedStyle(first).fontFamily), widths });
    };
    measureStage();
    measureFont();
    document.fonts?.ready.then(measureFont);
    const observer = new ResizeObserver(measureStage);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ---- follow the scroll (and the canvas, frame for frame) ---------------------------
  useEffect(() => {
    const el = scroller.current!;
    lineupStage.scroller = el;
    let active = -1;

    const apply = () => {
      const scroll = el.scrollTop;
      const shift = `translate3d(0, ${-scroll}px, 0)`;
      back.current!.style.transform = shift;
      front.current!.style.transform = shift;

      // the words sit deeper than the cars: they follow the pointer less, and lag behind the scroll a little
      const p = lineupStage.parallax;
      for (let i = 0; i < cars.length; i++) {
        const word = words.current[i];
        if (!word) continue;
        const lag = lineupStage.reducedMotion ? 0 : rowTravel(layout, i, scroll, size.h) * WORD_LAG;
        word.style.transform = `translate3d(${-p.x * PARALLAX_WORD}px, ${p.y * PARALLAX_WORD * 0.3 + lag}px, 0)`;
      }

      // the row nearest the middle of the screen is the current one
      const middle = Math.round((scroll + size.h / 2 - layout.intro - layout.rowH / 2) / layout.rowH);
      const current = Math.min(cars.length - 1, Math.max(0, middle));
      if (current !== active) {
        active = current;
        if (counter.current) counter.current.textContent = two(current + 1);
      }
      if (hint.current) hint.current.style.opacity = String(1 - smooth(8, 140, scroll));
      // models load a row ahead of the lowest row that has been on screen
      useLineup.getState().setReach(Math.floor((scroll + size.h - layout.intro) / layout.rowH));
    };

    const onScroll = () => {
      apply();
      lineupStage.invalidate?.();
    };
    // Coming back from a car (`/#<slug>`) starts at that car's row; the browser's Back button
    // returns to where the page was left. Once, as soon as the real size is known.
    if (size.measured && !placed.current) {
      placed.current = true;
      const row = cars.findIndex((car) => car.slug === decodeURIComponent(window.location.hash.slice(1)));
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const left = navigation?.type === "back_forward" ? Number(read(SCROLL_KEY)) : NaN;
      if (row >= 0) el.scrollTop = layout.intro + row * layout.rowH - (size.h - layout.rowH) / 2;
      else if (left > 0) el.scrollTop = left;
    }
    const onLeave = () => write(SCROLL_KEY, String(Math.round(el.scrollTop)));

    onScroll();
    window.addEventListener("pagehide", onLeave);
    el.addEventListener("scroll", onScroll, { passive: true });
    lineupFrame.add(apply);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      el.removeEventListener("scroll", onScroll);
      lineupFrame.delete(apply);
      lineupStage.scroller = null;
    };
    // `layout` is derived from `size`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  // ---- reduced motion; model credits ---------------------------------------------------
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      lineupStage.reducedMotion = mq.matches;
      lineupStage.invalidate?.();
    };
    onMotion();
    mq.addEventListener("change", onMotion);
    // the bindings are a few hundred bytes each: the credits do not wait for the models
    let alive = true;
    Promise.all(
      cars.map((car) =>
        loadBinding(modelDirFor(car)).then(
          (b) => b.credit ?? null,
          () => null,
        ),
      ),
    ).then((all) => {
      if (alive) setCredits(all);
    });
    return () => {
      alive = false;
      mq.removeEventListener("change", onMotion);
    };
  }, []);

  // the canvas nudges the car of the row being pointed at
  useEffect(() => {
    lineupStage.hover = hover;
    lineupStage.invalidate?.();
  }, [hover]);

  const wordStyle = (i: number): CSSProperties => {
    const { x0, x1, hug, baseline, cap } = layout.word;
    const m = metrics ?? { capRatio: 0.7, baselineRatio: 0.85, widths: [] };
    const fontSize = Math.min(cap / m.capRatio, (x1 - x0) / (m.widths[i] ?? 2));
    const near = hug === "car" ? x0 : size.w - x1; // distance from the edge the word starts at
    const startsLeft = facing(i) > 0 === (hug === "car");
    return {
      ...WORD_STYLE,
      fontSize,
      top: layout.intro + i * layout.rowH + baseline - m.baselineRatio * fontSize,
      [startsLeft ? "left" : "right"]: near,
    };
  };

  return (
    <main ref={scroller} className="paper fixed inset-0 overflow-x-hidden overflow-y-auto overscroll-none select-none">
      {/* `clip`, not `hidden`: this must not become a scroll container, or focusing a row would scroll it instead of the page */}
      <div
        ref={stage}
        className={`sticky top-0 h-full overflow-clip transition-opacity duration-500 ${metrics ? "opacity-100" : "opacity-0"}`}
      >
        {/* ---- header: stays put ---- */}
        <header className="pointer-events-none absolute inset-x-0 top-0 z-30">
          <p className="label absolute top-7 left-6 text-ink-soft sm:top-8 sm:left-7" aria-hidden>
            <span ref={counter} className="text-ink">
              01
            </span>{" "}
            / {two(cars.length)}
          </p>
          <p className="absolute top-5 left-1/2 -translate-x-1/2 text-ink sm:top-6">
            <Wordmark />
          </p>
          <nav className="absolute top-7 right-6 flex gap-5 max-sm:hidden sm:top-8 sm:right-7" aria-label="Project">
            <a className="label pointer-events-auto text-ink-soft transition-colors hover:text-ink" href={SOURCES}>
              Sources
            </a>
            <a className="label pointer-events-auto text-ink-soft transition-colors hover:text-ink" href={REPO}>
              GitHub
            </a>
          </nav>
        </header>

        {/* Everything that scrolls fades out under the header, so its labels never sit on a black car. */}
        <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_1.25rem,black_6.5rem)]">
          {/* ---- 1. the giant words, behind the canvas ---- */}
          <div ref={back} className="pointer-events-none absolute inset-x-0 top-0 z-0 will-change-transform" aria-hidden>
            {cars.map((car, i) => (
              <div
                key={car.slug}
                ref={(el) => {
                  words.current[i] = el;
                }}
                className={`absolute font-display leading-none whitespace-nowrap transition-colors duration-500 will-change-transform ${
                  hover === i ? "text-tone-deep" : "text-tone-strong"
                }`}
                style={wordStyle(i)}
              >
                {car.title}
              </div>
            ))}
          </div>

          {/* ---- 2. the cars ---- */}
          <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
            <LineupScene />
          </div>

          {/* ---- 3. the rows: one link per car ---- */}
          <div ref={front} className="absolute inset-x-0 top-0 z-20 will-change-transform">
            <h1 className="sr-only">Garage: choose a car</h1>
            <ol style={{ paddingTop: layout.intro }}>
              {cars.map((car, i) => {
                const carLeft = facing(i) > 0;
                const { x0, x1, top } = layout.caption;
                // on wide screens the caption stands on the far side of the car and starts from its nose
                const alignLeft = carLeft;
                const state = status[car.slug] ?? "idle";
                return (
                  <li key={car.slug} className="relative" style={{ height: layout.rowH }}>
                    <a
                      href={`/${car.slug}`}
                      className="group absolute inset-0 block -outline-offset-8"
                      onPointerEnter={(e) => e.pointerType !== "touch" && setHover(i)}
                      onPointerLeave={() => setHover(-1)}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover(-1)}
                    >
                      <div
                        className={`absolute flex flex-col ${alignLeft ? "items-start text-left" : "items-end text-right"}`}
                        style={{ top, [carLeft ? "left" : "right"]: x0, width: x1 - x0 }}
                      >
                        <p className={`label flex items-center gap-3 text-ink-soft ${alignLeft ? "" : "flex-row-reverse"}`}>
                          <span className="text-ink">{two(i + 1)}</span>
                          <span className="h-px w-6 bg-ink/25" />
                          <span>
                            {car.modelYear} · {car.chassis}
                          </span>
                        </p>
                        <h2
                          className="display mt-3 text-[1.75rem] font-medium tracking-[0.01em] text-ink sm:text-[2.125rem]"
                          style={{ textTransform: "none" }}
                        >
                          <span className="text-ink-soft">{car.make}</span> {car.title} {car.subtitle}
                        </h2>
                        {/* always in the same order, whichever side the caption is on */}
                        <dl className="mt-4 flex gap-7">
                          {car.headline.map((s) => (
                            <div key={s.label}>
                              <dd
                                className="font-display text-[1.25rem] leading-none font-semibold whitespace-nowrap text-ink"
                                style={{ fontStretch: "75%" }}
                              >
                                {s.value}
                                {s.unit && <span className="ml-1 text-[0.8125rem] font-medium text-ink/70">{s.unit}</span>}
                              </dd>
                              <dt className="mt-1.5 text-[0.6875rem] leading-none whitespace-nowrap text-ink-soft">{s.label}</dt>
                            </div>
                          ))}
                        </dl>
                        <p
                          className={`label mt-5 flex items-center gap-3 text-ink-soft transition-colors duration-300 group-hover:text-ink group-focus-visible:text-ink ${
                            alignLeft ? "" : "flex-row-reverse"
                          }`}
                        >
                          Open
                          <span className="h-px w-6 bg-current transition-[width] duration-300 ease-snap group-hover:w-12 group-focus-visible:w-12" />
                        </p>
                      </div>

                      {/* where the car is, while it is not there */}
                      {state !== "ready" && (
                        <p
                          role="status"
                          className="label absolute text-ink-soft"
                          style={{ top: layout.groundY - 34, [carLeft ? "left" : "right"]: layout.margin }}
                        >
                          {state === "missing" ? "Model not in this build" : "Loading model"}
                        </p>
                      )}
                    </a>
                  </li>
                );
              })}
            </ol>

            <footer
              className={`flex flex-col justify-end gap-1.5 px-6 pb-6 text-[0.625rem] leading-snug text-ink/45 sm:px-7 sm:pb-7`}
              style={{ height: layout.footer }}
            >
              {credits.some(Boolean) && (
                <p className="max-w-[60rem]">
                  3D models:{" "}
                  {cars.map((car, i) => {
                    const credit = credits[i];
                    if (!credit) return null;
                    return (
                      <span key={car.slug}>
                        {car.make} {car.title} from{" "}
                        <a className="underline decoration-ink/20 underline-offset-2 hover:text-ink" href={credit.url}>
                          {credit.title}
                        </a>{" "}
                        by {credit.author}
                        {credit.basedOn && (
                          <>
                            , based on{" "}
                            <a className="underline decoration-ink/20 underline-offset-2 hover:text-ink" href={credit.basedOn.url}>
                              {credit.basedOn.title}
                            </a>{" "}
                            by {credit.basedOn.author}
                          </>
                        )}{" "}
                        ({credit.license}, modified).{" "}
                      </span>
                    );
                  })}
                </p>
              )}
              <p>Not affiliated with or endorsed by any manufacturer. Car names are used descriptively.</p>
            </footer>
          </div>
        </div>

        {/* on narrow screens the next car already shows in this corner, and says it better */}
        <p
          ref={hint}
          className={`label pointer-events-none absolute right-6 bottom-6 z-30 flex items-center gap-3 text-ink-soft sm:right-7 sm:bottom-7 ${
            layout.portrait ? "hidden" : ""
          }`}
          aria-hidden
        >
          Scroll
          <span className="h-6 w-px bg-current" />
        </p>
      </div>

      {/* the stage takes one screen of the scroll height; this is the rest */}
      <div aria-hidden style={{ height: Math.max(0, total - size.h) }} />
    </main>
  );
}
