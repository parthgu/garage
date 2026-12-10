import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for the Lamborghini Urus (the 2018 car, as launched).
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there.
 *
 * The model on screen is a tuned car (the uploader's "Absolut" carbon kit: wing,
 * splitter, skirts, diffuser, carbon bonnet and roof, aftermarket wheels; see
 * docs/MODEL.md). This copy describes the standard Urus from Lamborghini's launch
 * press release, and says nothing about the kit: the wing, the skirts and the
 * diffuser are not inspectable.
 *
 * Units are as Lamborghini printed them in the English release: hp (with kW), Nm,
 * km/h, mm.
 *
 * Source ids:
 *   lamborghini-urus-2017   Automobili Lamborghini press release "The new Lamborghini Urus:
 *                           The world's first Super Sport Utility Vehicle" (4 Dec 2017),
 *                           with its technical data sheet
 */

const PR = "lamborghini-urus-2017";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-100 km/h", value: "3.6", unit: "sec", source: PR },
  { label: "Top speed", value: "305", unit: "km/h", source: PR },
  { label: "Power", value: "650", unit: "hp", note: "478 kW at 6,000 rpm", source: PR },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2018 · Super SUV",
  name: "Specifications",
  blurb:
    "Lamborghini's third model and its first SUV, which it called the first Super Sport Utility Vehicle: a front-mounted twin-turbo V8, the first turbocharged engine in a Lamborghini, with four-wheel drive, four-wheel steering and room for up to five. Lamborghini took its cues from the LM002 off-roader and its own super sports cars.",
  specs: [
    { label: "Engine", value: "4.0 L", unit: "V8", note: "Twin-turbo, 90°, 3,996 cc", source: PR },
    { label: "Power", value: "650", unit: "hp", note: "478 kW at 6,000 rpm", source: PR },
    { label: "Torque", value: "850", unit: "Nm", note: "At 2,250-4,500 rpm", source: PR },
    { label: "Transmission", value: "8-speed", unit: "automatic", source: PR },
    { label: "Drive", value: "4WD", note: "Torsen centre differential, torque vectoring at the rear", source: PR },
    { label: "0-200 km/h", value: "12.8", unit: "sec", source: PR },
    { label: "Curb weight", value: "< 2,200", unit: "kg", source: PR },
    { label: "Length", value: "5,112", unit: "mm", source: PR },
    { label: "Width", value: "2,016", unit: "mm", note: "Excluding mirrors", source: PR },
    { label: "Height", value: "1,638", unit: "mm", source: PR },
    { label: "Wheelbase", value: "3,003", unit: "mm", source: PR },
    { label: "Price", value: "200,000", unit: "USD", note: "US suggested retail price at launch, before tax", source: PR },
  ],
};

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Air intakes",
    blurb:
      "Large air intakes in Lamborghini's hexagonal theme, linked by a low front spoiler, feed a front-mounted 4.0-litre V8. It is the first turbocharged engine in a Lamborghini, chosen because off-road driving needs a lot of torque at low revs: the full 850 Nm arrives at 2,250 rpm.",
    specs: [
      { label: "Engine", value: "4.0 L", unit: "V8", note: "Twin-turbo, 90°", source: PR },
      { label: "Displacement", value: "3,996", unit: "cc", source: PR },
      { label: "Power", value: "650", unit: "hp", note: "478 kW at 6,000 rpm", source: PR },
      { label: "Torque", value: "850", unit: "Nm", note: "At 2,250-4,500 rpm", source: PR },
    ],
    highlightTogether: true,
  },
  hood: {
    id: "hood",
    kicker: "Body",
    name: "Bonnet",
    blurb:
      "The peaked bonnet marks where the engine sits, with diagonal lines first seen on the Countach. Under it the V8 is mounted low for the centre of gravity, with its twin-scroll turbochargers in the middle of the engine, close to the combustion chambers, for quick response. Cylinder deactivation cuts fuel use.",
    specs: [
      { label: "Turbochargers", value: "2", note: "Twin-scroll, running in parallel", source: PR },
      { label: "Valves", value: "4", unit: "per cylinder", note: "Variable valve timing", source: PR },
      { label: "Specific output", value: "162.7", unit: "hp/l", source: PR },
      { label: "Max engine speed", value: "6,800", unit: "rpm", source: PR },
    ],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "Forged aluminium wheels from 21 to 23 inches sit in hexagonal wheel arches, a detail from the LM002 and the Countach. The tyres were developed by Pirelli for the Urus, wider at the rear. Air suspension raises or lowers the car with the driving mode, and the rear wheels steer by up to 3 degrees.",
    specs: [
      { label: "Front tyre", value: "285/45 R21", note: "Up to 285/35 R23", source: PR },
      { label: "Rear tyre", value: "315/40 R21", note: "Up to 325/30 R23", source: PR },
      { label: "Ground clearance", value: "158-248", unit: "mm", note: "Adjustable via air suspension", source: PR },
      { label: "Rear steering", value: "±3.0", unit: "°", source: PR },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Carbon ceramic brakes are standard, which Lamborghini called the largest and most powerful available, built for frequent heavy braking from high speed with virtually no fade. Ten-piston aluminium calipers grip the front discs; the rear calipers are floating, with the electric parking brake built in.",
    specs: [
      { label: "Front disc", value: "440 x 40", unit: "mm", note: "Carbon ceramic", source: PR },
      { label: "Rear disc", value: "370 x 30", unit: "mm", note: "Carbon ceramic", source: PR },
      { label: "Front calipers", value: "10", unit: "pistons", note: "Aluminium", source: PR },
      { label: "Rear calipers", value: "6", unit: "pistons", note: "Cast iron, floating", source: PR },
      { label: "100-0 km/h", value: "33.7", unit: "m", source: PR },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Body",
    name: "Doors & cabin",
    blurb:
      "Four frameless aluminium doors, which accent the coupé-style roofline. The body mixes aluminium and steel, with a high-strength steel floor. Behind the doors there is room for up to five, and folding the rear bench grows the boot from 616 to 1,596 litres.",
    specs: [
      { label: "Doors", value: "Aluminium", note: "Frameless", source: PR },
      { label: "Seats", value: "Up to 5", source: PR },
      { label: "Wheelbase", value: "3,003", unit: "mm", source: PR },
      { label: "Luggage", value: "616-1,596", unit: "l", source: PR },
    ],
    highlightTogether: true,
  },
  roof: {
    id: "roof",
    kicker: "Body",
    name: "Roof",
    blurb:
      "The roofline is low and coupé-like, between a sharply inclined windscreen and steeply angled rear windows, and broadens at its base in the style of the Countach and Murciélago. In place of a C-pillar the windows meet glass on glass, and torsional beams take its job in the body structure.",
    specs: [
      { label: "Height", value: "1,638", unit: "mm", source: PR },
      { label: "Body", value: "Aluminium / steel", note: "Torsional beams replace the C-pillar", source: PR },
      { label: "Curb weight", value: "< 2,200", unit: "kg", source: PR },
    ],
  },
  tailgate: {
    id: "tailgate",
    kicker: "Body",
    name: "Tailgate",
    blurb:
      "The tailgate opens electrically, from a switch on the driver's door, the key or the tailgate itself, or, as an option, with a kick of the foot, and the driver can set how far it opens. To make loading easier, the air suspension can lower the rear of the car.",
    specs: [
      { label: "Luggage", value: "616", unit: "l", note: "1,596 l with the rear bench folded", source: PR },
      { label: "Length", value: "5,112", unit: "mm", source: PR },
    ],
  },
  aero: {
    id: "aero",
    kicker: "Aero",
    name: "Front bumper & aero",
    blurb:
      "Every panel was shaped with drag in mind. At the front, the splitter and very large intakes work with a largely covered underbody, and the wheel houses use Naca ducts to cool the front brakes. At the back, blades on the edges of the rear window and the spoilers reduce drag.",
    specs: [
      { label: "Length", value: "5,112", unit: "mm", source: PR },
      { label: "Width", value: "2,016", unit: "mm", note: "Excluding mirrors", source: PR },
      { label: "Track, front", value: "1,695", unit: "mm", source: PR },
      { label: "Track, rear", value: "1,710", unit: "mm", source: PR },
    ],
  },
  rear: {
    id: "rear",
    kicker: "Drivetrain",
    name: "Drivetrain & exhaust",
    blurb:
      "Power goes through an eight-speed automatic to all four wheels. A Torsen centre differential sends 40% of the torque to the front and 60% to the rear as standard, shifting up to 70% forwards or 87% backwards, and a torque-vectoring rear differential splits it between the rear wheels. The engine and exhaust are tuned to sound different in each driving mode, quietest in STRADA.",
    specs: [
      { label: "Transmission", value: "8-speed", unit: "automatic", source: PR },
      { label: "Torque split", value: "40/60", unit: "front/rear", note: "Up to 70% front or 87% rear", source: PR },
      { label: "Driving modes", value: "Up to 6", note: "Plus EGO, selected with the Tamburo", source: PR },
    ],
  },
};
