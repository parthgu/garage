import { defaultCar } from "@/cars";
import { preloadModel } from "@/cars/preloadModel";
import { Garage } from "@/components/Garage";

/** The home page is the lineup: every car in the registry. Picking one opens it in the viewer, on this same page. */
export default function Page() {
  // the first row is on screen straight away: start on its model at once
  preloadModel(defaultCar);
  return <Garage />;
}
