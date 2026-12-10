import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. The car is the first-generation Ghost in its 2014
 * Series II form, standard wheelbase, with figures as Rolls-Royce printed them for
 * the 2014 Geneva launch (UK / metric). Rolls-Royce's 2014 documents are now only on
 * archive.org; the links in SOURCES.md point there.
 *
 * Source ids:
 *   rr-ghost-ii-kit-2014     Rolls-Royce "Ghost Series II" media information + technical specifications, 4 Mar 2014
 *   rr-ghost-ii-geneva-2014  Rolls-Royce PressClub release T0170466EN, Geneva, 4 Mar 2014
 *   rr-ghost-page-2016       rolls-roycemotorcars.com Ghost model page (en-GB), archived 13 Jan 2016
 */

const KIT = "rr-ghost-ii-kit-2014";
const GVA = "rr-ghost-ii-geneva-2014";
const PAGE = "rr-ghost-page-2016";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-60 mph", value: "4.7", unit: "sec", note: "UK figure; 0-100 km/h in 4.9 sec", source: KIT },
  { label: "Top speed", value: "155", unit: "mph", note: "Governed (250 km/h)", source: KIT },
  { label: "Power", value: "563", unit: "bhp", note: "570 PS / 420 kW", source: KIT },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2014 · Series II · standard wheelbase",
  name: "Specifications",
  blurb:
    "Ghost Series II is the 2014 update of the Ghost, launched in 2009. It re-shaped the headlights, bonnet and bumpers, re-designed the seats, and added a gearbox that reads the road ahead from satellite navigation data. These are Rolls-Royce's figures for the standard-wheelbase car.",
  specs: [
    { label: "Engine", value: "6.6 L", unit: "V12", note: "Twin-turbo, direct injection, 48 valves", source: KIT },
    { label: "Power", value: "563", unit: "bhp", note: "570 PS / 420 kW at 5,250 rpm", source: KIT },
    { label: "Torque", value: "780", unit: "Nm", note: "575 lb ft at 1,500 rpm", source: KIT },
    { label: "Transmission", value: "8-speed", unit: "ZF", note: "With Satellite Aided Transmission as standard", source: KIT },
    { label: "0-60 mph", value: "4.7", unit: "sec", note: "UK figure", source: KIT },
    { label: "0-100 km/h", value: "4.9", unit: "sec", source: KIT },
    { label: "Top speed", value: "155", unit: "mph", note: "250 km/h, governed", source: KIT },
    { label: "Unladen weight", value: "2,360", unit: "kg", note: "DIN", source: KIT },
    { label: "Length", value: "5,399", unit: "mm", source: KIT },
    { label: "Width", value: "1,948", unit: "mm", source: KIT },
    { label: "Height", value: "1,550", unit: "mm", note: "Unladen", source: KIT },
    { label: "Wheelbase", value: "3,295", unit: "mm", note: "Extended Wheelbase: 3,465 mm", source: KIT },
    { label: "Boot", value: "490", unit: "L", note: "DIN", source: KIT },
    { label: "Fuel consumption", value: "14.0", unit: "L/100 km", note: "Combined; 327 g/km CO2", source: KIT },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Design",
    name: "Grille & Spirit of Ecstasy",
    blurb:
      "The Ghost's grille is softer and less formal than the Phantom's: Rolls-Royce likens its gentle curve to a jet engine's air intake rather than a traditional temple front. The Spirit of Ecstasy stands on top; on the Ghost, Rolls-Royce says, she is tilted seven degrees further forward. Inside, the same figurine is set under the crystal glass of the controller for the infotainment system.",
    specs: [
      { label: "Shape", value: "Jet intake", note: "Less formal than the Phantom's grille", source: KIT },
      { label: "Spirit of Ecstasy", value: "7°", note: "Tilted further forward", source: PAGE },
    ],
  },
  bonnet: {
    id: "bonnet",
    kicker: "Design",
    name: "Bonnet & wake channel",
    blurb:
      "A long bonnet and a short front overhang are Rolls-Royce proportions. For Series II the bonnet gained a tapered 'wake channel' running back from the Spirit of Ecstasy's wings, meant to evoke a jet's vapour trail. Lift it in the exploded view to see the V12 beneath.",
    specs: [
      { label: "Wake channel", value: "New", note: "Series II, from the mascot's wings", source: KIT },
      { label: "Length", value: "5,399", unit: "mm", note: "Whole car", source: KIT },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "Twin-turbo V12",
    blurb:
      "A 6.6-litre, direct-injection V12 with two turbochargers, which reaches its full torque at only 1,500 rpm. It drives through an eight-speed ZF automatic. New on Series II, and standard, Satellite Aided Transmission uses GPS and map data to choose the gear: approaching a bend, it holds a lower gear so that power is there on the way out. It first appeared on the Wraith in 2013.",
    specs: [
      { label: "Layout", value: "V12", note: "48 valves, direct injection, twin-turbo", source: KIT },
      { label: "Displacement", value: "6.6", unit: "L", source: KIT },
      { label: "Power", value: "563", unit: "bhp", note: "At 5,250 rpm", source: KIT },
      { label: "Torque", value: "780", unit: "Nm", note: "At 1,500 rpm", source: KIT },
      { label: "Gearbox", value: "8-speed", unit: "ZF", note: "Satellite Aided Transmission, standard", source: KIT },
    ],
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "Series II brought re-designed LED headlights, framed by an unbroken daytime running light. Their reflectors turn with the steering to light the way through a corner, and instead of dipping automatically the main beam stays on, while the light that would dazzle an oncoming driver is deflected.",
    specs: [
      { label: "Main beam", value: "LED", note: "Adaptive: reflectors follow the steering", source: KIT },
      { label: "High beam", value: "Glare-free", note: "Replaces automatic dipping", source: KIT },
      { label: "Daytime running lights", value: "Frame", note: "Around each headlight", source: GVA },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Chassis",
    name: "Wheels & suspension",
    blurb:
      "Series II comes on 19-inch wheels, with forged 21-inch wheels as an option. The car rides on air suspension. The optional Dynamic Driving Package adds re-designed front and rear struts, new steering gear and adjusted dampers for sharper cornering, while every Series II gets new hydraulic rear axle bearings for ride and rear stability.",
    specs: [
      { label: "Standard wheels", value: "19", unit: "in", source: KIT },
      { label: "Option", value: "21", unit: "in", note: "Forged", source: KIT },
      { label: "Suspension", value: "Air", note: "Adjusts itself automatically", source: PAGE },
      { label: "Turning circle", value: "13.4", unit: "m", source: KIT },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "The re-sculpted front bumper of Series II has chrome inserts in its air intakes, which now feed more cooling air to the front brakes. The car weighs 2,360 kg unladen.",
    specs: [
      { label: "Front brake cooling", value: "Via intakes", note: "Chrome inserts, new for Series II", source: KIT },
      { label: "Unladen weight", value: "2,360", unit: "kg", note: "DIN", source: KIT },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Cabin",
    name: "Coach doors",
    blurb:
      "The rear doors are coach doors, hinged at their rear edge so that they open the opposite way to the front doors. Series II also re-designed the seats: the front seats gained electronically adjustable thigh supports, and in the 'lounge seat' layout the rear seats are angled towards each other.",
    specs: [
      { label: "Rear doors", value: "Coach", source: KIT },
      { label: "Wheelbase", value: "3,295", unit: "mm", source: KIT },
      { label: "Front seats", value: "Thigh support", note: "Electronically adjustable", source: KIT },
    ],
    highlightTogether: true,
  },
};
