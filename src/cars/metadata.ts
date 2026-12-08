import type { Metadata } from "next";
import type { CarManifest } from "./types";

export function carMetadata(car: CarManifest): Metadata {
  return {
    title: `Garage - ${car.modelYear} ${car.fullName}`,
    description: `Look at the ${car.fullName} (${car.chassis}), then take it apart: orbit it, explode it, watch the air move over it and inspect how each part works.`,
  };
}
