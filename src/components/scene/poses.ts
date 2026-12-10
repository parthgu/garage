import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { cars, getCar } from "@/cars";
import { useGarage } from "@/state/store";
import { facing, type LineupLayout, rowLayout, rowTop, rowTravel } from "../lineup/layout";
import { partCenter } from "./bindModel";
import { runtime } from "./runtime";
import { stage } from "./stage";
import { stagingFor } from "./staging";

/**
 * Every camera in the app is one of these: a spherical position around a target,
 * plus a shift of the picture. A lineup row, the viewer's opening view and a
 * framed part are all poses, so going from one to another is a tween between two
 * sets of numbers.
 */
export interface Pose {
  /** azimuth around +Y: 0 = camera on +Z (looking at the car's right flank), PI/2 = dead ahead of the nose */
  az: number;
  /** polar angle from +Y, 0 = straight overhead */
  pol: number;
  r: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  /** principal-point shift as a fraction of the viewport: moves the picture without changing the perspective */
  sx: number;
  sy: number;
}

export const POSE_KEYS = ["az", "pol", "r", "tx", "ty", "tz", "fov", "sx", "sy"] as const;
export const POL_MIN = 0.03;
export const POL_MAX = MathUtils.degToRad(84);
const DEG = Math.PI / 180;

/** width of the inspect panel on wide screens / height of the sheet on narrow ones (px) */
export const PANEL_WIDTH = 400;
export const isNarrow = (w: number) => w < 760;

// ---- lineup -------------------------------------------------------------------------

/** lineup camera: looking very slightly down on the car's flank */
const LINEUP_ELEVATION = 0.1; // radians above the horizon
/** ...from far enough away that the profile is nearly flat */
const LINEUP_DISTANCE = 16;
/** how far a car rolls forward while its row scrolls through the viewport, metres per screen of travel */
const DRIVE = 0.7;
/** ...and when its row is hovered */
const NUDGE = 0.16;
/** where a car comes in from when its model arrives, metres behind its place */
const ARRIVE = 7;

/**
 * The camera of lineup row `index`. A car on the left is seen from its right, nose
 * pointing right; a car on the right from its left. The picture is shifted so the car
 * stands where the row is on screen, which keeps the pure side profile wherever that is.
 */
export function rowPose(index: number, lineup: LineupLayout, scroll: number, w: number, h: number, still: boolean): Pose {
  const layout = rowLayout(lineup, cars[index]);
  const slot = runtime.cars[index];
  const side = facing(index);
  const half = slot ? slot.bound.bounds.max.x : 2.4;
  // where the car's place (centre, on the ground) belongs on screen
  const ox = side > 0 ? layout.noseX - half * layout.ppm : w - layout.noseX + half * layout.ppm;
  const oy = rowTop(layout, index, scroll) + layout.groundY;
  // the car rolls forward (towards its nose, +X) a little; seen from the camera, that is the target moving back
  const drive = still ? 0 : -rowTravel(layout, index, scroll, h) * DRIVE + (slot?.nudge ?? 0) * NUDGE;
  return {
    az: side > 0 ? 0 : Math.PI,
    pol: Math.PI / 2 - LINEUP_ELEVATION,
    r: LINEUP_DISTANCE,
    tx: -(drive - (slot?.arrive ?? 0) * ARRIVE),
    ty: 0,
    tz: 0,
    // one scale for every car: the field of view that makes a metre `ppm` pixels at the car
    fov: (2 * Math.atan(h / (2 * LINEUP_DISTANCE * layout.ppm))) / DEG,
    sx: 0.5 - ox / w,
    sy: 0.5 - oy / h,
  };
}

// ---- viewer -------------------------------------------------------------------------

/** the viewer opens on a front three-quarter view: this far round from the flank towards the nose */
const OPENING_AZIMUTH = 50 * DEG;
const OPENING_POLAR = 76 * DEG;

/**
 * The viewer's opening view: a front three-quarter, from the side the car showed in the
 * lineup. A car that stood on the left (seen from its right) is approached past its
 * front-right headlight; a car that stood on the right, past its front-left one.
 */
export function explorePose(w: number, h: number, sheet = false): Pose {
  const fov = 30;
  const tan = Math.tan((fov * DEG) / 2);
  const narrow = isNarrow(w);
  const portrait = w / h < 0.8;
  const car = getCar();
  const [LENGTH, WIDTH, HEIGHT] = car.dimensions;
  const { headroom } = stagingFor(car);
  // leave room for the spec sheet when it is open
  const freeW = sheet && !narrow ? w - PANEL_WIDTH : w;
  const freeH = sheet && narrow ? h * 0.54 : h;
  // how wide the car is from there, and how much of the free space it may take
  const span = LENGTH * Math.cos(OPENING_AZIMUTH) + WIDTH * Math.sin(OPENING_AZIMUTH);
  const r = Math.max(span / (portrait ? 0.88 : 0.56) / (2 * tan * (freeW / h)), (HEIGHT + headroom) / 0.46 / (2 * tan * (freeH / h)));
  const side = facing(useGarage.getState().active);
  return {
    az: side > 0 ? OPENING_AZIMUTH : Math.PI - OPENING_AZIMUTH,
    pol: OPENING_POLAR,
    r,
    tx: 0,
    ty: HEIGHT * 0.42,
    tz: 0,
    fov,
    sx: sheet && !narrow ? PANEL_WIDTH / 2 / w : 0,
    // a touch high: the controls sit along the bottom
    sy: sheet && narrow ? 0.23 : 0.035,
  };
}

const tmp = new Vector3();

export function inspectPose(partId: string, w: number, h: number): Pose | null {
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

// ---- applying a pose ----------------------------------------------------------------

/** Distance from `target` along `dir` at which a ray leaves the (inflated) bounds of the car in the viewer. */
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

/**
 * Put the camera in a pose. With `guard`, it is also kept out of the car and above
 * the floor (the viewer: the user steers the camera there).
 */
export function applyPose(camera: PerspectiveCamera, p: Pose, w: number, h: number, guard = false) {
  let pol = p.pol;
  let r = p.r;
  target.set(p.tx, p.ty, p.tz);
  dir.set(Math.sin(pol) * Math.sin(p.az), Math.cos(pol), Math.sin(pol) * Math.cos(p.az));
  if (guard) {
    r = Math.max(r, exitDistance(target, dir) + 0.2);
    const minY = 0.14;
    if (target.y + dir.y * r < minY) {
      pol = Math.acos(MathUtils.clamp((minY - target.y) / r, -1, 1));
      dir.set(Math.sin(pol) * Math.sin(p.az), Math.cos(pol), Math.sin(pol) * Math.cos(p.az));
    }
  }
  camera.position.copy(target).addScaledVector(dir, r);
  camera.up.set(0, 1, 0);
  camera.lookAt(target);
  if (camera.fov !== p.fov) camera.fov = p.fov;
  camera.near = Math.max(0.05, r * 0.02);
  camera.far = r + 220;
  if (Math.abs(p.sx) > 1e-4 || Math.abs(p.sy) > 1e-4) camera.setViewOffset(w, h, p.sx * w, p.sy * h, w, h);
  else if (camera.view?.enabled) camera.clearViewOffset();
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
