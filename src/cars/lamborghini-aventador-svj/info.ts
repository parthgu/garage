import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for each group of parts.
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there. The copy describes the stock Aventador SVJ coupé;
 * the 3D model is a modified "Black-Ghost" build (see docs/MODEL.md), and some of
 * what is on screen - the wing, the wheels, the exhaust - is not what the text describes.
 *
 * Source ids:
 *   lamborghini-svj-2019  Lamborghini Media Center press release "The new Lamborghini Aventador SVJ:
 *                         Mighty Arrival in Hong Kong, China" (19 Feb 2019)
 *   lamborghini-svj-com   lamborghini.com "Aventador SVJ" model page and technical specifications
 *                         (archived 14 Jun 2019)
 */

const PR = "lamborghini-svj-2019";
const COM = "lamborghini-svj-com";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-100 km/h", value: "2.8", unit: "sec", source: PR },
  { label: "Top speed", value: ">350", unit: "km/h", source: PR },
  { label: "Power", value: "770", unit: "hp", source: PR },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2019 · Coupé",
  name: "Specifications",
  blurb:
    "The SVJ is the track-focused version of the Aventador: SV stands for Superveloce, J for Jota. Its naturally aspirated V12 makes more power than any earlier series-production Lamborghini V12, and its active aerodynamics, ALA 2.0, add 40% more downforce than the Aventador SV. It took the Nürburgring-Nordschleife lap record for production cars, and production was limited to 900.",
  specs: [
    { label: "Engine", value: "6.5 L", unit: "V12", note: "Naturally aspirated, 60°, 6,498 cc, dry sump", source: COM },
    { label: "Power", value: "770", unit: "hp", note: "566 kW, at 8,500 rpm; 770 CV on lamborghini.com", source: PR },
    { label: "Torque", value: "720", unit: "Nm", note: "At 6,750 rpm", source: PR },
    { label: "Transmission", value: "7-speed", unit: "ISR", note: "Independent Shifting Rods robotised gearbox", source: COM },
    { label: "Drive", value: "4WD", note: "Haldex generation IV, with rear-wheel steering", source: COM },
    { label: "0-100 km/h", value: "2.8", unit: "sec", source: PR },
    { label: "0-200 km/h", value: "8.6", unit: "sec", source: PR },
    { label: "Top speed", value: ">350", unit: "km/h", source: PR },
    { label: "Braking", value: "30", unit: "m", note: "100-0 km/h", source: PR },
    { label: "Dry weight", value: "1,525", unit: "kg", note: "1.98 kg/hp", source: PR },
    { label: "Nordschleife", value: "6:44.97", unit: "min", note: "Production-car lap record, 20.6 km", source: PR },
    { label: "Length", value: "4,943", unit: "mm", source: COM },
    { label: "Width", value: "2,098", unit: "mm", note: "2,273 mm including mirrors", source: COM },
    { label: "Height", value: "1,136", unit: "mm", source: COM },
    { label: "Wheelbase", value: "2,700", unit: "mm", source: COM },
    { label: "Built", value: "900", unit: "units", source: PR },
  ],
};

export const info: Record<string, PartInfo> = {
  front: {
    id: "front",
    kicker: "Aero",
    name: "Front bumper & ALA 2.0",
    blurb:
      "The SVJ's new front bumper has side fins and a new air intake, and the splitter below it is detached from the bumper, leaving a channel for air. Flaps in the splitter are part of ALA 2.0, Lamborghini's active aerodynamics: closed, they give maximum downforce for fast corners and braking; open, they let air through an inner channel to the vortex generators under the car, cutting drag.",
    specs: [
      { label: "Downforce", value: "+40", unit: "%", note: "On both axles, versus the Aventador SV", source: PR },
      { label: "Drag coefficient", value: "-1", unit: "%", note: "Versus the Aventador SV", source: PR },
      { label: "Flap response", value: "<500", unit: "ms", source: PR },
      { label: "Upper body", value: "70", unit: "%", note: "Share of the downforce gain", source: PR },
    ],
    highlightTogether: true,
  },
  frontlid: {
    id: "frontlid",
    kicker: "Bodywork",
    name: "Front bonnet & fenders",
    blurb:
      "The front bonnet, the front fenders and the doors are aluminium, hung on a carbon-fibre monocoque with aluminium front and rear frames. A three-dimensional air outlet in the bonnet directs the airflow; Lamborghini says it improves both drag and downforce.",
    specs: [
      { label: "Bonnet, fenders, doors", value: "Aluminium", source: COM },
      { label: "Chassis", value: "Carbon", unit: "monocoque", note: "Aluminium front and rear frames", source: COM },
      { label: "Width", value: "2,098", unit: "mm", note: "Excluding mirrors", source: COM },
    ],
    highlightTogether: true,
  },
  mirrors: {
    id: "mirrors",
    kicker: "Bodywork",
    name: "Doors & mirrors",
    blurb:
      "The doors are aluminium, like the front bonnet and fenders. The mirrors are heated, electrically adjustable and fold in; across them the car is 2,273 mm wide.",
    specs: [
      { label: "Doors", value: "Aluminium", source: COM },
      { label: "Mirrors", value: "Heated, folding", note: "Electrically adjustable", source: COM },
      { label: "Width across mirrors", value: "2,273", unit: "mm", source: COM },
    ],
    highlightTogether: true,
  },
  rocker: {
    id: "rocker",
    kicker: "Aero",
    name: "Rocker panels",
    blurb:
      "The SVJ's rockers, the side skirts under the doors, are new and larger, shaped on the 'Y' theme found across Lamborghini's cars. Underneath, vortex generators work with the front and rear diffusers; the underbody makes 30% of the downforce gain over the SV.",
    specs: [
      { label: "Underbody", value: "30", unit: "%", note: "Share of the downforce gain", source: PR },
      { label: "Theme", value: "'Y'", source: PR },
    ],
    highlightTogether: true,
  },
  intakes: {
    id: "intakes",
    kicker: "Cooling",
    name: "Side air intakes",
    blurb:
      "The fixed intakes ahead of the rear wheels are larger on the SVJ than on any earlier model. With the new side fins on the front bumper, they reduce drag and improve cooling overall.",
    specs: [
      { label: "Type", value: "Fixed", source: COM },
      { label: "Engine", value: "6,498", unit: "cc", note: "V12, 60°", source: COM },
    ],
    highlightTogether: true,
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "The SVJ came on 'Nireo' aluminium wheels designed for it, 20-inch at the front and 21-inch at the rear, with a new generation of Pirelli P Zero Corsa tyres. All four wheels are driven, and all four steer: at low speed the rear wheels turn against the fronts, at high speed with them.",
    specs: [
      { label: "Front wheel", value: "9J x 20", unit: "in", source: COM },
      { label: "Rear wheel", value: "13J x 21", unit: "in", source: COM },
      { label: "Front tyre", value: "255/30", unit: "ZR 20", note: "Pirelli P Zero Corsa", source: COM },
      { label: "Rear tyre", value: "355/25", unit: "ZR 21", note: "Pirelli P Zero Corsa", source: COM },
      { label: "Steering", value: "4-wheel", note: "LDS front, LRS rear", source: COM },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Carbon-ceramic brakes",
    blurb:
      "Carbon-ceramic discs all round, with six-cylinder calipers at the front and four-cylinder calipers at the rear. They stop the car from 100 km/h in 30 metres. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front", value: "400 x 38", unit: "mm", note: "6-cylinder calipers", source: COM },
      { label: "Rear", value: "380 x 38", unit: "mm", note: "4-cylinder calipers", source: COM },
      { label: "100-0 km/h", value: "30", unit: "m", source: PR },
    ],
  },
  wing: {
    id: "wing",
    kicker: "Aero",
    name: "Rear wing & aero vectoring",
    blurb:
      "On the SVJ the rear wing is all carbon fibre, high-mounted, on a new aerofoil with side winglets. With ALA off it works as a fixed wing. With ALA on, flaps on the engine bonnet open to stall it and cut drag on the straights. The wing's inner air channel is split left and right, so in a fast corner ALA can be switched on for one side alone, which loads the inside wheel: Lamborghini calls this aero vectoring.",
    specs: [
      { label: "Material", value: "Carbon fibre", source: PR },
      { label: "Inner-wheel aero load", value: "+30", unit: "%", note: "Versus the original aero vectoring", source: PR },
      { label: "Flap response", value: "<500", unit: "ms", source: PR },
    ],
  },
  decklid: {
    id: "decklid",
    kicker: "Rear end",
    name: "Engine bonnet",
    blurb:
      "The engine bonnet was redesigned for the SVJ: carbon fibre, held by quick-release clips as on a race car, with openings in a 'Y' pattern over the V12. It also carries the rear flaps of ALA 2.0, which open to stall the rear wing.",
    specs: [
      { label: "Material", value: "Carbon fibre", source: PR },
      { label: "Fixing", value: "Quick-release clips", source: PR },
      { label: "Weight distribution", value: "43 / 57", unit: "%", note: "Front / rear", source: COM },
    ],
  },
  rear: {
    id: "rear",
    kicker: "Rear end",
    name: "Diffuser & exhaust",
    blurb:
      "The rear bumper is Omega-shaped around a large new diffuser with divergent fins. The exhaust is new and lighter, with less backpressure, and on the SVJ its outlets sit high in the tail, close to the engine, which saves weight.",
    specs: [
      { label: "Diffuser", value: "Divergent fins", source: PR },
      { label: "Underbody", value: "30", unit: "%", note: "Share of the downforce gain", source: PR },
      { label: "Exhaust", value: "High-mounted", note: "Lighter, with less backpressure", source: PR },
    ],
    highlightTogether: true,
  },
};
