"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** `?debug`: a small read-out of what the renderer is doing. Not mounted otherwise. */
export function DebugHud() {
  // read on the client only (the page is prerendered without a query string)
  const on = useSyncExternalStore(
    noSubscription,
    () => new URLSearchParams(window.location.search).has("debug"),
    () => false,
  );
  const [text, setText] = useState("");

  useEffect(() => {
    if (!on) return;
    let lastFrames = 0;
    const id = window.setInterval(() => {
      const g = window.__garage;
      if (!g) return;
      const rendered = g.frames - lastFrames;
      lastFrames = g.frames;
      // frame intervals of the last continuous run
      const t = g.times.slice(-90);
      const gaps: number[] = [];
      for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] < 100) gaps.push(t[i] - t[i - 1]);
      const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
      const info = g.info();
      setText(
        [
          rendered === 0 ? "idle (0 frames)" : `${rendered * 2} frames/s`,
          avg ? `${avg.toFixed(1)} ms/frame` : "",
          `cpu ${g.cpu.toFixed(1)} ms`,
          `${info.calls} calls`,
          `${Math.round(info.triangles / 1000)}k tris`,
          `dpr ${info.dpr.toFixed(2)}`,
        ]
          .filter(Boolean)
          .join("  ·  "),
      );
    }, 500);
    return () => window.clearInterval(id);
  }, [on]);

  if (!on) return null;
  return (
    <p className="absolute bottom-1 left-1/2 z-30 -translate-x-1/2 rounded bg-ink/85 px-2 py-1 font-mono text-[0.625rem] whitespace-nowrap text-paper-hi tabular-nums">
      {text || "debug"}
    </p>
  );
}
