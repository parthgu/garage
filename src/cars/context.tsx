"use client";

import { createContext, useContext } from "react";
import { defaultCar } from ".";
import type { CarManifest } from "./types";

const CarContext = createContext<CarManifest>(defaultCar);

export const CarProvider = CarContext.Provider;

/** The car this page shows. Safe in components that are prerendered. */
export function useCar() {
  return useContext(CarContext);
}
