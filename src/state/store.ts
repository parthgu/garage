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

/** idle: not asked for yet, or still loading. missing: the model could not be loaded. */
export type ModelStatus = "idle" | "ready" | "missing";

/** What a loaded model says about itself (from its `binding.json`). */
export interface ModelMeta {
  standIn: boolean;
  name: string;
  credit: ModelCredit | null;
}

interface GarageState {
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
  /** the lineup rows on screen (first..last): models load around them, and the cars far from them are unloaded */
  rows: { first: number; last: number };
  reducedMotion: boolean;
  /** a car is on its way into the viewer or back to its row (the lineup doesn't scroll meanwhile) */
  swooping: boolean;

  /**
   * Put a car in the viewer: from the lineup (the swoop), or in place of the car that is there.
   * If its model is still loading, it opens when that has finished.
   */
  open: (index: number) => void;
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
  rows: { first: 0, last: 0 },
  reducedMotion: false,
  swooping: false,

  open: (index) => {
    const car = cars[index];
    if (!car || (get().mode !== "lineup" && index === get().active)) return;
    const status = get().status[car.slug] ?? "idle";
    if (status === "missing" || !runtime.cars[index]) {
      // not there (yet): keep the wish, and make sure this car's model is being loaded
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

/** What the model of the car in the viewer says about itself. */
export const useActiveMeta = () => useGarage((s) => s.meta[cars[s.active].slug]);
