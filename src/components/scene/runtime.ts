import type { BoundCar } from "./bindModel";

/** The loaded, bound car. Set once by <Car>, read imperatively by the rig, outline, airflow, ... */
export const runtime: { car: BoundCar | null } = { car: null };
