import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy and spec callouts for the Ferrari LaFerrari (the 2013 coupé).
 *
 * RULE: every number and every factual claim in this file is traceable to
 * docs/SOURCES.md via a `source` id. Do not add a spec without adding (or
 * pointing at) a source there.
 *
 * Figures are as Ferrari printed them: metric, with power in CV (Ferrari's
 * metric horsepower). The launch release's specification table is the main
 * source; where Ferrari's later pages differ (0-100 km/h, CO2), the note says so.
 *
 * Source ids:
 *   ferrari-2013-geneva-press          Ferrari press release "The LaFerrari unveiled at Geneva" (5 Mar 2013)
 *   ferrari-com-laferrari              ferrari.com model page "LaFerrari (2013)" (read 9 Dec 2026)
 *   ferrari-com-laferrari-2017-archive ferrari.com's earlier model page (Wayback Machine copy, 24 Dec 2017)
 *   ferrari-mag-definitive-2024        Ferrari Magazine, "The Definitive Ferrari" (27 Jun 2024)
 *   ferrari-mag-trailblazer-2023       Ferrari Magazine, "The LaFerrari: A true trailblazer" (18 Jul 2023)
 */

const PR = "ferrari-2013-geneva-press";
const COM = "ferrari-com-laferrari";
const ARC = "ferrari-com-laferrari-2017-archive";
const MAG24 = "ferrari-mag-definitive-2024";
const MAG23 = "ferrari-mag-trailblazer-2023";

/** The three headline numbers: acceleration, top speed, power (the same order for every car). */
export const headline: [Spec, Spec, Spec] = [
  { label: "0-100 km/h", value: "<3", unit: "sec", note: "Ferrari's current model page gives 2.9 sec", source: PR },
  { label: "Top speed", value: ">350", unit: "km/h", source: PR },
  { label: "Power", value: "963", unit: "CV", note: "V12 and electric motor combined", source: PR },
];

/** The whole-car spec sheet ("Specs"). */
export const overview: PartInfo = {
  id: "overview",
  kicker: "2013 · Hybrid · 499 built",
  name: "Specifications",
  blurb:
    "Ferrari's first hybrid road car, shown at the Geneva Motor Show in March 2013 as a limited series of 499. A 6.3-litre V12 mounted behind the cabin drives the rear wheels together with an electric motor, through Ferrari's HY-KERS system, which recovers energy under braking and stores it in a battery pack attached to the floor of the carbon-fibre chassis.",
  specs: [
    { label: "Engine", value: "6,262", unit: "cc", note: "65° V12, naturally aspirated", source: PR },
    { label: "Total power", value: "963", unit: "CV", note: "V12 and electric motor combined", source: PR },
    { label: "V12 power", value: "800", unit: "CV", note: "At 9,000 rpm, with dynamic ram effect", source: PR },
    { label: "Electric motor", value: "120", unit: "kW", note: "163 CV", source: PR },
    { label: "Total torque", value: ">900", unit: "Nm", source: PR },
    { label: "Max revs", value: "9,250", unit: "rpm", source: PR },
    { label: "Gearbox", value: "7-speed", unit: "DCT", note: "F1 dual-clutch", source: PR },
    { label: "0-100 km/h", value: "<3", unit: "sec", note: "Ferrari's current model page gives 2.9 sec", source: PR },
    { label: "0-200 km/h", value: "<7", unit: "sec", source: PR },
    { label: "0-300 km/h", value: "15", unit: "sec", source: PR },
    { label: "Top speed", value: ">350", unit: "km/h", source: PR },
    { label: "Weight distribution", value: "41 / 59", unit: "%", note: "Front / rear", source: PR },
    { label: "Length", value: "4,702", unit: "mm", source: PR },
    { label: "Width", value: "1,992", unit: "mm", source: PR },
    { label: "Height", value: "1,116", unit: "mm", source: PR },
    { label: "Wheelbase", value: "2,650", unit: "mm", source: PR },
    { label: "CO2", value: "330", unit: "g/km", note: "Undergoing homologation at launch; the current page shows 340 g/km", source: PR },
    { label: "Production", value: "499", unit: "coupés", source: MAG23 },
  ],
};

export const info: Record<string, PartInfo> = {
  front: {
    id: "front",
    kicker: "Aero",
    name: "Nose & front diffusers",
    blurb:
      "The aerodynamics are active and deploy automatically. Under the nose, flaps on the front diffusers rise to make the downforce that balances the rear, and a guide vane on the underbody, which at high speed channels excess air away from the front radiator to cut drag, closes. Ferrari developed the shape with CFD and in its F1 wind tunnel.",
    specs: [
      { label: "Front devices", value: "Active", note: "Diffuser flaps and an underbody guide vane", source: PR },
      { label: "Efficiency", value: "~3", note: 'Ferrari\'s aerodynamic efficiency coefficient: "nearly 3"', source: PR },
    ],
    highlightTogether: true,
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tyres",
    blurb:
      "19-inch wheels at the front and 20-inch at the rear on Pirelli P Zero tyres, much wider at the back: the rear wheels carry 59% of the weight and are the only ones driven.",
    specs: [
      { label: "Front tyre", value: "265/30", unit: "R19", note: "Pirelli P Zero", source: PR },
      { label: "Rear tyre", value: "345/30", unit: "R20", note: "Pirelli P Zero", source: PR },
      { label: "Weight on the rear", value: "59", unit: "%", source: PR },
    ],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Carbon-ceramic brakes",
    blurb:
      "Brembo carbon-ceramic (CCM) discs in a new composition, clamped by new lightweight calipers designed to keep them correctly cooled. Slide the exploded view to pull the wheels clear and see them.",
    specs: [
      { label: "Front discs", value: "398 x 223 x 36", unit: "mm", note: "As printed by Ferrari", source: PR },
      { label: "Rear discs", value: "380 x 253 x 34", unit: "mm", note: "As printed by Ferrari", source: PR },
      { label: "Make", value: "Brembo", note: "Carbon ceramic", source: PR },
      { label: "200-0 km/h", value: "-30", unit: "m", note: "Reduction in stopping distance claimed by Ferrari", source: COM },
    ],
  },
  doors: {
    id: "doors",
    kicker: "Lightweight",
    name: "Butterfly doors",
    blurb:
      "Butterfly doors. Like the sills, they are made of T1000 carbon fibre, which Ferrari used in the areas that matter most for protecting the passenger compartment; most of the tub is T800.",
    specs: [
      { label: "Material", value: "T1000", unit: "carbon fibre", note: "Doors and sills", source: COM },
      { label: "Opening", value: "Butterfly", source: MAG24 },
    ],
    highlightTogether: true,
  },
  chassis: {
    id: "chassis",
    kicker: "Structure",
    name: "Carbon-fibre chassis",
    blurb:
      "The chassis is made of four different types of carbon fibre, all hand-laminated and autoclave-cured in Ferrari's racing department. Against the Enzo's it is 27% stiffer in torsion and 22% in bending, and 20% lighter. The seat is part of the structure and fixed: the pedal box and steering wheel adjust to the driver instead.",
    specs: [
      { label: "Torsional rigidity", value: "+27", unit: "%", note: "Versus the Enzo", source: ARC },
      { label: "Beam stiffness", value: "+22", unit: "%", note: "Versus the Enzo", source: ARC },
      { label: "Chassis weight", value: "-20", unit: "%", note: "Versus the Enzo", source: ARC },
      { label: "Carbon types", value: "4", note: "Hand-laminated, autoclave-cured", source: PR },
      { label: "Height", value: "1,116", unit: "mm", source: PR },
    ],
  },
  engine: {
    id: "engine",
    kicker: "Powertrain",
    name: "V12 & HY-KERS",
    blurb:
      "A naturally aspirated 6.3-litre V12 behind the cabin, under the glass engine cover, revving to 9,250 rpm; intakes on top of the rear wheel arches add 5 CV through ram effect. It is helped by an electric motor, developed with Magneti Marelli, on the driven wheels; a second motor powers the ancillaries. The 60 kg battery pack is attached to the floor of the chassis. Lift the cover in the exploded view to see the engine.",
    specs: [
      { label: "Displacement", value: "6,262", unit: "cc", note: "65° V12", source: PR },
      { label: "V12 power", value: "800", unit: "CV", note: "At 9,000 rpm, with dynamic ram effect", source: PR },
      { label: "V12 torque", value: "700", unit: "Nm", note: "At 6,750 rpm", source: PR },
      { label: "Compression ratio", value: "13.5:1", source: PR },
      { label: "Electric motor", value: "120", unit: "kW", note: "163 CV", source: PR },
      { label: "Battery", value: "60", unit: "kg", note: "120 cells in eight modules", source: ARC },
      { label: "Total power", value: "963", unit: "CV", source: PR },
    ],
    highlightTogether: true,
  },
  rear: {
    id: "rear",
    kicker: "Aero",
    name: "Active spoiler & rear diffuser",
    blurb:
      "The tail section between the lamps is a large adjustable spoiler, which deploys automatically only when it is needed. Below it, flaps on the rear diffuser rise to increase the diffuser's extraction, balanced by the flaps on the front diffusers.",
    specs: [
      { label: "Rear devices", value: "Active", note: "Rear spoiler and diffuser flaps", source: PR },
      { label: "Top speed", value: ">350", unit: "km/h", source: PR },
      { label: "Weight distribution", value: "41 / 59", unit: "%", note: "Front / rear", source: PR },
    ],
    highlightTogether: true,
  },
};
