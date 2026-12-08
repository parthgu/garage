"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { useGarage } from "@/state/store";

/**
 * Keeps motion smooth by trading resolution for frame time.
 *
 * The canvas starts at the device pixel ratio, clamped to 2. While frames are
 * being rendered back to back (a transition, an orbit, airflow) the average
 * frame time is watched: if it stays above ~22 ms the pixel ratio steps down
 * (to 1 at the lowest), and it only creeps back up after a long run of fast
 * frames. Isolated frames - the scene renders on demand - are ignored.
 */
const WINDOW = 20; // frames per measurement
const SLOW = 1 / 45;
const FAST = 1 / 57;
const STEP = 0.25;

export function AdaptiveResolution({ ready = () => useGarage.getState().ready }: { ready?: () => boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const s = useRef({ dpr: 0, max: 0, time: 0, frames: 0, fastRuns: 0, settle: 0 });

  useFrame((state, dt) => {
    const m = s.current;
    if (m.max === 0) {
      m.max = Math.min(window.devicePixelRatio || 1, 2);
      m.dpr = state.viewport.dpr;
    }
    // not part of a continuous run, or still loading / compiling shaders
    if (dt > 0.1 || !ready()) {
      m.time = m.frames = 0;
      return;
    }
    if (m.settle > 0) {
      m.settle--; // skip the frames right after a resize: they pay for reallocating buffers
      return;
    }
    m.time += dt;
    if (++m.frames < WINDOW) return;
    const average = m.time / m.frames;
    m.time = m.frames = 0;

    if (average > SLOW && m.dpr > 1) {
      m.dpr = Math.max(1, m.dpr - STEP);
      m.fastRuns = 0;
      m.settle = 6;
      setDpr(m.dpr);
    } else if (average < FAST && m.dpr < m.max) {
      // climb back slowly, so a borderline device doesn't oscillate
      if (++m.fastRuns >= 12) {
        m.dpr = Math.min(m.max, m.dpr + STEP);
        m.fastRuns = 0;
        m.settle = 6;
        setDpr(m.dpr);
      }
    } else m.fastRuns = 0;
  });

  return null;
}
