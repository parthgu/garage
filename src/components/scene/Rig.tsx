"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { useGarage } from "@/state/store";
import { lineupLayout } from "../lineup/layout";
import { partCenter } from "./bindModel";
import { applyPose, explorePose, inspectPose, POL_MAX, POL_MIN, type Pose, POSE_KEYS, rowPose } from "./poses";
import { runtime } from "./runtime";
import { stage } from "./stage";

/**
 * The viewer's camera controller.
 *
 * In the lineup the camera belongs to the render pass, which draws every row with
 * its own pose. Picking a car hands the camera over to this rig: it starts from
 * that row's pose and tweens (GSAP - the "swoop") to the viewer's opening view, so
 * the car you clicked is the car you end up orbiting. In explore/inspect, dragging
 * edits a goal pose that the camera eases towards. Going back tweens to the row
 * again. Everything renders on demand: the rig asks for another frame only while
 * something is still moving.
 */

export const SWOOP_SECONDS = 1.05;
const SWOOP_EASE = "power3.inOut";

/** The camera of the car in the viewer, for the render pass to (re)apply. Null in the lineup. */
export const rig: { apply: (() => void) | null } = { apply: null };

const target = new Vector3();

export function Rig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  const mode = useGarage((s) => s.mode);
  const focus = useGarage((s) => s.focus);
  const active = useGarage((s) => s.active);
  const reducedMotion = useGarage((s) => s.reducedMotion);
  const specs = useGarage((s) => s.specs);

  const pose = useRef<Pose>(explorePose(size.width, size.height));
  const goal = useRef<Pose>(explorePose(size.width, size.height));
  const tween = useRef<gsap.core.Tween | null>(null);
  const wasLineup = useRef(true);
  /** on the way back to the lineup: where the camera set off from, and how far it is (eased, 0..1) */
  const home = useRef<{ from: Pose; t: number } | null>(null);

  /** the pose of the active car's row in the lineup, as it is right now */
  const row = (w: number, h: number) =>
    rowPose(useGarage.getState().active, lineupLayout(w, h), stage.scroller?.scrollTop ?? 0, w, h, useGarage.getState().reducedMotion);

  // ---- transitions between modes ------------------------------------------------
  useEffect(() => {
    const { width: w, height: h } = size;
    const p = pose.current;
    const toLineup = mode === "lineup";
    const fromLineup = wasLineup.current;
    wasLineup.current = toLineup;
    if (toLineup && fromLineup) return; // nothing is open: the render pass has the camera

    // leaving the lineup: start exactly where that row's camera is
    if (fromLineup) Object.assign(p, row(w, h));
    const dest = toLineup
      ? row(w, h)
      : mode === "inspect" && focus
        ? (inspectPose(focus, w, h) ?? explorePose(w, h))
        : explorePose(w, h, specs);

    // take the short way round
    dest.az = p.az + MathUtils.euclideanModulo(dest.az - p.az + Math.PI, Math.PI * 2) - Math.PI;

    const swoop = toLineup ? 0 : 1;
    const toViewerOrBack = fromLineup || toLineup;
    const duration = reducedMotion ? 0 : toViewerOrBack ? SWOOP_SECONDS : 0.8;

    tween.current?.kill();
    home.current = null;
    gsap.killTweensOf(stage, "swoop");
    Object.assign(goal.current, dest);
    const setSwooping = useGarage.getState().setSwooping;
    if (duration === 0) {
      Object.assign(p, dest);
      stage.swoop = swoop;
      stage.transitioning = false;
      setSwooping(false);
      invalidate();
      return;
    }
    stage.transitioning = true;
    setSwooping(toViewerOrBack);
    const ease = toViewerOrBack ? SWOOP_EASE : "power3.out";
    gsap.to(stage, { swoop, duration, ease });
    const done = () => {
      home.current = null;
      stage.swoop = swoop;
      stage.transitioning = false;
      setSwooping(false);
      invalidate();
    };
    // Aim at where the row is on every frame (see the frame loop), not where it was when the car
    // set off: the page can still move under it (a resize, or a scroll that was already coasting).
    if (toLineup) {
      home.current = { from: { ...p }, t: 0 };
      tween.current = gsap.to(home.current, { t: 1, duration, ease, onUpdate: invalidate, onComplete: done });
    } else {
      tween.current = gsap.to(p, { ...dest, duration, ease, onUpdate: invalidate, onComplete: done });
    }
    // size is read at transition time on purpose; resizes are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focus, specs, active, reducedMotion, invalidate]);

  // ---- on-demand rendering: any UI state change (slider, toggles, hover) asks for a frame ----
  useEffect(() => {
    stage.invalidate = invalidate;
    const unsubscribe = useGarage.subscribe(() => invalidate());
    return () => {
      unsubscribe();
      stage.invalidate = null;
    };
  }, [invalidate]);

  // ---- resize: re-fit the current mode's framing ----------------------------------
  useEffect(() => {
    const { mode, focus, specs } = useGarage.getState();
    const { width: w, height: h } = size;
    if (stage.transitioning || mode === "lineup") return;
    const base = mode === "inspect" && focus ? inspectPose(focus, w, h) : explorePose(w, h, specs);
    if (base) {
      goal.current.sx = base.sx;
      goal.current.sy = base.sy;
      if (mode === "explore") goal.current.r = Math.max(goal.current.r, base.r * 0.5);
    }
    invalidate();
  }, [size, invalidate]);

  // ---- input: orbit, zoom -----------------------------------------------------------
  useEffect(() => {
    const el = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;

    const interactive = () => useGarage.getState().mode !== "lineup" && !stage.transitioning;

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev || !interactive()) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;
      const g = goal.current;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) g.r *= pinch / d;
        pinch = d;
        stage.dragging = true;
      } else {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved < 5) return;
        if (!stage.dragging) {
          stage.dragging = true;
          el.setPointerCapture(e.pointerId);
          el.style.cursor = "grabbing";
          useGarage.getState().setHover(null);
        }
        const speed = (Math.PI * 1.15) / Math.min(window.innerWidth, 1100);
        g.az -= dx * speed;
        g.pol -= dy * speed;
      }
      invalidate();
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (pointers.size === 0 && stage.dragging) {
        // let the click handlers see that this was a drag, then release
        requestAnimationFrame(() => {
          stage.dragging = false;
        });
        el.style.cursor = "";
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!interactive()) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      goal.current.r *= Math.exp(MathUtils.clamp(dy, -120, 120) * 0.0016);
      invalidate();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [gl, invalidate]);

  // ---- per frame ----------------------------------------------------------------------
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const state = useGarage.getState();
    // in the lineup, with nothing on its way in or out, there is no viewer camera
    if (state.mode === "lineup" && !stage.transitioning && stage.swoop === 0) {
      rig.apply = null;
      return;
    }
    const p = pose.current;
    const g = goal.current;
    let moving = false;

    if (!stage.transitioning && state.mode !== "lineup") {
      // inspected parts move with the exploded view: keep them framed
      if (state.mode === "inspect" && state.focus) {
        const part = runtime.car?.parts.get(state.focus);
        if (part) {
          const c = partCenter(part, stage.explode, target);
          g.tx = c.x;
          g.ty = c.y;
          g.tz = c.z;
        }
      }
      g.pol = MathUtils.clamp(g.pol, POL_MIN, POL_MAX);
      const base = explorePose(size.width, size.height).r;
      g.r = MathUtils.clamp(g.r, state.mode === "inspect" ? 0.35 : base * 0.4, base * 1.5);
      for (const k of POSE_KEYS) {
        const next = MathUtils.damp(p[k], g[k], 13, dt);
        if (Math.abs(next - g[k]) > 1e-4) moving = true;
        p[k] = Math.abs(next - g[k]) > 1e-5 ? next : g[k];
      }
    }

    // on the way back: from where the camera set off to the row as it is now
    const back = home.current;
    if (back) {
      const to = row(size.width, size.height);
      to.az = back.from.az + MathUtils.euclideanModulo(to.az - back.from.az + Math.PI, Math.PI * 2) - Math.PI;
      for (const k of POSE_KEYS) p[k] = back.from[k] + (to[k] - back.from[k]) * back.t;
    }

    // the user steers in the viewer, so the camera is kept out of the car and above the floor;
    // the first half of the way in (and the second half of the way out) follows the tween as it is
    const guard = stage.swoop > 0.5;
    rig.apply = () => applyPose(camera, p, size.width, size.height, guard);
    rig.apply();

    // airflow is the one thing that animates on its own: keep rendering only while it is on
    if (moving || stage.transitioning || (state.airflow && !state.reducedMotion)) invalidate();
  }, -1);

  return null;
}
