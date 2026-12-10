---
name: add-car
description: Add a new car to the garage site from a downloaded 3D model - licence check, Blender part split, optimised GLB, binding, manifest with sourced specs, credits, and a pass/fail check. Use when the owner asks to add, import or set up a new car or model.
argument-hint: <path to the downloaded model> [the car, e.g. "2024 Ferrari 296 GT3"]
---

# Add a car

Turn a downloaded model into a finished car on the site: a row in the lineup, its own `/<slug>` page, an exploded view, inspectable parts with sourced numbers, and credits. The steps are fixed and in this order. **`pnpm car:check <slug>` is the finish line**: the car is not done until it passes, and you report its output.

Read before starting: `docs/MODEL.md` (pipeline, binding format, naming convention, material roles, the four existing cars' sections) and `README.md` "Adding a car". Only that much: the rest of this skill says where to look next.

## Inputs

`$ARGUMENTS` should give the model (a `.zip`, a `scene.gltf` folder, `.glb`, `.fbx` or `.blend`) and which car it is. If either is missing, ask. If the owner gives a Sketchfab link instead of a file, ask them to download it ("Autoconverted format (glTF)") themselves: it needs their login, and downloading is theirs to do.

## Stop points: the owner decides these

Ask, and wait for an answer, at each of these. Never decide them yourself:

1. **The licence** (step 1).
2. **Which real car the copy describes**, when the model is a variant (body kit, race car, an older facelift). The copy always describes a real car, from the manufacturer's sources.
3. **Any estimate** in the three headline numbers (step 6). Show the figure, where it is from, and why there is no official one.
4. **Where the row goes** in the lineup. The default is last.

Batch them where you can: 1 at the start, 2–4 together once the specs research is done.

## 1. Licence and provenance (stop point)

From the download's `license.txt` and the listing: author, licence, URL, and anything the model is "based on" (CC-BY needs both credited, see `ModelCredit.basedOn`).

- **Never commit** a model whose licence does not allow redistributing it (paid, "Standard", "editorial", "no redistribution"). Such a model can only be used locally (`public/models/local/`, see MODEL.md). Say so and stop.
- **NC** (non-commercial) is acceptable: the site is non-commercial, and the M4 and M3 GTR are NC. Still say it, as MODEL.md does for those.
- **Signs of a game rip**: game-style names (`CSR2_`, `MI_*_Inst`, `TwiXeR_`), a description naming a game, the same triangle count as another upload. See MODEL.md "Candidates". Report what you find. The owner has accepted such models before; it is their call, and it goes in the provenance note.

Report this in a few lines and wait for a go-ahead.

## 2. Set up

- **Slug**: lower-case and hyphenated, `<make>-<model>[-<chassis>]`, like `porsche-911-gt3-rs` or `bmw-m3-gtr-e46`. It becomes the URL, the folder names and the script names.
- **The raw download** goes in `public/models/local/<slug>/` (git-ignored). Unzip it there. It is never committed, and nothing is copied out of it into a committed folder except through the build.
- **Blender 4.2+** (4.5 LTS is what the other cars were built with): `blender` on the PATH, or `/Applications/Blender.app/Contents/MacOS/Blender` (pass it as `BLENDER=…`). If neither is there, ask the owner to install it. Do not download it yourself.
- **Work on a branch** off `main`: `parthgu/add-<slug>`.

## 3. Look inside the model

```bash
"$BLENDER" -b --factory-startup -P scripts/blender/inspect_source.py -- public/models/local/<slug>/scene.gltf
# then, for the big meshes: can they be split by island?
"$BLENDER" -b --factory-startup -P scripts/blender/inspect_source.py -- <file> --islands <Object_A,Object_B>
```

Write down: which way the nose points; the units; whether it is organised **by part** or **by material**; whether the painted panels are separate islands; the duplicate variants, studio props (floors, backdrops, shadow planes) and decals to drop; the badges and textures worth keeping.

Then pick the **closest existing build script** as the template. Copying one is the whole point: do not start from nothing.

| The download is…                                                        | Template                        | Why                                                                       |
| ----------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------- |
| Organised by **part** (nodes named `door_L`, `hood`, …)                 | `build_porsche-911-gt3-rs.py`   | Mostly renaming, plus dropping variants and placing wheels by corner      |
| By **material**, but the panels are separate islands                    | `build_m4.py`                   | Classify islands by position and material; split left/right, front/rear   |
| By material, islands for most panels, and a **one-piece central shell** | `build_mercedes_amg_gt3_evo.py` | Classifies islands, then splits the shell along UV seams (the shut lines) |
| A **single connected shell** whose panel gaps are drawn as strips       | `build_bmw-m3-gtr-e46.py`       | Classifies each face against shut lines read off the seam strips          |
| A `.blend` with modifiers or mirrored objects                           | `build_standin.py`              | `bake`, `cut_planes`, `emit_lr` (the helpers MODEL.md describes)          |

## 4. Parts and the build

**The part list.** Reuse the ids the other cars use (`hood`, `bumper_front`, `fender_fl`/`fender_fr`, `door_l`/`door_r`, `mirror_*`, `wheel_*`, `brake_*`, `headlight_*`, `taillight_*`, `roof`, `decklid`, `wing`, `diffuser`, `exhaust`, `glass_*`, `body`; see MODEL.md "Naming convention"). Add a new id only for a part the car really has (the Porsche's `radiator`, the M3's `wing`). List only the parts this model has. `_l`/`_r` are the **car's** left and right.

**`scripts/blender/build_<slug>.py`**, copied from the template. It must:

- bake every mesh to world space and drop the wrapper nodes;
- drop the props, variants and decals you found;
- name every output node `<part>__<role>` (or `<part>__keep_<what>` for kept artwork), so the binding needs no part map;
- give every material a role. Keep the real badges, plates and lamp internals as `keep_*` (the brief says never de-badge, and the car brand's own marks stay);
- add back faces where the source relied on double-sided materials, as the M3 script does;
- print `TOTAL` / `WROTE` lines, and `UNCLASSIFIED` for anything it could not place.

**`scripts/build-<slug>.sh`**, copied from `scripts/build-porsche-911-gt3-rs.sh`: run Blender, then `optimize-model.mjs` with `--texture-size 512` and per-part `--part-ratio` budgets (cut the tyres, brakes, cabin and hidden hardware; leave painted panels and glass alone: glossy black paint shows every facet), then the binding check.

**Iterate** with `BLENDER=… scripts/build-<slug>.sh` until:

- `UNCLASSIFIED` prints nothing, or only pieces you decided to leave in `body`;
- the file is about 1–2.5 MB (the other cars are 1.0–2.4 MB) and well under 500k triangles.

## 5. `public/models/<slug>/binding.json`

Copy `public/models/bmw-m3-gtr-e46/binding.json`: `name`, `file: "car.glb"`, `forward`, `defaultRole`, `"materials": { "keep_*": "keep" }`, `doubleSided` if the panels are single sheets, and a full `credit`: `title`, `author`, `license`, `url`, `authorUrl`, `licenseUrl`, `changes`, plus `basedOn` for a remix. Plain JSON, no comments.

Check it: `pnpm model:inspect public/models/<slug>/car.glb --binding public/models/<slug>/binding.json`.

## 6. Manifest and copy: `src/cars/<slug>/`

Copy `manifest.ts` and `info.ts` from the existing car whose parts are closest, then rewrite them.

**`manifest.ts`.** Fill in the names (`make`, `title` is the giant word, `subtitle`, `chassis`, `fullName`, `modelYear`) and `dimensions` (L x W x H in metres, from a source). For `parts`, use the `pair()` / `corners()` helpers, which mirror the right-hand side. Explode vectors are in car space (+X nose, +Y up, +Z the car's right), with wheels and aero moving first and glass and roof last. Give every inspectable part a `viewDir` and `viewDistance`. Start from the template car's values and adjust in the browser.

**A motorcycle** (or any vehicle that is not a car) gets `kind: "motorcycle"` in its manifest. Everything else is the same experience; the kind only picks the proportions it is staged at, all in `src/components/scene/staging.ts`: the lineup crop (`lineupShow`), the viewer's headroom, the ground ring and its growth, the contact-shadow patch and the airflow's lead and wake. `src/cars/bmw-s1000rr/` and `scripts/blender/build_bmw-s1000rr.py` are the template: part ids such as `wheel_f` / `wheel_r`, `brake_fl` / `brake_fr` / `brake_r`, `fork`, `swingarm`, `tank`, `seat`, `tail`, `fairing_front` / `fairing_l` / `fairing_r`, `frame` and `engine`, and explode vectors about a third of a car's (the bike is framed closer). Game-rigged bikes skin each mesh to one bone (`forks_u`, `wheel_lf`, `swingarm`, ...), which says which assembly it belongs to. `pnpm car:check` checks a motorcycle's dimensions against a motorcycle's range. A new kind needs its own entry in `staging.ts` and in `check-car.mts`.

**`info.ts`.** This file is where invention is most tempting, so:

- Every number comes from a source. Prefer the manufacturer's press releases and spec sheets, use units as the manufacturer printed them, and quote the wording in `docs/SOURCES.md`.
- **Do not invent specs.** A figure you cannot source is left out and listed under "Not published / deliberately left out". The only exception is a headline number the owner approves as an estimate (`estimate: true`, with a `note` saying so).
- `headline` is always acceleration ("0-60 mph" or "0-100 km/h"), "Top speed", "Power", in that order.
- An inspectable part gets an `info` entry only if a source says something about it (the M3 GTR's lights and mirrors are not inspectable for that reason).
- Match the voice of the existing `info.ts` files: plain sentences about how the part works, no marketing words.

**`docs/SOURCES.md`.** Add a `## <Car>` section with one `### \`id\` — Publisher`entry per document: title, date, a`<https://…>`link (the Sources page reads these), and a`Used for | Value | Wording in the source` table. Then a "Not published / deliberately left out" list. Model it on the M3 GTR section.

## 7. Register and credit

- `src/cars/index.ts`: add the manifest to `cars` where the owner wants the row. The `/<slug>` page and the Sources page entry follow automatically.
- `README.md` "## Credits": one bullet in the existing pattern, with the licence's own attribution sentence and "Modified for this project: …".
- `docs/SOURCES.md` "## Assets / ### 3D model": the credit paragraph and a **Modified:** line.
- `docs/MODEL.md`: a section like the others (a table with model, author, licence, source and shipped stats, the credit quote, "What this particular car is", the provenance note, "What the pipeline does", "Rebuilding it" and "Known rough edges"), plus a line in its contents list.

## 8. Verify

1. `pnpm car:check <slug>`: every line `ok`. Fix any `FAIL`. For each `WARN`, fix it or say why it stays.
2. `pnpm typecheck && pnpm lint && pnpm format:check`.
3. In the browser (`pnpm dev`; use the `run` skill), screenshot each of these and look at them:
   - the lineup row: the car sits on its ground line and faces the right way, and the word and caption don't collide with it;
   - `/<slug>`: it opens at a front three-quarter view;
   - the exploded view at 0.5 and 1: nothing flies off or stays fused;
   - each inspectable part: the outline on hover, and the framing and panel on click;
   - the airflow on.

   The dev console must show no `[garage] <slug>: model has no geometry for parts` warning.

4. `git status`: nothing under `public/models/local/` is staged, and no files from the owner's inspiration folder.

## 9. Commit and report

Commit in small steps in the repo's style (a plain-sentence subject, and a body saying what changed and why). The steps are: the build scripts and GLB with the binding, then the manifest and sources, then the registration and credits. Don't merge, and push or open a PR only if the owner asks.

Report to the owner:

- the `car:check` result;
- the shipped size and triangle count;
- the screenshots;
- the licence and provenance notes;
- every estimate or left-out figure;
- the known rough edges (straight cuts, parts left in `body`).
