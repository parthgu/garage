import type { Group } from "three";
import type { BoundCar } from "./bindModel";

/** A loaded car in the scene. */
export interface CarSlot {
  bound: BoundCar;
  /** the group holding the model and its contact shadow; every car stands at the origin */
  group: Group;
  /** lineup: 1 = still off stage, 0 = in place (the car slides in when its model arrives) */
  arrive: number;
  /** lineup: 0..1, follows hover */
  nudge: number;
  /** bumps whenever this car's geometry moved (explode), so its baked shadow can refresh */
  shadowVersion: number;
}

/**
 * The cars that have loaded, by index in the registry, and the one in the viewer.
 * Written by <Car> and the store's `open`; read imperatively by the rig, the render
 * pass, the outline, the airflow, ...
 */
export const runtime: { cars: (CarSlot | null)[]; car: BoundCar | null } = { cars: [], car: null };
