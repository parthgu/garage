"use client";

import { type CSSProperties, type MouseEvent, Suspense, useEffect, useRef, useState } from "react";
import { carBySlug, cars } from "@/cars";
import { carTitle } from "@/cars/metadata";
import type { ModelSources } from "@/cars/types";
import { AUTHOR, REPO, SITE_TITLE } from "@/site";
import { useGarage } from "@/state/store";
import { facing, lineupLayout, rowLayout, rowTravel } from "./lineup/layout";
import { Scene } from "./scene/Scene";
import { frameListeners, stage as sceneStage } from "./scene/stage";
import { CarMenu } from "./ui/CarMenu";
import { Chrome } from "./ui/Chrome";
import { displayMetrics, WORD_STYLE } from "./ui/displayMetrics";
import { Loader } from "./ui/Loader";
import { Wordmark } from "./ui/Wordmark";

/** how far the slant carries the top of a giant word's last letter beyond its box, per px of font size */
const ITALIC_OVERHANG = 0.14;
/** how far a word lags behind its row while it scrolls through the viewport, px per screen of travel */
const WORD_LAG = 46;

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
 * The whole site, on one page.
 *
 * It opens on the lineup: every car, one per row, alternating sides. Picking one
 * swoops the camera from that row into the 3D viewer - same canvas, same car - and
 * the address becomes `/<slug>`. Opening `/<slug>` directly shows the lineup at
 * that car's row and opens it as soon as its model has loaded.
 *
 * Until the first cars are standing in their rows, a loading screen covers it all (ui/Loader).
 *
 * The lineup scrolls natively, but nothing you see is in the scrolling flow: a stage
 * is pinned to the viewport and holds, back to front -
 *   1. the giant model words (DOM)
 *   2. the transparent WebGL canvas with the cars
 *   3. the rows: one link per car, with its name and numbers (DOM)
 *   4. the viewer's controls and panels (DOM; see ui/Chrome)
 * - and 1 to 3 are moved by the scroll position in the same frame. (Letting the DOM
 * scroll natively under a pinned canvas would put the type a frame ahead of the cars.)
 */
export function Garage({ initial, models }: { initial?: string; models: ModelSources }) {
  const scroller = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const counter = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const placed = useRef(false);
  const wordmark = useRef<HTMLButtonElement>(null);

  // the server (and the first client render) lay out for a typical desktop; the real size follows on mount
  const [size, setSize] = useState({ w: 1440, h: 900, measured: false });
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [hover, setHover] = useState(-1);
  const status = useGarage((s) => s.status);
  const pending = useGarage((s) => s.pending);
  const intro = useGarage((s) => s.intro);
  const inLineup = useGarage((s) => s.mode === "lineup");
  // the lineup scrolls only once a car is all the way back in its row: scrolling while it is on
  // its way would pull the rows (and the row it is aiming for) about underneath it
  const scrollable = useGarage((s) => s.mode === "lineup" && !s.swooping && s.intro !== "loading");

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
      // Fractional widths: `offsetWidth` rounds to whole pixels, so every measurement came out
      // a little different, resized the words, and set off the observer again - for ever.
      const widths = words.current.map((word) =>
        word ? word.getBoundingClientRect().width / parseFloat(getComputedStyle(word).fontSize) : 1,
      );
      const next = { ...displayMetrics(getComputedStyle(first).fontFamily), widths };
      // (the same numbers again must not re-render: resizing the words is what calls this. A
      // font arriving changes them by far more than this; text layout at a new size, by less.)
      const same = (a: number, b: number) => Math.abs(a - b) < 0.01;
      setMetrics((m) =>
        m && same(m.capRatio, next.capRatio) && same(m.baselineRatio, next.baselineRatio) && m.widths.every((w, i) => same(w, widths[i]))
          ? m
          : next,
      );
    };
    measureStage();
    measureFont();
    document.fonts?.ready.then(measureFont);
    // The words are first laid out in a fallback face; when the real one arrives they change
    // width, and have to be measured again or they are sized for the wrong letters.
    const observer = new ResizeObserver(() => {
      measureStage();
      measureFont();
    });
    observer.observe(el);
    for (const word of words.current) if (word) observer.observe(word);
    return () => observer.disconnect();
  }, []);

  // ---- follow the scroll (and the canvas, frame for frame) ---------------------------
  useEffect(() => {
    const el = scroller.current!;
    sceneStage.scroller = el;
    let current = -1;

    const apply = () => {
      const scroll = el.scrollTop;
      const shift = `translate3d(0, ${-scroll}px, 0)`;
      back.current!.style.transform = shift;
      front.current!.style.transform = shift;

      // the words sit deeper than the cars: they lag behind the scroll a little
      const still = useGarage.getState().reducedMotion;
      for (let i = 0; i < cars.length; i++) {
        const word = words.current[i];
        if (word) word.style.transform = `translate3d(0, ${still ? 0 : rowTravel(layout, i, scroll, size.h) * WORD_LAG}px, 0)`;
      }

      // the row nearest the middle of the screen is the current one
      const middle = Math.round((scroll + size.h / 2 - layout.intro - layout.rowH / 2) / layout.rowH);
      const nearest = Math.min(cars.length - 1, Math.max(0, middle));
      if (nearest !== current) {
        current = nearest;
        if (counter.current) counter.current.textContent = two(nearest + 1);
      }
      if (hint.current) hint.current.style.opacity = String(1 - smooth(8, 140, scroll));
      // the rows on screen: the models around them are loaded, the ones far from them unloaded (see scene/Cars)
      const row = (y: number) => Math.min(cars.length - 1, Math.max(0, Math.floor((y - layout.intro) / layout.rowH)));
      if (size.measured) useGarage.getState().setRows(row(scroll), row(scroll + size.h));
    };

    // Once, as soon as the real size is known: a car's own address starts at that car's row,
    // and the browser's Back button returns to where the lineup was left.
    if (size.measured && !placed.current) {
      placed.current = true;
      const row = cars.findIndex((car) => car.slug === initial);
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const left = navigation?.type === "back_forward" ? Number(read(SCROLL_KEY)) : NaN;
      if (row >= 0) el.scrollTop = layout.intro + row * layout.rowH - (size.h - layout.rowH) / 2;
      else if (left > 0) el.scrollTop = left;
    }
    const onLeave = () => write(SCROLL_KEY, String(Math.round(el.scrollTop)));

    const onScroll = () => {
      apply();
      sceneStage.invalidate?.();
    };
    onScroll();
    window.addEventListener("pagehide", onLeave);
    el.addEventListener("scroll", onScroll, { passive: true });
    frameListeners.add(apply);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      el.removeEventListener("scroll", onScroll);
      frameListeners.delete(apply);
      sceneStage.scroller = null;
    };
    // `layout` is derived from `size`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  // ---- keys, reduced motion, and the address bar ------------------------------------
  useEffect(() => {
    const store = useGarage.getState();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") useGarage.getState().back();
    };
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => useGarage.getState().setReducedMotion(mq.matches);
    onMotion();

    // The address follows what is on screen (a car in the viewer is `/<slug>`, the lineup is `/`)...
    const unsubscribe = useGarage.subscribe((s, prev) => {
      if (s.mode === prev.mode && s.active === prev.active) return;
      const car = s.mode === "lineup" ? null : cars[s.active];
      const path = car ? `/${car.slug}` : "/";
      if (window.location.pathname !== path) window.history.pushState(null, "", path);
      document.title = car ? carTitle(car) : SITE_TITLE;
    });
    // ...and Back / Forward put on screen what the address says.
    const onPop = () => {
      const s = useGarage.getState();
      const index = cars.findIndex((car) => `/${car.slug}` === window.location.pathname);
      if (index < 0) s.close();
      else s.open(index);
    };

    // a car's own address: open it (as soon as its model is there)
    const first = carBySlug(initial);
    if (first) store.open(cars.indexOf(first));

    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    mq.addEventListener("change", onMotion);
    return () => {
      unsubscribe();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
      mq.removeEventListener("change", onMotion);
    };
  }, [initial]);

  // While a car is in the viewer the lineup stays at that car's row, so that going back lands
  // where the car belongs - whichever way it was opened (a row, the menu, another car). Moved
  // once the lineup is out of sight: the swoop starts from the row as it was. (When another car is
  // picked in the viewer, it already is.)
  const active = useGarage((s) => s.active);
  useEffect(() => {
    const el = scroller.current;
    if (!el || !size.measured) return;
    const row = lineupLayout(size.w, size.h);
    const target = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, row.intro + active * row.rowH - (size.h - row.rowH) / 2));
    const place = () => {
      el.scrollTop = target;
    };
    // the lineup is out of sight while the swoop is all the way in (a car swapped for another in the viewer)
    const hidden = sceneStage.swoop >= 0.95;
    if (inLineup) {
      // On the way back: if the lineup never got there (Back right after another car was picked from
      // the menu), put it there now, while it is still off screen, or the car would fly to a row that
      // isn't on screen and the lineup would land on the row of the car before it.
      if (hidden && Math.abs(el.scrollTop - target) > 1) place();
      return;
    }
    if (hidden || useGarage.getState().reducedMotion) return place();
    const id = window.setTimeout(place, 1150);
    return () => window.clearTimeout(id);
  }, [inLineup, active, size]);

  // the canvas edges the car of the row being pointed at forward
  useEffect(() => {
    sceneStage.row = hover;
    sceneStage.invalidate?.();
  }, [hover]);

  const pick = (e: MouseEvent, index: number) => {
    // a new tab, a new window, a download: leave those to the browser
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // not while another car is still on its way back to its row
    if (!sceneStage.transitioning) useGarage.getState().open(index);
  };

  const wordStyle = (i: number): CSSProperties => {
    const { x0, x1, hug, baseline, cap } = rowLayout(layout, cars[i]).word;
    const m = metrics ?? { capRatio: 0.7, baselineRatio: 0.85, widths: [] };
    // (the words are italic: the top of the last letter leans out past the word's own box)
    const fontSize = Math.min(cap / m.capRatio, (x1 - x0) / ((m.widths[i] ?? 2) + ITALIC_OVERHANG));
    const near = hug === "car" ? x0 : size.w - x1; // distance from the edge the word starts at
    const startsLeft = facing(i) > 0 === (hug === "car");
    return {
      ...WORD_STYLE,
      fontSize,
      top: layout.intro + i * layout.rowH + baseline - m.baselineRatio * fontSize,
      [startsLeft ? "left" : "right"]: near,
    };
  };

  // the lineup's own layers make way for the viewer, and come back once the car is nearly home
  const fade = `transition-opacity duration-300 ${inLineup ? "opacity-100 delay-[700ms]" : "opacity-0"}`;

  return (
    <main
      ref={scroller}
      className={`paper fixed inset-0 overflow-x-hidden overscroll-none select-none ${scrollable ? "overflow-y-auto" : "overflow-y-hidden"}`}
    >
      {/* `clip`, not `hidden`: this must not become a scroll container, or focusing a row would scroll it instead of the page */}
      <div
        ref={stage}
        inert={intro === "loading"}
        className={`sticky top-0 h-full overflow-clip transition-opacity duration-500 ${metrics ? "opacity-100" : "opacity-0"}`}
      >
        {/* ---- header: stays put ---- */}
        <header className="pointer-events-none absolute inset-x-0 top-0 z-30">
          <p className={`label absolute top-7 left-6 text-ink-soft sm:top-8 sm:left-7 ${fade}`} aria-hidden>
            <span ref={counter} className="text-ink">
              01
            </span>{" "}
            / {two(cars.length)}
          </p>
          {/* the wordmark is the way home from the viewer (on a phone it makes room there for the Cars and Back buttons) */}
          <p
            className={`absolute top-[1.5625rem] left-1/2 -translate-x-1/2 text-ink sm:top-[1.8125rem] ${inLineup ? "" : "max-sm:hidden"}`}
          >
            <button
              ref={wordmark}
              type="button"
              onClick={() => useGarage.getState().close()}
              aria-label="Garage: all cars"
              tabIndex={inLineup ? -1 : 0}
              // (the loading screen's wordmark lands here, and is this one from then on)
              className={`block ${intro === "done" ? "" : "opacity-0"} ${inLineup ? "" : "pointer-events-auto cursor-pointer"}`}
            >
              <Wordmark />
            </button>
          </p>
          <nav className={`absolute top-7 right-6 flex items-center gap-5 sm:top-8 sm:right-7 ${fade}`} aria-label="Site" inert={!inLineup}>
            <CarMenu variant="text" />
            {/* (Sources is linked from the foot of the lineup) */}
            <a className="label pointer-events-auto text-ink-soft transition-colors hover:text-ink max-sm:hidden" href={REPO}>
              GitHub
            </a>
          </nav>
        </header>

        {/* In the lineup, everything that scrolls fades out under the header, so its labels never sit on a black car:
            the paper is laid back over it there. (Not a mask on what scrolls: the browser would then composite the
            canvas through an offscreen layer on every frame. This band never changes.) The gradient is sized to the
            whole stage, as it is on the page behind, so the two meet without a seam. */}
        {inLineup && (
          <div
            aria-hidden
            className="paper pointer-events-none absolute inset-x-0 top-0 z-25 h-[6.5rem] [mask-image:linear-gradient(to_bottom,black_1.25rem,transparent_6.5rem)]"
            style={{ backgroundSize: `auto, 100% ${size.h}px` }}
          />
        )}
        <div className="absolute inset-0">
          {/* ---- 1. the giant words, behind the canvas ---- */}
          <div ref={back} className={`pointer-events-none absolute inset-x-0 top-0 z-0 will-change-transform ${fade}`} aria-hidden>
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

          {/* ---- 2. the cars. In the lineup the rows in front take the pointer; in the viewer the canvas does. ---- */}
          <div className={`absolute inset-0 z-10 ${inLineup ? "pointer-events-none" : ""}`} aria-hidden>
            <Suspense>
              <Scene models={models} />
            </Suspense>
          </div>

          {/* ---- 3. the rows: one link per car ---- */}
          <div ref={front} className={`absolute inset-x-0 top-0 z-20 will-change-transform ${fade}`} inert={!inLineup}>
            <h1 className="sr-only">Garage: choose a car</h1>
            <ol style={{ paddingTop: layout.intro }}>
              {cars.map((car, i) => {
                const carLeft = facing(i) > 0;
                const { x0, x1, top } = rowLayout(layout, car).caption;
                // the caption stands on the far side of the car and starts from its nose
                const alignLeft = carLeft;
                const state = status[car.slug] ?? "idle";
                return (
                  <li key={car.slug} className="relative" style={{ height: layout.rowH }}>
                    <a
                      href={`/${car.slug}`}
                      className="group absolute inset-0 block -outline-offset-8"
                      onClick={(e) => pick(e, i)}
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
                          className="display mt-3 text-[1.375rem] font-medium text-ink sm:text-[1.625rem]"
                          style={{ textTransform: "none" }}
                        >
                          <span className="text-ink-soft">{car.make}</span> {car.title} {car.subtitle}
                        </h2>
                        {/* the same three numbers for every car, always in the same order */}
                        <dl className="mt-4 flex gap-7 text-left">
                          {car.headline.map((s) => (
                            <div key={s.label}>
                              <dd
                                className="font-display text-[1.125rem] leading-none font-semibold whitespace-nowrap text-ink italic"
                                title={s.note}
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
                          // A model normally arrives within a second or so, and the car sliding in says so
                          // itself: "Loading model" only shows up if it is taking long. The other two
                          // messages answer something the visitor did, or will never go away, so they show at once.
                          className={`label absolute text-ink-soft ${state === "idle" && pending !== i ? "late" : ""}`}
                          style={{ top: layout.groundY - 34, [carLeft ? "left" : "right"]: layout.margin }}
                        >
                          {state === "missing"
                            ? "Model not in this build"
                            : pending === i
                              ? "Opening as soon as it has loaded"
                              : "Loading model"}
                        </p>
                      )}
                    </a>
                  </li>
                );
              })}
            </ol>

            <footer
              className="label flex flex-wrap items-end justify-between gap-x-8 gap-y-2 px-6 pb-6 text-[0.6875rem] text-ink-soft sm:px-7 sm:pb-7"
              style={{ height: layout.footer }}
            >
              <div className="space-y-2.5">
                <p>
                  Made by{" "}
                  <a className="text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink" href={AUTHOR.url}>
                    {AUTHOR.name}
                  </a>
                </p>
                <p>
                  3D models, licences and figures:{" "}
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain page; coming back is a fresh start */}
                  <a className="text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink" href="/sources">
                    Sources
                  </a>
                </p>
              </div>
              <p>Not affiliated with or endorsed by any manufacturer</p>
            </footer>
          </div>
        </div>

        {/* ---- 4. the viewer's controls and panels ---- */}
        <Chrome />

        {/* on narrow screens the next car already shows in this corner, and says it better */}
        <p
          ref={hint}
          className={`label pointer-events-none absolute right-6 bottom-6 z-30 flex items-center gap-3 text-ink-soft sm:right-7 sm:bottom-7 ${
            layout.portrait || !inLineup ? "hidden" : ""
          }`}
          aria-hidden
        >
          Scroll
          <span className="h-6 w-px bg-current" />
        </p>
      </div>

      <Loader models={models} home={wordmark} />

      {/* the stage takes one screen of the scroll height; this is the rest */}
      <div aria-hidden style={{ height: Math.max(0, total - size.h) }} />
    </main>
  );
}
