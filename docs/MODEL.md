# The 3D model

**Status:** the site ships the **real M4** — `public/models/m4/car.glb`, built from ["BMW M4" by Huzaifa Zaeem](https://sketchfab.com/3d-models/bmw-m4-4f23f654344945e2b291a957e5d2025a) (CC-BY-4.0) by a scripted pipeline: repainted black metallic, split into the manifest's parts, simplified and compressed to **3.2 MB**. The CC0 stand-in car is kept as a fallback (`NEXT_PUBLIC_MODEL_DIR=/models/standin`).

Contents:

1. [The M4 model](#the-m4-model) — source, licence, what the pipeline does, how to rebuild it
2. [The M3 GTR model](#the-m3-gtr-model) — a non-commercial game-derived model that is **not committed**: how to rebuild it locally
3. [Candidates](#candidates) — the earlier research: what else exists, and why most "free" M4s are not usable
4. [How models plug into the app](#how-models-plug-into-the-app) — folders, `binding.json`, naming convention, material roles
5. [Remapping a new model](#remapping-a-new-model)
6. [Splitting a model into parts (Blender)](#splitting-a-model-into-parts-blender)
7. [Optimising](#optimising)
8. [The stand-in](#the-stand-in)

---

## The M4 model

|                 |                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------- |
| Model           | ["BMW M4"](https://sketchfab.com/3d-models/bmw-m4-4f23f654344945e2b291a957e5d2025a) (G82)                      |
| Author          | Huzaifa Zaeem ([sketchfab.com/huzaifainnovator](https://sketchfab.com/huzaifainnovator), display name "SABLE") |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) — chosen and cleared to commit by the repo owner      |
| Source file     | glTF download: 216 nodes, 55 meshes, 30 materials, 18 textures, 533,897 triangles, 22 MB                       |
| In the repo     | `public/models/m4/car.glb` (**3.18 MB**, 334,979 triangles, 73 mesh nodes, 7 textures) + `binding.json`        |
| Not in the repo | the raw download — it lives in the git-ignored `public/models/local/bmw-m4/`                                   |

Required credit (also in the README, `docs/SOURCES.md` and the site UI):

> This work is based on "BMW M4" (https://sketchfab.com/3d-models/bmw-m4-4f23f654344945e2b291a957e5d2025a) by Huzaifa Zaeem (https://sketchfab.com/huzaifainnovator) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

It is a G82 M4 with a **wide-body / track kit**, not a stock Competition: big rear wing, front splitter and canards, vented front fenders, a centre rain light in the diffuser, centre-lock wheels and bucket seats. It is the pre-facelift (2021–2024) body. The site's copy and numbers describe the stock 2025 M4 Competition xDrive, so a few panels say things the model contradicts (the "decklid & spoiler" text talks about a lip spoiler; the model has a wing). Flagged in the PR as an open question.

### A note on provenance

Worth having on file. The download's internal names — `bBMW_M4CompetitionG82TNR0_2021…`, `Kit0_Paint_Geo_lodA`, `GrilleNoAlpha5`, `ManufacturerPlate` — follow the naming scheme of a racing game's car assets, and the file is organised the way a game organises a car (by material kit, with LOD suffixes). That suggests the geometry may come from a game rather than having been modelled by the uploader, in which case the uploader could not grant CC-BY on it. This is the same pattern that ruled out most of the [candidates](#candidates) below; the earlier research had this upload down as "unknown: no authorship evidence".

The owner has reviewed this and decided to use the model on the strength of its published CC-BY-4.0 licence. If that is ever challenged, backing out is one change: set the default in `src/config/model.ts` to `/models/standin` and delete `public/models/m4/car.glb`. The stand-in is CC0 and stays in the repo for exactly that reason.

### What the pipeline does

`scripts/build-m4.sh` runs two steps:

1. **`scripts/blender/build_m4.py`** (headless Blender). The download is organised by _material_ — one mesh for all the paint, one for all the glass, one for all four rims — inside several nested Sketchfab wrapper nodes. The script:
   - imports the glTF and bakes every mesh to world space, which **flattens** the `Sketchfab_model / root / GLTF_SceneRootNode` wrappers;
   - finds each mesh's **connected islands** (matching edges by position, so the mesh and its authored normals are left untouched) and classifies every island into a manifest part by where it is and what it is made of — splitting left/right and front/rear as it goes. Two islands hold more than one part and are divided face by face: the front clip (bumper + both fenders) and each side frame (door frame + mirror);
   - replaces materials with **roles** (`paint`, `glass`, `rim`, …) that the app shades itself. That is what makes the car black metallic: the "Nero" paint, the **cyan stripes** (they are just more paint, coloured through a palette texture) and the **cyan wheel nuts** all become black. The roof panel is authored as dark glass and is mapped to `carbon`;
   - **keeps** the original textured materials where the artwork matters: the **badges** (roundels, M4 Competition, M badges — logos are allowed), the plates, the lamp internals and the engine. These are exported as `keep_*` materials and the binding maps `keep_*` to the `keep` role;
   - joins everything into one node per part and material, named `<part>__<material>` — the [naming convention](#naming-convention), so `binding.json` needs no part map at all.
2. **`scripts/optimize-model.mjs`** with per-part budgets. More than half of the source's triangles are brake and wheel hardware (32k per caliper, 30k per rim) plus a full interior, so those are simplified hard and the body is left alone. Textures go to 512px WebP; geometry is Meshopt-compressed.

|                           | Source                    | Shipped                                                                      |
| ------------------------- | ------------------------- | ---------------------------------------------------------------------------- |
| Triangles                 | 533,897                   | 334,979                                                                      |
| Brakes (4)                | 181k                      | 96k                                                                          |
| Wheels (4)                | 121k                      | 62k                                                                          |
| Interior + engine         | 102k                      | 62k                                                                          |
| Body, lights, glass, aero | 130k                      | 116k (splitter, diffuser and cabin carbon trimmed; painted panels untouched) |
| File size                 | 22 MB (glTF + bin + PNGs) | 3.18 MB                                                                      |

The **interior** is kept (simplified) because it is visible through the glass and when the doors and roof come off in the exploded view; it is not interactive. The **engine** is a real mesh under the hood: it is kept as the node `body__keep_engine`, hidden by the hood until the exploded view lifts it away, and is there for a later engine-inspect feature.

**Git LFS is not needed**: the only binary is 3.2 MB, far below GitHub's limits (50 MB warning, 100 MB hard limit).

### Rebuilding it

```bash
# 1. download the glTF from Sketchfab (needs a free account) and unzip it to
#    public/models/local/bmw-m4/   (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-m4.sh
#    -> public/models/m4/car.glb, then prints the binding check
```

Known rough edges, all in `classify()` / `split_faces()` in `build_m4.py` if they want refining: the bumper / front-fender seam is a straight cut at one station rather than the real shut line; the door inner frames stay with the body (only the door skin, handle and door card move); the rear quarter panels are part of the body.

---

## The M3 GTR model

|             |                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["BMW M3 GTR E46 Street ACschnitzer BlackEdition"](https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) |
| Author      | Alex.Ka. ([sketchfab.com/Alex.Ka.](https://sketchfab.com/Alex.Ka.))                                                                                                 |
| Licence     | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) — **non-commercial**, and see the provenance note below                                              |
| Source file | glTF download: 56 meshes, 56 materials, 25 textures, 78,982 triangles, 14 MB                                                                                        |
| Built file  | `public/models/local/bmw-m3-gtr-e46/car.glb` (**1.30 MB**, 106,868 triangles, 91 mesh nodes, 14 textures) — **git-ignored, not in the repo**                        |
| In the repo | `public/models/bmw-m3-gtr-e46/binding.json` (its `file` is the absolute path `/models/local/bmw-m3-gtr-e46/car.glb`), the build scripts, and the car's manifest     |

Required credit (also in the README, `docs/SOURCES.md` and the site UI, from the download's `license.txt`):

> This work is based on "BMW M3 GTR E46 Street ACschnitzer BlackEdition" (https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) by Alex.Ka. (https://sketchfab.com/Alex.Ka.) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts and compressed.

(The author's Sketchfab display name is a stylised spelling of "ALEX. KA." with a car emoji; the credit uses the account name.)

### Why the GLB is not committed

Two reasons, either of which is enough:

1. **NonCommercial.** CC BY-NC allows use only for non-commercial purposes. That fits a for-fun site, but committing the file to a public repo hands it to anyone, for any purpose.
2. **Provenance.** The Sketchfab description says the model comes from the video game _Need for Speed: Most Wanted_ (2005), modified by the uploader. Geometry taken from a game belongs to the game's publisher, so the uploader may not be able to grant any licence on it — the same reason most of the M4 [candidates](#candidates) were rejected.

So the GLB is built locally into the git-ignored `public/models/local/bmw-m3-gtr-e46/`, and only the scripts, manifest, binding and docs are committed. On a machine (or a deployment) that has not built it, `/bmw-m3-gtr-e46` still renders and says "model unavailable". The repo owner decides whether to commit or deploy the file; until they do, it stays local.

### What this particular car is

The real BMW M3 GTR road version (2001) is the street-legal twin of BMW's ALMS race car. This model is a _game_ car styled after it — a black street car with a wide-body kit (bolt-on arch flares), a rear wing, AC Schnitzer and BMW badges, a Nürburgring "M Performance" sticker on the decklid, "BMW M3 GTR" number plates and Akrapovič-branded quad tailpipes. Those are kept as they are on the model (badges keep their artwork per the brief); the site's copy describes the real road car from BMW's own 2001 press material (`docs/SOURCES.md`), and says nothing about the aftermarket parts.

### What the pipeline does

`scripts/build-bmw-m3-gtr-e46.sh` runs two steps:

1. **`scripts/blender/build_bmw-m3-gtr-e46.py`** (headless Blender). Like the M4 download, this one is organised by _material_ (one mesh per material). Unlike the M4, the painted shell is a **single connected mesh** — hood, doors, fenders, bumpers and decklid are not separate islands. But the model draws its panel gaps with thin alpha-textured strips (material `stitch`), so the real shut-line positions are known, and the shell already has edges along them. The script:
   - imports the glTF, bakes every mesh to world space, and drops the studio props (`floor`, `back`, `carshadow`) and a **magazine-cover decal on the dashboard** (`playboy`). That decal shares a texture atlas with the AC Schnitzer badge, so the script also **blanks every texel of that atlas outside the badge's own UV bounds** before the image ships;
   - classifies every face of the shell, and of the seam strips, against the shut lines read off those strips (`shell_part`, constants `HOOD_EDGE`, `DOOR_REAR`, `DECK_EDGE`, …): hood (including the nose between the headlights, which carries the kidneys on an E46), front bumper, front fenders, doors, decklid, rear bumper; the rest stays `body`;
   - classifies everything else by connected island and material (`classify`): wheels (tyre, rim, nuts, centre cap) vs. brakes (disc, caliper) by distance from the hub; the roof insert and the rear wing (both one source material); glass; lamps; mirrors; exhaust; badges and plates by where they sit;
   - assigns **role materials** (`paint`, `trim`, `glass`, `rim`, …) that the app shades itself — that is what makes the car black metallic. The badges, plates, lamps, the seam strips and the textured grille meshes keep their original textured materials as `keep_*`;
   - adds **back faces** to every `paint`, `trim`, `carbon` and `interior` piece. The source materials are double-sided and the model relies on it (the arch flares, sills and liners are single sheets); the app's role materials are single-sided. `Mesh.flip_normals()` keeps the authored custom normals correct on the copy;
   - joins everything into one node per part and material, named `<part>__<material>` — the naming convention, so `binding.json` has no part map.
2. **`scripts/optimize-model.mjs`**. The source is small (79k triangles), so nothing is simplified except the cabin (scenery only, 50%) and the calipers hidden behind the wheels (50%). Textures go to 512px WebP; geometry is Meshopt-compressed.

|            | Source                    | Built                                         |
| ---------- | ------------------------- | --------------------------------------------- |
| Triangles  | 78,982                    | 106,868 (back faces added; cabin, calipers ½) |
| Draw calls | —                         | ~220 in the hero with shadows (`?debug`)      |
| File size  | 14 MB (glTF + bin + PNGs) | 1.30 MB                                       |

Parts: the same ids as the M4 where the car has the part (`hood`, `grille`, `bumper_front/rear`, `fender_fl/fr`, `door_l/r`, `mirror_l/r`, `gill_l/r`, `wheel_*`, `brake_*`, `headlight_l/r`, `taillight_l/r`, `roof`, `decklid`, `exhaust`, `glass_*`), plus **`wing`**; there is no `diffuser` (the rear bumper runs down to the tailpipes, and its small vents stay with it). The inner halves of the taillights are on the decklid, as on the real E46 coupe.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/bmw-m3-gtr-e46/source/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-bmw-m3-gtr-e46.sh
#    -> public/models/local/bmw-m3-gtr-e46/car.glb, then prints the binding check
# 3. pnpm dev and open /bmw-m3-gtr-e46
```

Built and checked with Blender 4.5.17 LTS against the download whose `scene.gltf` / `scene.bin` SHA-256 start `b9c5b6ac9a46ae24` / `6093b60a782f6cff`. A different revision of the upload may need the constants adjusted; unknown material names are printed as `UNKNOWN MATERIALS`.

Known rough edges, all in `shell_part()` / `classify()` if they want refining: shell triangles that straddle the hood's rear edge at the cowl (which has no seam strip) leave that edge slightly stepped when the hood is lifted; the door inner frames and the rear quarter panels stay with the body; the arch-flare bolts stay with the fender/body rather than a separate flare part.

---

## Candidates

_This is the research done before the owner picked the model above. It is kept because it explains what else is out there._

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

A model is a **folder under `public/`** containing a `binding.json` and (usually) the GLB it names. Each car loads `public/models/<its slug>/`; `NEXT_PUBLIC_MODEL_DIR` overrides the folder for the first car only (that is how the stand-in fallback is selected):

```
public/models/
  m4/                 the M4 (the default) - built by scripts/build-m4.sh
    car.glb
    binding.json
  standin/            the CC0 stand-in car, kept as a fallback
    car.glb
    binding.json
  bmw-m3-gtr-e46/     the M3 GTR: binding.json only - its GLB is built locally (see above)
  local/              git-ignored: raw downloads and anything you can't redistribute
    bmw-m4/           the Sketchfab download the M4 is built from
    bmw-m3-gtr-e46/   the M3 GTR download (source/) and its built car.glb
```

```bash
# .env.local
NEXT_PUBLIC_MODEL_DIR=/models/standin
```

Three layers, each ignorant of the next:

| Layer            | Where                                 | Knows about                                                                                                                                               |
| ---------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Car manifest** | `src/cars/m4/manifest.ts` + `info.ts` | The _car_: logical parts, explode vectors, inspect camera framing, copy, specs. No mesh names.                                                            |
| **Binding**      | `<model dir>/binding.json`            | One _model file_: which nodes make up which logical part, which materials play which role, which way it faces.                                            |
| **Look**         | `src/components/scene/materials.ts`   | How each material _role_ is shaded (black metallic paint, tinted glass, …). Models never bring their own look unless a material is given the `keep` role. |

At load time (`src/components/scene/bindModel.ts`) the model is rotated so its nose points along +X, scaled so its length matches the manifest, dropped onto the floor and centred. So explode vectors and camera framing are always written in the same **car space**: metres, **+X nose, +Y up, +Z the car's right-hand side**, origin on the ground under the middle of the car.

### `binding.json`

```jsonc
{
  "name": "BMW M4 G82 by Rosemarin (CC-BY 4.0)", // shown nowhere important; for humans
  "file": "car.glb", // relative to this file, or an absolute site path such as "/models/local/<slug>/car.glb"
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

If a part has no entry under `"parts"`, the app looks for a node named exactly `<partId>` plus any nodes named `<partId>__<anything>`. A GLB exported with these names needs **no `parts` map at all** — that is how both the M4 and the stand-in work.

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

A material whose name _is_ a role name gets that role automatically (again how the shipped models work). Everything except `keep` is replaced by the app's own material for that role, which is how any model ends up as the same blacked-out black-metallic car.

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
echo 'NEXT_PUBLIC_MODEL_DIR=/models/local/my-model' > .env.local && pnpm dev   # swaps the first car's model
```

Working out `forward`: in the inspector's scene bounds the longest horizontal axis is the car's length; look at which end the `hood`/`grille`/headlight nodes sit at.

If the framing or explode directions of a part look wrong for a new model, that is a manifest change (`viewDir`, `viewDistance`, `explode` in `src/cars/m4/manifest.ts`), not a binding change — they describe the car, and are in metres in car space.

---

## Splitting a model into parts (Blender)

Most downloadable car models are split by _material_ (all paint in one mesh), not by _panel_. Start by looking at what you have:

```bash
# meshes, bounds, materials
blender -b --factory-startup -P scripts/blender/inspect_source.py -- path/to/scene.gltf
# connected islands of the big meshes: can they be split into panels?
blender -b --factory-startup -P scripts/blender/inspect_source.py -- path/to/scene.gltf --islands Object_101,Object_63
```

`scripts/blender/build_m4.py` is the build script written from that output for the M4 (classify islands by position and material); it is the better template for a Sketchfab download. `scripts/blender/build_standin.py` is a worked, runnable example of fixing that headlessly, and is written to be copied:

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
pnpm model:optimize <in.glb> <out.glb> [--ratio 0.7] [--part-ratio "brake_*=0.2"]... [--error 0.0004] [--texture-size 1024]
```

`scripts/optimize-model.mjs` (glTF-Transform): dedup → prune → weld → simplify (meshoptimizer, borders locked so panel edges stay put; `--part-ratio` gives individual nodes their own budget) → reorder → quantize → **Meshopt compression**; textures, if any, are resized and re-encoded to WebP. Node names and hierarchy are preserved (no join/flatten) because the binding depends on them.

The app decodes Meshopt locally. Draco is deliberately not enabled in the loader (its decoder would be fetched from a third-party CDN), so run downloaded models through this script rather than using them raw.

Budget: aim for under ~15 MB and roughly 500k triangles. The M4 is **3.18 MB, 334,979 triangles, 73 mesh nodes**; the stand-in is 2.96 MB, 499,568 triangles, 65 mesh nodes.

---

## The stand-in

|             |                                                                                                                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What        | The car from Blender's "BMW27" demo/benchmark scene — a BMW 1 Series M Coupe                                                                                                                                               |
| Author      | Mike Pan                                                                                                                                                                                                                   |
| Licence     | **CC0** — listed on blender.org's demo files page as "Car Demo — The popular BMW demo by Mike Pan. (CC0, 3 MB)" ([archived copy](https://web.archive.org/web/20230305042151/https://www.blender.org/download/demo-files/)) |
| Source file | `BMW27_2.blend.zip` from [download.blender.org/demo/test](https://download.blender.org/demo/test/) (also on the official mirrors)                                                                                          |
| In the repo | `public/models/standin/car.glb` + `binding.json`                                                                                                                                                                           |

It is no longer the default — the app loads the M4 — but it stays in the repo as a fallback that is unquestionably redistributable (`NEXT_PUBLIC_MODEL_DIR=/models/standin`). It is a realistic BMW coupe, which made it a far better development target than a blockout — but it is a different, older, smaller car. In the app it is scaled to the M4's length so framing and explode distances carry over, and the UI shows a "Stand-in model" badge whenever `standIn` is true in the binding.

What the build script does to it: applies modifiers; un-steers the front wheels and re-mounts the front-right wheel (it is inside-out in the source file — a known bug); splits the one-piece body shell into hood / roof / doors / front fenders / decklid / bumpers with plane cuts; splits mirrored objects into left and right; removes the roundels, plate artwork and all textures; renames everything to the part convention.

To rebuild it:

```bash
curl -LO https://download.blender.org/demo/test/BMW27_2.blend.zip && unzip BMW27_2.blend.zip
blender -b bmw27/bmw27_gpu.blend --factory-startup -P scripts/blender/build_standin.py -- --out /tmp/source.glb
pnpm model:optimize /tmp/source.glb public/models/standin/car.glb --ratio 0.7
```

Known limits of the stand-in: panel shut lines are straight cuts, not the real ones; panels are single-sided (you can see through the back of them when exploded); the brakes are simple; there is no separate spoiler (the "decklid" part is the lid itself).
