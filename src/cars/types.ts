import type { ComponentType } from "react";

/**
 * Car space (what every vector in a manifest is expressed in), in metres:
 *   +X = nose, +Y = up, +Z = the car's right-hand side. Origin = centre of the
 *   footprint on the ground.
 * Models are normalised into this space at load time (see `ModelBinding`).
 */
export type Vec3 = [number, number, number];

/** How a mesh should be shaded. The app owns the look; models only say "what is this". */
export type MaterialRole =
  | "paint"
  | "carbon"
  | "trim"
  | "chrome"
  | "rim"
  | "tire"
  | "disc"
  | "caliper"
  | "glass"
  | "light_glass"
  | "light_housing"
  | "light_reflector"
  | "light_emissive_front"
  | "light_emissive_rear"
  | "interior"
  /** keep the model's own material untouched */
  | "keep";

export interface Spec {
  label: string;
  value: string;
  unit?: string;
  /** small print shown under the value (conditions, options) */
  note?: string;
  /** not a published figure but a best estimate: shown like any other number, and declared on the Sources page */
  estimate?: boolean;
  /** id of the entry in docs/SOURCES.md that this number was verified against */
  source: string;
}

/** Copy + data shown when a part is inspected. Shared by mirrored parts (4 wheels -> 1 info). */
export interface PartInfo {
  id: string;
  /** short category line above the title */
  kicker: string;
  name: string;
  /** "how it works / what it does" */
  blurb: string;
  specs: Spec[];
  /** when one of the parts is hovered, outline all parts sharing this info (default: just that part) */
  highlightTogether?: boolean;
  /**
   * Optional extra panel content (e.g. an illustrated mechanical explainer).
   * Rendered below the specs; can be any React component.
   */
  Figure?: ComponentType<{ info: PartInfo }>;
}

/** One movable unit of the car. */
export interface PartDef {
  id: string;
  /** id of a PartInfo. Parts without one are not inspectable (they still explode). */
  info?: string;
  /** Offset at explode = 1, car space, metres. */
  explode: Vec3;
  /** Portion of the slider travel during which this part moves, e.g. [0, 0.6]. Default [0, 1]. */
  window?: [number, number];
  /** Inspect framing: direction from the part towards the camera (car space, need not be unit length). */
  viewDir?: Vec3;
  /** Camera distance as a multiple of the distance at which the part exactly fills the free viewport. Default 1.25. */
  viewDistance?: number;
}

/**
 * What sort of vehicle it is. The experience is the same for every kind; the kind only sets
 * the proportions it is staged at (the lineup's crop, the viewer's framing, the ground ring,
 * the shadow, the airflow - see `src/components/scene/staging.ts`) and the odd word of copy.
 */
export type VehicleKind = "car" | "motorcycle";

export interface CarManifest {
  id: string;
  /** default "car" */
  kind?: VehicleKind;
  /** URL segment (`/<slug>`) and the name of the car's model folder (`public/models/<slug>/`) */
  slug: string;
  /** manufacturer, as shown in front of the name (e.g. "BMW") */
  make: string;
  /** the model word: giant behind the car in the lineup, small in the viewer's corner */
  title: string;
  /** the rest of the name, after the word */
  subtitle: string;
  chassis: string;
  /** full descriptive name for small print / metadata */
  fullName: string;
  modelYear: string;
  /** overall size in metres: [length, width, height] - used to normalise models and frame cameras */
  dimensions: Vec3;
  /**
   * The three headline numbers, the same three for every car and in this order:
   * acceleration, top speed, power. Where the manufacturer never published one, it is
   * a best estimate, marked as such (`estimate`), with its basis in docs/SOURCES.md.
   */
  headline: [Spec, Spec, Spec];
  /** whole-car spec sheet */
  overview: PartInfo;
  info: Record<string, PartInfo>;
  parts: PartDef[];
}

/** Attribution shown in the UI. `changes` says how the model was modified (CC-BY asks for this). */
export interface ModelCredit {
  title: string;
  author: string;
  license: string;
  url: string;
  authorUrl?: string;
  licenseUrl?: string;
  changes?: string;
  /** the model this one is itself built on, for remixes: CC-BY needs both credited */
  basedOn?: { title: string; author: string; license: string; url: string; authorUrl?: string };
}

/**
 * Per-model file (`binding.json`, next to the GLB) that maps a specific model
 * onto a car manifest. Swapping models = pointing the app at another folder.
 */
export interface ModelBinding {
  /** human-readable description of the model */
  name: string;
  /** GLB file: a name relative to the binding file, or an absolute site path starting with "/"
   *  (e.g. "/models/local/<slug>/car.glb" for a model that cannot be committed) */
  file: string;
  /** true for temporary models: shows a small "stand-in" badge in the UI */
  standIn?: boolean;
  /** which axis of the model points to the nose of the car (glTF space, +Y up). Default "+z". */
  forward?: "+x" | "-x" | "+z" | "-z";
  /** overall length in metres to scale the model to. Default: the manifest's length. */
  length?: number;
  /**
   * partId -> node-name patterns (`*` wildcard, case-insensitive). A part with
   * no entry falls back to the naming convention `<partId>` / `<partId>__*`.
   */
  parts?: Record<string, string[]>;
  /** material-name pattern -> role. Unmatched materials use `defaultRole`. */
  materials?: Record<string, MaterialRole>;
  defaultRole?: MaterialRole;
  /** node-name patterns to hide entirely (badges, plates, ground planes, ...) */
  hide?: string[];
  /** render role materials double-sided. For models authored double-sided whose panels are
   *  single surfaces (wide-body kits, arch liners): otherwise you see through their backs. */
  doubleSided?: boolean;
  credit?: ModelCredit;
}

/** A model file in this build, and how it binds to its car. */
export interface ModelSource {
  /** the GLB's address, with a hash of its contents */
  url: string;
  /** its size once unpacked: what download progress is measured against */
  bytes: number;
  binding: ModelBinding;
}

/** By car slug; null for a car whose model is not in this build. */
export type ModelSources = Record<string, ModelSource | null>;
