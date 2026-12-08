import type { Metadata } from "next";
import { defaultCar } from "@/cars";
import { carMetadata } from "@/cars/metadata";
import { Experience } from "@/components/Experience";

export const metadata: Metadata = carMetadata(defaultCar);

/** The home page is the first car in the registry. */
export default function Page() {
  return <Experience slug={defaultCar.slug} />;
}
