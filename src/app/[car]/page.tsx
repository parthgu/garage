import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { carBySlug, cars } from "@/cars";
import { carMetadata } from "@/cars/metadata";
import { modelSources, preloadModels } from "@/cars/models";
import { Garage } from "@/components/Garage";

/** Only the cars in the registry exist; anything else is a 404. */
export const dynamicParams = false;

/** One statically generated address per car in the registry. */
export function generateStaticParams() {
  return cars.map((car) => ({ car: car.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[car]">): Promise<Metadata> {
  const car = carBySlug((await params).car);
  return car ? carMetadata(car) : {};
}

export default async function Page({ params }: PageProps<"/[car]">) {
  const { car: slug } = await params;
  const car = carBySlug(slug);
  if (!car) notFound();
  // the car this address opens: start on its model at once
  const models = modelSources();
  preloadModels(models, [car.slug]);
  // the same page as the lineup, opened on this car
  return <Garage initial={slug} models={models} />;
}
