import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for the BMW M3 GTR (E46) road version.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there.
 *
 * BMW's own later sources disagree with each other about this car's road-car
 * power (350 vs 380 hp), top speed and how many were built, and none gives a
 * 0-100 km/h time - so the site uses the 2001 specification sheet throughout
 * and leaves those out (see "Not published / conflicting" in SOURCES.md). The one
 * exception is the top speed in the headline numbers, which is BMW M's own figure.
 * Figures are metric, as BMW published them: the road car was never offered in
 * the US, and converting would put numbers on the site that BMW did not print.
 *
 * Source ids:
 *   bmw-gtr-road-2001   BMW press release "The BMW M3 GTR heads for the road" (25 Sep 2001)
 *                       + its attached specification sheet (road version)
 *   bmw-gtr-race-2001   BMW Group press release "New BMW M3 GTR unveiled for ALMS" (14 Mar 2001)
 *   bmw-alms-final-2001 BMW Group press release on the 2001 ALMS final (7 Oct 2001)
 *   bmw-m-magazine      BMW M magazine article "The BMW M3 GTR Strassenversion" (bmw-m.com) - top speed only
 */

const ROAD = "bmw-gtr-road-2001";
const RACE = "bmw-gtr-race-2001";
const ALMS = "bmw-alms-final-2001";
const MMAG = "bmw-m-magazine";

/**
 * The three headline numbers: acceleration, top speed, power (the same order for every car).
 * BMW never published an acceleration time for the road car, so that one is an estimate: the
 * figure the motoring press quotes. The top speed is BMW M's figure; BMW Group Classic's page
 * prints the standard M3's instead.
 */
export const headline: [Spec, Spec, Spec] = [
  {
    label: "0-100 km/h",
    value: "4.7",
    unit: "sec",
    estimate: true,
    note: "Estimate: BMW published none. The figure quoted in the motoring press",
    source: "bmw-gtr-sprint-estimate",
  },
  { label: "Top speed", value: "295", unit: "km/h", source: MMAG },
  { label: "Power", value: "350+", unit: "hp", note: "More than 258 kW", source: ROAD },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2001 · E46 · Road version",
  name: "Specifications",
  blurb:
    "The M3 GTR was built to race in the 2001 American Le Mans Series, and in accordance with the rules of the Automobile Club de l'Ouest, BMW planned a limited production run of road cars alongside the racers. This is that road version: a small series built by BMW M, kept, in BMW's words, technically as close as possible to the racing car.",
  specs: [
    { label: "Engine", value: "4.0 L", unit: "V8", note: "Naturally aspirated, 90° bank angle, 3,997.3 cc", source: ROAD },
    { label: "Power", value: "350+", unit: "hp", note: "More than 258 kW, at 7,250 rpm", source: ROAD },
    { label: "Torque", value: "365", unit: "Nm", note: "At 5,000 rpm", source: ROAD },
    { label: "Transmission", value: "6-speed", unit: "manual", note: "Two-disc sports clutch, variable M differential lock", source: ROAD },
    { label: "Weight", value: "1,350", unit: "kg", note: "Approx., empty", source: ROAD },
    { label: "Length", value: "4,617", unit: "mm", source: ROAD },
    { label: "Width", value: "1,784", unit: "mm", source: ROAD },
    { label: "Height", value: "1,345", unit: "mm", source: ROAD },
    { label: "Wheelbase", value: "2,731", unit: "mm", source: ROAD },
    { label: "Ground clearance", value: "95", unit: "mm", source: ROAD },
    { label: "Price", value: "250,000", unit: "EUR", note: "Approx., as announced in 2001", source: ROAD },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Kidney grille & intakes",
    blurb:
      "Behind the kidneys sits a 4.0-litre V8 with its cylinder banks at 90 degrees. It resembles the race car's engine, which made in excess of 450 hp; adapted for emissions and noise, the road version still makes more than 350.",
    specs: [
      { label: "Engine", value: "4.0 L", unit: "V8", note: "Naturally aspirated, 90° bank angle", source: ROAD },
      { label: "Displacement", value: "3,997.3", unit: "cc", source: ROAD },
      { label: "Power", value: "350+", unit: "hp", note: "More than 258 kW, at 7,250 rpm", source: ROAD },
      { label: "Torque", value: "365", unit: "Nm", note: "At 5,000 rpm", source: ROAD },
    ],
    highlightTogether: true,
  },
  hood: {
    id: "hood",
    kicker: "Body",
    name: "Bonnet",
    blurb:
      "The vents in the bonnet are there for the engine: BMW added extra cooling slits to look after the V8's thermal well-being. Under it: an aluminium block and heads, four chain-driven overhead camshafts, and - as on the race car - dry-sump lubrication.",
    specs: [
      { label: "Bore x stroke", value: "94 x 72", unit: "mm", source: ROAD },
      { label: "Block / heads", value: "Aluminium", note: "Four valves per cylinder", source: ROAD },
      { label: "Valve drive", value: "4 OHC", note: "Chain drive, mechanical bucket tappets", source: ROAD },
      { label: "Lubrication", value: "Dry sump", source: ROAD },
      { label: "Engine management", value: "BMW MSS52", source: ROAD },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "The road car stands on 19-inch forged aluminium wheels in a ten-double-spoke design, wider at the rear, over an extremely lowered suspension: MacPherson struts at the front and a central-link rear axle, both of lightweight construction.",
    specs: [
      { label: "Front wheel", value: "8 x 19", unit: "in", source: ROAD },
      { label: "Rear wheel", value: "9.5 x 19", unit: "in", source: ROAD },
      { label: "Front tyre", value: "225/40-19", source: ROAD },
      { label: "Rear tyre", value: "255/35-19", source: ROAD },
      { label: "Ground clearance", value: "95", unit: "mm", source: ROAD },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Compound brake discs, internally vented and perforated, at all four corners - the front ones 8 mm thicker than the rear. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front disc", value: "325 x 28", unit: "mm", note: "Diameter x thickness", source: ROAD },
      { label: "Rear disc", value: "328 x 20", unit: "mm", note: "Diameter x thickness", source: ROAD },
      { label: "Type", value: "Compound", note: "Inner-vented, perforated", source: ROAD },
    ],
  },
  roof: {
    id: "roof",
    kicker: "Body",
    name: "Carbon roof",
    blurb:
      "To save weight the roof is carbon-fibre-reinforced plastic, just like on the race car. The rest of the body is a steel monocoque, stripped of comfort equipment and fitted with two sports seats.",
    specs: [
      { label: "Material", value: "CFRP", source: ROAD },
      { label: "Body", value: "Steel monocoque", note: "Roof and add-on parts in carbon fibre", source: ROAD },
      { label: "Height", value: "1,345", unit: "mm", source: ROAD },
      { label: "Weight", value: "1,350", unit: "kg", note: "Whole car, approx., empty", source: ROAD },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Rear spoiler",
    blurb:
      "The big rear spoiler is carbon fibre, like the roof and aprons, and BMW credits it - together with the extended aprons - with optimising the car's aerodynamics. On the race car the rear wing, rear lid, doors, bonnet and front wings were all carbon too.",
    specs: [
      { label: "Material", value: "CFRP", source: ROAD },
      { label: "Race car, minimum weight", value: "1,120", unit: "kg", note: "As stipulated by the rules", source: RACE },
      { label: "Road car, weight", value: "1,350", unit: "kg", note: "Approx., empty", source: ROAD },
    ],
  },
  aprons: {
    id: "aprons",
    kicker: "Aero",
    name: "Front & rear aprons",
    blurb:
      "The front and rear aprons are extended for aerodynamics and made of carbon-fibre-reinforced plastic to save weight - the same recipe as on the race car.",
    specs: [
      { label: "Material", value: "CFRP", source: ROAD },
      { label: "Length", value: "4,617", unit: "mm", source: ROAD },
      { label: "Width", value: "1,784", unit: "mm", source: ROAD },
    ],
    highlightTogether: true,
  },
  rear: {
    id: "rear",
    kicker: "Drivetrain",
    name: "Drivetrain & race record",
    blurb:
      "The drivetrain ahead of the tailpipes follows the race car: a two-disc sports clutch, a six-speed manual gearbox and the variable M differential lock. On track, BMW won the 2001 American Le Mans Series GT manufacturers' title, and BMW driver Jörg Müller the GT drivers' title.",
    specs: [
      { label: "Transmission", value: "6-speed", unit: "manual", note: "Two-disc sports clutch", source: ROAD },
      { label: "Differential", value: "Variable M", unit: "lock", source: ROAD },
      { label: "2001 ALMS GT", value: "1st", unit: "manufacturers", note: "BMW 204 points, Porsche 180", source: ALMS },
    ],
  },
};
