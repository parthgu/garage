import { create } from "zustand";
import { infoForPart } from "@/cars";
import type { ModelCredit } from "@/cars/types";

/**
 * hero    - side profile, giant type, parallax
 * explore - orbit the car, hover/click parts, exploded view + airflow
 * inspect - camera framed on one part, rest ghosted, side panel open
 */
export type Mode = "hero" | "explore" | "inspect";

interface GarageState {
  mode: Mode;
  /** part id currently inspected (mode === "inspect") */
  focus: string | null;
  /** part id under the pointer (explore/inspect, inspectable parts only) */
  hover: string | null;
  /** exploded-view amount, 0..1 */
  explode: number;
  airflow: boolean;
  /** whole-car spec sheet open (explore mode) */
  specs: boolean;
  /** model + binding loaded and first frame drawn */
  ready: boolean;
  /** 0..1 model download progress */
  progress: number;
  /** true when the loaded model is a temporary stand-in */
  standIn: boolean;
  modelName: string;
  credit: ModelCredit | null;
  /** set when the car's model could not be loaded (e.g. a local-only GLB that is not present) */
  modelError: string | null;
  reducedMotion: boolean;

  enterExplore: () => void;
  setSpecs: (open: boolean) => void;
  inspect: (partId: string) => void;
  /** one step back: inspect -> explore -> hero */
  back: () => void;
  setHover: (partId: string | null) => void;
  setExplode: (v: number) => void;
  toggleAirflow: () => void;
  setReady: (meta: { standIn: boolean; modelName: string; credit: ModelCredit | null }) => void;
  setProgress: (p: number) => void;
  setReducedMotion: (v: boolean) => void;
}

export const useGarage = create<GarageState>((set, get) => ({
  mode: "hero",
  focus: null,
  hover: null,
  explode: 0,
  airflow: false,
  specs: false,
  ready: false,
  progress: 0,
  standIn: false,
  modelName: "",
  credit: null,
  modelError: null,
  reducedMotion: false,

  enterExplore: () => {
    if (get().ready && get().mode === "hero") set({ mode: "explore", hover: null });
  },
  inspect: (partId) => {
    if (get().mode === "hero" || !infoForPart(partId)) return;
    set({ mode: "inspect", focus: partId, hover: null, specs: false });
  },
  back: () => {
    const { mode } = get();
    if (mode === "inspect") set({ mode: "explore", focus: null, hover: null });
    else if (mode === "explore" && get().specs) set({ specs: false });
    else if (mode === "explore") set({ mode: "hero", hover: null, explode: 0, airflow: false });
  },
  setSpecs: (specs) => {
    if (get().mode === "explore") set({ specs });
  },
  setHover: (partId) => {
    if (get().hover !== partId) set({ hover: partId });
  },
  setExplode: (v) => set({ explode: Math.min(1, Math.max(0, v)) }),
  toggleAirflow: () => set((s) => ({ airflow: !s.airflow })),
  setReady: ({ standIn, modelName, credit }) => set({ ready: true, progress: 1, standIn, modelName, credit }),
  setProgress: (progress) => set({ progress }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
}));
