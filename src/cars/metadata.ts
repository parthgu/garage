import type { Metadata } from "next";
import { SITE_TITLE } from "@/site";
import type { CarManifest } from "./types";

/** The page title while a car is in the viewer. */
export const carTitle = (car: CarManifest) => `${SITE_TITLE} - ${car.modelYear} ${car.fullName}`;

export function carMetadata(car: CarManifest): Metadata {
  return {
    title: carTitle(car),
    description: `Look at the ${car.fullName} (${car.chassis}), then take it apart: orbit it, explode it, watch the air move over it and inspect how each part works.`,
  };
}
