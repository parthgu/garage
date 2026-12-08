import type { PartInfo, Spec, Vec3 } from "../types";

/**
 * Inspect-panel copy and spec callouts for the Mercedes-AMG GT4 race car.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. The data sheet is the 2020 edition's
 * (model year 2020, the version Mercedes-AMG published a full table for);
 * the 2017 launch text is used for what the 2020 release does not describe.
 * Most performance figures depend on the Balance of Performance (BoP) a series
 * sets, and the notes keep Mercedes-AMG's own "up to" / "under" / "over" wording.
 *
 * Source ids:
 *   amg-gt4-2017   Daimler press kit chapter "Mercedes-AMG GT4: A new class of customer
 *                  racing performance" (2017 launch)
 *   amg-gt4-2020   Mercedes-AMG Customer Racing, "Mercedes-AMG GT4: a new edition of a
 *                  successful model." (2020 update) incl. its technical specifications
 */

const L17 = "amg-gt4-2017";
const U20 = "amg-gt4-2020";

const BOP = "Depending on Balance of Performance";
const upTo = (what = "Up to") => `${what}; ${BOP.toLowerCase()}`;

/** Overall length x width x height in metres (amg-gt4-2020: 4,619 / 1,996 / 1,284 mm). */
export const dimensions: Vec3 = [4.619, 1.996, 1.284];

/** The three stat cards in the hero. */
export const headline: Spec[] = [
  { label: "0-100 km/h", value: "< 4", unit: "sec", note: BOP, source: U20 },
  { label: "Top speed", value: "> 250", unit: "km/h", note: BOP, source: U20 },
  { label: "Torque", value: "630", unit: "Nm", note: upTo(), source: U20 },
];

const power: Spec = {
  label: "Power",
  value: "510",
  unit: "hp",
  note: "Up to 375 kW at launch; the 2020 data sheet says up to 476 hp. Set by the Balance of Performance",
  source: L17,
};

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "Model year 2020 · Customer Racing",
  name: "Specifications",
  blurb:
    "The GT4 is Mercedes-AMG's customer race car for the GT4 class, based on the AMG GT R road car: a front-mid-mounted twin-turbo V8, a sequential gearbox on the rear axle and rear-wheel drive, with a steel roll cage bolted into the aluminium spaceframe. How fast it may go is set race by race through the Balance of Performance.",
  specs: [
    { label: "Engine", value: "4.0 L", unit: "V8 biturbo", note: "3,982 cc", source: U20 },
    power,
    { label: "Torque", value: "630", unit: "Nm", note: upTo(), source: U20 },
    { label: "Gearbox", value: "6-speed", unit: "sequential", note: "Pneumatic, paddle shift; transaxle", source: U20 },
    { label: "0-100 km/h", value: "< 4", unit: "sec", note: BOP, source: U20 },
    { label: "Top speed", value: "> 250", unit: "km/h", note: BOP, source: U20 },
    { label: "Weight", value: "< 1,390", unit: "kg", note: BOP, source: U20 },
    { label: "Length", value: "4,619", unit: "mm", source: U20 },
    { label: "Width", value: "1,996", unit: "mm", source: U20 },
    { label: "Height", value: "1,284", unit: "mm", source: U20 },
    { label: "Wheelbase", value: "2,630", unit: "mm", source: U20 },
    { label: "Fuel tank", value: "120", unit: "l", note: "Motorsport safety tank", source: U20 },
    { label: "Price", value: "209,000", unit: "EUR", note: "Ex Affalterbach, excluding VAT", source: U20 },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Grille & engine",
    blurb:
      "The radiator grille leans forward, like the road car's. Mercedes-AMG says this lowers the car's back-pressure point, which helps both the aerodynamics and the flow of cooling air through the hood. Behind it sits the 4.0-litre twin-turbo V8, mounted front-mid; its proven series-production technology allows particularly long running times.",
    specs: [
      { label: "Engine", value: "4.0 L", unit: "V8 biturbo", note: "3,982 cc", source: U20 },
      power,
      { label: "Torque", value: "630", unit: "Nm", note: upTo(), source: U20 },
    ],
    highlightTogether: true,
  },
  splitter: {
    id: "splitter",
    kicker: "Aero",
    name: "Front splitter",
    blurb:
      "A wide splitter under the nose reduces lift at the front axle, helped by the flics on the sides of the front apron. The splitter, front apron and hood are made of a particularly light composite material.",
    specs: [
      { label: "Job", value: "Less front lift", note: "With flics on the front apron", source: L17 },
      { label: "Material", value: "Composite", note: "Also the front apron and hood", source: L17 },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "For 2020 the GT4 took over the head and rear lights of the Mercedes-AMG GT3. The new LED high-performance headlights light the track considerably better, which matters in darkness and poor visibility.",
    specs: [
      { label: "Light source", value: "LED", note: "High-performance headlights", source: U20 },
      { label: "Same units as", value: "AMG GT3", source: U20 },
    ],
  },
  hood: {
    id: "hood",
    kicker: "Body",
    name: "Hood",
    blurb:
      "The hood is a racing-specific part made of a light composite. For 2020 it gained a newly shaped edge in natural-fibre-reinforced material, part of the update's better engine cooling. Underneath, the front-mid-mounted V8 drives the rear wheels through a torque tube.",
    specs: [
      { label: "Material", value: "Composite", source: L17 },
      { label: "Edge (2020)", value: "Natural fibre", note: "Reinforced material, for engine cooling", source: U20 },
      { label: "Displacement", value: "3,982", unit: "cc", source: U20 },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "Forged AMG 18-inch wheels, 11 inches wide at all four corners, with a slightly taller tyre at the rear. Only the rear wheels are driven, and the driver can set how much they may slip in eleven traction-control steps.",
    specs: [
      { label: "Wheels", value: "11 x 18", unit: "in", note: "Forged light alloy", source: U20 },
      { label: "Front tyre", value: "305/660-18", source: U20 },
      { label: "Rear tyre", value: "305/680-18", source: U20 },
      { label: "Traction control", value: "11", unit: "levels", source: L17 },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "A competition brake system with self-ventilating composite discs and adjustable ABS. For 2020 the front got a newly developed disc and better cooling: a bigger brake air intake and larger ducts that hold their shape. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front", value: "390", unit: "mm", note: "6-piston calipers", source: U20 },
      { label: "Rear", value: "355", unit: "mm", note: "4-piston calipers", source: U20 },
      { label: "Discs", value: "Composite", note: "Self-ventilating", source: U20 },
      { label: "ABS", value: "Adjustable", note: "Competition ABS", source: U20 },
    ],
  },
  roof: {
    id: "roof",
    kicker: "Safety",
    name: "Roof & safety cell",
    blurb:
      "The roof has a recovery hatch. Underneath, a roll cage of high-tensile steel is bolted to the aluminium spaceframe, and the driver sits in a carbon safety cell with an integrated headrest, built to the latest FIA standards. A fire extinguishing system completes the package.",
    specs: [
      { label: "Roll cage", value: "Steel", note: "High-tensile, bolted to the aluminium spaceframe", source: U20 },
      { label: "Roof", value: "Recovery hatch", source: U20 },
      { label: "Seat", value: "Carbon cell", note: "Latest FIA standards", source: U20 },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Rear wing",
    blurb:
      "The rear wing adjusts across a very broad range, so a team can set the balance it wants between low drag and high downforce. The aero was developed from the AMG GT R's in wind-tunnel testing, aiming for handling that is as neutral as possible.",
    specs: [
      { label: "Adjustment", value: "Very broad", note: "Low drag to high downforce", source: L17 },
      { label: "Top speed", value: "> 250", unit: "km/h", note: BOP, source: U20 },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Taillights",
    blurb:
      "Like the headlights, the rear lights have been the same units as on the Mercedes-AMG GT3 since the 2020 update. Their design follows the current AMG GT road cars.",
    specs: [{ label: "Same units as", value: "AMG GT3", note: "Since the 2020 update", source: U20 }],
  },
  rear: {
    id: "rear",
    kicker: "Drivetrain",
    name: "Diffuser & transaxle",
    blurb:
      "Under the rear sits the gearbox, mounted on the rear axle as in the GT3. It is a sequential six-speed with a magnesium casing, shifted by air from paddles on the steering wheel, with an adjustable limited-slip differential. Putting it at the back gives good weight distribution and a low centre of gravity.",
    specs: [
      { label: "Gearbox", value: "6-speed", unit: "sequential", note: "Magnesium casing, pneumatic", source: U20 },
      { label: "Differential", value: "Mechanical", note: "Adjustable, limited-slip", source: U20 },
      { label: "Suspension", value: "Double wishbones", note: "Aluminium; adjustable dampers", source: U20 },
      { label: "0-100 km/h", value: "< 4", unit: "sec", note: BOP, source: U20 },
    ],
    highlightTogether: true,
  },
};
