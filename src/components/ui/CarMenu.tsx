"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";

/**
 * "Cars": a dropdown of every car, in the header of the lineup and of the viewer.
 * Picking one opens it in the viewer, from wherever you are - from the lineup with
 * the usual swoop, from another car by swapping the car on the ring.
 */
export function CarMenu({ variant }: { variant: "text" | "pill" }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const active = useGarage((s) => s.active);
  const inViewer = useGarage((s) => s.mode !== "lineup");
  const status = useGarage((s) => s.status);
  const pending = useGarage((s) => s.pending);

  // a click anywhere else closes it
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const pick = (e: MouseEvent, index: number) => {
    // a new tab, a new window: leave those to the browser (each car has its own address)
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(false);
    useGarage.getState().open(index);
  };

  return (
    <div
      ref={root}
      className="pointer-events-auto relative"
      onKeyDown={(e) => {
        // Esc closes the menu, and only the menu (it would otherwise also step back out of the viewer)
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className={`label flex cursor-pointer items-center gap-2 transition-colors ${
          variant === "pill"
            ? `h-9 rounded-full border px-4 ${open ? "border-ink bg-ink text-paper-hi" : "border-ink/15 bg-paper-hi/80 text-ink hover:border-ink/40"}`
            : `-m-2 p-2 ${open ? "text-ink" : "text-ink-soft hover:text-ink"}`
        }`}
      >
        Cars
        <svg viewBox="0 0 8 5" className={`h-[5px] w-2 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M0.5 0.5 4 4l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {open && (
        <ul className="absolute top-full right-0 z-40 mt-3 w-max min-w-[17rem] overflow-hidden rounded-xl border border-ink/10 bg-paper-hi shadow-[0_18px_40px_-18px_rgb(11_11_12/0.35)]">
          {cars.map((car, i) => {
            const current = inViewer && i === active;
            const state = status[car.slug] ?? "idle";
            return (
              <li key={car.slug} className="border-b border-ink/10 last:border-b-0">
                <a
                  href={`/${car.slug}`}
                  onClick={(e) => pick(e, i)}
                  aria-current={current ? "page" : undefined}
                  className={`group flex items-baseline gap-4 px-4 py-3.5 transition-colors -outline-offset-2 ${
                    current ? "bg-ink text-paper-hi" : "text-ink hover:bg-ink/[0.06]"
                  }`}
                >
                  <span className={`label text-[0.6875rem] ${current ? "text-paper-hi/60" : "text-ink-soft"}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-display text-[1.0625rem] leading-none font-medium whitespace-nowrap" style={{ fontStretch: "75%" }}>
                    <span className={current ? "text-paper-hi/60" : "text-ink-soft"}>{car.make}</span> {car.title} {car.subtitle}
                  </span>
                  {(state === "missing" || pending === i) && (
                    <span className={`label ml-auto pl-3 text-[0.625rem] ${current ? "text-paper-hi/60" : "text-ink-soft"}`}>
                      {state === "missing" ? "No model" : "Loading"}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
