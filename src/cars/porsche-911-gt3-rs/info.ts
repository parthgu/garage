import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. Porsche's US release gives no torque figure and
 * no US dimensions, so those come from the US press kit and the EU technical
 * data sheet respectively, and say so.
 *
 * Source ids:
 *   porsche-us-2022     Porsche Cars North America news release No. 78/22 (17 Aug 2022)
 *   porsche-us-kit      Porsche Cars North America press kit "The new Porsche 911 GT3 RS (992)"
 *   porsche-global-2022 Porsche Newsroom (global) press release (17 Aug 2022)
 *   porsche-td-2022     Porsche "Technical data 911 GT3 RS", MY P 08/2022, EU model (Germany)
 *   porsche-com         porsche.com International model page, standard equipment (read 8 Dec 2026)
 *   epa-2023            fueleconomy.gov record 46457, 2023 Porsche 911 GT3 RS
 */

const US = "porsche-us-2022";
const KIT = "porsche-us-kit";
const GL = "porsche-global-2022";
const TD = "porsche-td-2022";
const PCOM = "porsche-com";
const EPA = "epa-2023";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-60 mph", value: "3.0", unit: "sec", source: US },
  { label: "Top speed", value: "184", unit: "mph", source: US },
  { label: "Power", value: "518", unit: "hp", source: US },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2023 · 992 · US specification",
  name: "Specifications",
  blurb:
    "The GT3 RS is the track-focused version of the 911 GT3: the same high-revving, naturally aspirated 4.0-litre flat-six, with more power, shorter gearing and an aero package that makes three times the downforce of a 911 GT3 at around 124 mph.",
  specs: [
    { label: "Engine", value: "4.0 L", unit: "flat-six", note: "Naturally aspirated boxer, 3,996 cc", source: TD },
    {
      label: "Power",
      value: "518",
      unit: "hp",
      note: "Porsche's US press kit gives 517 hp (386 kW); 8,500 rpm per the EU data sheet",
      source: US,
    },
    { label: "Torque", value: "342", unit: "lb-ft", note: "At 6,300 rpm", source: KIT },
    { label: "Max engine speed", value: "9,000", unit: "rpm", source: TD },
    { label: "Transmission", value: "7-speed", unit: "PDK", note: "Dual-clutch, shorter overall ratio than the 911 GT3", source: US },
    {
      label: "Drive",
      value: "Rear-wheel",
      note: "With Porsche Torque Vectoring Plus and a fully variable rear differential lock",
      source: TD,
    },
    { label: "0-60 mph", value: "3.0", unit: "sec", source: US },
    { label: "Top speed", value: "184", unit: "mph", note: "Reached in seventh gear", source: US },
    { label: "Weight", value: "3,268", unit: "lb", note: "As stated by Porsche Cars North America", source: US },
    { label: "Downforce", value: "1,895", unit: "lb", note: "At 177 mph", source: US },
    { label: "Length", value: "4,572", unit: "mm", note: "EU data sheet", source: TD },
    { label: "Width", value: "1,900", unit: "mm", note: "2,027 mm including mirrors (EU data sheet)", source: TD },
    { label: "Height", value: "1,322", unit: "mm", note: "EU data sheet", source: TD },
    { label: "Wheelbase", value: "2,457", unit: "mm", note: "EU data sheet", source: TD },
    { label: "Fuel economy", value: "14 / 18 / 16", unit: "mpg", note: "EPA city / highway / combined", source: EPA },
  ],
};

export const info: Record<string, PartInfo> = {
  front: {
    id: "front",
    kicker: "Aero",
    name: "Front splitter & active flaps",
    blurb:
      "There is no front spoiler. A splitter divides the air into what goes over the car and what goes under it, while side blades on the front fascia push air outwards. On each side of the nose an adjustable element - a main flap angled towards the underbody and a smaller flap at the end of the brake duct - is an active aero element, moved by electric motors. The central radiator is what freed the space for them.",
    specs: [
      { label: "Downforce, ~124 mph", value: "900+", unit: "lb", note: "Whole car", source: US },
      { label: "Downforce, 177 mph", value: "1,895", unit: "lb", note: "Whole car", source: US },
      { label: "Front flaps", value: "2-part", unit: "electric", source: KIT },
      { label: "Drag coefficient", value: "0.39", unit: "cd", note: "EU data sheet", source: TD },
    ],
    highlightTogether: true,
  },
  frontlid: {
    id: "frontlid",
    kicker: "Cooling",
    name: "Front lid & central radiator",
    blurb:
      "Where other 911s have a luggage compartment, the GT3 RS has one large, angled radiator - an idea first used on the Le Mans class-winning 911 RSR - replacing the three-radiator layout of earlier cars. The hot air leaves through the two big nostrils in the carbon front lid, which also carries the printed Porsche crest. Slide the exploded view to lift the lid and see the radiator.",
    specs: [
      { label: "Radiator", value: "1", unit: "central", note: "Large and angled, in place of three", source: US },
      { label: "Lid", value: "CFRP", note: "With two large air outlets and a printed Porsche crest", source: PCOM },
      { label: "Saving", value: "2.2", unit: "lb", note: "Versus the aluminium front lid of other current 911s", source: KIT },
    ],
    highlightTogether: true,
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "LED main headlights with the daytime running lights built in as four points of light inside each lamp. They sit in the tops of the front fenders, so in the exploded view they leave with them.",
    specs: [
      { label: "Main beam", value: "LED", source: PCOM },
      { label: "Daytime running lights", value: "4-point", note: "Integrated in the headlight", source: PCOM },
    ],
  },
  fenders: {
    id: "fenders",
    kicker: "Aero",
    name: "Front fenders & louvres",
    blurb:
      "The front fenders are carbon fibre. The louvres cut into their tops vent the wheel arches, and the inlets behind the front wheels - styled after the Le Mans-winning 911 GT1 - lower the pressure inside the arches, with side blades behind them steering that air along the side of the car. The front track is 29 mm wider than a 911 GT3's.",
    specs: [
      { label: "Material", value: "CFRP", source: US },
      { label: "Front track", value: "1,630", unit: "mm", note: "EU data sheet", source: TD },
      { label: "Versus 911 GT3", value: "+29", unit: "mm", note: "Front track width", source: US },
      {
        label: "Behind the front wheels",
        value: "Inlet + side blade",
        note: "Side blades direct the air to the side of the car",
        source: GL,
      },
    ],
    highlightTogether: true,
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tires",
    blurb:
      "Forged light-alloy wheels with a single central locking nut, 20-inch at the front and 21-inch at the rear, on street-legal ultra-high-performance tires. Only the rear wheels are driven, and the rear axle also steers.",
    specs: [
      { label: "Front wheel", value: "10J x 20", unit: "in", source: TD },
      { label: "Rear wheel", value: "13J x 21", unit: "in", source: TD },
      { label: "Front tire", value: "275/35", unit: "R20", source: US },
      { label: "Rear tire", value: "335/30", unit: "R21", source: US },
      { label: "Fixing", value: "Centre lock", source: US },
      { label: "Rear-axle steering", value: "Sports tuning", source: TD },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Six-piston aluminium monobloc fixed calipers clamp 408 mm discs at the front. Against the 911 GT3, the front pistons grow from 30 to 32 mm and the discs from 34 to 36 mm thick. The rear keeps 380 mm discs with four-piston fixed calipers. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front", value: "408", unit: "mm", note: "6-piston aluminium monobloc fixed calipers", source: US },
      { label: "Rear", value: "380", unit: "mm", note: "4-piston fixed calipers", source: US },
      { label: "Front pistons", value: "32", unit: "mm", note: "Up from 30 mm on the 911 GT3", source: US },
      { label: "Front disc thickness", value: "36", unit: "mm", note: "Up from 34 mm", source: US },
      { label: "PCCB option", value: "410 / 390", unit: "mm", note: "Porsche Ceramic Composite Brakes, front / rear", source: US },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Lightweight",
    name: "Doors & mirrors",
    blurb:
      "For the first time the doors are carbon fibre, saving around 11 lb over the aluminium doors of related 911 models. With the Weissach package the upper part of each mirror housing is left as visible carbon.",
    specs: [
      { label: "Material", value: "CFRP", note: "Made of CFRP for the first time", source: KIT },
      { label: "Saving", value: "~11", unit: "lb", note: "Both doors, versus aluminium", source: KIT },
      { label: "Weissach package", value: "Visible carbon", note: "Upper mirror housings, front lid, roof, parts of the wing", source: US },
    ],
    highlightTogether: true,
  },
  roof: {
    id: "roof",
    kicker: "Aero",
    name: "Carbon roof & fins",
    blurb:
      "The roof is carbon fibre. The two fins running along it are there for the engine: they steer the warm air coming off the front radiator outwards, so the air reaching the intakes at the rear is cooler.",
    specs: [
      { label: "Material", value: "CFRP", source: US },
      { label: "Overall height", value: "1,322", unit: "mm", note: "EU data sheet", source: TD },
      { label: "Weight", value: "3,268", unit: "lb", note: "Whole car, as stated by Porsche Cars North America", source: US },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Swan-neck rear wing & DRS",
    blurb:
      "Carried on swan-neck supports, the wing has a fixed main plane and a hydraulically adjustable upper blade. It is the first production Porsche with a drag reduction system: a button flattens the wing for the straights. It is also the first whose wing tops the roof. The whole car makes 1,895 lb of downforce at 177 mph.",
    specs: [
      { label: "Downforce", value: "1,895", unit: "lb", note: "Whole car, at 177 mph", source: US },
      { label: "Versus 991.2 GT3 RS", value: "2x", note: "Downforce at about 124 mph", source: US },
      { label: "Wing area", value: "+40", unit: "%", note: "Versus the 991 II", source: KIT },
      { label: "DRS", value: "A first", note: "On a production Porsche", source: US },
      { label: "Auto-DRS", value: "> 62", unit: "mph", note: "And over 95% throttle, among other conditions", source: KIT },
    ],
  },
  decklid: {
    id: "decklid",
    kicker: "Rear end",
    name: "Engine lid",
    blurb:
      "The louvred lid over the engine is carbon fibre, like the front lid, roof, doors and front fenders. Lift it in the exploded view to see the flat-six behind the rear axle.",
    specs: [
      { label: "Material", value: "CFRP", source: KIT },
      { label: "Weight", value: "3,268", unit: "lb", note: "Whole car, as stated by Porsche Cars North America", source: US },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "Flat-six & PDK",
    blurb:
      "A naturally aspirated, dry-sump 4.0-litre flat-six that revs to 9,000 rpm. It gains power over the 911 GT3 mainly through new camshafts with different cam profiles, and keeps individual throttle bodies, one per cylinder. Behind it, the seven-speed PDK has a shorter overall ratio than the GT3's and is cooled by air intakes in the underbody.",
    specs: [
      { label: "Displacement", value: "3,996", unit: "cc", source: TD },
      { label: "Power", value: "518", unit: "hp", note: "911 GT3: 502 hp", source: US },
      { label: "Torque", value: "342", unit: "lb-ft", note: "At 6,300 rpm", source: KIT },
      { label: "Max engine speed", value: "9,000", unit: "rpm", source: TD },
      { label: "Transmission", value: "7-speed", unit: "PDK", source: US },
    ],
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Light strip",
    blurb:
      "One seamless light strip runs the width of the tail, with the PORSCHE lettering set into it. It holds the brake lights, reversing lights and indicators, with a third LED brake light above.",
    specs: [
      { label: "Layout", value: "Full-width", note: "Seamless strip with integrated PORSCHE lettering", source: PCOM },
      { label: "Third brake light", value: "LED", source: PCOM },
    ],
  },
  rear: {
    id: "rear",
    kicker: "Rear end",
    name: "Diffuser & exhaust",
    blurb:
      "The rear diffuser is a modified version of the 911 GT3's, flanked by an intake and a side blade in each rear wheel arch. Between its fins sit the two central tailpipes of the lightweight stainless-steel sports exhaust.",
    specs: [
      { label: "Tailpipes", value: "2", unit: "central", note: "Black, stainless-steel sports exhaust", source: PCOM },
      { label: "0-60 mph", value: "3.0", unit: "sec", source: US },
      { label: "Top speed", value: "184", unit: "mph", source: US },
    ],
    highlightTogether: true,
  },
};
