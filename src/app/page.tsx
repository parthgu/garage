import { cars } from "@/cars";
import { modelSources, preloadModels } from "@/cars/models";
import { Garage } from "@/components/Garage";

/** The home page is the lineup: every car in the registry. Picking one opens it in the viewer, on this same page. */
export default function Page() {
  const models = modelSources();
  // the first two rows are on screen, whatever its size: start on their models at once
  preloadModels(
    models,
    cars.slice(0, 2).map((car) => car.slug),
  );
  return <Garage models={models} />;
}
