import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. McLaren's US press kit prints imperial units
 * and its technical specification sheet prints metric with imperial in
 * brackets; each figure is given in the units of the document it comes from.
 *
 * Source ids:
 *   mclaren-press-2018  McLaren Automotive newsroom, press kit "The McLaren Senna: the ultimate road-legal track car" (US, 18 Jun 2018)
 *   mclaren-techspec    McLaren "McLaren Senna Technical specification" sheet (PDF)
 *   mclaren-com         mclaren.com model page, "Facts & figures" (read 9 Dec 2026)
 */

const PK = "mclaren-press-2018";
const TS = "mclaren-techspec";
const MC = "mclaren-com";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-60 mph", value: "2.7", unit: "sec", source: TS },
  { label: "Top speed", value: "208", unit: "mph", note: "335 km/h", source: TS },
  { label: "Power", value: "789", unit: "bhp", note: "800 PS", source: TS },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2018 · Ultimate Series · road car",
  name: "Specifications",
  blurb:
    "McLaren built the Senna as a road-legal track car: a mid-engined, rear-wheel-drive two-seater on a carbon fibre Monocage III tub, with active aerodynamics front and rear and hydraulic suspension that lowers and stiffens the car in Race mode. It was the lightest McLaren road car since the F1. 500 were built, all by hand in Woking.",
  specs: [
    { label: "Engine", value: "4.0 L", unit: "twin-turbo V8", note: "M840TR, 90° V8, 3,994 cc, dry sump", source: TS },
    { label: "Power", value: "789", unit: "bhp", note: "800 PS (588 kW) at 7,250 rpm", source: TS },
    { label: "Torque", value: "590", unit: "lb-ft", note: "800 Nm, from 5,500 to 6,700 rpm", source: TS },
    { label: "Max engine speed", value: "8,500", unit: "rpm", source: TS },
    { label: "Transmission", value: "7-speed", unit: "SSG", note: "Seamless Shift Gearbox, dual-clutch", source: TS },
    { label: "Drive", value: "Rear-wheel", note: "Mid-mounted engine", source: PK },
    { label: "0-60 mph", value: "2.7", unit: "sec", source: TS },
    { label: "0-124 mph", value: "6.8", unit: "sec", note: "0-200 km/h", source: TS },
    { label: "Quarter mile", value: "9.9", unit: "sec", source: TS },
    { label: "Top speed", value: "208", unit: "mph", note: "335 km/h", source: TS },
    { label: "124-0 mph", value: "100", unit: "m", note: "328 ft", source: MC },
    { label: "Dry weight", value: "2,641", unit: "lb", note: "Lightest dry weight, 1,198 kg", source: TS },
    { label: "Curb weight", value: "2,897", unit: "lb", note: "US, fluids and 100% fuel; 1,314 kg", source: TS },
    { label: "Downforce", value: "1,763.7", unit: "lb", note: "Maximum, at 155 mph", source: PK },
    { label: "Length", value: "4,744", unit: "mm", source: TS },
    { label: "Width", value: "2,153", unit: "mm", note: "At the widest point", source: TS },
    { label: "Height", value: "1,195", unit: "mm", note: "Doors closed; 1,817 mm with the doors open", source: TS },
    { label: "Built", value: "500", note: "All hand-assembled in Woking, England", source: PK },
    { label: "CO2", value: "280", unit: "g/km", note: "WLTP combined; 12.4 L/100 km", source: TS },
  ],
};

export const info: Record<string, PartInfo> = {
  front: {
    id: "front",
    kicker: "Aero",
    name: "Splitter & active aero blades",
    blurb:
      "Air reaching the nose meets four surfaces in turn: the carbon splitter, two active aero blades, fixed blades set higher behind them, and slots between the headlights and the daytime running lights. Under braking the active blades turn to shed downforce, so the front does not overpower the rear. In Race mode the nose drops, which brings the splitter closer to the ground.",
    specs: [
      { label: "Splitter", value: "+5.9", unit: "in", note: "Longer than the McLaren P1's", source: PK },
      { label: "Splitter deflection", value: "< 0.4", unit: "in", note: "At 150 mph", source: PK },
      { label: "Race mode", value: "-1.5", unit: "in", note: "Front ride height", source: PK },
      { label: "Downforce", value: "1,763.7", unit: "lb", note: "Whole car, at 155 mph", source: PK },
    ],
    highlightTogether: true,
  },
  hood: {
    id: "hood",
    kicker: "Cooling",
    name: "Bonnet & central radiator",
    blurb:
      "Instead of a low-temperature radiator on each side, as on other McLarens, the Senna has one in the centre of the nose. Air enters through a central intake and leaves through two ducts in the bonnet. Two smaller ducts under the McLaren badge guide more air through the front clamshell to add downforce.",
    specs: [
      { label: "Low-temperature radiator", value: "1", unit: "central", note: "In place of side-mounted radiators", source: PK },
      { label: "Bonnet ducts", value: "2", source: PK },
      { label: "Body panels", value: "Carbon fibre", source: PK },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "LED headlights",
    blurb:
      "Each headlamp cluster is split in two, the headlight and the daytime running light, with an air path between them. Each headlight has 21 LEDs: four for main beam, five for dipped beam and twelve for static adaptive lighting, which lights the inside of a corner by changing LED brightness with steering angle instead of moving the lamp.",
    specs: [
      { label: "LEDs per headlight", value: "21", note: "4 main beam, 5 dipped, 12 static adaptive", source: PK },
      { label: "Main-beam range", value: "1,640", unit: "ft", source: PK },
      { label: "Weight", value: "-33", unit: "%", note: "Versus the McLaren P1's headlights", source: PK },
    ],
  },
  fenders: {
    id: "fenders",
    kicker: "Aero",
    name: "Front fenders",
    blurb:
      "Ducts in the front fenders, outboard of the active blade intakes, steer air around the front wheels to calm the turbulence they make when cornering. Large openings in the wheel arches lower the pressure inside them. Like every body panel on the car, the fenders are carbon fibre.",
    specs: [
      { label: "Front fender panel", value: "0.66", unit: "kg", note: "Complete panel", source: PK },
      { label: "Material", value: "Carbon fibre", source: PK },
    ],
    highlightTogether: true,
  },
  rearfenders: {
    id: "rearfenders",
    kicker: "Cooling",
    name: "Rear fenders & side intakes",
    blurb:
      "Each rear fender is one carbon panel with two intakes: the large upper one feeds the high-temperature radiator for the engine, the lower one the rear brake duct. Air reaches them cleanly because the flow over the front clamshell and between the A-pillars and the mirrors was tuned to speed it up.",
    specs: [
      { label: "Panel weight", value: "6.3", unit: "lb", source: PK },
      { label: "Panel thickness", value: "0.04", unit: "in", source: PK },
      { label: "Intakes", value: "2", note: "Upper: high-temperature radiator. Lower: brake duct", source: PK },
    ],
    highlightTogether: true,
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "Ultra-lightweight forged wheels with nine spokes and a race-style centre lock, 19-inch at the front and 20-inch at the rear. The Pirelli P Zero Trofeo R tyres were developed for the car with Pirelli: they are made for dry tracks but approved for the road, so the car can be driven to a circuit.",
    specs: [
      { label: "Front wheel", value: "19 x 8.0J", source: TS },
      { label: "Rear wheel", value: "20 x 10.0J", source: TS },
      { label: "Front tyre", value: "245/35", unit: "R19", source: TS },
      { label: "Rear tyre", value: "315/30", unit: "R20", source: TS },
      { label: "Tyre", value: "P Zero Trofeo R", note: "Pirelli; a P Zero is a no-cost option", source: PK },
      { label: "Fixing", value: "Centre lock", source: TS },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "CCM-R carbon ceramic brakes",
    blurb:
      "The discs are a racing-derived carbon ceramic with their cooling vanes machined in rather than moulded. They conduct heat four times better than ordinary carbon ceramic discs and run cooler, which let McLaren make them smaller and shrink the brake ducts. Monobloc front calipers have six ventilated pistons. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Discs", value: "390 x 34", unit: "mm", note: "Each disc", source: PK },
      {
        label: "Making a disc",
        value: "7",
        unit: "months",
        note: "Seven times longer than a conventional carbon ceramic disc",
        source: PK,
      },
      { label: "Front calipers", value: "6-piston", note: "Monobloc, ventilated pistons", source: PK },
      { label: "62-0 mph", value: "29.5", unit: "m", source: TS },
      { label: "124-0 mph", value: "100", unit: "m", source: TS },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Body",
    name: "Dihedral doors & mirrors",
    blurb:
      "The carbon doors hinge forwards and upwards and take part of the roof with them, over low sills, so the car can be entered in a helmet. A turning vane below each mirror and a horizontal strake on the door split the air towards the side intakes. The lower door panels can be glazed as an option; on this model the right door is and the left is not.",
    specs: [
      { label: "Type", value: "Dihedral", note: "Opening with a portion of the roof", source: PK },
      { label: "Material", value: "Carbon fibre", source: PK },
      { label: "Glazed lower panels", value: "Option", source: PK },
      { label: "Upper door glass", value: "Gorilla Glass", note: "Option, in place of gloss black carbon panels", source: PK },
      { label: "Width, doors open", value: "2,893", unit: "mm", source: TS },
    ],
    highlightTogether: true,
  },
  roof: {
    id: "roof",
    kicker: "Powertrain",
    name: "Roof & snorkel intake",
    blurb:
      "The roof is part of the carbon Monocage III, whose double-walled rear structure also serves as a roll cage. The 'snorkel' standing above it takes air from the free stream straight into the carbon plenum on top of the engine. McLaren tuned both for sound, so the intake can be heard in the cockpit.",
    specs: [
      { label: "Snorkel", value: "Carbon fibre", note: "Inspired by the McLaren F1 and P1", source: PK },
      { label: "Monocage III", value: "170+", unit: "pieces", note: "In its carbon layup", source: PK },
      { label: "Height", value: "1,195", unit: "mm", note: "Doors closed", source: TS },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Active rear wing",
    blurb:
      "A double-element carbon wing, moved hydraulically, adjusts all the time to keep the aerodynamic balance right. It sweeps from its flattest DRS setting to full downforce, and it moves under heavy braking to steady the car into corners. It hangs from swan-neck pylons mounted on top, which keeps its underside clean.",
    specs: [
      { label: "Weight", value: "10.7", unit: "lb", note: "Supports more than 100 times its own weight", source: PK },
      { label: "Travel", value: "35", unit: "°", note: "From DRS to high downforce", source: PK },
      { label: "Time to move", value: "0.3-0.7", unit: "sec", note: "Depending on speed and range of movement", source: PK },
      { label: "Elements", value: "2", note: "Double-element, carbon fibre", source: PK },
    ],
  },
  decklid: {
    id: "decklid",
    kicker: "Rear end",
    name: "Rear clamshell & louvres",
    blurb:
      "The rear clamshell was shaped by aerodynamics and cooling alone. Gurney flaps ahead of a row of stepped louvres push air off the deck and down the sides, and the low pressure this leaves draws hot air out of the radiators and the engine bay without disturbing the wing. The exhausts exit through the deck, which is the lowest of any McLaren road car at its trailing edge.",
    specs: [
      { label: "Rear deck", value: "7.1", unit: "in", note: "Lower than the McLaren Super Series, at the trailing edge", source: PK },
      { label: "Material", value: "Carbon fibre", source: PK },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "M840TR twin-turbo V8",
    blurb:
      "A 4.0-litre twin-turbo V8 with a flat-plane crankshaft and dry-sump lubrication, McLaren's most powerful road-car engine at the time. It breathes through the roof snorkel into a carbon fibre intake plenum, visible through a clear engine cover, and drives the rear wheels through a seven-speed dual-clutch gearbox.",
    specs: [
      { label: "Displacement", value: "3,994", unit: "cc", source: TS },
      { label: "Power", value: "789", unit: "bhp", note: "800 PS at 7,250 rpm", source: TS },
      { label: "Torque", value: "590", unit: "lb-ft", note: "From 5,500 to 6,700 rpm", source: TS },
      { label: "Torque at 3,000 rpm", value: "516", unit: "lb-ft", source: PK },
      { label: "Carbon plenum", value: "6.4", unit: "lb", note: "Almost half a McLaren 720S cast aluminium plenum", source: PK },
      { label: "Transmission", value: "7-speed", unit: "SSG", source: TS },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Taillight blades",
    blurb:
      "Each rear light is a single slim LED blade, kept as thin as possible so it does not disturb the air leaving the rear of the car. Behind them a mesh opens up towards the centre of the car, showing the engine, driveshaft and gearbox and letting heat out.",
    specs: [
      { label: "LEDs per light", value: "84", note: "60 red, 24 amber for the indicator", source: PK },
      { label: "Weight", value: "-50", unit: "%", note: "Versus the McLaren P1's rear light", source: PK },
    ],
    highlightTogether: true,
  },
  rear: {
    id: "rear",
    kicker: "Rear end",
    name: "Double diffuser & exhaust",
    blurb:
      "The double diffuser is a single piece of carbon fibre that starts under the rear axle and rises to speed up the air leaving the underfloor, pulling the car down. The Inconel and titanium exhaust exits high, through the rear deck, with its tips angled to keep clear of the wing and the diffuser. EU cars have three exits, as on this model; some markets have two.",
    specs: [
      { label: "Diffuser", value: "1-piece", unit: "carbon", source: PK },
      { label: "Race mode", value: "-1.2", unit: "in", note: "Rear ride height (front: -1.5 in)", source: PK },
      { label: "Exhaust", value: "Inconel + titanium", source: PK },
      { label: "Exits", value: "3", note: "Standard in the EU; twin-exit in other markets", source: PK },
    ],
    highlightTogether: true,
  },
};
