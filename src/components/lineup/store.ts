import { create } from "zustand";

/** idle: not asked for yet, or still loading. missing: the model could not be loaded. */
export type ModelStatus = "idle" | "ready" | "missing";

interface LineupState {
  /** per car slug */
  status: Record<string, ModelStatus>;
  /** the lowest row that has been on screen so far: models load in order, a little ahead of it */
  reach: number;
  settle: (slug: string, status: ModelStatus) => void;
  setReach: (row: number) => void;
}

export const useLineup = create<LineupState>((set, get) => ({
  status: {},
  reach: 0,
  settle: (slug, status) => {
    if (get().status[slug] !== status) set((s) => ({ status: { ...s.status, [slug]: status } }));
  },
  setReach: (row) => {
    if (row > get().reach) set({ reach: row });
  },
}));
