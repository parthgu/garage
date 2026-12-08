import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. Things BMW does not publish (roof weight
 * saving, hood material, a function for the side gills, ...) are deliberately
 * left out rather than filled in from memory.
 *
 * Source ids:
 *   bmw-us-2025     BMW USA press release for the 2025 M4 (30 Jan 2024) + its spec table
 *   bmw-global-2025 BMW Group global press release for the 2025 M4 (31 Jan 2024)
 *   bmw-us-2021     BMW USA launch press release for the G80/G82 (22 Sep 2020) - used only
 *                   for hardware the 2025 release does not re-describe; noted where used
 *   epa-2025        fueleconomy.gov record for the 2025 M4 Competition M xDrive Coupe
 */

const US25 = "bmw-us-2025";
const GL25 = "bmw-global-2025";
const US21 = "bmw-us-2021";
const EPA = "epa-2025";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-60 mph", value: "3.4", unit: "sec", source: US25 },
  { label: "Top speed", value: "155", unit: "mph", note: "Limited", source: US25 },
  { label: "Power", value: "523", unit: "hp", source: US25 },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2025 · G82 · US specification",
  name: "Specifications",
  blurb:
    "The M4 Competition xDrive is the all-wheel-drive top of the M4 Coupe range: a twin-turbo straight-six, an eight-speed automatic and a rear-biased M xDrive system that can also be switched to pure rear-wheel drive.",
  specs: [
    { label: "Engine", value: "3.0 L", unit: "inline-6", note: "S58, two mono-scroll turbochargers, 2,993 cc", source: US25 },
    { label: "Power", value: "523", unit: "hp", note: "at 6,250 rpm", source: US25 },
    { label: "Torque", value: "479", unit: "lb-ft", note: "from 2,750 to 5,730 rpm", source: US25 },
    { label: "Transmission", value: "8-speed", unit: "auto", note: "M Steptronic with Drivelogic", source: US25 },
    {
      label: "Drivetrain",
      value: "M xDrive",
      unit: "AWD",
      note: "Rear-biased, with Active M Differential; 4WD, 4WD Sport and 2WD modes",
      source: GL25,
    },
    { label: "0-60 mph", value: "3.4", unit: "sec", source: US25 },
    { label: "Top speed", value: "155", unit: "mph", note: "Electronically limited; 180 mph with the M Driver's Package", source: US25 },
    { label: "Curb weight", value: "3,979", unit: "lb", source: US25 },
    { label: "Length", value: "189.1", unit: "in", source: US25 },
    { label: "Width", value: "74.3", unit: "in", source: US25 },
    { label: "Height", value: "54.9", unit: "in", source: US25 },
    { label: "Wheelbase", value: "112.5", unit: "in", source: US25 },
    { label: "Fuel economy", value: "16 / 23 / 18", unit: "mpg", note: "EPA city / highway / combined", source: EPA },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Kidney grille & intakes",
    blurb:
      "The tall, frameless kidney grille is there to breathe: BMW sized it for the cooling air the engine needs under hard use, with the main radiators stacked behind it. The intakes either side are split in two - the inner half ducts air to the front brakes, the outer half feeds remote coolant radiators ahead of the wheels.",
    specs: [
      { label: "Engine behind it", value: "3.0 L", unit: "inline-6", note: "S58, two mono-scroll turbochargers, 2,993 cc", source: US25 },
      { label: "Power", value: "523", unit: "hp", note: "at 6,250 rpm", source: US25 },
      { label: "Torque", value: "479", unit: "lb-ft", note: "from 2,750 to 5,730 rpm", source: US25 },
      { label: "Slats", value: "Horizontal", unit: "double", source: GL25 },
    ],
    highlightTogether: true,
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "For 2025 the headlights were reworked inside: low and high beam now come from the same LED module, and two vertical LED units per side - each shaped like an arrowhead - do double duty as daytime running lights and turn signals.",
    specs: [
      { label: "Light source", value: "LED", source: US25 },
      { label: "Low + high beam", value: "One", unit: "module", source: US25 },
      { label: "DRL / turn signal", value: "2", unit: "units per side", note: "Vertical, arrowhead-shaped", source: US25 },
    ],
  },
  hood: {
    id: "hood",
    kicker: "Body",
    name: "Hood",
    blurb:
      "The hood's sculpted lines run forward and converge on the kidney grille. Under it sits the S58 straight-six, built like a race engine: a sleeveless closed-deck crankcase for stiffness, a weight-reduced forged crankshaft, and a cylinder-head core that is 3D-printed so its coolant passages can take routes casting cannot.",
    specs: [
      { label: "Displacement", value: "2,993", unit: "cc", source: US25 },
      { label: "Bore x stroke", value: "84.0 x 90.0", unit: "mm", source: US25 },
      { label: "Compression", value: "9.3", unit: ": 1", source: US25 },
      { label: "Injection pressure", value: "350", unit: "bar", note: "Maximum, direct injection", source: GL25 },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tires",
    blurb:
      "Competition models run a staggered set: 19-inch wheels at the front, 20-inch at the rear, with the rear tire both wider and lower in profile. With M xDrive all four are driven - rear-biased by default, more so in 4WD Sport, and rear-wheel drive only in 2WD mode with stability control off.",
    specs: [
      { label: "Front wheel", value: "9.5J x 19", unit: "in", source: US25 },
      { label: "Rear wheel", value: "10.5J x 20", unit: "in", source: US25 },
      { label: "Front tire", value: "275/35", unit: "ZR19", source: US25 },
      { label: "Rear tire", value: "285/30", unit: "ZR20", source: US25 },
      { label: "Drive modes", value: "4WD / 4WD Sport / 2WD", source: GL25 },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "The standard M Compound brakes use vented discs all round, clamped by six-piston fixed calipers at the front and single-piston floating calipers at the rear. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front caliper", value: "6-piston", unit: "fixed", source: US25 },
      { label: "Rear caliper", value: "1-piston", unit: "floating", source: US25 },
      { label: "Front disc", value: "380", unit: "mm", note: "As stated at the 2021 launch", source: US21 },
      { label: "Rear disc", value: "370", unit: "mm", note: "As stated at the 2021 launch", source: US21 },
      { label: "Carbon-ceramic option", value: "400 / 380", unit: "mm", note: "Front / rear, gold calipers", source: US21 },
    ],
  },
  mirrors: {
    id: "mirrors",
    kicker: "Aero",
    name: "Side mirrors",
    blurb:
      "The exterior mirrors are an M-specific design that BMW describes as aerodynamically optimised. On Competition models they are finished in high-gloss black rather than body colour.",
    specs: [
      { label: "Type", value: "M-specific", source: US21 },
      { label: "Finish (Competition)", value: "High-gloss black", source: US21 },
    ],
  },
  gills: {
    id: "gills",
    kicker: "Design",
    name: "Side gills",
    blurb:
      "The gills behind the front wheels are an M signature carried over from earlier cars, worked into the surfacing of fenders that are flared to make room for a wider track. BMW presents them as a design element; it does not claim an aerodynamic job for them.",
    specs: [
      { label: "Overall width", value: "74.3", unit: "in", source: US25 },
      { label: "Track, front / rear", value: "63.7 / 63.2", unit: "in", source: US25 },
    ],
  },
  roof: {
    id: "roof",
    kicker: "Body",
    name: "Carbon roof",
    blurb:
      "Every M4 Coupe gets a roof made of carbon-fibre-reinforced plastic as standard. It is the highest panel on the car, so making it light lowers the centre of gravity and sharpens the car's responses. Two fins running along its length help manage the airflow over it.",
    specs: [
      { label: "Material", value: "CFRP", note: "Standard on every M4 Coupe", source: GL25 },
      { label: "Alternative", value: "Steel", note: "No-cost option, comes with a glass sliding roof", source: US25 },
      { label: "Overall height", value: "54.9", unit: "in", source: US25 },
      { label: "Curb weight", value: "3,979", unit: "lb", note: "Whole car, US specification", source: US25 },
    ],
  },
  decklid: {
    id: "decklid",
    kicker: "Aero",
    name: "Decklid & spoiler",
    blurb:
      "A lip spoiler on the trailing edge of the decklid tidies the airflow as it leaves the car. On Competition models it is finished in high-gloss black.",
    specs: [
      { label: "Top speed", value: "155", unit: "mph", note: "Electronically limited; 180 mph with the M Driver's Package", source: US25 },
      { label: "Luggage capacity", value: "15.5", unit: "cu ft", source: US25 },
      { label: "Overall length", value: "189.1", unit: "in", source: US25 },
    ],
    highlightTogether: true,
  },
  rear: {
    id: "rear",
    kicker: "Rear end",
    name: "Diffuser & quad exhausts",
    blurb:
      "The black rear diffuser frames two pairs of tailpipes - black chrome on Competition models. Electrically controlled flaps in the exhaust keep it civil when cruising and open up in the Sport and Sport+ modes. Power reaches the rear wheels through the Active M Differential.",
    specs: [
      { label: "Tailpipes", value: "4 x 100", unit: "mm", note: "As stated at the 2021 launch", source: US21 },
      { label: "Transmission", value: "8-speed", unit: "M Steptronic", note: "With Drivelogic", source: US25 },
      { label: "0-60 mph", value: "3.4", unit: "s", source: US25 },
    ],
    highlightTogether: true,
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Taillights",
    blurb:
      "The taillights use laser light, a technology first shown on the limited-run M4 CSL: laser diodes shine into bundles of glass fibres, which produce the three-dimensional light graphic inside each lamp. They are standard on every 2025 M4.",
    specs: [
      { label: "Light source", value: "LED + laser", note: "Laser diodes illuminating glass-fibre bundles", source: US25 },
      { label: "Fitted to", value: "All 2025 M4s", unit: "std", source: US25 },
    ],
  },
};
