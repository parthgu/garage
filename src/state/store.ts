import { create } from "zustand";
import { cars, infoForPart, setCurrentCar } from "@/cars";
import type { ModelCredit } from "@/cars/types";
import { runtime } from "@/components/scene/runtime";
import { stage } from "@/components/scene/stage";

/**
 * lineup  - the home page: every car, one per row; scroll and pick one
 * explore - one car in the 3D viewer: orbit it, hover/click parts, exploded view + airflow
 * inspect - camera framed on one part, rest ghosted, side panel open
 */
export type Mode = "lineup" | "explore" | "inspect";

/**
 * loading - the loading screen is up: the first cars are being downloaded and made ready to draw
 * leaving - everything is in place behind it, and it is on its way out
 * done    - gone
 */
export type Intro = "loading" | "leaving" | "done";

/** idle: not asked for yet, or still loading. missing: the model could not be loaded. */
export type ModelStatus = "idle" | "ready" | "missing";

/** What a loaded model says about itself (from its `binding.json`). */
export interface ModelMeta {
  standIn: boolean;
  name: string;
  credit: ModelCredit | null;
}

interface GarageState {
  intro: Intro;
  mode: Mode;
  /** index (in `cars`) of the car in the viewer, or the one that was there last */
  active: number;
  /** a car to open as soon as its model has loaded: a direct link to its page, or a click on a row that is still loading */
  pending: number | null;
  /** part id currently inspected (mode === "inspect") */
  focus: string | null;
  /** part id under the pointer (explore/inspect, inspectable parts only) */
  hover: string | null;
  /** exploded-view amount, 0..1 */
  explode: number;
  airflow: boolean;
  /** whole-car spec sheet open (explore mode) */
  specs: boolean;
  /** per car slug */
  status: Record<string, ModelStatus>;
  meta: Record<string, ModelMeta>;
  /** the lineup rows on screen (first..last; none until the page has been measured): models load around them, and the cars far from them are unloaded */
  rows: { first: number; last: number };
  reducedMotion: boolean;
  /** a car is on its way into the viewer or back to its row (the lineup doesn't scroll meanwhile) */
  swooping: boolean;

  /**
   * Put a car in the viewer: from the lineup (the swoop), or in place of the car that is there.
   * If its model is still loading, it opens when that has finished.
   */
  open: (index: number) => void;
  /** the first cars are ready (or have taken too long): lift the loading screen, and open the car the address asked for */
  reveal: () => void;
  introDone: () => void;
  /** straight back to the lineup, from anywhere */
  close: () => void;
  setSpecs: (open: boolean) => void;
  inspect: (partId: string) => void;
  /** one step back: inspect -> explore -> lineup */
  back: () => void;
  setHover: (partId: string | null) => void;
  setExplode: (v: number) => void;
  toggleAirflow: () => void;
  settle: (slug: string, status: ModelStatus, meta?: ModelMeta) => void;
  setRows: (first: number, last: number) => void;
  setReducedMotion: (v: boolean) => void;
  setSwooping: (v: boolean) => void;
}

const lineup = { mode: "lineup" as const, focus: null, hover: null, explode: 0, airflow: false, specs: false, pending: null };

export const useGarage = create<GarageState>((set, get) => ({
  intro: "loading",
  mode: "lineup",
  active: 0,
  pending: null,
  focus: null,
  hover: null,
  explode: 0,
  airflow: false,
  specs: false,
  status: {},
  meta: {},
  rows: { first: 0, last: -1 },
  reducedMotion: false,
  swooping: false,

  open: (index) => {
    const car = cars[index];
    if (!car || (get().mode !== "lineup" && index === get().active)) return;
    const status = get().status[car.slug] ?? "idle";
    if (status === "missing" || !runtime.cars[index] || get().intro === "loading") {
      // not there (yet), or nobody could see it: keep the wish, and make sure this car's model is being loaded
      if (status !== "missing") set({ pending: index });
      return;
    }
    // the viewer's code reads the car on show imperatively: make it this one before anything renders
    setCurrentCar(car);
    runtime.car = runtime.cars[index]!.bound;
    // a car swapped in for another starts in one piece, whatever the last one was doing
    if (get().mode !== "lineup") stage.explode = 0;
    set({ mode: "explore", active: index, pending: null, focus: null, hover: null, explode: 0, airflow: false, specs: false });
  },
  reveal: () => {
    if (get().intro !== "loading") return;
    set({ intro: "leaving" });
    const { pending } = get();
    if (pending !== null) get().open(pending);
  },
  introDone: () => set({ intro: "done" }),
  close: () => set(lineup),
  inspect: (partId) => {
    if (get().mode === "lineup" || !infoForPart(partId)) return;
    set({ mode: "inspect", focus: partId, hover: null, specs: false });
  },
  back: () => {
    const { mode } = get();
    if (mode === "inspect") set({ mode: "explore", focus: null, hover: null });
    else if (mode === "explore" && get().specs) set({ specs: false });
    else if (mode === "explore") set(lineup);
  },
  setSpecs: (specs) => {
    if (get().mode === "explore") set({ specs });
  },
  setHover: (partId) => {
    if (get().hover !== partId) set({ hover: partId });
  },
  setExplode: (v) => set({ explode: Math.min(1, Math.max(0, v)) }),
  toggleAirflow: () => set((s) => ({ airflow: !s.airflow })),
  settle: (slug, status, meta) => {
    if (get().status[slug] !== status)
      set((s) => ({ status: { ...s.status, [slug]: status }, meta: meta ? { ...s.meta, [slug]: meta } : s.meta }));
    // a car that was waiting for its model
    const { pending } = get();
    if (pending !== null && cars[pending]?.slug === slug) {
      if (status === "ready") get().open(pending);
      else if (status === "missing") set({ pending: null });
    }
  },
  setRows: (first, last) => {
    const { rows } = get();
    if (rows.first !== first || rows.last !== last) set({ rows: { first, last } });
  },
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setSwooping: (swooping) => {
    if (get().swooping !== swooping) set({ swooping });
  },
}));

/** how many rows beyond the screen a model is loaded ahead of time: it is usually there before its row scrolls in */
export const LOAD_AHEAD = 1;

/** How many rows a car's row is from the screen (0: on it). */
export const rowsAway = (rows: GarageState["rows"], i: number) => (i < rows.first ? rows.first - i : i > rows.last ? i - rows.last : 0);

/** The cars the loading screen waits for: the rows on screen, and the ones the first bit of scrolling brings in. */
export function firstCars(rows: GarageState["rows"]) {
  return rows.last < 0 ? [] : [...cars.keys()].filter((i) => rowsAway(rows, i) <= LOAD_AHEAD);
}

/** What the model of the car in the viewer says about itself. */
export const useActiveMeta = () => useGarage((s) => s.meta[cars[s.active].slug]);
