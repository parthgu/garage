"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { getCar } from "@/cars";
import { HERO_ELEVATION, heroFraming } from "../heroLayout";
import { useGarage } from "@/state/store";
import { partCenter } from "./bindModel";
import { runtime } from "./runtime";
import { frameListeners, stage } from "./stage";

/**
 * The one and only camera controller.
 *
 * The camera is described by a spherical pose around a target. Mode changes
 * tween the pose with GSAP (the "swoop"); in explore/inspect, dragging edits a
 * goal pose that the camera eases towards. Everything renders on demand: the
 * rig asks for another frame only while something is still moving.
 */

interface Pose {
  /** azimuth around +Y, 0 = camera on +Z (the hero side) */
  az: number;
  /** polar angle from +Y, 0 = straight overhead */
  pol: number;
  r: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  /** principal-point shift as a fraction of the viewport (keeps the subject clear of UI panels) */
  sx: number;
  sy: number;
}

const POSE_KEYS = ["az", "pol", "r", "tx", "ty", "tz", "fov", "sx", "sy"] as const;
const POL_MIN = 0.03;
const POL_MAX = MathUtils.degToRad(84);
const DEG = Math.PI / 180;

export const SWOOP_SECONDS = 0.95;
const SWOOP_EASE = "power3.inOut";

/** width of the inspect panel on wide screens / height of the sheet on narrow ones (px) */
export const PANEL_WIDTH = 400;
export const isNarrow = (w: number) => w < 760;

export function heroPose(w: number, h: number): Pose {
  const aspect = w / h;
  const fov = 20;
  const { fill, ground } = heroFraming(aspect);
  const [LENGTH] = getCar().dimensions;
  const visibleWidth = LENGTH / fill;
  return {
    az: 0,
    // a few degrees above the horizon, looking at the ground under the car...
    pol: Math.PI / 2 - HERO_ELEVATION,
    r: visibleWidth / (2 * Math.tan((fov * DEG) / 2) * aspect),
    tx: 0,
    ty: 0,
    tz: 0,
    fov,
    sx: 0,
    // ...and the picture is shifted (not the camera) to put the ground line where the layout wants it
    sy: -(0.5 - ground),
  };
}

function explorePose(w: number, h: number, sheet = false): Pose {
  const aspect = w / h;
  const fov = 30;
  const tan = Math.tan((fov * DEG) / 2);
  const portrait = aspect < 0.8;
  const narrow = isNarrow(w);
  const [LENGTH, WIDTH] = getCar().dimensions;
  // leave room for the spec sheet when it is open
  const freeW = sheet && !narrow ? w - PANEL_WIDTH : w;
  const freeH = sheet && narrow ? h * 0.54 : h;
  // top-down; on portrait screens turn the car nose-up so it fills the height
  const r = portrait
    ? Math.max(LENGTH / 0.6 / (2 * tan * (freeH / h)), WIDTH / 0.5 / (2 * tan * aspect))
    : Math.max(LENGTH / 0.5 / (2 * tan * aspect * (freeW / w)), WIDTH / 0.3 / (2 * tan));
  return {
    az: portrait ? -Math.PI / 2 : 0,
    pol: POL_MIN,
    r,
    tx: 0,
    ty: 0.5,
    tz: 0,
    fov,
    sx: sheet && !narrow ? PANEL_WIDTH / 2 / w : 0,
    sy: sheet && narrow ? 0.23 : portrait ? 0.04 : 0.02,
  };
}

const tmp = new Vector3();

function inspectPose(partId: string, w: number, h: number): Pose | null {
  const part = runtime.car?.parts.get(partId);
  if (!part || part.meshes.length === 0) return null;
  const narrow = isNarrow(w);
  const fov = 30;
  // the part has to fit in what's left of the viewport next to / above the panel
  const freeW = narrow ? w : w - PANEL_WIDTH;
  const freeH = narrow ? h * 0.52 : h;
  const vHalf = Math.atan(Math.tan((fov * DEG) / 2) * (freeH / h));
  const hHalf = Math.atan(Math.tan((fov * DEG) / 2) * (freeW / h));
  const fit = part.radius / Math.sin(Math.min(vHalf, hHalf));
  const dir = tmp.set(...(part.def.viewDir ?? [1, 0.5, 1])).normalize();
  const c = partCenter(part, stage.explode);
  return {
    az: Math.atan2(dir.x, dir.z),
    pol: MathUtils.clamp(Math.acos(dir.y), POL_MIN, POL_MAX),
    r: fit * (part.def.viewDistance ?? 1.25),
    tx: c.x,
    ty: c.y,
    tz: c.z,
    fov,
    sx: narrow ? 0 : PANEL_WIDTH / 2 / w,
    sy: narrow ? 0.23 : 0,
  };
}

/** Distance from `target` along `dir` at which a ray leaves the (inflated) car bounds. */
function exitDistance(target: Vector3, dir: Vector3) {
  const b = runtime.car?.bounds;
  if (!b) return 0;
  const pad = 0.28;
  let t = Infinity;
  for (const axis of ["x", "y", "z"] as const) {
    const d = dir[axis];
    if (Math.abs(d) < 1e-6) continue;
    const plane = d > 0 ? b.max[axis] + pad : b.min[axis] - pad;
    t = Math.min(t, (plane - target[axis]) / d);
  }
  return Number.isFinite(t) ? Math.max(0, t) : 0;
}

const target = new Vector3();
const dir = new Vector3();
const right = new Vector3();

/** hero parallax: how far the car shifts at full pointer deflection (metres), and the pivot depth behind it */
const PARALLAX_CAR = 0.26;
const PARALLAX_PIVOT = 10.5;

export function Rig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  const mode = useGarage((s) => s.mode);
  const focus = useGarage((s) => s.focus);
  const ready = useGarage((s) => s.ready);
  const reducedMotion = useGarage((s) => s.reducedMotion);
  const specs = useGarage((s) => s.specs);

  const pose = useRef<Pose>(heroPose(size.width, size.height));
  const goal = useRef<Pose>(heroPose(size.width, size.height));
  const tween = useRef<gsap.core.Tween | null>(null);
  const first = useRef(true);

  // ---- transitions between modes ------------------------------------------------
  useEffect(() => {
    const { width: w, height: h } = size;
    const dest =
      mode === "hero"
        ? heroPose(w, h)
        : mode === "inspect" && focus
          ? (inspectPose(focus, w, h) ?? explorePose(w, h))
          : explorePose(w, h, specs);

    // take the short way round
    const p = pose.current;
    dest.az = p.az + MathUtils.euclideanModulo(dest.az - p.az + Math.PI, Math.PI * 2) - Math.PI;

    const swoop = mode === "hero" ? 0 : 1;
    const instant = first.current || reducedMotion;
    first.current = false;
    const toHeroOrBack = swoop !== Math.round(stage.swoop);
    const duration = instant ? 0 : toHeroOrBack ? SWOOP_SECONDS : 0.8;

    tween.current?.kill();
    gsap.killTweensOf(stage, "swoop");
    Object.assign(goal.current, dest);
    if (duration === 0) {
      Object.assign(p, dest);
      stage.swoop = swoop;
      stage.transitioning = false;
      invalidate();
      return;
    }
    stage.transitioning = true;
    const ease = toHeroOrBack ? SWOOP_EASE : "power3.out";
    gsap.to(stage, { swoop, duration, ease });
    tween.current = gsap.to(p, {
      ...dest,
      duration,
      ease,
      onUpdate: invalidate,
      onComplete: () => {
        stage.transitioning = false;
        invalidate();
      },
    });
    // size is read at transition time on purpose; resizes are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focus, specs, ready, reducedMotion, invalidate]);

  // ---- on-demand rendering: any UI state change (slider, toggles, hover) asks for a frame ----
  useEffect(() => useGarage.subscribe(() => invalidate()), [invalidate]);

  // ---- resize: re-fit the current mode's framing ----------------------------------
  useEffect(() => {
    const { mode, focus, specs } = useGarage.getState();
    const { width: w, height: h } = size;
    if (stage.transitioning) return;
    if (mode === "hero") {
      Object.assign(pose.current, heroPose(w, h));
      Object.assign(goal.current, pose.current);
    } else {
      const base = mode === "inspect" && focus ? inspectPose(focus, w, h) : explorePose(w, h, specs);
      if (base) {
        goal.current.sx = base.sx;
        goal.current.sy = base.sy;
        if (mode === "explore") goal.current.r = Math.max(goal.current.r, base.r * 0.5);
      }
    }
    invalidate();
  }, [size, invalidate]);

  // ---- input: parallax, orbit, zoom -------------------------------------------------
  useEffect(() => {
    const el = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;

    const interactive = () => useGarage.getState().mode !== "hero" && !stage.transitioning;

    const onWindowMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      if (useGarage.getState().mode === "hero") invalidate();
    };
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
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (useGarage.getState().mode === "hero") {
        if (useGarage.getState().reducedMotion) return;
        stage.scroll = MathUtils.clamp(stage.scroll + dy * 0.0012, -1, 1);
      } else if (interactive()) {
        goal.current.r *= Math.exp(MathUtils.clamp(dy, -120, 120) * 0.0016);
      }
      invalidate();
    };

    window.addEventListener("pointermove", onWindowMove);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onWindowMove);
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
    const p = pose.current;
    const g = goal.current;
    let moving = false;

    if (!stage.transitioning) {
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
      if (state.mode !== "hero") {
        g.pol = MathUtils.clamp(g.pol, POL_MIN, POL_MAX);
        const base = explorePose(size.width, size.height).r;
        g.r = MathUtils.clamp(g.r, state.mode === "inspect" ? 0.35 : base * 0.36, base * 1.35);
      }
      for (const k of POSE_KEYS) {
        const next = MathUtils.damp(p[k], g[k], 13, dt);
        if (Math.abs(next - g[k]) > 1e-4) moving = true;
        p[k] = Math.abs(next - g[k]) > 1e-5 ? next : g[k];
      }
    }

    // parallax + scroll impulse (hero only; fades out with the swoop)
    const hero = 1 - stage.swoop;
    const px = state.reducedMotion ? 0 : stage.pointer.x;
    const py = state.reducedMotion ? 0 : stage.pointer.y;
    stage.parallax.x = MathUtils.damp(stage.parallax.x, px, 4.5, dt);
    stage.parallax.y = MathUtils.damp(stage.parallax.y, py, 4.5, dt);
    stage.scroll = MathUtils.damp(stage.scroll, 0, 3.2, dt);
    if (hero > 0.001) {
      if (Math.abs(stage.parallax.x - px) + Math.abs(stage.parallax.y - py) > 0.0015 || Math.abs(stage.scroll) > 0.0015) moving = true;
    }

    const az = p.az;
    let pol = p.pol;
    let r = p.r * (1 + stage.scroll * 0.035 * hero);

    target.set(p.tx, p.ty, p.tz);
    dir.set(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az));
    if (state.mode !== "hero" || stage.swoop > 0.5) {
      // never inside the car, never under the floor
      r = Math.max(r, exitDistance(target, dir) + 0.2);
      const minY = 0.14;
      if (target.y + dir.y * r < minY) {
        pol = Math.acos(MathUtils.clamp((minY - target.y) / r, -1, 1));
        dir.set(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az));
      }
    }

    camera.position.copy(target).addScaledVector(dir, r);
    camera.up.set(0, 1, 0);
    if (hero > 0.001) {
      // Layered parallax. The camera slides sideways and turns back a little, as if
      // pivoting about a point well behind the scene: the car (front layer) shifts the
      // most on screen and turns a couple of degrees. The DOM layers behind it - giant
      // word, then the faded edge text - follow the same pointer by smaller amounts.
      const tx = stage.parallax.x * PARALLAX_CAR * hero;
      const ty = stage.parallax.y * PARALLAX_CAR * 0.3 * hero;
      const lead = 1 + r / PARALLAX_PIVOT;
      right.set(Math.cos(az), 0, -Math.sin(az));
      camera.position.addScaledVector(right, tx * lead);
      camera.position.y = Math.max(0.2, camera.position.y + ty * lead);
      target.addScaledVector(right, tx);
      target.y += ty;
    }
    camera.lookAt(target);
    if (camera.fov !== p.fov) camera.fov = p.fov;
    camera.near = Math.max(0.05, r * 0.02);
    camera.far = r + 220;
    const { width: w, height: h } = size;
    if (Math.abs(p.sx) > 1e-4 || Math.abs(p.sy) > 1e-4) camera.setViewOffset(w, h, p.sx * w, p.sy * h, w, h);
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // airflow is the one thing that animates on its own: keep rendering only while it is on
    if (moving || stage.transitioning || (state.airflow && !state.reducedMotion)) invalidate();

    // DOM layers that move with the scene
    for (const listener of frameListeners) listener();
  }, -1);

  return null;
}
