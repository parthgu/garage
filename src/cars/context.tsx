"use client";

import { useGarage } from "@/state/store";
import { cars } from ".";

/** The car in the viewer (or the one that was there last). Safe in components that are prerendered. */
export function useCar() {
  return cars[useGarage((s) => s.active)];
}
