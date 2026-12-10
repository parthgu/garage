import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for the 2019 BMW S 1000 RR (K67), the standard bike.
 * (The model wears the Motorsport livery that came with the M package; the site paints it
 * black and describes the standard bike. See docs/MODEL.md.)
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there.
 *
 * Figures are metric, as BMW Motorrad printed them in Germany and the UK; the US pages
 * convert them (and quote 205 hp, the US-market rating), see "Not published / conflicting".
 *
 * Source ids:
 *   bmw-s1000rr-kit-2018   BMW Group PressClub, "The new BMW S 1000 RR." (6 Nov 2018), the press kit summary
 *   bmw-motorrad-uk-data   BMW Motorrad UK, S 1000 RR "Technical data" page
 *   bmw-motorrad-uk-page   BMW Motorrad UK, S 1000 RR model page
 *   bmw-s1000rr-sprint-estimate   the 0-100 km/h estimate (not found in a BMW document)
 */

const KIT = "bmw-s1000rr-kit-2018";
const DATA = "bmw-motorrad-uk-data";
const PAGE = "bmw-motorrad-uk-page";

/**
 * The three headline numbers: acceleration, top speed, power (the same order for every vehicle).
 * BMW Motorrad's technical data give the top speed and the power; no BMW document we could
 * reach gives an acceleration time, so that one is an estimate (see SOURCES.md).
 */
export const headline: [Spec, Spec, Spec] = [
  {
    label: "0-100 km/h",
    value: "3.1",
    unit: "sec",
    estimate: true,
    note: "Estimate: not in a BMW document we could check. The figure magazines print as BMW's claim",
    source: "bmw-s1000rr-sprint-estimate",
  },
  { label: "Top speed", value: "299", unit: "km/h", source: DATA },
  { label: "Power", value: "207", unit: "hp", note: "152 kW, at 13,500 rpm", source: DATA },
];

/** The whole-bike spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2019 · K67",
  name: "Specifications",
  blurb:
    "For 2019 the RR got a newly developed, lighter four-cylinder engine with BMW ShiftCam, a new frame in which the engine carries more of the load, new rear suspension and a lighter exhaust. The bike lost 11 kg, to 197 kg ready to ride with a full tank.",
  specs: [
    { label: "Engine", value: "999", unit: "cc", note: "Water/oil-cooled 4-cylinder in-line, BMW ShiftCam", source: DATA },
    { label: "Power", value: "207", unit: "hp", note: "152 kW, at 13,500 rpm", source: DATA },
    { label: "Torque", value: "113", unit: "Nm", note: "At 11,000 rpm", source: DATA },
    { label: "Top speed", value: "299", unit: "km/h", source: DATA },
    { label: "Gearbox", value: "6-speed", note: "Constant mesh, straight-cut gears; chain drive", source: DATA },
    { label: "Weight", value: "197", unit: "kg", note: "Unladen, road ready, fully fuelled (193.5 kg with the M package)", source: DATA },
    { label: "Length", value: "2,073", unit: "mm", source: DATA },
    { label: "Width", value: "848", unit: "mm", note: "Including mirrors", source: DATA },
    { label: "Height", value: "1,151", unit: "mm", note: "Excluding mirrors", source: DATA },
    { label: "Wheelbase", value: "1,441", unit: "mm", source: DATA },
    { label: "Seat height", value: "824", unit: "mm", source: DATA },
    { label: "Fuel tank", value: "16.5", unit: "l", source: DATA },
  ],
};

export const info: Record<string, PartInfo> = {
  frame: {
    id: "frame",
    kicker: "Chassis",
    name: "Flex Frame",
    blurb:
      "A bridge-type frame of cast aluminium that BMW calls the Flex Frame: the engine is part of the structure and takes on more of the load than before. The new layout of the main frame made room for a much leaner fuel tank and seat area, for better support and knee grip.",
    specs: [
      { label: "Frame", value: "Bridge-type", note: "Cast aluminium, load-bearing engine", source: DATA },
      { label: "Wheelbase", value: "1,441", unit: "mm", source: DATA },
      { label: "Steering head angle", value: "66.9", unit: "°", source: DATA },
      { label: "Castor", value: "93.9", unit: "mm", source: DATA },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Engine",
    name: "In-line four with ShiftCam",
    blurb:
      "A newly developed 999 cc in-line four, 4 kg lighter than the last one, with four titanium valves per cylinder. BMW ShiftCam varies the timing and the stroke of the intake valves, so the engine gives at least 100 Nm all the way from 5,500 to 14,500 rpm and still makes its peak power at 13,500.",
    specs: [
      { label: "Capacity", value: "999", unit: "cc", source: DATA },
      { label: "Bore x stroke", value: "80 x 49.7", unit: "mm", source: DATA },
      { label: "Power", value: "207", unit: "hp", note: "152 kW, at 13,500 rpm", source: DATA },
      { label: "Torque", value: "113", unit: "Nm", note: "At 11,000 rpm; at least 100 Nm from 5,500 to 14,500 rpm", source: KIT },
      { label: "Compression ratio", value: "13.3:1", source: DATA },
      { label: "Weight saved", value: "4", unit: "kg", note: "Against the previous engine", source: KIT },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Wheels",
    name: "Wheels & tyres",
    blurb:
      "Cast aluminium wheels, 17 inches front and rear, with a 190-section tyre at the back. The optional M carbon wheels, which come with a 0.5 mm thicker brake disc, take 1.7 kg off the bike in total.",
    specs: [
      { label: "Rims", value: '3.50 x 17" / 6.00 x 17"', note: "Front / rear, cast aluminium", source: DATA },
      { label: "Tyres", value: "120/70 ZR 17 / 190/55 ZR 17", note: "Front / rear", source: DATA },
      { label: "M carbon wheels", value: "-1.7", unit: "kg", note: "Option: total weight saving", source: PAGE },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Brakes",
    name: "Brakes & ABS Pro",
    blurb:
      "Two 320 mm discs at the front, each with a four-piston fixed caliper, and a single 220 mm disc at the back with a single-piston floating caliper. ABS Pro is standard: it works in the Rain, Road and Dynamic riding modes, and is switched off in Race.",
    specs: [
      { label: "Front", value: "2 x 320", unit: "mm", note: "4-piston fixed calipers", source: DATA },
      { label: "Rear", value: "220", unit: "mm", note: "Single-piston floating caliper", source: DATA },
      { label: "ABS Pro", value: "Standard", note: "Rain, Road, Dynamic; no ABS in Race", source: DATA },
    ],
  },
  fork: {
    id: "fork",
    kicker: "Front suspension",
    name: "Upside-down fork",
    blurb:
      "A 45 mm upside-down telescopic fork, adjustable for preload and for compression and rebound damping. With the optional Dynamic Damping Control, the damping is adjusted electronically: a bypass line lets it be reduced or increased within 10 milliseconds.",
    specs: [
      { label: "Fork", value: "Ø 45", unit: "mm", note: "Upside-down", source: DATA },
      { label: "Travel", value: "120", unit: "mm", source: DATA },
      { label: "Dynamic Damping Control", value: "Option", source: KIT },
    ],
  },
  swingarm: {
    id: "swingarm",
    kicker: "Rear suspension",
    name: "Swingarm & Full Floater Pro",
    blurb:
      'An aluminium "WSBK" swingarm with Full Floater Pro kinematics. The new rear suspension weighs 300 g less than before, which cuts the unsprung mass, and its strut ratio was changed from 1.9:1 to 1.65:1.',
    specs: [
      { label: "Travel", value: "117", unit: "mm", source: DATA },
      { label: "Strut ratio", value: "1.65:1", note: "Was 1.9:1", source: PAGE },
      { label: "Weight saved", value: "300", unit: "g", source: KIT },
      { label: "Final drive", value: "Chain", note: "525, 17/45", source: DATA },
    ],
  },
  exhaust: {
    id: "exhaust",
    kicker: "Exhaust",
    name: "Exhaust system",
    blurb: "A new exhaust system with a front silencer, weighing some 1.3 kg less than the old one.",
    specs: [{ label: "Weight saved", value: "1.3", unit: "kg", note: "Approx., against the previous system", source: KIT }],
  },
  headlights: {
    id: "headlights",
    kicker: "Lights",
    name: "LED headlights",
    blurb: "LED headlights are standard. The front turn indicators have moved from the fairing to the rear-view mirrors.",
    specs: [{ label: "Headlights", value: "LED", note: "Standard", source: DATA }],
  },
  taillight: {
    id: "taillight",
    kicker: "Lights",
    name: "Tail light",
    blurb:
      "There is no separate tail light: the number plate holder carries LED units that are turn signal, tail light and brake light in one, a first for BMW Motorrad.",
    specs: [{ label: "Rear light", value: "LED", note: "Turn signal, tail and brake light in one unit", source: PAGE }],
  },
  tank: {
    id: "tank",
    kicker: "Bodywork",
    name: "Fuel tank",
    blurb:
      "The narrower frame made room for a much leaner tank and seat area, which give the rider more support and a better grip with the knees.",
    specs: [
      { label: "Capacity", value: "16.5", unit: "l", source: DATA },
      { label: "Reserve", value: "4", unit: "l", note: "Approx.", source: DATA },
    ],
  },
  seat: {
    id: "seat",
    kicker: "Rider",
    name: "Seat",
    blurb:
      "The standard seat is 824 mm from the ground. The M sport seat, a special accessory, comes in three heights: 814, 824 and 849 mm.",
    specs: [
      { label: "Seat height", value: "824", unit: "mm", source: DATA },
      { label: "Inner leg curve", value: "1,827", unit: "mm", source: DATA },
    ],
  },
  cockpit: {
    id: "cockpit",
    kicker: "Cockpit",
    name: "Display & riding modes",
    blurb:
      "A 6.5-inch screen with a Pure Ride screen and three Core screens. Four riding modes are standard - Rain, Road, Dynamic and Race - with Dynamic Traction Control, and the shift assistant changes gear up and down without the clutch. The optional Pro modes add three configurable Race Pro modes, launch control and a pit lane limiter.",
    specs: [
      { label: "Display", value: "6.5", unit: "in", source: KIT },
      { label: "Riding modes", value: "4", note: "Rain, Road, Dynamic, Race; Race Pro 1-3 optional", source: KIT },
      { label: "Shift Assistant Pro", value: "Standard", source: KIT },
    ],
  },
};
