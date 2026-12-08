# The 3D model

**Status:** the repo ships a **stand-in** (a CC0 BMW 1 Series M Coupe from Blender's demo files — realistic, but _not_ an M4). The best real G82 M4 found needs a Sketchfab login to download, so it is an owner action: see [What the owner needs to do](#what-the-owner-needs-to-do). Everything in the app is built against the stand-in and swapping models is a config change.

Contents:

1. [What the owner needs to do](#what-the-owner-needs-to-do)
2. [Candidates](#candidates) — what was found, and why most "free" M4s are not usable
3. [How models plug into the app](#how-models-plug-into-the-app) — folders, `binding.json`, naming convention, material roles
4. [Remapping a new model](#remapping-a-new-model)
5. [Splitting a model into parts (Blender)](#splitting-a-model-into-parts-blender)
6. [Optimising](#optimising)
7. [The stand-in](#the-stand-in)

---

## What the owner needs to do

1. **Download the recommended model** (free, CC-BY 4.0, needs a Sketchfab account):
   [BMW M4 G82 by Rosemarin](https://sketchfab.com/3d-models/5a9007d569a846548dbf352877550c4e) → _Download 3D Model_ → pick **glTF** (or the original `.blend`/`.fbx` if offered — better for step 2).
2. **Split and name the parts.** It is one "subdivision-ready" mesh set (104k triangles before subdivision), so it will need the same treatment the stand-in got: subdivide one level, split into the parts listed in [the naming convention](#naming-convention), assign role materials. Copy `scripts/blender/build_standin.py` as the starting point ([details](#splitting-a-model-into-parts-blender)). I could not do this step without the file.
3. **Optimise** it: `pnpm model:optimize path/to/exported.glb public/models/m4/car.glb`
4. **Add a `binding.json`** next to it ([format](#bindingjson)) and check it: `pnpm model:inspect public/models/m4/car.glb --binding public/models/m4/binding.json`
5. **Point the app at it:** set `NEXT_PUBLIC_MODEL_DIR=/models/m4` (in `.env.local`, or as the default in `src/config/model.ts`).
6. Because that model is CC-BY and appears to be the author's own work, it **can be committed** (in `public/models/m4/`, not `local/`) — add the attribution line to `README.md` and `docs/SOURCES.md`. For anything _not_ redistributable (a purchased model, a game rip you want to try privately), use `public/models/local/…` instead: that folder is git-ignored.

Two things to decide while you're there:

- It is the **pre-facelift (2021–2024) G82**, not the 2025 LCI. The visible differences are the headlight internals, the taillights and wheel designs; the body is the same. No original, permissively licensed LCI model exists as far as I could find.
- The interior is simplified ("just visual parts") and there are no textures. Both are fine here: the app is exterior-only and applies its own all-black materials.

---

## Candidates

Searched Sketchfab (API, sorted by likes, downloadable only) plus general web search. The rule applied: **the uploader has to actually hold the rights.** A Creative Commons label on a game rip or on a re-upload of somebody else's model is not a licence, and a public repo is exactly where that matters.

That rule removes almost everything. Car models on Sketchfab are overwhelmingly extracted from games (CSR Racing 2, Forza, Racing Kingdom, Assetto Corsa/BeamNG mods) and then re-uploaded under "CC Attribution"; the tell-tales are game-style texture names, identical triangle counts across "different" uploads, and descriptions that say so.

### Usable

| Model                                                                                            | Author                    | Licence   | Triangles                   | Generation            | Notes                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------ | ------------------------- | --------- | --------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[BMW M4 G82](https://sketchfab.com/3d-models/5a9007d569a846548dbf352877550c4e)** ← recommended | Rosemarin (`rosemarinch`) | CC-BY 4.0 | 104,190 (subdivision-ready) | G82 pre-LCI           | Original work: the author's [ArtStation project](https://www.artstation.com/artwork/1N3NlG) was published the day before the Sketchfab upload and shows high-poly/low-poly wireframes of clean quad topology. Simplified interior, no textures. Part separation unknown until downloaded. **Needs login to download.** |
| [BMW M3 (G80)](https://sketchfab.com/3d-models/e7d8be35e2f34b7f84e0543fff7fda27)                 | Cherk (`alex20010804`)    | CC-BY     | 102,676                     | G80 pre-LCI **sedan** | Fallback only (wrong body). Looks self-made: "Low Poly model / No interior / No BMW logos", hand-named textures.                                                                                                                                                                                                       |

### Original, but the licence doesn't fit

| Model                                                                                       | Author           | Licence  | Triangles | Why not                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------- | ---------------- | -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [2021 BMW M4 Competition](https://sketchfab.com/3d-models/d3f07b471d9f4a2c9a2acf79d88a3645) | Ricy (`ngon_3d`) | CC BY-NC | 117,225   | Genuinely hand-made (43 cars with WIP notes), doors are separate. But NonCommercial, and the description adds "Free download for educational purposes only". Would need the author's permission. The most-liked M4 on Sketchfab, and widely re-uploaded by others with the licence switched to CC-BY — those re-uploads are not valid. |

### Rejected (do not use, do not commit)

| Model (Sketchfab)                                                                    | Labelled                | Triangles | Finding                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------ | ----------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "2021 BMW M4 Competition - Unmarked, detailed" — `theuniversalmodeler` (`8ea27eed…`) | CC-BY                   | 275,927   | **Game rip.** Its own description: "Credits to GameModels.ru … Model belongs to the creators of CSR Racing 2." This is the one mirrored in the Objaverse dataset, so it turns up everywhere. `eldaaar` (`a05107b1…`) and `Res1n` (`6b4d1393…`) are the same mesh. |
| "2025 BMW M4 Competition" — `ddiaz-design` (`f8141ecd…`)                             | CC BY-NC-SA             | 125,819   | **Game rip** ("Based on a Racing Kingdom 3d model"). The only LCI-looking model around. `homicivan53` "2026 BMW M4 Competition" is the same mesh relabelled CC-BY.                                                                                                |
| "BMW G80 M4 Competition" — `CasacadeOperations` (`74670176…`)                        | CC-BY                   | 456,483   | **Game rip**: texture files named `M_2021_BMW_M4_Competition_…_csr2exh.jpg`.                                                                                                                                                                                      |
| "Bmw_m4_competition_g82_2021" — `edik12308` (`f787107e…`)                            | CC-BY-SA                | 682,507   | **Game rip**: `CSR2_*` textures.                                                                                                                                                                                                                                  |
| "2024 BMW M4 Coupe Competition" — `koelkastasbers` (`a1ddd0f0…`)                     | Sketchfab Free Standard | 585,393   | **Mod rip** ("The 3D model comes from a BeamNG.Drive mod"). Also: Sketchfab's Standard licence forbids making the file available "as a stand-alone file", so it could never go in a public repo anyway.                                                           |
| "BMW M4 G82 Coupe ( Free + High-Detail )" — `SLBofficial` (`8704e302…`)              | CC-BY                   | 1,492,340 | **Re-upload, source unknown.** Bulk account (21 hi-poly cars in two weeks, bio: "not rights or licensed"); shares textures with a CSR2 rip.                                                                                                                       |
| "BMW M4 Competition 2021" — `3dcarsforyou` (`3e3e2c71…`)                             | CC-BY                   | 1,393,662 | **Unverifiable.** Five unrelated hi-poly cars uploaded the same day with boilerplate text; looks like a commercial model re-uploaded.                                                                                                                             |
| "BMW M4 G82 Competition" — `DR1KING100K` (`e7ec00b1…`)                               | CC-BY                   | 868,376   | **Unverifiable**, and it's a body-kit car, not stock.                                                                                                                                                                                                             |
| "BMW M4 CSL" — `Polyman_3D` (`5b4525b4…`)                                            | CC-BY                   | 553,077   | **Unverifiable** (marketing copy, no authorship evidence); wrong variant.                                                                                                                                                                                         |
| "BMW M3 G80 2025" — `Golden-Models` (`bb30c32d…`)                                    | CC-BY                   | 658,311   | **Relicensed re-upload** of a CC BY-NC-SA upload that is itself a game/mod conversion.                                                                                                                                                                            |

"Unverifiable" is a rejection, not a maybe: with no evidence the uploader made it, the licence can't be relied on.

### Paid options (never to be committed — `public/models/local/` only)

Nothing was purchased. The market for this car is thin and I found **no LCI model for sale**.

| Listing                                        | Price        | Triangles | Notes                                                                        |
| ---------------------------------------------- | ------------ | --------- | ---------------------------------------------------------------------------- |
| CGTrader "BMW M4 G82 2022"                     | ~$40         | ~1.37M    | Royalty-free licence; listing was unreachable when checked, may be delisted. |
| GreatCatalog "BMW M4 Competition" (Zifir3d)    | $9           | ~349k     | `.blend`; licence terms not confirmed.                                       |
| 3DCADBrowser "BMW M4 Competition [G82] (2021)" | subscription | 275,273   | Triangle count is within 0.3% of the CSR2 rip above — avoid.                 |

Before buying anything: marketplace "royalty-free" licences usually forbid making the source file obtainable. A GLB served from a public website _is_ obtainable, so read the specific licence first — this applies even if the file is never committed.

---

## How models plug into the app

A model is a **folder under `public/`** containing a GLB and a `binding.json`. The app loads whichever folder `NEXT_PUBLIC_MODEL_DIR` names:

```
public/models/
  standin/            committed, redistributable (the default)
    car.glb
    binding.json
  local/              git-ignored: anything you can't redistribute
    m4/
      car.glb
      binding.json
```

```bash
# .env.local
NEXT_PUBLIC_MODEL_DIR=/models/local/m4
```

Three layers, each ignorant of the next:

| Layer            | Where                                 | Knows about                                                                                                                                            |
| ---------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Car manifest** | `src/cars/m4/manifest.ts` + `info.ts` | The _car_: logical parts, explode vectors, inspect camera framing, copy, specs. No mesh names.                                                         |
| **Binding**      | `<model dir>/binding.json`            | One _model file_: which nodes make up which logical part, which materials play which role, which way it faces.                                         |
| **Look**         | `src/components/scene/materials.ts`   | How each material _role_ is shaded (satin black paint, tinted glass, …). Models never bring their own look unless a material is given the `keep` role. |

At load time (`src/components/scene/bindModel.ts`) the model is rotated so its nose points along +X, scaled so its length matches the manifest, dropped onto the floor and centred. So explode vectors and camera framing are always written in the same **car space**: metres, **+X nose, +Y up, +Z the car's right-hand side**, origin on the ground under the middle of the car.

### `binding.json`

```jsonc
{
  "name": "BMW M4 G82 by Rosemarin (CC-BY 4.0)", // shown nowhere important; for humans
  "file": "car.glb",
  "standIn": false, // true shows a "Stand-in model" badge in the UI
  "forward": "-z", // which glTF axis is the nose: "+x" | "-x" | "+z" | "-z"  (glTF is +Y up)
  "length": 4.8, // optional: metres to scale to. Default: the manifest's length.

  // partId -> node-name patterns (* wildcard, case-insensitive).
  // Omit a part to fall back to the naming convention below.
  "parts": {
    "hood": ["Hood_01", "hood_vent*"],
    "wheel_fl": ["Wheel.FL*", "Tyre.FL"],
  },

  // material-name pattern -> role. First match wins.
  "materials": {
    "*carpaint*": "paint",
    "*glass*": "glass",
    "tyre*": "tire",
    "BrakeDisc": "disc",
    "TailLight_Lens": "keep", // keep this model material exactly as authored
  },
  "defaultRole": "paint", // for materials nothing matched
  "hide": ["*badge*", "*logo*", "*plate*", "ground*"], // nodes to drop (de-badge here)

  "credit": { "title": "…", "author": "…", "license": "CC-BY-4.0", "url": "…" },
}
```

(Real `binding.json` files must be plain JSON — no comments.)

### Naming convention

If a part has no entry under `"parts"`, the app looks for a node named exactly `<partId>` plus any nodes named `<partId>__<anything>`. A GLB exported with these names needs **no `parts` map at all** — that is how the stand-in works.

Part ids come from the manifest (`src/cars/m4/manifest.ts`):

| Inspectable (hover outline, click to inspect)  | Explode-only                                     |
| ---------------------------------------------- | ------------------------------------------------ |
| `grille`                                       | `body` (static core: shell, interior, underbody) |
| `headlight_l`, `headlight_r`                   | `bumper_front`, `bumper_rear`                    |
| `hood`                                         | `fender_fl`, `fender_fr`                         |
| `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` | `door_l`, `door_r`                               |
| `brake_fl`, `brake_fr`, `brake_rl`, `brake_rr` | `glass_windshield`, `glass_rear`                 |
| `mirror_l`, `mirror_r`                         | `glass_side_l`, `glass_side_r`                   |
| `gill_l`, `gill_r`                             |                                                  |
| `roof`                                         |                                                  |
| `decklid`                                      |                                                  |
| `taillight_l`, `taillight_r`                   |                                                  |
| `diffuser`, `exhaust`                          |                                                  |

`_l` / `_r` are the **car's** left and right (driver's left in a LHD car). Example node names: `hood`, `wheel_fl__tire`, `wheel_fl__rim`, `brake_fl__disc`, `headlight_r__lens`.

- Meshes that no part claims still render; they are just static and not inspectable.
- A manifest part with no geometry is skipped (the dev console lists them). So a model with, say, no separate brakes still works — that part simply isn't there to inspect.
- What matters is that each part is its **own node(s)**. One merged body mesh can't be exploded; see [splitting](#splitting-a-model-into-parts-blender).

### Material roles

`paint`, `carbon`, `trim`, `chrome` (rendered as dark "shadow-line"), `rim`, `tire`, `disc`, `caliper`, `glass`, `light_glass`, `light_housing`, `light_reflector`, `light_emissive_front`, `light_emissive_rear`, `interior`, and `keep`.

A material whose name _is_ a role name gets that role automatically (again how the stand-in works). Everything except `keep` is replaced by the app's own material for that role, which is how any model ends up as the same blacked-out, de-badged satin car.

---

## Remapping a new model

```bash
# 1. see what's in the file: node names, triangles, bounds, materials
pnpm model:inspect path/to/model.glb

# 2. write binding.json (forward axis, parts, materials, hide) and check it
pnpm model:inspect path/to/model.glb --binding path/to/binding.json
#    -> ok/MISS per part, unbound nodes, nodes bound twice, materials with no role

# 3. optimise into the model folder
pnpm model:optimize path/to/model.glb public/models/local/m4/car.glb

# 4. run it
echo 'NEXT_PUBLIC_MODEL_DIR=/models/local/m4' > .env.local && pnpm dev
```

Working out `forward`: in the inspector's scene bounds the longest horizontal axis is the car's length; look at which end the `hood`/`grille`/headlight nodes sit at.

If the framing or explode directions of a part look wrong for a new model, that is a manifest change (`viewDir`, `viewDistance`, `explode` in `src/cars/m4/manifest.ts`), not a binding change — they describe the car, and are in metres in car space.

---

## Splitting a model into parts (Blender)

Most downloadable car models are split by _material_ (all paint in one mesh), not by _panel_. `scripts/blender/build_standin.py` is a worked, runnable example of fixing that headlessly, and is written to be copied:

```bash
blender -b path/to/source.blend --factory-startup \
  -P scripts/blender/build_standin.py -- --out /tmp/source.glb
```

The reusable pieces:

| Helper                                                  | Use                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bake(obj)`                                             | Applies all modifiers (mirror, subdivision, …), bakes the world transform, flips normals for mirrored instances, swaps in role materials, drops UVs.                                                                                                                         |
| `split_by(mesh, classify, per_island=True)`             | Splits a mesh into named parts by **connected island** — `classify(centre, faces, bbox)` returns the part name. This is the main tool: on most models bumpers, hood, mirrors, door handles and lights are already separate islands and only need naming (by position/size).  |
| `cut_planes(mesh, planes)` + `split_by(mesh, classify)` | For panels that are _not_ separate islands (doors, roof, fenders in a one-piece shell): insert edge loops along shut-line planes, then classify face by face. Straight cuts, so approximate — good enough to explode, and the place to spend manual time if a panel matters. |
| `emit_lr(prefix, suffix, obj)`                          | Splits a mirrored object into `<prefix>_l…` / `<prefix>_r…` by which side of the centreline each island is on.                                                                                                                                                               |

Doing it by hand instead: in Edit Mode select a panel (`L` over it for linked geometry, or box-select), `P` → _Selection_ to separate, rename the new object to the part id, repeat; then `File → Export → glTF 2.0` with _+Y Up_ on. For a subdivision-ready model like the recommended one, add a Subdivision Surface modifier (level 1–2) to the body first and export with _Apply Modifiers_.

Blender is only needed for this step. It doesn't have to be installed system-wide: the stand-in was built with Blender 4.5 LTS run straight from the downloaded `.dmg`.

---

## Optimising

```bash
pnpm model:optimize <in.glb> <out.glb> [--ratio 0.7] [--error 0.0004] [--texture-size 2048]
```

`scripts/optimize-model.mjs` (glTF-Transform): dedup → prune → weld → simplify (meshoptimizer, borders locked so panel edges stay put) → reorder → quantize → **Meshopt compression**; textures, if any, are resized and re-encoded to WebP. Node names and hierarchy are preserved (no join/flatten) because the binding depends on them.

The app decodes Meshopt locally. Draco is deliberately not enabled in the loader (its decoder would be fetched from a third-party CDN), so run downloaded models through this script rather than using them raw.

Budget: aim for under ~15 MB and roughly 500k triangles. The stand-in is **2.96 MB, 499,568 triangles, 65 mesh nodes**.

---

## The stand-in

|             |                                                                                                                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What        | The car from Blender's "BMW27" demo/benchmark scene — a BMW 1 Series M Coupe                                                                                                                                               |
| Author      | Mike Pan                                                                                                                                                                                                                   |
| Licence     | **CC0** — listed on blender.org's demo files page as "Car Demo — The popular BMW demo by Mike Pan. (CC0, 3 MB)" ([archived copy](https://web.archive.org/web/20230305042151/https://www.blender.org/download/demo-files/)) |
| Source file | `BMW27_2.blend.zip` from [download.blender.org/demo/test](https://download.blender.org/demo/test/) (also on the official mirrors)                                                                                          |
| In the repo | `public/models/standin/car.glb` + `binding.json`                                                                                                                                                                           |

It is a realistic BMW coupe, which makes it a far better development target than a blockout — but it is a different, older, smaller car. In the app it is scaled to the M4's length so framing and explode distances carry over, and the UI shows a "Stand-in model" badge whenever `standIn` is true in the binding.

What the build script does to it: applies modifiers; un-steers the front wheels and re-mounts the front-right wheel (it is inside-out in the source file — a known bug); splits the one-piece body shell into hood / roof / doors / front fenders / decklid / bumpers with plane cuts; splits mirrored objects into left and right; removes the roundels, plate artwork and all textures; renames everything to the part convention.

To rebuild it:

```bash
curl -LO https://download.blender.org/demo/test/BMW27_2.blend.zip && unzip BMW27_2.blend.zip
blender -b bmw27/bmw27_gpu.blend --factory-startup -P scripts/blender/build_standin.py -- --out /tmp/source.glb
pnpm model:optimize /tmp/source.glb public/models/standin/car.glb --ratio 0.7
```

Known limits of the stand-in: panel shut lines are straight cuts, not the real ones; panels are single-sided (you can see through the back of them when exploded); the brakes are simple; there is no separate spoiler (the "decklid" part is the lid itself).
