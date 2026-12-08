"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";

/**
 * "Cars": a dropdown of every car, in the header of the lineup and of the viewer. It opens
 * when the mouse is over it, and on a tap, click or key press for everything else.
 * Picking one opens it in the viewer, from wherever you are - from the lineup with
 * the usual swoop, from another car by swapping the car on the ring.
 */
export function CarMenu({ variant }: { variant: "text" | "pill" }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // the mouse is over the button or the list
  const hovering = useRef(false);
  const leaving = useRef(0);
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

  useEffect(() => () => window.clearTimeout(leaving.current), []);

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
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        hovering.current = true;
        window.clearTimeout(leaving.current);
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        hovering.current = false;
        // a moment's grace, so cutting a corner on the way to the list does not close it
        leaving.current = window.setTimeout(() => setOpen(false), 140);
      }}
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
        // under the mouse it is already open, and a click must not shut it again
        onClick={() => setOpen((v) => (hovering.current ? true : !v))}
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
        // (padding, not a margin, above the list: the mouse crosses from the button to the list without leaving the menu)
        <div className="absolute top-full right-0 z-40 pt-3">
          <ul className="w-max min-w-[17rem] overflow-hidden rounded-xl border border-ink/10 bg-paper-hi shadow-[0_18px_40px_-18px_rgb(11_11_12/0.35)]">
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
                    <span className="font-display text-[0.9375rem] leading-none font-medium whitespace-nowrap">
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
        </div>
      )}
    </div>
  );
}
