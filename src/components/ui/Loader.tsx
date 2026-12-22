"use client";

import { type RefObject, useEffect, useRef } from "react";
import { cars } from "@/cars";
import { downloaded, downloadListeners } from "@/cars/download";
import type { ModelSources } from "@/cars/types";
import { firstCars, useGarage } from "@/state/store";
import { Wordmark } from "./Wordmark";

/** the page is shown after this long, whatever is still missing: its rows then say they are loading */
const PATIENCE = 20_000;
/** how long the loading screen takes to leave, ms */
const LEAVE = 800;
/** downloading is this much of the bar; the rest is unpacking the models and compiling their shaders */
const DOWNLOAD_SHARE = 0.85;
/** the letters' slant: how far the top of the filling edge leans, % of the word's width */
const SLANT = 5.8;

const fill = (progress: number) => {
  const x = -SLANT + progress * (100 + SLANT);
  return `polygon(${-SLANT}% 0, ${x + SLANT}% 0, ${x}% 100%, ${-SLANT}% 100%)`;
};

/**
 * The loading screen: the wordmark on the page's paper, filling with ink as the first cars
 * arrive. It is part of the prerendered page, so it is the first thing painted. When everything
 * behind it is in place, the paper clears and the wordmark flies to its spot in the header
 * (`home`), which takes over from it.
 */
export function Loader({ models, home }: { models: ModelSources; home: RefObject<HTMLElement | null> }) {
  const intro = useGarage((s) => s.intro);
  const bar = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLDivElement>(null);
  const percent = useRef<HTMLParagraphElement>(null);

  // ---- progress: written straight to the DOM, it changes with every piece that arrives ----
  useEffect(() => {
    let shown = 0;
    const show = () => {
      const { intro, rows, status } = useGarage.getState();
      const first = firstCars(rows);
      if (!first.length || !bar.current) return;
      let progress = 0;
      for (const i of first) {
        const source = models[cars[i].slug];
        const settled = (status[cars[i].slug] ?? "idle") !== "idle";
        progress += settled || !source ? 1 : DOWNLOAD_SHARE * downloaded(source);
      }
      // (never backwards: the rows, and so the cars to wait for, can change with the window)
      shown = intro === "loading" ? Math.max(shown, progress / first.length) : 1;
      const value = Math.round(shown * 100);
      ink.current!.style.clipPath = fill(shown);
      percent.current!.textContent = `${value}%`;
      bar.current.setAttribute("aria-valuenow", String(value));
    };
    show();
    downloadListeners.add(show);
    const unsubscribe = useGarage.subscribe(show);
    const patience = window.setTimeout(() => useGarage.getState().reveal(), PATIENCE);
    return () => {
      downloadListeners.delete(show);
      unsubscribe();
      window.clearTimeout(patience);
    };
  }, [models]);

  // ---- leave: the wordmark goes to where the header's is ----
  useEffect(() => {
    if (intro !== "leaving") return;
    const from = mark.current!.getBoundingClientRect();
    const to = home.current?.getBoundingClientRect();
    // (on a phone the viewer's header has no wordmark: it fades with the rest)
    if (to?.width) {
      mark.current!.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`;
    } else mark.current!.style.opacity = "0";
    const id = window.setTimeout(() => useGarage.getState().introDone(), LEAVE);
    return () => window.clearTimeout(id);
  }, [intro, home]);

  if (intro === "done") return null;
  const leaving = intro === "leaving";

  return (
    <div
      ref={bar}
      id="loader"
      role="progressbar"
      aria-label="Loading the cars"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      className={`fixed inset-0 z-50 ${leaving ? "pointer-events-none" : ""}`}
    >
      <div className={`paper absolute inset-0 transition-opacity duration-600 ease-out ${leaving ? "opacity-0" : ""}`} />
      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={mark} className="relative origin-top-left transition-[transform,opacity] duration-800 ease-snap">
          <Wordmark className="h-8 text-tone-strong sm:h-12" />
          <div
            ref={ink}
            className="absolute inset-0 transition-[clip-path] duration-300 ease-out"
            style={{ clipPath: fill(0) }}
            aria-hidden
          >
            <Wordmark className="h-8 text-ink sm:h-12" />
          </div>
        </div>
      </div>
      <p
        ref={percent}
        aria-hidden
        className={`label absolute inset-x-0 top-1/2 mt-10 text-center text-ink-soft tabular-nums transition-opacity duration-200 sm:mt-12 ${leaving ? "opacity-0" : ""}`}
      >
        0%
      </p>
    </div>
  );
}
