import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for the Pagani Utopia coupé (2023 on).
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there.
 *
 * Pagani published no dimensions, no acceleration time and no top speed for the
 * coupé. The two headline numbers it never gave are estimates, declared as such;
 * dimensions appear only in the manifest (to size the model), not as specs.
 * Figures are given as Pagani printed them (metric first, horsepower as "HP").
 *
 * Source ids:
 *   pagani-com                pagani.com Utopia model page and its specification table (Sept 2022)
 *   pagani-contents           Pagani "Utopia Technical Contents" (PDF, Sept 2022)
 *   pagani-roadster-2024      Pagani press release, Utopia Roadster (July 2024) - code name only
 *   caranddriver-utopia       Car and Driver, Pagani Utopia review and specs - doors only
 *   utopia-sprint-estimate    Estimate: 0-60 mph (Car and Driver, quoting Pagani)
 *   utopia-top-speed-estimate Estimate: top speed (Pagani's figure for the Roadster)
 */

const PCOM = "pagani-com";
const TC = "pagani-contents";
const CD = "caranddriver-utopia";
const SPRINT = "utopia-sprint-estimate";
const VMAX = "utopia-top-speed-estimate";

const sprint: Spec = {
  label: "0-60 mph",
  value: "3.1",
  unit: "sec",
  estimate: true,
  note: "Estimate: Pagani published no time; the figure Car and Driver attributes to Pagani",
  source: SPRINT,
};
const topSpeed: Spec = {
  label: "Top speed",
  value: "217",
  unit: "mph",
  estimate: true,
  note: "Estimate: 350 km/h, electronically limited, is Pagani's figure for the Utopia Roadster",
  source: VMAX,
};
const power: Spec = { label: "Power", value: "864", unit: "hp", note: "852 bhp / 635 kW, at 6,000 rpm", source: TC };

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [sprint, topSpeed, power];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2023 · C10 · Coupé",
  name: "Specifications",
  blurb:
    "A 6-litre twin-turbo V12 built for Pagani by Mercedes-AMG, a seven-speed gearbox that can be a real manual, and a monocoque of carbon-titanium and carbon-triax, with very few aerodynamic add-ons. The first series is 99 coupés.",
  specs: [
    { label: "Engine", value: "5,980", unit: "cc", note: "60° V12, twin-turbo, by Mercedes-AMG for Pagani", source: PCOM },
    power,
    { label: "Torque", value: "1,100", unit: "Nm", note: "From 2,800 to 5,900 rpm", source: PCOM },
    { label: "Rev limiter", value: "6,700", unit: "rpm", source: TC },
    { label: "Transmission", value: "7-speed", unit: "manual or AMT", note: "Pagani by Xtrac, transverse", source: PCOM },
    { label: "Dry weight", value: "1,280", unit: "kg", note: "2,822 lb", source: PCOM },
    sprint,
    topSpeed,
    { label: "Monocoque", value: "Carbo-Titanium", note: "HP62 G2 and Carbo-Triax HP62", source: PCOM },
    { label: "First series", value: "99", unit: "coupés", source: PCOM },
  ],
};

export const info: Record<string, PartInfo> = {
  frontclam: {
    id: "frontclam",
    kicker: "Body",
    name: "Front bodywork",
    blurb:
      "The bonnet, front wings and nose, with the headlights set into them. For the bodywork Pagani developed a new carbon fibre that is 38% stiffer at the same density. Where other hypercars add spoilers, the Utopia builds their job into the shape of the body.",
    specs: [
      { label: "Material", value: "Carbon fibre", note: "New A-class weave for the bodywork", source: PCOM },
      { label: "Stiffness", value: "+38", unit: "%", note: "At the same density", source: PCOM },
      { label: "Aero balance", value: "46 / 54", unit: "%", note: "Front / rear, across the whole speed range", source: TC },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "Two round lamps on each side under a fairing, in a body machined from solid aluminium. Their shape takes after objects from the 1950s, such as the streamlined headlamps of Vespa scooters.",
    specs: [
      { label: "Body", value: "Aluminium", note: "Machined from solid", source: TC },
      { label: "Cover", value: "Faired", note: "Covered front fairing headlights", source: TC },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "Forged, monolithic aluminium wheels, larger at the rear. A turbine-shaped carbon-fibre extractor on each wheel draws hot air away from the brakes.",
    specs: [
      { label: "Front wheel", value: "21", unit: "in", note: "APP forged monolithic aluminium", source: PCOM },
      { label: "Rear wheel", value: "22", unit: "in", source: PCOM },
      { label: "Front tyre", value: "265/35", unit: "R21", note: "Pirelli P Zero Corsa", source: PCOM },
      { label: "Rear tyre", value: "325/30", unit: "R22", note: "Pirelli P Zero Corsa", source: PCOM },
      { label: "Winter tyre", value: "SottoZero", note: "Pirelli, for low temperatures", source: PCOM },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Ventilated carbon-ceramic discs by Brembo at all four corners, clamped by monolithic calipers with six pistons at the front and four at the rear, with Bosch ESP. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front", value: "410 x 38", unit: "mm", note: "6-piston monolithic calipers", source: PCOM },
      { label: "Rear", value: "390 x 34", unit: "mm", note: "4-piston monolithic calipers", source: PCOM },
      { label: "Discs", value: "Carbon-ceramic", note: "Ventilated, Pagani by Brembo", source: PCOM },
      { label: "Stability control", value: "ESP 9.3", note: "Bosch", source: TC },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Body",
    name: "Doors & mirrors",
    blurb:
      "The doors open upwards, butterfly-style. The mirrors stand on stalks, set apart from the body so the air passes cleanly between them.",
    specs: [
      { label: "Doors", value: "Butterfly", source: CD },
      { label: "Mirrors", value: "Set apart", note: "From the body, for better aerodynamic penetration", source: PCOM },
    ],
    highlightTogether: true,
  },
  roof: {
    id: "roof",
    kicker: "Chassis",
    name: "Roof & monocoque",
    blurb:
      "The roof is part of the monocoque, the carbon tub the whole car is built around (here it lifts off to show the cabin). The tub is Pagani's Carbo-Titanium HP62 G2 and Carbo-Triax HP62, with tubular chromium-molybdenum steel subframes front and rear, and it is 10.5% stiffer in torsion than Pagani's previous road cars.",
    specs: [
      { label: "Monocoque", value: "Carbo-Titanium", note: "HP62 G2 and Carbo-Triax HP62", source: PCOM },
      { label: "Subframes", value: "CrMo steel", note: "Tubular, front and rear", source: PCOM },
      { label: "Torsional rigidity", value: "+10.5", unit: "%", note: "Versus earlier Pagani road cars", source: TC },
      { label: "Dry weight", value: "1,280", unit: "kg", note: "Whole car", source: PCOM },
    ],
  },
  aero: {
    id: "aero",
    kicker: "Aero",
    name: "Active rear aero",
    blurb:
      "There is no big rear wing: the body's shape does what spoilers would. The active aero is at the rear, set into the oval of the engine cover, and works with the electronically controlled dampers to keep the car stable.",
    specs: [
      { label: "Active aero", value: "Rear", note: "Integrated in the elliptical design of the rear bonnet", source: TC },
      { label: "Aero balance", value: "46 / 54", unit: "%", note: "Front / rear, across the whole speed range", source: TC },
      { label: "Dampers", value: "Electronic", note: "Electronically controlled", source: PCOM },
    ],
    highlightTogether: true,
  },
  rearclam: {
    id: "rearclam",
    kicker: "Body",
    name: "Rear bodywork",
    blurb:
      "The engine cover and rear wings in one, with the upper tail lamps set into them. Lift it in the exploded view to see the V12 and the tubular chromium-molybdenum steel subframe it sits in.",
    specs: [
      { label: "Material", value: "Carbon fibre", note: "New A-class weave for the bodywork", source: PCOM },
      { label: "Rear subframe", value: "CrMo steel", note: "Tubular", source: PCOM },
      { label: "Suspension", value: "Double wishbone", note: "Forged aluminium, helical springs", source: PCOM },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "V12 & gearbox",
    blurb:
      "A 6-litre, twin-turbo 60° V12 built for Pagani by Mercedes-AMG. Behind it sits a seven-speed transverse gearbox by Xtrac, either automated or a real manual, with a triple-plate clutch and an electro-mechanical differential. Pagani ruled out a dual-clutch gearbox as too heavy.",
    specs: [
      { label: "Displacement", value: "5,980", unit: "cc", note: "60° V12, twin-turbo", source: PCOM },
      power,
      { label: "Torque", value: "1,100", unit: "Nm", note: "From 2,800 to 5,900 rpm", source: PCOM },
      { label: "Rev limiter", value: "6,700", unit: "rpm", source: TC },
      { label: "Engine dry weight", value: "262", unit: "kg", source: TC },
      { label: "Gearbox", value: "7-speed", unit: "manual or AMT", note: "Pagani by Xtrac, transverse", source: PCOM },
      { label: "Clutch", value: "Triple-plate", note: "Increased diameter", source: TC },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Tail lights",
    blurb: "Four round lamps, styled after jet turbines, that float at the sides of the rear wings, set into the air extractors.",
    specs: [
      { label: "Layout", value: "Suspended", note: "In the air extractors at the sides of the rear wings", source: PCOM },
      { label: "Inspiration", value: "Jet turbines", source: TC },
    ],
    highlightTogether: true,
  },
  exhaust: {
    id: "exhaust",
    kicker: "Rear end",
    name: "Quad exhaust",
    blurb:
      "The quad exhaust, which Pagani calls a signature of the brand, is titanium with a ceramic coating that sheds heat. The whole system weighs just over 6 kg.",
    specs: [
      { label: "Material", value: "Titanium", note: "Ceramic-coated", source: PCOM },
      { label: "Tailpipes", value: "4", note: "Quad exhaust", source: PCOM },
      { label: "Weight", value: "~6", unit: "kg", note: "Just above 6 kg, the complete system", source: PCOM },
    ],
  },
};
