import type { PartInfo, Spec } from "../types";

/**
 * Inspect-panel copy for each group of parts.
 *
 * RULE: every number in this file must be traceable to docs/SOURCES.md via its
 * `source` id. Do not add a spec without adding (or pointing at) a source.
 * Spec callouts are filled in at the "spec callouts" milestone; until then the
 * arrays are intentionally empty rather than populated from memory.
 */

export const headline: Spec[] = [];

export const info: Record<string, PartInfo> = {
  grille: {
    id: "grille",
    kicker: "Front end",
    name: "Kidney grille & intakes",
    blurb:
      "The tall, frameless twin kidneys are the main breathing hole for the car: air passes through them to the radiators packed behind the bumper, while the outer intakes feed the brakes and charge-air cooling.",
    specs: [],
    highlightTogether: true,
  },
  headlights: {
    id: "headlights",
    kicker: "Lighting",
    name: "Headlights",
    blurb:
      "LED projector units sit behind a single clear lens. Low and high beam share the main modules, and the daytime running lights double as the turn signals.",
    specs: [],
  },
  hood: {
    id: "hood",
    kicker: "Body",
    name: "Hood & power dome",
    blurb:
      "The raised centre section - the power dome - makes room for the inline-six underneath and gives the nose its muscular profile. Two shallow channels either side visually pull the kidneys up into the hood.",
    specs: [],
  },
  wheels: {
    id: "wheels",
    kicker: "Rolling stock",
    name: "Wheels & tires",
    blurb:
      "Forged alloy wheels in a staggered fitment: a wider, larger-diameter rear helps put the power down while the narrower front keeps the steering sharp.",
    specs: [],
  },
  brakes: {
    id: "brakes",
    kicker: "Chassis",
    name: "Brakes",
    blurb:
      "Fixed multi-piston calipers clamp large vented discs at the front, with floating calipers at the rear. Pull the wheels away with the exploded view to see them.",
    specs: [],
  },
  mirrors: {
    id: "mirrors",
    kicker: "Aero",
    name: "Side mirrors",
    blurb:
      "The M-specific mirror caps use a twin-stalk mount and a sculpted housing so air stays attached as it passes the A-pillar, cutting drag and wind noise.",
    specs: [],
  },
  gills: {
    id: "gills",
    kicker: "Aero",
    name: "Side gills",
    blurb:
      "The gills in the front fenders are an M signature. They sit in the low-pressure zone behind the front wheels, where air that has been churned up in the wheel arch wants to escape.",
    specs: [],
  },
  roof: {
    id: "roof",
    kicker: "Body",
    name: "Carbon roof",
    blurb:
      "A carbon-fibre-reinforced plastic roof panel replaces steel at the highest point of the car. Removing mass up there lowers the centre of gravity, which reduces body roll and helps the car change direction.",
    specs: [],
  },
  decklid: {
    id: "decklid",
    kicker: "Aero",
    name: "Decklid & spoiler",
    blurb:
      "A small lip at the trailing edge of the decklid trips the airflow cleanly off the tail, trimming rear-axle lift at speed without the drag of a full wing.",
    specs: [],
    highlightTogether: true,
  },
  rear: {
    id: "rear",
    kicker: "Rear end",
    name: "Diffuser & quad exhausts",
    blurb:
      "The diffuser gives the fast-moving air under the car room to expand and slow down before it rejoins the wake, which helps hold the rear to the road. It frames the four tailpipes of the M exhaust.",
    specs: [],
    highlightTogether: true,
  },
  taillights: {
    id: "taillights",
    kicker: "Lighting",
    name: "Taillights",
    blurb:
      "Slim LED units that wrap around into the rear fenders, visually widening the car. The light signature is built from thin, layered elements rather than a single lit panel.",
    specs: [],
  },
};
