import type { PartInfo, Spec, Vec3 } from "../types";

/**
 * Inspect-panel copy and spec callouts for the Mercedes-AMG GT3 race car in its
 * 2019 evolution form ("GT3 Evo"; Mercedes-AMG calls it "the new Mercedes-AMG
 * GT3" and "the evolution model").
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. The launch release's table is marked
 * "FIA homologation, depending on BoP classification", and the notes keep that
 * wording; power, torque and 0-100 km/h are only published on the model page.
 *
 * Source ids:
 *   amg-gt3-2019   Mercedes-AMG Customer Racing, "The new Mercedes-AMG GT3: Natural Born
 *                  Leader." (2019 launch) incl. its technical specifications
 *   amg-gt3-page   Mercedes-AMG Customer Racing model page "The Mercedes-AMG GT3"
 *                  (the car unveiled in 2019; read from a 2023 copy)
 */

const L19 = "amg-gt3-2019";
const PAGE = "amg-gt3-page";

const BOP = "FIA homologation, depending on Balance of Performance";

/** Overall length x width x height in metres (amg-gt3-2019: max. 4,746 / 2,049 / 1,238 mm). */
export const dimensions: Vec3 = [4.746, 2.049, 1.238];

const power: Spec = { label: "Power", value: "550", unit: "hp", note: "404 kW", source: PAGE };
const torque: Spec = { label: "Torque", value: "650", unit: "Nm", source: PAGE };
const sprint: Spec = { label: "0-100 km/h", value: "3.0", unit: "sec", source: PAGE };

/**
 * The three headline numbers: acceleration, top speed, power (the same order for every car).
 * Mercedes-AMG publishes no top speed for the GT3 (it depends on gearing, aero trim and the
 * Balance of Performance), so this one is an estimate: what the car's LMGT3 version reaches
 * on the long straights of Le Mans.
 */
export const headline: [Spec, Spec, Spec] = [
  sprint,
  {
    label: "Top speed",
    value: "290",
    unit: "km/h",
    estimate: true,
    note: "Estimate: Mercedes-AMG publishes none. About what the car reaches at Le Mans",
    source: "amg-gt3-top-speed-estimate",
  },
  power,
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "Unveiled 2019 · Customer Racing",
  name: "Specifications",
  blurb:
    "The GT3 is Mercedes-AMG's customer race car for the GT3 class. Its 2019 evolution kept the concept - a naturally aspirated V8 up front, a sequential gearbox on the rear axle, a steel roll cage in an aluminium spaceframe - and reworked the aero, lights and electronics while cutting running costs. Its looks follow the updated AMG GT road cars.",
  specs: [
    { label: "Engine", value: "6.3 L", unit: "V8", note: "Naturally aspirated, 6,208 cc", source: L19 },
    power,
    torque,
    { label: "Gearbox", value: "6-speed", unit: "sequential", note: "AMG competition gearbox; transaxle", source: L19 },
    sprint,
    { label: "Weight", value: "< 1,285", unit: "kg", note: BOP, source: L19 },
    { label: "Length", value: "4,746", unit: "mm", note: "Max.", source: L19 },
    { label: "Width", value: "2,049", unit: "mm", note: "Max.", source: L19 },
    { label: "Height", value: "1,238", unit: "mm", note: "Max.", source: L19 },
    { label: "Fuel tank", value: "120", unit: "l", note: "Competition safety tank", source: L19 },
    { label: "Price", value: "399,000", unit: "EUR", note: "Sprint spec, excluding tax", source: L19 },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Grille & engine",
    blurb:
      "Behind the GT3's characteristic grille sits AMG's naturally aspirated 6.3-litre V8. Dry-sump lubrication lets it sit particularly low, which helps the handling. For 2019 the front section was redesigned to protect the radiator better, with a new beam guarding the engine, front axle and steering.",
    specs: [{ label: "Engine", value: "6.3 L", unit: "V8", note: "Naturally aspirated, 6,208 cc", source: L19 }, power, torque],
    highlightTogether: true,
  },
  splitter: {
    id: "splitter",
    kicker: "Aero",
    name: "Front splitter",
    blurb:
      "The adjustable carbon splitter adds downforce on the front axle, as do the flics on the sides of the apron. The 2019 evolution brought a new front apron, flics and front diffuser, tested in the wind tunnel, and a splitter that is quicker to adjust.",
    specs: [
      { label: "Material", value: "Carbon", note: "Adjustable", source: PAGE },
      { label: "New for 2019", value: "Apron, flics, diffuser", source: L19 },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "The evolution model got new headlights. The LED main lights give the track a brilliant illumination, and high-performance additional lights are optional for endurance races.",
    specs: [
      { label: "Main lights", value: "LED", source: PAGE },
      { label: "Additional lights", value: "Optional", note: "For endurance races", source: PAGE },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "Forged AMG 18-inch wheels, with a taller tyre at the rear. The reworked traction control lets the car run right at the grip limit with more sensitivity, sparing the tyres while putting down full power.",
    specs: [
      { label: "Wheels", value: "18", unit: "in", note: "Forged AMG alloys", source: L19 },
      { label: "Front tyre", value: "325/680-18", source: L19 },
      { label: "Rear tyre", value: "325/705-18", source: L19 },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Brake balance is set with a balance beam, and the multi-adjustable competition ABS was retuned for the current generation of racing tyres. Air intakes in the front apron help cool the front brakes. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front", value: "390", unit: "mm", source: L19 },
      { label: "Rear", value: "355", unit: "mm", source: L19 },
      { label: "ABS", value: "Multi-adjustable", source: L19 },
    ],
  },
  roof: {
    id: "roof",
    kicker: "Safety",
    name: "Roof & safety cell",
    blurb:
      "There is a safety hatch in the roof. Below it, a roll cage of high-strength steel works with the aluminium spaceframe, and the driver sits in a carbon seat box bolted to both, with an integrated headrest and a six-point belt.",
    specs: [
      { label: "Roll cage", value: "Steel", note: "High-strength", source: L19 },
      { label: "Roof", value: "Safety hatch", source: L19 },
      { label: "Seat", value: "Carbon box", note: "Bolted to cage and spaceframe", source: PAGE },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Rear wing",
    blurb:
      "The multi-adjustable rear wing and the striking diffuser put maximum downforce on the rear axle. Since 2019 the wing has a quick setting, so mechanics can change it faster between sessions.",
    specs: [
      { label: "Adjustment", value: "Multi-adjustable", source: PAGE },
      { label: "Since 2019", value: "Quick setting", source: L19 },
      { label: "Job", value: "Rear downforce", source: PAGE },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Taillights",
    blurb: "The rear lights were new with the 2019 evolution, part of a light package that follows the updated AMG GT road cars.",
    specs: [{ label: "Rear lights", value: "New", note: "With the 2019 evolution", source: L19 }],
  },
  rear: {
    id: "rear",
    kicker: "Drivetrain",
    name: "Diffuser & transaxle",
    blurb:
      "The sequential six-speed gearbox sits on the rear axle, joined to the engine by a carbon torque tube, and its differential can be adjusted from outside. Large openings in the rear apron lead hot air away from the rear wheels; the rear apron was new for 2019.",
    specs: [
      { label: "Gearbox", value: "6-speed", unit: "sequential", note: "Transaxle, carbon torque tube", source: PAGE },
      { label: "Differential", value: "Adjustable", note: "From outside", source: PAGE },
      { label: "Suspension", value: "Double wishbones", note: "Adjustable dampers and anti-roll bars", source: L19 },
    ],
    highlightTogether: true,
  },
};
