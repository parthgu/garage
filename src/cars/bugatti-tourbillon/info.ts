import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. Figures are as Bugatti printed them: metric
 * first, power in hp. Bugatti gives no 0-60 mph time, so the headline is
 * 0-100 km/h.
 *
 * Source ids:
 *   bugatti-tourbillon-page  bugatti.com model page, "Specifications" (read 9 Dec 2026)
 *   bugatti-launch-2024      Bugatti Newsroom launch release (20/21 June 2024)
 *   bugatti-design-2025      Bugatti Newsroom, "Form, Function, and the Future" (30 Oct 2025)
 *   bugatti-design-2025b     Bugatti Newsroom, "Pushing the limits of design" (2 Oct 2025)
 */

const PAGE = "bugatti-tourbillon-page";
const LAUNCH = "bugatti-launch-2024";
const DESIGN = "bugatti-design-2025";
const DESIGN_B = "bugatti-design-2025b";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-100 km/h", value: "2.0", unit: "sec", note: "62 mph", source: PAGE },
  { label: "Top speed", value: "380", unit: "km/h", note: "236 mph; 445 km/h (276 mph) with the Speed Key", source: PAGE },
  { label: "Power", value: "1,800", unit: "hp", note: "V16 1,000 hp + electric motors 800 hp", source: PAGE },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2026 · Hybrid hypercar",
  name: "Specifications",
  blurb:
    "The successor to the Chiron pairs a naturally aspirated 8.3-litre V16, developed with Cosworth, with three electric motors: two on the front axle and one at the rear. Bugatti is building 250 of them.",
  specs: [
    { label: "Engine", value: "8.3 L", unit: "V16", note: "90° V, naturally aspirated", source: PAGE },
    { label: "System power", value: "1,800", unit: "hp", note: "1,000 hp from the V16, 800 hp from the electric motors", source: LAUNCH },
    { label: "Max engine speed", value: "9,000", unit: "rpm", source: PAGE },
    { label: "Engine torque", value: "900", unit: "Nm", source: PAGE },
    { label: "Transmission", value: "8-speed", unit: "DCT", note: "Longitudinal dual-clutch", source: PAGE },
    { label: "Drive", value: "All-wheel", note: "Full torque vectoring on the front e-axle", source: PAGE },
    { label: "0-100 km/h", value: "2.0", unit: "sec", source: PAGE },
    { label: "0-200 km/h", value: "< 5.0", unit: "sec", source: PAGE },
    { label: "0-300 km/h", value: "< 10.0", unit: "sec", source: PAGE },
    { label: "0-400 km/h", value: "< 25.0", unit: "sec", source: PAGE },
    { label: "Top speed", value: "380", unit: "km/h", note: "445 km/h with the Speed Key", source: PAGE },
    { label: "Battery", value: "24.8", unit: "kWh", note: "800 V, gross capacity", source: PAGE },
    { label: "Electric range", value: "> 60", unit: "km", note: "WLTP", source: PAGE },
    { label: "Mass (DIN)", value: "< 1,995", unit: "kg", source: PAGE },
    { label: "Length", value: "4,671", unit: "mm", source: PAGE },
    { label: "Width", value: "2,051", unit: "mm", note: "2,165 mm with mirrors", source: PAGE },
    { label: "Height", value: "1,189", unit: "mm", source: PAGE },
    { label: "Wheelbase", value: "2,740", unit: "mm", source: PAGE },
    { label: "Production", value: "250", unit: "cars", note: "From EUR 3.8 million net", source: LAUNCH },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Design",
    name: "Horseshoe grille",
    blurb:
      "The horseshoe is Bugatti's signature. On the Tourbillon it is lower and wider than on any Bugatti before it, and it feeds air to the two radiators behind the nose.",
    specs: [
      { label: "Shape", value: "Horseshoe", note: "Widened for the Tourbillon", source: DESIGN_B },
      { label: "Feeds", value: "2", unit: "radiators", source: DESIGN_B },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "Slim LED units that redraw Bugatti's recognisable 'eight-eye' light signature. They attach to what Bugatti calls the 'flying fender', which is why they leave with the front fenders in the exploded view.",
    specs: [
      { label: "Technology", value: "LED", note: "Slimline", source: PAGE },
      { label: "Signature", value: "Eight-eye", source: PAGE },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tires",
    blurb:
      "Staggered alloy wheels, 20-inch at the front and 21-inch at the rear, on Michelin Pilot Cup Sport 2 tires. The front axle carries two of the three electric motors.",
    specs: [
      { label: "Front tire", value: "285/35", unit: "R20", source: LAUNCH },
      { label: "Rear tire", value: "345/30", unit: "R21", source: LAUNCH },
      { label: "Tires", value: "Michelin", note: "Pilot Cup Sport 2", source: LAUNCH },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Carbon-ceramic brakes, controlled by a bespoke brake-by-wire system. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Discs", value: "Carbon-ceramic", source: LAUNCH },
      { label: "Control", value: "Brake-by-wire", note: "Bespoke system", source: LAUNCH },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Body",
    name: "Dihedral doors",
    blurb: "The doors are electrically actuated and dihedral: they open themselves and rise. The mirrors add 114 mm to the car's width.",
    specs: [
      { label: "Type", value: "Dihedral", note: "Self-opening, electrically actuated", source: PAGE },
      { label: "Width", value: "2,051", unit: "mm", note: "2,165 mm with mirrors", source: PAGE },
    ],
    highlightTogether: true,
  },
  roof: {
    id: "roof",
    kicker: "Body",
    name: "Roof & monocoque",
    blurb:
      "Underneath the skin is a monocoque of next-generation T800 carbon composite, which also forms the battery's casing and the front air ducts. The car is narrower than the Chiron and 4 cm lower.",
    specs: [
      { label: "Height", value: "1,189", unit: "mm", source: PAGE },
      { label: "Versus Chiron", value: "-4", unit: "cm", note: "Height", source: PAGE },
      { label: "Carbon", value: "T800", note: "Next-generation composite", source: LAUNCH },
    ],
  },
  spine: {
    id: "spine",
    kicker: "Design",
    name: "Rear deck & spine",
    blurb:
      "The centre line down the rear deck traces its lineage to the riveted spine of the Type 57 SC Atlantic. It ends in the third brake light, which is built into the spine itself. Lift the deck in the exploded view to see the V16 underneath.",
    specs: [
      { label: "Third brake light", value: "In the spine", source: DESIGN },
      { label: "Lineage", value: "Type 57 SC Atlantic", source: DESIGN },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "V16 & hybrid drive",
    blurb:
      "An all-new naturally aspirated 8.3-litre V16, engineered with the help of Cosworth, that revs to 9,000 rpm and weighs 252 kg. It works with an eight-speed dual-clutch gearbox and a 250 kW electric motor at the rear axle; the 800 V battery is housed in the central tunnel.",
    specs: [
      { label: "Displacement", value: "8.3", unit: "L", note: "V16, 90° bank angle", source: PAGE },
      { label: "Power", value: "1,000", unit: "hp", note: "Combustion engine alone", source: PAGE },
      { label: "Torque", value: "900", unit: "Nm", source: PAGE },
      { label: "Max engine speed", value: "9,000", unit: "rpm", source: PAGE },
      { label: "Engine weight", value: "252", unit: "kg", source: LAUNCH },
      { label: "Electric motors", value: "3 x 250", unit: "kW", note: "Two on the front axle, one at the rear", source: PAGE },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Active rear wing",
    blurb:
      "The wing sits flush in the rear deck and deploys only when needed: for more downforce at lower speeds, and as an airbrake when slowing down. On a top-speed run it stays retracted.",
    specs: [
      { label: "Type", value: "Active", note: "Deploys only when needed", source: DESIGN },
      { label: "Airbrake", value: "Yes", note: "For stability under deceleration", source: LAUNCH },
      { label: "At top speed", value: "Retracted", source: LAUNCH },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Tail light",
    blurb:
      "One single, unbroken light runs the width of the tail. More than 124 individual LED elements form it, following the contour of the rear from edge to edge.",
    specs: [
      { label: "Layout", value: "Full-width", note: "One single unbroken piece", source: PAGE },
      { label: "LED elements", value: "> 124", source: DESIGN },
    ],
  },
  diffuser: {
    id: "diffuser",
    kicker: "Aero",
    name: "Diffuser",
    blurb:
      "The diffuser does not start at the rear bumper: it starts to climb from just behind the passenger cabin. The car can reach its top speed without raising the rear wing.",
    specs: [
      { label: "Starts", value: "Behind the cabin", source: LAUNCH },
      { label: "Top speed", value: "380", unit: "km/h", note: "445 km/h with the Speed Key", source: PAGE },
    ],
  },
};
