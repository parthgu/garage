"use client";

import { useEffect, useRef } from "react";
import { useCar } from "@/cars/context";
import { heroLayout } from "../heroLayout";
import { runtime } from "../scene/runtime";
import { frameListeners, stage } from "../scene/stage";
import { useGarage } from "@/state/store";

/** id of the corner label's word (ui/CornerLabel) - the giant word lands exactly on it */
export const CORNER_WORD_ID = "corner-word";
/** shared type settings of the giant word and the corner label it collapses into */
export const WORD_STYLE = { fontWeight: 800, fontStretch: "75%", letterSpacing: "-0.02em" } as const;

/** parallax travel at full pointer deflection, px. The car (in the canvas) moves ~45px. */
const PARALLAX_WORD = 22;
const PARALLAX_EDGE = 8;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The layers behind the canvas:
 *  - the faded edge word, running up the left edge (slowest parallax layer)
 *  - the giant model word, standing behind the car, which overlaps its lower part
 *
 * During the swoop the giant word shrinks and travels to the top-left corner,
 * landing exactly on the corner label, which then takes over (it sits above
 * the canvas). Both follow the scene frame-for-frame via `frameListeners`,
 * using only compositor-friendly properties (transform, opacity).
 */
export function Backdrop() {
  const car = useCar();
  const word = useRef<HTMLDivElement>(null);
  const wordInk = useRef<HTMLSpanElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const edgeText = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = word.current!;
    // hero placement (px) and the corner label it maps onto
    const g = { x: 0, y: 0, labelX: 28, labelY: 28, labelScale: 0.08 };

    const measure = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const carHeight = runtime.car?.bounds.max.y;
      const layout = heroLayout(car, w, h, carHeight);

      // font metrics: cap height, and where the baseline sits in a line-height:1 box
      const family = getComputedStyle(el).fontFamily;
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `800 100px ${family}`;
      const m = ctx.measureText("M");
      const capRatio = (m.actualBoundingBoxAscent || 70) / 100;
      const ascent = (m.fontBoundingBoxAscent || 90) / 100;
      const descent = (m.fontBoundingBoxDescent || 25) / 100;
      const baselineRatio = (1 - (ascent + descent)) / 2 + ascent;

      let size = layout.word.cap / capRatio;
      el.style.fontSize = `${size}px`;
      // never wider than the viewport allows
      const maxWidth = w * (layout.portrait ? 0.94 : 0.62);
      if (el.offsetWidth > maxWidth) {
        size *= maxWidth / el.offsetWidth;
        el.style.fontSize = `${size}px`;
      }
      g.x = (w - el.offsetWidth) / 2;
      g.y = layout.word.baseline - baselineRatio * size;
      document.documentElement.style.setProperty("--word-top", `${layout.word.baseline - capRatio * size}px`);

      const label = document.getElementById(CORNER_WORD_ID);
      if (label) {
        const r = label.getBoundingClientRect();
        g.labelX = r.left;
        g.labelY = r.top;
        g.labelScale = r.height / size;
      }

      // edge word: cap height is its horizontal extent
      if (edgeText.current) {
        const cap = layout.portrait ? w * 0.2 : Math.min(w * 0.13, h * 0.24);
        edgeText.current.style.fontSize = `${cap / capRatio}px`;
      }
      apply();
    };

    const apply = () => {
      const hero = 1 - stage.swoop;
      const t = smooth(0, 1, stage.swoop);
      const x = g.x - stage.parallax.x * PARALLAX_WORD * hero;
      const y = g.y + (stage.parallax.y * PARALLAX_WORD * 0.3 - stage.scroll * 14) * hero;
      const scale = Math.exp(Math.log(g.labelScale) * t);
      el.style.transform = `translate3d(${x + (g.labelX - x) * t}px, ${y + (g.labelY - y) * t}px, 0) scale(${scale})`;
      el.style.visibility = stage.swoop >= 0.9995 ? "hidden" : "visible";
      if (wordInk.current) wordInk.current.style.opacity = String(smooth(0.3, 0.9, stage.swoop));
      if (edge.current) {
        edge.current.style.transform = `translate3d(${-stage.parallax.x * PARALLAX_EDGE * hero}px, ${(stage.parallax.y * PARALLAX_EDGE * 0.3 - stage.scroll * 6) * hero}px, 0)`;
        edge.current.style.opacity = String(1 - smooth(0, 0.45, stage.swoop));
      }
    };

    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    frameListeners.add(apply);
    // the real car height is only known once the model has loaded
    const unsubscribe = useGarage.subscribe((s, prev) => {
      if (s.ready !== prev.ready) measure();
    });
    return () => {
      window.removeEventListener("resize", measure);
      frameListeners.delete(apply);
      unsubscribe();
    };
  }, [car]);

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      <div ref={edge} className="absolute bottom-0 left-0 will-change-transform">
        <div
          ref={edgeText}
          className="font-display leading-[0.74] whitespace-nowrap text-tone uppercase"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg) translateX(18%)", fontWeight: 700, fontStretch: "75%" }}
        >
          {car.edgeWord}
        </div>
      </div>

      <div
        ref={word}
        className="absolute top-0 left-0 origin-top-left font-display leading-none whitespace-nowrap will-change-transform"
        style={{ ...WORD_STYLE, fontSize: "40vh" }}
      >
        <span className="text-tone-strong">{car.title}</span>
        <span ref={wordInk} className="absolute inset-0 text-ink opacity-0">
          {car.title}
        </span>
      </div>
    </div>
  );
}
