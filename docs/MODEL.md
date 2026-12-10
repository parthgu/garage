# The 3D model

**Status:** the site ships a **real M4**: `public/models/m4/car.glb`, built from ["BMW M4 Modified Widebody" by VTX](https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1) (**CC-BY-NC-SA-4.0**), which credits ["BMW M4 Modified Widebody @knitro_builds"](https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8) (CC-BY-4.0). A scripted pipeline repaints it black metallic, splits it into the manifest's parts, and simplifies and compresses it to **2.29 MB**. Because of ShareAlike, **the GLB in this repo is itself CC-BY-NC-SA-4.0** (see [Licence](#licence)). The CC0 stand-in car is kept as a fallback (`NEXT_PUBLIC_MODEL_DIR=/models/standin`).

Contents:

1. [The M4 model](#the-m4-model): source, licence, what the pipeline does, how to rebuild it
   - [The Porsche 911 GT3 RS model](#the-porsche-911-gt3-rs-model): the same, for the 992 GT3 RS
   - [The Mercedes-AMG GT3 Evo model](#the-mercedes-amg-gt3-evo-model): source, licence, provenance, pipeline
   - [The M3 GTR model](#the-m3-gtr-model): source, licence (non-commercial), provenance, pipeline
   - [The McLaren Senna model](#the-mclaren-senna-model): source, licence, provenance, pipeline
   - [The LaFerrari model](#the-laferrari-model): source, licence (non-commercial, ShareAlike), provenance, pipeline
   - [The Aventador SVJ model](#the-aventador-svj-model): source, licence (non-commercial), the "Black-Ghost" kit, provenance, pipeline
   - [The Pagani Utopia model](#the-pagani-utopia-model): source, licence, provenance (a CSR Racing 2 asset), pipeline
   - [The Bugatti Tourbillon model](#the-bugatti-tourbillon-model): source, licence (non-commercial, ShareAlike), provenance, pipeline
   - [The Lamborghini Urus model](#the-lamborghini-urus-model): source, licence (non-commercial), the tuning kit, provenance, pipeline
   - [The Rolls-Royce Ghost model](#the-rolls-royce-ghost-model): source, licence, provenance (a likely BeamNG mod), pipeline
   - [The S 1000 RR model](#the-s-1000-rr-model): the first motorcycle; source, licence (NC-SA), provenance (a game rig), pipeline
2. [Candidates](#candidates): the earlier research, covering what else exists and why most "free" M4s are not usable
3. [How models plug into the app](#how-models-plug-into-the-app): folders, `binding.json`, naming convention, material roles
4. [Remapping a new model](#remapping-a-new-model)
5. [Splitting a model into parts (Blender)](#splitting-a-model-into-parts-blender)
6. [Optimising](#optimising)
7. [The stand-in](#the-stand-in)

---

## The M4 model

|                 |                                                                                                                                                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model           | ["BMW M4 Modified Widebody"](https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1) (G82, wide-body), by VTX ([sketchfab.com/VTX_car](https://sketchfab.com/VTX_car)), uploaded 9 Sep 2026                             |
| Credits         | ["BMW M4 Modified Widebody @knitro_builds"](https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8), uploaded 13 Dec 2025 by the Sketchfab account keyframesvisual, who signs as knitro_builds; CC-BY-4.0 |
| Licence         | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) (from `license.txt`; also on the listing and in the Sketchfab API). Chosen by the owner for a non-commercial site.                                                                    |
| Source file     | glTF download: 177 nodes, 61 meshes, 29 materials, 17 textures, 533,906 triangles, 21 MB                                                                                                                                                                   |
| In the repo     | `public/models/m4/car.glb` (**2.29 MB**, 333,220 triangles, 72 mesh nodes, 6 textures) + `binding.json`                                                                                                                                                    |
| Not in the repo | the raw download, which lives in the git-ignored `public/models/local/bmw-m4-modified-widebody/`                                                                                                                                                           |

### Licence

CC-BY-NC-SA-4.0 has three conditions, and all three bind this repo:

- **Attribution (BY).** The credit below appears in the README, `docs/SOURCES.md`, and the site UI (the Sources page, `/sources`, from `binding.json`'s `credit`). The first sentence is the `license.txt` line verbatim. The second credits the CC-BY model VTX names.
- **NonCommercial (NC).** No commercial use of the model or of anything built from it. The owner has confirmed the site is non-commercial: no ads, no sponsorship, no paid features. If that ever changes, this model has to go first.
- **ShareAlike (SA).** Our `car.glb` is an adaptation (repainted, split, simplified), so it is distributed under CC-BY-NC-SA-4.0 too, and the credit says so. This applies to the model file only. The code and the rest of the repo are unaffected.

> This work is based on "BMW M4 Modified Widebody" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1) by VTX (https://sketchfab.com/VTX_car) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). VTX credits "BMW M4 Modified Widebody @knitro_builds" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8) by keyframesvisual (knitro_builds) (https://sketchfab.com/keyframesvisual), licensed under CC-BY-4.0. Modified: repainted, split into parts, simplified and compressed. The modified model (`public/models/m4/car.glb`) is licensed under CC-BY-NC-SA-4.0.

### What this particular car is

It is a G82 M4 with a **wide-body / track kit**, not a stock Competition:

- a swan-neck rear wing;
- a front splitter and canards;
- vented front fenders;
- a centre rain light in the diffuser, and two pairs of tailpipes;
- the same wheel and tyre size at all four corners;
- bucket seats.

It is about **2.04 m wide** over the arches (the stock car is 1.89 m). It is the pre-facelift (2021–2024) body, headlights included. The front plate reads **"KNITRO BUILDS / IG: knitro_builds"**, the upstream creator's tag. It is kept like any other plate artwork (`bumper_front__keep_plate_front`); blank it in the build script if that is unwanted.

**It is the same car the site shipped first.** The site's first M4 was ["BMW M4" by Huzaifa Zaeem](https://sketchfab.com/3d-models/bmw-m4-4f23f654344945e2b291a957e5d2025a), CC-BY-4.0. This download is the same mesh at 1.61× the scale. After classification, every part has the same triangle count as that download, with the same "KNITRO BUILDS" plate; only the texture files are re-encoded. A few materials are named differently, and the build handles those (see below).

The site's copy and numbers describe the stock 2025 M4 Competition xDrive. Some panels contradict what is on screen; see the list in the PR / hand-over notes.

### A note on provenance

This is for the owner's information.

- The same mesh is on Sketchfab under three accounts and two licences:
  - keyframesvisual / knitro_builds, CC-BY-4.0, 534,108 faces;
  - Huzaifa Zaeem, CC-BY-4.0;
  - VTX, CC-BY-NC-SA-4.0, 534,107 faces.

  VTX's description credits the knitro_builds model and describes it as "Ultra Detailed Custom Performance Model". The geometry matches that model. VTX's own contribution appears to be the upload and the stricter licence.

- The base car's internal names (`bBMW_M4CompetitionG82TNR0_2021…`, `GrilleNoAlpha5A…9A`, `ManufacturerPlate`) follow a racing game's car-asset scheme. So the geometry may come from a game rather than from any of the uploaders, as this doc already noted for the first M4.
- The owner chose this upload and its NC-SA terms. Backing out stays a small change: set `NEXT_PUBLIC_MODEL_DIR=/models/standin`, or delete `public/models/m4/car.glb`, and the page shows "model unavailable".

### What the pipeline does

`scripts/build-m4.sh` runs two steps:

1. **`scripts/blender/build_m4.py`** (headless Blender). The download is organised by _material_ (one mesh for all the paint, one for all the glass, one for each axle's rims), inside several nested Sketchfab wrapper nodes. The script:
   - imports the glTF and **normalises the scale**: every mesh is scaled about the origin so the car is 14.7 units long. That is the frame the classifier's thresholds were written in (for the first M4, which is the same mesh at 1/1.61 the size). It then bakes every mesh to world space, which **flattens** the `Sketchfab_model / root / GLTF_SceneRootNode` wrappers;
   - finds each mesh's **connected islands** and classifies every island into a manifest part by where it is and what it is made of. Edges are matched by position, so the mesh and its authored normals are left untouched. It splits left/right and front/rear as it goes. Two islands hold more than one part and are divided face by face: the front clip (bumper + both fenders) and each side frame (door frame + mirror; a face goes to the mirror only if all its corners are inside the mirror's box, so the cut leaves no slivers);
   - keeps the **grille** to the two kidneys: their surrounds and double slats. The black plastic around them goes to `bumper_front`: the outer intakes (surrounds and fins) and two low-poly boxes behind the kidneys that close off the engine bay. Because the kidneys are open between their slats, the script also adds `grille__pick`, a flat face across each kidney's opening just behind the slats, with the material `pick`. The app never draws it; it only catches the pointer, so hovering a gap between slats picks the grille rather than the box behind it;
   - replaces materials with **roles** (`paint`, `glass`, `rim`, …) that the app shades itself. That is what makes the car black metallic: the download's gold paint, the red calipers and the wheel nuts all become black. The roof panel is authored as dark glass and is mapped to `carbon`. On the taillights, the big outer red lens is smoked `light_glass` and the light guides behind it are `light_emissive_rear`, so the lamp reads as a lit graphic rather than one flat glowing slab;
   - **keeps** the original textured materials where the artwork matters. These are exported as `keep_*` materials, which the binding maps to `keep`:
     - the badges: roundels, M4 Competition, the M badges (logos are allowed);
     - the front plate;
     - the headlight internals and the cabin light strips;
     - the engine;
   - joins everything into one node per part and material, named `<part>__<material>`. That is the [naming convention](#naming-convention), so `binding.json` needs no part map at all.

   The materials named differently from the first M4 download are:
   - the front plate, which is `Material` (matched by exact name);
   - the tailpipes, which use the lamp material (`LightA`) and are taken by position;
   - the mesh in the bumper's outer intakes, which has its own grille material and goes to `bumper_front`.

2. **`scripts/optimize-model.mjs`** with per-part budgets. More than half of the source's triangles are brake and wheel hardware (32k per caliper, 30k per rim) plus a full interior, so those are simplified hard and the body is left alone. Textures go to 512px WebP; geometry is Meshopt-compressed.

|                                    | Source                       | Shipped |
| ---------------------------------- | ---------------------------- | ------- |
| Triangles                          | 533,906                      | 333,220 |
| Brakes (4)                         | 181k                         | 96k     |
| Wheels (4)                         | 121k                         | 62k     |
| Interior, engine, cabin carbon     | 111k                         | 67k     |
| Body, lights, glass, aero, exhaust | 121k                         | 109k    |
| File size                          | 21 MB (glTF + bin + 17 PNGs) | 2.29 MB |

The binding sets **`doubleSided: true`**. Every material in the source is authored double-sided, and some aero pieces are single surfaces, which would otherwise be see-through from behind.

The **interior** is kept (simplified) because it is visible through the glass and when the doors and roof come off in the exploded view; it is not interactive. The **engine** is a real mesh under the hood: it is kept as the node `body__keep_engine`, hidden by the hood until the exploded view lifts it away, and is there for a later engine-inspect feature.

**Git LFS is not needed**: the only binary is 2.29 MB, far below GitHub's limits (50 MB warning, 100 MB hard limit).

### Rebuilding it

```bash
# 1. download the glTF from Sketchfab ("Autoconverted format (glTF)"; needs a free account) and unzip it to
#    public/models/local/bmw-m4-modified-widebody/   (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-m4.sh
#    -> public/models/m4/car.glb, then prints the binding check
```

Built and checked with Blender 4.5 LTS. Because the scale is normalised, the same script also builds the first M4's download unchanged. Known rough edges, all in `classify()` / `split_faces()` in `build_m4.py` if they want refining:

- The bumper / front-fender seam is a straight cut at one station rather than the real shut line.
- The door inner frames stay with the body; only the door skin, handle and door card move.
- The rear quarter panels are part of the body.

---

## The Porsche 911 GT3 RS model

|                 |                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Model           | ["Porsche GT3 RS"](https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d) (992)                 |
| Author          | Black Snow ([sketchfab.com/BlackSnow02](https://sketchfab.com/BlackSnow02))                                               |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) per the download's `license.txt` — see the provenance note below |
| Source file     | glTF download: 291 meshes, 88 materials, 13 texture images, 368,800 triangles, 19 MB                                      |
| In the repo     | `public/models/porsche-911-gt3-rs/car.glb` (**1.98 MB**, 291,307 triangles, 85 mesh nodes, 1 texture) + `binding.json`    |
| Not in the repo | the raw download — it lives in the git-ignored `public/models/local/porsche-911-gt3-rs/`                                  |

Required credit (also in the README, `docs/SOURCES.md` and the site UI):

> This work is based on "Porsche GT3 RS" (https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

A **992-generation 911 GT3 RS** (2023 on), identified from the geometry rather than the title: the swan-neck rear wing whose top edge sits above the roofline (a first for the 992 RS), the two large radiator-outlet "nostrils" in the front lid over a single angled central radiator (`radiator` node, in the nose where other 911s have luggage space), louvres in the tops of the front fenders, fins on the roof, the full-width rear light strip with PORSCHE lettering, and a steering wheel texture with a DRS button and a 9,000 rpm redline. It is the standard body, painted, with a carbon front lid and roof; the wheels are a Y-spoke centre-lock design and the brakes are generic (see below).

Things the model gets wrong or simplifies: the tyres are the same size front and rear (the real car is staggered, 20/21 in); the brakes are not the GT3 RS's; the engine is a rough stand-in mesh (block, intake, exhaust); the cabin is complete but low-detail.

### A note on provenance

The download's internal names point to a game / driving-sim origin, more clearly than the M4's did:

- **`CSR2_Badge`** appears in node names (`TwiXeR_992_gt3rs_carbon_Wing_TwiXeR_992_CSR2_Badge_0`, also on the wing legs, engine lid and rear bumper). CSR Racing 2 is the game several rejected M4 candidates were ripped from (see [Candidates](#candidates)).
- Every node and material is prefixed **`TwiXeR_992_`** — a name that is not the uploader's — and the part list follows a vehicle-mod convention (`coilover_RL`, `halfshaft_F` / `halfshaft_e_F`, `dash_9000`, `needle_tacho_9000`, `steeringbox`, `fueltank`, separate `_chrome` / `_antichrome` variants of the same trim). The source also holds duplicate _variant_ meshes in the same place, which is how mod configurators work, not how a hand-built showcase model is laid out.
- The brakes are named **`amdb11_*`** (Aston Martin DB11): borrowed from another asset.
- The Sketchfab page gives no making-of evidence, and earlier research in this repo found no evidence that this uploader authors their car models (the description only links to an asset site).

So it is likely the uploader could not actually grant CC-BY on this geometry. The site uses it on the strength of its published licence, as with the M4; that is the owner's call. Backing out is one change: delete `public/models/porsche-911-gt3-rs/car.glb` (the page then says "model unavailable"), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-porsche-911-gt3-rs.sh` runs two steps:

1. **`scripts/blender/build_porsche-911-gt3-rs.py`** (headless Blender). Unlike the M4 download, this one is already organised by **part**: every mesh hangs under a group node named after what it is (`gt3rs_door_L`, `gt3rs_carbon_hood`, `gt3rs_carbon_Wing`, `headlight_R_led`, …) and carries one material. So the script mostly renames. It
   - bakes every mesh to world space (flattening the `Sketchfab_model / GT3 RS.fbx / RootNode` wrappers);
   - **drops the duplicate variants** (chrome vs. "antichrome" door trims and tailpipes, the dash with and without the stopwatch, two tacho needles, two sets of half-shafts, an alternative silencer, a second copy of the PORSCHE lettering) and the inner layer of every window — 24k triangles that would otherwise z-fight or double the glass;
   - maps each mesh to a manifest part from its group name — wheels, tyres and brakes by position, because their group names (`Object_4.002`, `amdb11_brakedisc_FR.003`) do not say which corner — and to a **role** material from its source material. That is what gives the car its black finish, including the grey paint, the carbon weave, the red calipers and the red seat trim;
   - **keeps** the two pieces of real badge artwork: the Porsche crest printed on the front lid (`hood__keep_badge`, textured) and the PORSCHE lettering in the light strip (`taillight__keep_lettering`);
   - splits two meshes face by face: the rear bumper's black plastic into `bumper_rear` / `diffuser` (below 0.3 m, inside the wheel arches), and the duplicate lettering band out of a rear-bumper mesh;
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` needs no part map.
2. **`scripts/optimize-model.mjs`** with per-part budgets: tyre tread, calipers, the cabin, the chassis underneath and the headlight internals are simplified; painted panels, glass and aero are left alone. The one texture (the crest) goes to 512 px WebP; geometry is Meshopt-compressed.

Parts that differ from the M4: no `grille` or `gill_*` (the car has neither); one `taillight` (a full-width strip, not two lamps); new `wing` (swan-neck wing + supports), `engine` (the flat-six and gearbox behind the rear axle, under `decklid`), `radiator` (the central radiator under the front lid, which rises out of the nose in the exploded view) and `skirt_l` / `skirt_r`. `hood` is the front lid and `decklid` the louvred engine lid; the headlights explode with the front fenders because on this car they sit in them.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to public/models/local/porsche-911-gt3-rs/  (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-porsche-911-gt3-rs.sh
#    -> public/models/porsche-911-gt3-rs/car.glb, then prints the binding check
```

Known rough edges: the engine-lid centre plaque is mapped onto the source's dashboard-icon texture, so it is shaded as a dark lamp housing rather than kept; the PORSCHE lettering's original material is near-black, so on the black car it reads only as a highlight; the bumper / diffuser split is a straight height cut.

---

## The Mercedes-AMG GT3 Evo model

|                 |                                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model           | ["Mercedes AMG GT3 Evo 2020 \| www.vecarz.com"](https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-2020-wwwvecarzcom-39e77243109f4e5cb7134b6f31c8f619) — the GT3 race car |
| Author          | vecarz ([sketchfab.com/heynic](https://sketchfab.com/heynic)); the description thanks "Gin Kern Creative Cloud" for sharing it (see provenance below)                       |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/)                                                                                                                    |
| Source file     | glTF download: 179 nodes, 57 meshes, 34 materials, 41 textures, 496,612 triangles, 53 MB                                                                                    |
| Built           | `public/models/mercedes-amg-gt3-evo/car.glb` (**2.12 MB**, 282,117 triangles, 86 mesh nodes) + `binding.json`                                                               |
| Not in the repo | the raw download — it lives in the git-ignored `public/models/local/mercedes-amg-gt3-evo/src/`                                                                              |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), copied from the download's `license.txt`:

> This work is based on "Mercedes AMG GT3 Evo 2020 | www.vecarz.com" (https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-2020-wwwvecarzcom-39e77243109f4e5cb7134b6f31c8f619) by vecarz (https://sketchfab.com/heynic) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted black metallic (livery included), stickers removed, split into parts, simplified and compressed.

This replaced an earlier pick, vecarz's "Mercedes AMG GT4" (CC-BY-NC-SA-4.0; its GLB was never committed). Its pipeline, manifest and sources are in the git history.

### A note on provenance

Worth having on file, as for the M4. The upload's description reads: "Thank you [Gin Kern Creative Cloud] for sharing this beautiful model, I am so sorry list your name here so late after I realise I forgot list your credit", linking to <https://sketchfab.com/3d-models/2020-mercedes-amg-gt3-evo-648f50c6e8994dc882fc9bce95579bcc> — a listing that **no longer exists** (the Sketchfab API returns 404), so the original uploader's licence cannot be checked. The file itself looks like a game asset rather than an original modelling job: material names in the Unreal Engine style (`MI_…_Inst` material instances, `*_Share` shared materials, the engine default `WorldGridMaterial`), "`.obj.cleaner.materialmerger.gles`" node names from Sketchfab's converter, and a real team's race livery with drivers' names. The car is in Assetto Corsa Competizione, a racing game built on Unreal Engine — this matches the pattern that ruled out most of the M4 [candidates](#candidates), and means the CC-BY label may not be the uploader's to give. The owner chose this model and asked for it to be committed; if that is ever challenged, backing out is removing the car from `src/cars/index.ts` and deleting `public/models/mercedes-amg-gt3-evo/car.glb`.

### What the pipeline does

`scripts/build-mercedes-amg-gt3-evo.sh` runs the same two steps as the M4:

1. **`scripts/blender/build_mercedes_amg_gt3_evo.py`** (headless Blender), written from `inspect_source.py`'s output:
   - Most body panels are already **separate islands** of the livery mesh — hood, front bumper, front fenders, doors, mirrors, rear bumper, decklid, wing — and are classified by position (`classify_livery`). Only the central shell (roof, pillars, rear quarters, sills) is one piece; it is split along its **UV seams**, which follow the shut lines (`classify_shell_panel`). Black hardware is placed by position (`part_at`); the long pieces that run the length of the car (underbody, the carbon splitter-skirt-diffuser) are first split along their UV seams, and only an island that still runs the whole length is cut face by face (`region_at`). The splitter blade is a single sheet facing down (drawn double-sided in the source), so the script adds a flipped copy — the app's role materials are single-sided.
   - Materials become **roles**. The livery — team and sponsor logos, race number, the large AMG lettering on hood and wing — is in the paint texture and goes black with `paint`; tyre sidewall branding goes with `tire`. The wing, splitter, skirts and diffuser carbon is `carbon`.
   - Dropped: the interior sticker sheet, the window sticker strips and the `WorldGridMaterial` helper mesh.
   - **Kept with their original look** (`keep_*`): the grille badge sheet (the "Mercedes-Benz" laurel badge on the nose, the AMG grille badge and the grille meshes — the sheet holds nothing else), the lamp internals (their texture carries only small AMG marks), and the chrome **stars** front and rear, which sit on a shared detail atlas and are **cropped** into their own small textures.
   - The interior (cage, seat, dash, wiring) is scenery only: one `body__interior` node with the `interior` role. The engine and suspension stay in `body__trim`, visible when the exploded view lifts the hood.
2. **`scripts/optimize-model.mjs`**: the 190k-triangle interior is simplified hardest, then engine/suspension, brake hardware and the 12.5k-triangle rims, with a looser error bound (`--error 0.002`) that only applies to simplified nodes. Painted panels, glass and lamps are left untouched (the glossy black metallic paint shows any faceting). Textures go to 512px WebP.

**Git LFS is not needed**: the GLB is under 3 MB.

### Rebuilding it

```bash
# 1. download the glTF from Sketchfab ("Autoconverted format (glTF)") and unzip it to
#    public/models/local/mercedes-amg-gt3-evo/src/   (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-mercedes-amg-gt3-evo.sh
#    -> public/models/mercedes-amg-gt3-evo/car.glb, then prints the binding check
```

Known rough edges: the rear quarters, sills and side exhausts stay with the body; the door glass moves with the door (there are no separate `glass_side_*` parts); the face-by-face splits of the underbody and carbon aero are straight cuts at fixed stations. Coordinates in the script are the model's own units, which are metres (nose to +X, the car's left to +Y).

---

## The M3 GTR model

|             |                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["BMW M3 GTR E46 Street ACschnitzer BlackEdition"](https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) |
| Author      | Alex.Ka. ([sketchfab.com/Alex.Ka.](https://sketchfab.com/Alex.Ka.))                                                                                                 |
| Licence     | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/): **non-commercial**. See the licence and provenance notes below                                      |
| Source file | glTF download: 56 meshes, 56 materials, 25 textures, 78,982 triangles, 14 MB                                                                                        |
| In the repo | `public/models/bmw-m3-gtr-e46/car.glb` (**0.97 MB**, 106,868 triangles, 91 mesh nodes, 14 textures) + `binding.json`                                                |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/bmw-m3-gtr-e46/source/`                                                                       |

Required credit (also in the README, `docs/SOURCES.md` and the site UI, from the download's `license.txt`):

> This work is based on "BMW M3 GTR E46 Street ACschnitzer BlackEdition" (https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) by Alex.Ka. (https://sketchfab.com/Alex.Ka.) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts and compressed.

(The author's Sketchfab display name is a stylised spelling of "ALEX. KA." with a car emoji; the credit uses the account name.)

### Licence and provenance

- **NonCommercial (NC).** CC BY-NC allows use for non-commercial purposes only, with credit. The owner has confirmed the site is non-commercial (no ads, no sponsorship, no paid features) and decided on that basis to commit and ship the built GLB, as with the M4. If the site ever stops being non-commercial, this model has to go first.
- **Provenance.** For the owner's information: the Sketchfab description says the model comes from the video game _Need for Speed: Most Wanted_ (2005), modified by the uploader. A Creative Commons licence only covers what the uploader had the right to license, so being non-commercial does not settle this part. The site relies on the published licence, as it does for the other cars. Backing out is one change: delete `public/models/bmw-m3-gtr-e46/car.glb` (the car's row then says the model is not in the build), or remove the car from `cars` in `src/cars/index.ts`.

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
| Draw calls | —                         | ~220 with shadows (`?debug`)                  |
| File size  | 14 MB (glTF + bin + PNGs) | 0.97 MB                                       |

Parts: the same ids as the M4 where the car has the part (`hood`, `grille`, `bumper_front/rear`, `fender_fl/fr`, `door_l/r`, `mirror_l/r`, `gill_l/r`, `wheel_*`, `brake_*`, `headlight_l/r`, `taillight_l/r`, `roof`, `decklid`, `exhaust`, `glass_*`), plus **`wing`**; there is no `diffuser` (the rear bumper runs down to the tailpipes, and its small vents stay with it). The inner halves of the taillights are on the decklid, as on the real E46 coupe.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/bmw-m3-gtr-e46/source/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-bmw-m3-gtr-e46.sh
#    -> public/models/bmw-m3-gtr-e46/car.glb, then prints the binding check
# 3. pnpm dev and open /bmw-m3-gtr-e46
```

Built and checked with Blender 4.5.17 LTS against the download whose `scene.gltf` / `scene.bin` SHA-256 start `b9c5b6ac9a46ae24` / `6093b60a782f6cff`. A different revision of the upload may need the constants adjusted; unknown material names are printed as `UNKNOWN MATERIALS`.

Known rough edges, all in `shell_part()` / `classify()` if they want refining: shell triangles that straddle the hood's rear edge at the cowl (which has no seam strip) leave that edge slightly stepped when the hood is lifted; the door inner frames and the rear quarter panels stay with the body; the arch-flare bolts stay with the fender/body rather than a separate flare part.

---

## The McLaren Senna model

|                 |                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Model           | ["McLaren Senna Free"](https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96)              |
| Author          | Black Snow ([sketchfab.com/BlackSnow02](https://sketchfab.com/BlackSnow02)), the same uploader as the Porsche            |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) per the download's `license.txt`; see the provenance note below |
| Source file     | glTF download: 276 meshes, 37 materials, no textures, 407,593 triangles, 27 MB                                           |
| In the repo     | `public/models/mclaren-senna/car.glb` (**2.39 MB**, 349,245 triangles, 107 mesh nodes, no textures) + `binding.json`     |
| Not in the repo | the raw download, which lives in the git-ignored `public/models/local/mclaren-senna/src/`                                |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), from the download's `license.txt`:

> This work is based on "McLaren Senna Free" (https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

A **McLaren Senna road car** (2018 on), not the track-only Senna GTR, judged from the geometry: the double-element wing on top-mounted swan-neck pylons with tall end plates running down to the rear corners, the deck-exit exhaust with three tips (the EU fit), the two slim taillight blades on the trailing edge of the deck, the split headlight / daytime-running-light units, the roof snorkel, the rear fenders with the big upper intake and the lower brake-duct intake, and the dihedral doors that take part of the roof with them. It is painted blue in the source, with carbon splitter, bonnet centre, roof and aero.

The site's copy describes the stock road car from McLaren's own press kit and specification sheet (`docs/SOURCES.md`). Things the model gets wrong or simplifies:

- the **brakes** are not the Senna's CCM-R set: they are the same borrowed `amdb11_*` (Aston Martin DB11) discs and calipers as the Porsche's, with red calipers;
- the **doors** differ: the right door has the optional glazed lower panel, the left a solid one;
- the wing and two small side-skirt pieces are named `_GTR` in the source (`rear_spoiler_GTR`, `sideskirt_*_GTR`), the track-only car's name; the copy describes the road car regardless;
- the **tyres** are a generic mesh with the same naming as the Porsche download's (`Object_4.00x`, material `Scene_-_Root`), and the engine, gearbox and suspension are simplified stand-ins (see the provenance note); a driveshaft and transfer case run forward to a front differential, left over from an all-wheel-drive base car (the Senna is rear-wheel drive), so the build leaves them hidden in `body` rather than in `engine`;
- the cabin is complete but simple, and the radiators are a left/right pair in the nose rather than the Senna's single central one.

### A note on provenance

For the owner's information, as for the Porsche (same uploader). The download's internal names point to a **driving-sim vehicle mod** rather than to an original modelling job:

- Every node is prefixed **`euansenna_`**, a name that is not the uploader's, and the source file is called `senna.fbx`.
- The part list follows the same vehicle-mod convention as the Porsche's `TwiXeR_992_` download, often with identical names: `coilover_F/R`, `halfshaft_FL/FR/RL/RR`, `hub_F/R`, `lowerarm_mount_F/R`, `swaybar_link_F/R`, `tierod_F/R`, `steeringrack_boot`, `fuel_tank_L/R`, `radhose_*`, `skidplate`, `decals_gauges_tcs`, eleven stacked gear-indicator quads `display1..7/D/L/N/P/R`, and configurator variants (`roof_hardtop`, `flank_hardtop`, `trunklid_stock`, `rear_wheelhouse_stock_*`, `rear_spoiler_GTR`, `sideskirt_*_GTR`, and a second driver's seat, `seat_FL_stig`).
- Half the chassis and engine materials are named after another car: **`scintilla_engine`** and **`scintilla_main`** (23 and 14 meshes). The Civetta Scintilla is a fictional car in the driving simulator BeamNG.drive, whose mods use exactly this `hardtop` / `stock` / variant layout.
- The brakes are **`amdb11_*`** (Aston Martin DB11), borrowed from another asset, and the tyres are named `Object_4.00x` / `Scene_-_Root`, as in the Porsche download.
- Some material names are Italian (`cuciture`, stitching; `cinture`, belts) and one is pinyin (`heiquan`, black ring), which suggests parts from more than one author.
- The download has no textures at all, and the Sketchfab page gives no making-of evidence.

So, as with the Porsche, it is likely the uploader could not actually grant CC-BY on this geometry. The owner accepted the model on the strength of its published licence. Backing out is one change: delete `public/models/mclaren-senna/car.glb` (the page then says "model unavailable"), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-mclaren-senna.sh` runs two steps:

1. **`scripts/blender/build_mclaren-senna.py`** (headless Blender), copied from the Porsche script because the download is also organised by **part**: every mesh hangs under a group named after what it is (`euansenna_hood`, `euansenna_door_L`, `euansenna_flank_R`, …) and carries one material. It
   - bakes every mesh to world space (flattening the `Sketchfab_model / senna.fbx / RootNode` wrappers);
   - **drops the duplicate variants**: the second driver's seat (`seat_FL_stig`, 4 cm behind the first) and the eleven gear-indicator quads stacked on one spot;
   - maps each mesh to a manifest part from its group name (wheels, tyres and brakes by position, since their group names do not say which corner) and to a **role** material from its source material. That gives the car the site's black finish: the blue paint (`sennapaint*`), the carbon (`a_carbon`), the grey trim and the red calipers all become roles;
   - **splits three groups by connected island**, because each holds several parts: the rear clamshell (`flank_hardtop`) into the deck (`decklid`), the wing's swan-neck pylons (`wing`), the two taillight blades (`taillight_l` / `taillight_r`) and the roof snorkel (`roof`); the cabin frame (`roof_hardtop`) into the carbon roof panel (`roof`) and the pillars, sills and headliner (`body`); and the rear bumper (`bumper_R`) into the bumper and the one-piece double diffuser below it (`diffuser`);
   - **keeps** the McLaren badge on the nose and on the wheel centres (`*__keep_badge`) and the McLaren and SENNA lettering on the tail (`decklid__keep_lettering`, `bumper_rear__keep_lettering`). They are modelled geometry with a plain light-grey material (the download has no textures);
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` needs no part map.
2. **`scripts/optimize-model.mjs`** with per-part budgets: tyre tread, calipers, the cabin, the chassis underneath, the engine and the deck's inner trim are simplified; painted panels, glass, carbon aero and lights are left alone. There are no textures; geometry is Meshopt-compressed.

|           | Source             | Shipped                                               |
| --------- | ------------------ | ----------------------------------------------------- |
| Triangles | 407,593            | 349,245 (variants dropped; tyres, cabin, chassis cut) |
| File size | 27 MB (glTF + bin) | 2.39 MB                                               |

The binding sets **`doubleSided: true`**: every source material is double-sided and many panels (fender liners, aero blades, the deck's louvres) are single sheets, which would otherwise be see-through from behind.

Parts that differ from the Porsche: new **`fender_rl` / `fender_rr`** (the rear fenders with the side intakes, which are separate panels on this car), **`taillight_l` / `taillight_r`** (two blades rather than a full-width strip) and **`glass_rear`** (the clear engine cover over the plenum, behind the cabin); no `radiator` and no `glass_side_*` (the door glass moves with the dihedral doors). `decklid` is the whole rear clamshell, `engine` the V8, turbos, intercoolers and gearbox behind the cabin, and the headlights leave with the front bumper.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to public/models/local/mclaren-senna/src/  (scene.gltf, scene.bin, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-mclaren-senna.sh
#    -> public/models/mclaren-senna/car.glb, then prints the binding check
```

Built and checked with **Blender 5.3.1** against the download whose `scene.gltf` / `scene.bin` SHA-256 start `76206d529fbab440` / `eb27c0da113e0439`. It was not run on 4.x. The one change from the Porsche template for 5.x is that the role materials no longer set `Material.use_nodes = False` (deprecated in 5.x); nothing else in the template needed changing.

Known rough edges: the island rules in `split_island()` are boxes in the model's own coordinates, so a different revision of the upload may need them adjusted; the door inner frames, sills and A-pillars stay with the body (they are one island with the roof frame), so only the door skins, glass and cards move; the rear-wheelhouse liners and the frunk tub stay in `body`; the gear-indicator quads were dropped, so the dash shows no gear.

---

## The LaFerrari model

|             |                                                                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["Ferrari Laferrari \| www.vecarz.com"](https://sketchfab.com/3d-models/ferrari-laferrari-wwwvecarzcom-979f7085012e4d6399f38de3f9c39012), uploaded 14 Dec 2024                              |
| Author      | vecarz ([sketchfab.com/heynic](https://sketchfab.com/heynic)), the uploader of the Mercedes above                                                                                           |
| Credits     | ["2013 Ferrari laferrari"](https://sketchfab.com/3d-models/2013-ferrari-laferrari-f75b682bb0de4a14b3b6c1f52862ca48) by XENVOR creations (`srineshchethiya`), uploaded 3 Oct 2024; CC-BY-4.0 |
| Licence     | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) (from `license.txt`; also on the listing): **non-commercial, ShareAlike**. Accepted by the owner, as for the M4        |
| Source file | glTF download: 85 meshes, 85 materials, 4 textures, 587,310 triangles, 26 MB                                                                                                                |
| In the repo | `public/models/ferrari-laferrari/car.glb` (**2.45 MB**, 314,394 triangles, 98 mesh nodes, 2 textures) + `binding.json`                                                                      |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/ferrari-laferrari/source/`                                                                                            |

Required credit (also in the README, `docs/SOURCES.md` and the site UI). The first sentence is the `license.txt` line verbatim; the second credits the CC-BY model vecarz names:

> This work is based on "Ferrari Laferrari | www.vecarz.com" (https://sketchfab.com/3d-models/ferrari-laferrari-wwwvecarzcom-979f7085012e4d6399f38de3f9c39012) by vecarz (https://sketchfab.com/heynic) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). vecarz credits "2013 Ferrari laferrari" (https://sketchfab.com/3d-models/2013-ferrari-laferrari-f75b682bb0de4a14b3b6c1f52862ca48) by XENVOR creations (srineshchethiya) (https://sketchfab.com/srineshchethiya), licensed under CC-BY-4.0. Modified: repainted, split into parts, simplified and compressed. The modified model (`public/models/ferrari-laferrari/car.glb`) is licensed under CC-BY-NC-SA-4.0.

### Licence

As for the M4, all three conditions of CC-BY-NC-SA-4.0 bind this repo: **attribution** (the credit above, in the README, `docs/SOURCES.md` and on the Sources page from `binding.json`); **non-commercial** (the site is non-commercial; if that changes, this model has to go); **ShareAlike** (`car.glb` is an adaptation, so it is distributed under CC-BY-NC-SA-4.0 too, and the credit says so; this applies to the model file only, not to the code).

### What this particular car is

A stock **LaFerrari coupé** (2013 on): the nose with its central raised panel and the intake beneath it, the butterfly doors cut deep into the sides, a glass engine cover framed by pinstripes, round taillights either side of a tail section that is the active spoiler, an F1-style rain light in the diffuser, and five-spoke wheels with prancing-horse centre caps. It is left-hand drive. The cabin sticker sheet carries the "1/499 LIMITED EDITION" plaque. The roof is modelled as carbon fibre (on the real car a painted roof is also offered). The site's copy describes the stock coupé from Ferrari's own material (`docs/SOURCES.md`).

Things the model gets wrong or simplifies:

- it is about 5% small (4.48 m long against Ferrari's 4,702 mm); the app scales it to the real length, which keeps the proportions as modelled;
- the "engine" under the glass is a cover with badges, not a V12: there is no engine block, gearbox or HY-KERS hardware;
- the four exhaust tips are modelled as two pairs low in the bumper corners;
- the wheels and brakes look like a generic set (`tire 1`–`tire 4`, calipers named `BrakeRearLeft.001`–`.004` at all four corners), so the brake hardware is not the real car's Brembo set.

### A note on provenance

For the owner's information, as for the other cars.

- **Same mesh, two uploads, two licences.** vecarz's description thanks "[SC]" and links to "2013 Ferrari laferrari" by XENVOR creations, uploaded two months earlier under **CC-BY-4.0**. Sketchfab reports 587,750 faces for that upload and 587,310 for vecarz's, so this is the same model; vecarz's contribution appears to be the re-upload and the stricter licence, as with VTX and the M4. The credit names both.
- **No game tells found.** The file was looked through for the signs that marked the Mercedes (Unreal-style `MI_…_Inst` / `*_Share` materials, `WorldGridMaterial`) and the Porsche (`CSR2_`, `TwiXeR_`): there are none. The root node is `Laferrari fbx.fbx`; the material names are hand-typed, typos included (`Viper` for the wipers, `Seets_logo`, `sreerean_wheel_buttons`, `breake_chrome_2`, `under_carreage`), alongside 3ds Max "wireframe colour" defaults (`wireframe_color_0x…`) and Blender duplicate suffixes (`.001`); the textures are four hand-assembled atlases. That reads like a hobbyist's model passed through several tools, not a game extraction, but nothing establishes who built it: XENVOR creations' listing has a generic description and no work-in-progress material, so authorship is **unverifiable**.
- The owner accepted this model and its NC-SA terms. Backing out is one change: delete `public/models/ferrari-laferrari/car.glb` (the page then says the model is unavailable), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-ferrari-laferrari.sh` runs two steps:

1. **`scripts/blender/build_ferrari-laferrari.py`** (headless Blender), copied from the Mercedes script (same uploader, same layout: one mesh per material):
   - Most painted panels are already **separate islands** of the `Body` mesh: the doors, the mirrors and the central nose panel (`hood`). The front clip (bumper + both front fenders) and the tail (rear bumper + the spoiler between the lamps) are one island each and are split along their **UV seams**, which follow the shut lines (`classify_front`, `classify_tail`). The rear shell (rear fenders, the deck around the engine cover, sills) has no seam to split on and stays `body`; the `decklid` is the engine-cover glass with its pinstripe frame.
   - Everything else is placed island by island by material and position (`classify`, `part_at`): lamps, the tailpipes and their surrounds (`exhaust`), the carbon diffuser, the carbon roof, the glass, the engine cover's contents (`engine`), wheel and brake hardware by corner.
   - Materials become **roles**; the download's red paint, carbon weave, chrome and red calipers all go to the site's own materials. **Kept** with their original textures (`keep_*`): the `Logos` and `Rear_logo` atlases (prancing horses, the Scuderia shields, the LaFerrari script, the pinstripes), the wheel centre caps and the cabin's sticker sheet. Dropped: one invisible material (`Seets_logo`, alpha 0).
   - The tyres carry 45k triangles of moulded tread each, in many small open patches that the optimiser's border-locked simplifier cannot reduce, so the script **decimates them to 25%** in Blender before export.
2. **`scripts/optimize-model.mjs`**: brake discs, hubs and calipers, the cabin and black trim are simplified (`--error 0.002`, which only applies to simplified nodes); painted panels, glass and lamps are left alone. Textures go to 512 px WebP.

|            | Source                          | Shipped |
| ---------- | ------------------------------- | ------- |
| Triangles  | 587,310                         | 314,394 |
| Tyres (4)  | 180k                            | 45k     |
| Brakes (4) | 147k                            | 59k     |
| Cabin      | 52k                             | 21k     |
| File size  | 26 MB (glTF + bin + 4 textures) | 2.45 MB |

The binding sets **`doubleSided: true`**: 84 of the 85 source materials are double-sided (all but the paint), and some trim and aero pieces are single sheets.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/ferrari-laferrari/source/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-ferrari-laferrari.sh
#    -> public/models/ferrari-laferrari/car.glb, then prints the binding check
```

Built and checked with **Blender 5.3.1** (the script also only uses APIs that exist in 4.2+; `Material.use_nodes` prints a deprecation warning in 5.x and is harmless). `UNCLASSIFIED` lists ~46 faces of paint slivers at the roof edges and ~280 faces of badge artwork (side-intake badges, an underbody stripe) that are left in `body` on purpose.

Known rough edges, all in `classify()` / `part_at()` if they want refining: the rear fenders and the deck around the engine cover are one piece with the body, so only the glass engine cover lifts off; the doors take the sills below them (one island in the source); the engine is only a cover; the spoiler is the top surface of the tail between the lamps, split from the rear bumper along a UV seam.

---

## The Aventador SVJ model

|             |                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["Aventador SVJ Black-Ghost™️"](https://sketchfab.com/3d-models/aventador-svj-black-ghosttm-412e5ba4c1264a4fab97660ebc0695a4), published 9 June 2022 |
| Author      | SDC PERFORMANCE™️ ([sketchfab.com/3Duae](https://sketchfab.com/3Duae); the Sketchfab API now lists the account as `Lambo_SC04`)                      |
| Licence     | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/): **non-commercial**. See the licence and provenance notes below                       |
| Source file | glTF download: 63 meshes, 32 materials, 2 textures, 882,018 triangles, 47 MB                                                                         |
| In the repo | `public/models/lamborghini-aventador-svj/car.glb` (**2.85 MB**, 347,180 triangles, 99 mesh nodes, no textures) + `binding.json`                      |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/lamborghini-aventador-svj/src/`                                                |

Required credit (also in the README, `docs/SOURCES.md` and the site UI, from the download's `license.txt`, title and author spelled as it spells them):

> This work is based on "Aventador SVJ Black-Ghost™️" (https://sketchfab.com/3d-models/aventador-svj-black-ghosttm-412e5ba4c1264a4fab97660ebc0695a4) by SDC PERFORMANCE™️ (https://sketchfab.com/3Duae) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

An Aventador SVJ coupé with an aftermarket-style kit the author designed and called "Black-Ghost". The site's copy and numbers describe the **stock Aventador SVJ coupé** from Lamborghini's own press material (`docs/SOURCES.md`); on screen, these parts differ from it:

- a large **GT-style rear wing** on two uprights, with end plates, in place of the SVJ's ALA wing;
- **wide carbon wheel-arch flares** front and rear, and the front fenders' tops cut with vents;
- a **deeper front splitter** with canards at its corners, and a hexagonal mesh in the lower intakes;
- **two round tailpipes low in the tail**, either side of a hexagonal-mesh panel, where the stock SVJ has its high-mounted pair;
- a much **taller diffuser** with long fins that stick out below the bumper;
- **deeper side skirts** with a purple stripe;
- **multi-spoke aftermarket wheels** with a ring of bolts round each rim lip, and **purple calipers**;
- a carbon front bonnet, roof and engine bonnet (on the stock car the front bonnet is aluminium; the roof is painted). The build paints the front bonnet and roof black metallic, like the rest of the site's cars, and keeps the engine bonnet carbon.

There is **no engine and almost no cabin**: under the engine bonnet is a flat deck, and the cabin is a floor tub with a tunnel and the door cards. The windows are opaque black in the source, with black panels behind the windshield and front quarter windows; the build keeps those panels with their glass (`glass_*__interior`), so the empty cabin shows only when the glass is lifted in the exploded view.

### Licence and provenance

- **NonCommercial (NC).** CC BY-NC allows use for non-commercial purposes only, with credit. The owner has confirmed the site is non-commercial and accepted this model on that basis, as with the M4 and the M3 GTR. If the site ever stops being non-commercial, this model has to go.
- **Provenance.** For the owner's information. The Sketchfab description says the author made it in Blender ("Blender 3.0") and reworked the colours, rims and body kit several times before naming it Black-Ghost; it names no game and credits no one else. The listing's face count (882,046) matches the download. The tags include "game", "gaming", "batman" and "batmobile", but nothing names a source. Inside the file:
  - the body groups and materials follow one consistent English naming scheme, of the kind a game vehicle asset uses: groups `Body`, `DoorFrLeft` (holding both doors), `EngineHood`, `Headlights`, `Trunk`, `Undercarriage`, `Taillights`; materials `HdLightsLens`, `GlassRedLights`, `GlassOrangeLights`, `LightEmissiveWhite`, `intTexButtonsGlossy`, `MetalExhaustTextured`, `GLS_MR`. A cabin material (`intTexButtonsGlossy`) with almost no cabin also suggests the base car came from somewhere fuller;
  - the paint, the carbon and the whole wheel set are named in **French** (`CARROSSERIE`, `CARBONE`, `CRBN_JANTE`, `pneu`, `plaquette_de_frein`, `visse`, `Bling_Bling_chrom`), and the kit pieces are Blender duplicates (`1.001` … `1.006`, `Circle`): that looks like the author's own work on top of the base car, with the wheels possibly from yet another asset;
  - no game prefixes (`CSR2_`, `MI_*_Inst`, `TwiXeR_`) and no texture names pointing at a game.

  So the kit looks like the uploader's work, and the base Aventador body may not be. A Creative Commons licence only covers what the uploader had the right to license. The site relies on the published licence, as it does for the other cars. Backing out is one change: delete `public/models/lamborghini-aventador-svj/car.glb` (the car's row then says the model is not in the build), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-lamborghini-aventador-svj.sh` runs two steps:

1. **`scripts/blender/build_lamborghini-aventador-svj.py`** (headless Blender), written from `build_m4.py`. The download is half organised by part: the doors (with the mirrors), front bonnet, engine bonnet, headlights, taillights, tailpipes, the wheels-and-brakes set and each kit piece hang under their own group nodes; everything else is one mesh per material under `Body` (all the paint in one mesh, the carbon trim in two of 80k and 56k triangles). The script:
   - imports the glTF and bakes every mesh to world space, which flattens the `Sketchfab_model / root / GLTF_SceneRootNode` wrappers;
   - finds each mesh's **connected islands** and classifies each into a part from its group, its material and where it is (`classify`): a group that is already a part is mostly renamed (left/right by side, wheels and brakes by corner); the `Body` meshes are placed island by island (rear bumper and its hexagonal mesh, diffuser, wing and uprights, roof and A-pillars, the side intakes and their fins, the door cards, the mirror bases, the fender-top vents, the side marker lamps, the quarter windows);
   - divides two islands face by face (`split_faces`): the **front clip** is one piece of bumper and both front fenders, cut into bumper (below the headlights' lower edge, and the nose between them) and fenders, with the strip along each sill going to the skirt; the **side skirts** are one piece across the car, cut at |x| = 0.75 m;
   - assigns **role materials** (`paint`, `carbon`, `trim`, `rim`, `glass`, …), which is what makes the car black metallic, the purple calipers and sill stripes included. The carbon front bonnet and roof become `paint` (the stock SVJ paints them); the engine bonnet, wing, splitter, skirts, diffuser, flares and intakes stay `carbon`. The three untextured white badges keep their material (`keep_badge`): the shield on the nose, the emblem in the tail and the lettering on the calipers. The P ZERO sidewall texture goes black with the tyre;
   - **decimates** (Blender's collapse decimation) the tyres to 20%, the rim-lip bolts to 10% and the brake discs to 30%. They are hundreds of small closed islands (tread blocks, bolts), which `optimize-model.mjs` hardly reduces because it locks open borders;
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` needs no part map.
2. **`scripts/optimize-model.mjs`**: the rims, calipers, taillight LED detail, the rear hexagonal mesh, the tailpipes, the side-intake fins and the hidden carbon are simplified, with `--error 0.002` (as the Mercedes uses); painted panels, glass, the wing and the lamps' housings are left alone. There are no textures to ship.

|            | Source                       | Built   |
| ---------- | ---------------------------- | ------- |
| Triangles  | 882,018                      | 347,180 |
| Wheels (4) | 412k                         | 81k     |
| Brakes (4) | 76k                          | 29k     |
| Taillights | 137k                         | 41k     |
| File size  | 47 MB (glTF + bin + 2 JPEGs) | 2.85 MB |

The binding sets **`doubleSided: true`**, as the M4's does: every source material is double-sided and the kit pieces (flares, splitter, fins) are single sheets.

Parts: the usual ids where the car has the part (`bumper_front`, `hood` (the front bonnet), `fender_fl/fr`, `headlight_l/r`, `door_l/r`, `mirror_l/r`, `wheel_*`, `brake_*`, `roof`, `decklid` (the engine bonnet), `taillight_l/r`, `bumper_rear`, `diffuser`, `exhaust`, `wing`, `skirt_l/r`, `glass_windshield`, `glass_side_l/r`), plus **`intake_l/r`**: the SVJ's large side air intakes ahead of the rear wheels, with their fins. The door glass moves with the doors; `glass_side_*` are the small fixed windows ahead of and behind them. No `grille`, `gill_*`, `glass_rear` or `engine`.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/lamborghini-aventador-svj/src/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-lamborghini-aventador-svj.sh
#    -> public/models/lamborghini-aventador-svj/car.glb, then prints the binding check
# 3. pnpm dev and open /lamborghini-aventador-svj
```

Built and checked with Blender 5.3.1 against the download whose `scene.gltf` / `scene.bin` SHA-256 start `5aab4e15a4848b1c` / `03024d7e94d3d37c`. Unknown material names are printed as `UNKNOWN MATERIALS`, islands no rule places as `UNCLASSIFIED`. Coordinates in the script are the model's own (metres; nose to -Y, the car's left to +X).

Known rough edges, all in `classify()` / `split_faces()` if they want refining:

- The bumper / fender cut is straight (a height and a width), not the real shut line, so its edges are stepped where long triangles cross it.
- The rear quarters, the rear wheel-arch flares and the engine-bay side walls stay with the body; so does the cowl under the windshield.
- The wheel and tyre detail is thinned hard (tyres to 20%, the rim-lip bolts to 10%): fine at viewing distance, faceted up close.

---

## The Pagani Utopia model

|                 |                                                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Model           | ["Pagani Utopia 2023"](https://sketchfab.com/3d-models/pagani-utopia-2023-a8a0264c80714a21b6f3e2ab4b538b0b), uploaded 7 Mar 2024               |
| Author          | DFLEX ([sketchfab.com/DFLEX](https://sketchfab.com/DFLEX))                                                                                     |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) per the download's `license.txt` (also on the listing). See the provenance note below |
| Source file     | glTF download: 130 meshes, 33 materials, 38 textures, 332,319 triangles, 24 MB                                                                 |
| In the repo     | `public/models/pagani-utopia/car.glb` (**2.38 MB**, 255,981 triangles, 94 mesh nodes, 3 textures) + `binding.json`                             |
| Not in the repo | the raw download, which lives in the git-ignored `public/models/local/pagani-utopia/source/`                                                   |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), from the download's `license.txt`:

> This work is based on "Pagani Utopia 2023" (https://sketchfab.com/3d-models/pagani-utopia-2023-a8a0264c80714a21b6f3e2ab4b538b0b) by DFLEX (https://sketchfab.com/DFLEX) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

The stock **Utopia coupé** (2023 on), and it matches Pagani's description where the two can be compared: two round headlights per side under a fairing, set in the front clamshell; four round tail lamps at the outer ends of the tail; the quad exhaust in a round surround in the middle of the tail; mirrors on stalks, set apart from the body; two flaps in the tail (the active rear aero) and no fixed wing; larger wheels at the rear, with a turbine-shaped carbon piece on each wheel face; two windows in the roof and one in the engine cover. The site's copy describes the real car from Pagani's own material (`docs/SOURCES.md`).

Things the model gets wrong or simplifies: the paint is bronze in the download (repainted here, as every car is); the caliper badges and the rear plate are blank; the V12, its gearbox and the frame around them are a game-level approximation (the gearbox texture carries label-like artwork); the cabin is low detail, and its instrument cluster is a photograph (dropped, see below).

### A note on provenance

For the owner's information, who accepted this model on the strength of its published licence, as with the other cars:

- **The materials follow the _CSR Racing 2_ car-asset scheme**: `CSR2_CarPaint`, `CSR2_Coloured`, `CSR2_Interior`, `CSR2_ManufacturerPlate`, `CSR2_Light`, `CSR2_Wheel1A_Rim`, `CSR2_CalliperBadge`, … and their textures (`CSR2_Badge_baseColor.png`, …). It is the same scheme as the M4 download and the rejected CSR2 rips in [Candidates](#candidates), and the same layout: `Sketchfab_model / root / GLTF_SceneRootNode`, one material per mesh, extra maps on UV sets 1–3. Pagani and Zynga put the Utopia into CSR Racing 2 the week it was revealed (a limited-time event from 16 September 2022, announced by Zynga on 12 September 2022), and the upload came 18 months later. So the geometry most likely comes from the game rather than from the uploader.
- **Every group node is named `desirefx_me_<n>`.** desirefx.me is a site known for re-sharing paid assets. The names say the file passed through that site at some point; they do not say what it was before.
- The dashboard carries a **photograph of an instrument cluster** as a texture (`Material.001`), of unknown origin. The build drops it (that mesh gets the plain `interior` role).
- The listing describes the model as "HIGH END / high poly / fully editable / rigable / interiour" and gives no making-of evidence; its tags include `pubg`, `pubgmodel`, `ford` and `fordmustang`. Sketchfab lists it at 588,502 faces; the download has 332,319 triangles.

A CC-BY label only covers what the uploader had the right to license, so it is likely DFLEX could not grant it on this geometry. The owner accepted the model regardless. Backing out is one change: delete `public/models/pagani-utopia/car.glb` (the page then says "model unavailable"), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-pagani-utopia.sh` runs two steps:

1. **`scripts/blender/build_pagani-utopia.py`** (headless Blender), copied from `build_m4.py`. The download has one material per mesh, like the M4's, but its meshes are already grouped by **assembly**: the front clamshell, the rear clamshell, each door, each mirror and each wheel and brake are their own meshes. The main painted shell (roof, sills, lower nose and tail) is one mesh of separate islands. The script:
   - imports the glTF and bakes every mesh to world space, which flattens the wrapper nodes. The model is used at its own scale (about 2.17 units to the metre); the app rescales it;
   - finds each mesh's connected islands and classifies every island by **which source mesh it comes from**, where it is and what it is made of (`classify`): the two clamshells become `hood` and `decklid` whole, as on the real car; the headlights and the four tail lamps are taken out of them by position; the lower nose and splitter become `bumper_front`, the lower tail, rear mesh and plate `bumper_rear`, the carbon undertray `diffuser`, the two flaps in the tail `wing`, the round surround and the four pipes `exhaust`, and the V12, its carbon airbox and the tubular frame around it `engine`;
   - cuts the **roof** out of the central shell face by face (`split_faces`): every face above a fixed height between the windscreen and the rear window, plus the two roof windows and their frames. It is a straight cut; on the real car the roof is part of the tub;
   - replaces materials with **roles** (`paint`, `carbon`, `trim`, `glass`, `rim`, …) that the app shades itself, which turns the download's bronze paint black metallic;
   - **keeps** the original textured materials, as `keep_*`, for the Pagani badges (nose, flanks, the lettering on the intake and the tail), the rear plate, the lamp reflectors (their texture sheet carries the PAGANI lettering) and the engine. Those materials keep only their colour texture: the CSR2 metal/roughness, normal, occlusion and specular maps and the UV sets 1–3 they use are dropped, with flat metal/roughness values instead (`KEEP_FINISH`);
   - drops one stray two-triangle helper mesh (`wire_177088027`);
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` needs no part map.
2. **`scripts/optimize-model.mjs`** with per-part budgets and a looser error bound (`--error 0.002`, which only applies to simplified nodes): the engine, the cabin, the hardware in `body`, the lamp reflectors, the rims, tyres and calipers are simplified; painted panels and glass are left alone. Textures go to 512 px WebP; geometry is Meshopt-compressed.

|           | Source                       | Shipped |
| --------- | ---------------------------- | ------- |
| Triangles | 332,319                      | 255,981 |
| File size | 24 MB (glTF + bin + 38 PNGs) | 2.38 MB |

The binding sets **`doubleSided: true`**, as for the M4: the CSR2 materials are authored double-sided and some pieces are single sheets.

Parts: `hood` is the front clamshell (bonnet, front fenders and nose) and `decklid` the rear clamshell (engine cover and rear fenders); there is no separate `fender_*`, `grille` or `gill_*`. `wing` is the pair of active flaps in the tail, `engine` the V12 under the rear clamshell. The door windows move with the doors (no `glass_side_*`).

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/pagani-utopia/source/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-pagani-utopia.sh
#    -> public/models/pagani-utopia/car.glb, then prints the binding check
# 3. pnpm dev and open /pagani-utopia
```

Built and checked with **Blender 5.3.1** against the download whose `scene.gltf` / `scene.bin` SHA-256 start `b52a80d0ba2468c0` / `2219f6bf7a9a9306`. The script classifies by source mesh name (`Object_25`, `Object_453`, …), so a different revision of the upload may need those adjusted; unknown material names are printed as `UNKNOWN MATERIALS`, and islands that nothing claims as `UNCLASSIFIED`.

Known rough edges, all in `classify()` / `split_faces()` if they want refining:

- The **roof** is a straight horizontal cut out of the shell (`ROOF_Z`, `ROOF_Y`), not a real shut line; on the real car it is part of the tub.
- **`engine`** takes everything of the engine material within about a metre of the centreline behind the cabin, so the tubular subframe struts and some rear suspension links rise with the V12.
- The small lamps low in the nose stay with the front clamshell (`hood`), not with the headlights; the side marker lamps follow the clamshells by position.
- The active-aero actuators under the rear flaps and the clamshell hinges stay in `body` / `decklid`; only the flap skins are `wing`.
- `bumper_front` is the lower nose and splitter plus the central intake ducting behind them, so at full explode it carries a fair amount of black hardware.
- The door windows move with the doors; there are no `glass_side_*` parts.

---

## The Bugatti Tourbillon model

|             |                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["2026 Bugatti Tourbillon"](https://sketchfab.com/3d-models/2026-bugatti-tourbillon-4f63f5a74611477989cefd9861b9784a)                 |
| Author      | Ddiaz Design ([sketchfab.com/ddiaz-design](https://sketchfab.com/ddiaz-design))                                                       |
| Licence     | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) (from `license.txt`). See the licence and provenance notes below |
| Source file | glTF download: 2,500 nodes, 1,240 meshes, 26 materials, 37 textures, 368,141 triangles, 21 MB                                         |
| In the repo | `public/models/bugatti-tourbillon/car.glb` (**1.89 MB**, 266,137 triangles, 95 mesh nodes, 9 textures) + `binding.json`               |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/bugatti-tourbillon/src/`                                        |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), from the download's `license.txt`:

> This work is based on "2026 Bugatti Tourbillon" (https://sketchfab.com/3d-models/2026-bugatti-tourbillon-4f63f5a74611477989cefd9861b9784a) by Ddiaz Design (https://sketchfab.com/ddiaz-design) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). Modified: repainted, split into parts, simplified and compressed. The modified model (`public/models/bugatti-tourbillon/car.glb`) is licensed under CC-BY-NC-SA-4.0.

### Licence and provenance

- **Licence.** CC-BY-NC-SA-4.0, the same terms as the M4: credit (above), **non-commercial** use only (the owner has confirmed the site is non-commercial), and **ShareAlike**: our `car.glb` is an adaptation, so it is CC-BY-NC-SA-4.0 too. That applies to the model file only, not to the site's code.
- **Provenance.** For the owner's information, the download carries several signs of a game asset rather than an original model:
  - A node is called `Calliper1_A_A(Clone)_01`. "(Clone)" is the suffix Unity adds to an object instantiated at run time, so this node was most likely captured from a running Unity game.
  - Every mesh and material follows a car-asset scheme with level-of-detail names: `b:Paint_Geo_lodA_…`, `b:Light_Geo_lodA_…`, `Bugatti_Tourbillon_2026GrilleNoAlpha5A_Material1`, `…ManufacturerPlateA…`, `…InteriorTillingColourZoneA…`, `3DWheel Front L`, `CalliperZone Rear R`. It is the **same scheme as the M4's download** in this repo (`GrilleNoAlpha5A…9A`, `ManufacturerPlate`, `bBMW_M4…`), which this doc already flags as a racing game's.
  - The wheels and brakes are cut into ~1,200 tiny meshes (`polySurface1` … `polySurface1157`), and the FBX the upload came from is named `FINAL_MODEL_T.fbx`.
  - The same uploader's "2025 BMW M4 Competition" says it is "Based on a Racing Kingdom 3d model" (see [Candidates](#candidates)); Racing Kingdom is a mobile racing game. Two materials here do not follow the scheme (`col_2`, the dark second paint, and `red_glass`), which looks like the uploader's own edits on top of an extracted model.

  So the uploader may not hold the rights to grant even a non-commercial licence. The owner accepted this model knowing that; the site relies on the published licence, as for the other cars. Backing out is one change: delete `public/models/bugatti-tourbillon/car.glb` (the page then says "model unavailable"), or remove the car from `cars` in `src/cars/index.ts`.

### What this particular car is

The stock **Bugatti Tourbillon** as unveiled in 2024: the horseshoe grille with the slim four-element headlights in the front fenders, the long dihedral doors, two openings in the rear deck over the V16 with the central spine between them, the active wing flush in the tail, the full-width tail light and the deep diffuser. The model's proportions match Bugatti's figures closely (1.195 m high and 2.185 m wide over the mirrors once scaled to the 4,671 mm length; Bugatti gives 1,189 mm and 2,165 mm), and its tyres are staggered front to rear like the real car's. The download is painted like the launch car, blue at the front and on the doors and dark at the rear; the site repaints it black like every other car.

Things it gets wrong or simplifies: the brake discs are flat, low-polygon faces drawn into the wheel's texture; the V16 under the deck is a simplified stand-in; the cabin is complete but low-detail; the instrument cluster is not the real watch-like piece. The site's copy describes the real car from Bugatti's press material (`docs/SOURCES.md`), not the mesh.

### What the pipeline does

`scripts/build-bugatti-tourbillon.sh` runs two steps:

1. **`scripts/blender/build_bugatti-tourbillon.py`** (headless Blender). The download is organised by _material_ like the M4's, so `build_m4.py` is the template, with two differences:
   - the **wheels and brakes** are ~1,200 small meshes under one group per corner (`3DWheel Front L`, `CalliperZone Rear R`, `CalliperBadge …`). The script places each by its group and splits it by its radius about the hub: tyre vs rim, and, for the brakes, disc (the faces that go all the way round, plus the disc faces drawn deep in the wheel group) vs caliper (the hardware in the sector around the caliper badge);
   - the big meshes are coarser than the M4's: one island holds the nose and both front fenders, another the roof, rear deck and rear quarters, another the whole carbon tub with its sills and diffuser. So every island is first **split along its UV / normal seams** and each sub-island is classified by where it is and what it is made of (`classify`, `place`). The nose / front-fender island has no seams, so it is cut face by face (`split_faces`): the hood's shut line is a groove modelled into the surface, across the car at y = -1.62 and then diagonally out to the A-pillar base (`HOOD_FRONT`, `hood_edge`).

   It drops a stray, material-less icosphere and the inner layer of the windscreen and side glass (`WindowInside`); gives every piece a role material (the blue `Paint` and the dark `col_2` both become `paint`, `Carbon1` is `carbon`, the bright trim lines (C-line, window surrounds) are `chrome`, the full-width lamp bar is `light_emissive_rear` behind its smoked `light_glass` lens); and keeps the badges (the macaron, the tricolour, the engine-cover lettering), the rear plate, the headlamp internals, the caliper badges and the engine texture as `keep_*`. Nodes are named `<part>__<material>`, so `binding.json` needs no part map.

2. **`scripts/optimize-model.mjs`**: the cabin (128k triangles, scenery only) is simplified hardest, then the V16 bay, the carbon tub, the rims, calipers, diffuser and exhaust. Painted panels, glass and lamps are left alone. Textures go to 512 px WebP; geometry is Meshopt-compressed.

|           | Source                       | Shipped       |
| --------- | ---------------------------- | ------------- |
| Triangles | 368,141                      | 266,137       |
| File size | 21 MB (glTF + bin + 37 PNGs) | 1.89 MB       |
| Nodes     | 2,500 (1,240 meshes)         | 95 mesh nodes |

The binding sets **`doubleSided: true`**: as on the M4, the source's materials are double-sided and some pieces are single sheets.

Parts: `hood`, `grille` (the horseshoe), `bumper_front`, `fender_fl/fr`, `headlight_l/r`, `door_l/r`, `mirror_l/r`, `skirt_l/r`, `wheel_*`, `brake_*`, `roof` (with the A-pillars), `glass_windshield`, `glass_side_l/r`, `wing`, `decklid` (the rear deck with the spine and its brake light), `engine` (the V16 seen through the deck), `taillight` (one full-width part), `bumper_rear`, `diffuser`, `exhaust`, and `body`.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/bugatti-tourbillon/src/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-bugatti-tourbillon.sh
#    -> public/models/bugatti-tourbillon/car.glb, then prints the binding check
```

Built and checked with Blender 5.3.1 (the script uses no API that changed since 4.2; Blender 5 prints a deprecation warning for `Material.use_nodes`, which is harmless). Coordinates in the script are metres after normalising: nose to -Y, the car's right to -X, front axle at y = -1.29.

Known rough edges, all in `classify()` / `place()` / `split_faces()`: the bumper / front-fender cut is a straight line at fixed stations (y = -2.0, |x| = 0.5) through large triangles, so its edge is slightly stepped; the rear quarters and the C-line trim stay with the body; the door inner skins and cards stay with the body (only the painted door, its glass and the mirror move); the exhaust outlets are taken by position from a badge and a trim mesh.

---

## The Lamborghini Urus model

|             |                                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Model       | ["Urus Absolut™️"](https://sketchfab.com/3d-models/urus-absoluttm-914bbca2f7f54783a00062a695bae0ea), uploaded 17 Jan 2022      |
| Author      | SDC PERFORMANCE™️ ([sketchfab.com/3Duae](https://sketchfab.com/3Duae), per `license.txt`; the account is now `Lambo_SC04`)     |
| Licence     | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/): **non-commercial**. See the licence and provenance notes below |
| Source file | glTF download: 99 meshes, 36 materials, 5 textures, 1,257,465 triangles, 59 MB                                                 |
| In the repo | `public/models/lamborghini-urus/car.glb` (**2.25 MB**, 239,685 triangles, 101 mesh nodes, 2 textures) + `binding.json`         |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/lamborghini-urus/source/`                                |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), copied from the download's `license.txt`, title and author name included as written there:

> This work is based on "Urus Absolut™️" (https://sketchfab.com/3d-models/urus-absoluttm-914bbca2f7f54783a00062a695bae0ea) by SDC PERFORMANCE™️ (https://sketchfab.com/3Duae) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

A **first-generation Lamborghini Urus** (2018 on) wearing the uploader's own tuning kit, which the listing calls "Absolut": "a carbon kit", "22p rim" and a claimed "900hp". The site's copy describes the **stock 2018 Urus** from Lamborghini's launch press release (`docs/SOURCES.md`).

Why the 2018 car and not a later variant: the stock parts of the body are the original car's. The bonnet has the raised centre and the diagonal creases of the 2018 car, with no vents (the Urus Performante's carbon bonnet has them), the headlights and taillights are the original Y-shaped lamps (the 2024 Urus SE has new ones), and the glasshouse, doors and hexagonal arches match. The bumpers, which are what tell the Urus S and Performante apart from the original, are replaced by the kit, so they cannot decide it; but the upload (January 2022) predates both, which were shown in the second half of 2022. Measured off the model, the wheelbase is 2.92 model units for 4.94 units of length, the 2018 car's 3,003 / 5,112 mm within 2%.

What differs from the stock car:

- a large carbon rear wing on uprights above the tailgate;
- a carbon front splitter, canards and carbon blades in the intakes;
- carbon wheel-arch flares at all four corners, and vents behind the front wheels;
- carbon side skirts;
- a carbon rear diffuser with six large fins, and a mesh panel above it;
- a carbon bonnet (the stock shape), a carbon roof panel and carbon mirror caps, roof rails and door handles;
- aftermarket wheels with drilled discs, a generic Pirelli P Zero sidewall texture (marked 255/35 R20, not a Urus size) and the uploader's logo on the centre caps;
- the uploader's logo where the Lamborghini shield sits on the nose and on both C-pillars, and "SDC PERFORMANCE DUBAI" plates. There is **no Lamborghini badge** on the model; the only Lamborghini mark is the lettering across the tailgate.

The logos and plates are kept like any other artwork (`bumper_front__keep_badge`, `body__keep_badge`, `*__keep_plate`), as the M4's "KNITRO BUILDS" plate is; drop them in `classify()` if unwanted. There is no interior: the glass is backed by black panels (`body__interior`).

### Licence and provenance

- **NonCommercial (NC).** CC BY-NC allows use for non-commercial purposes only, with credit. The owner accepted this model on that basis, as with the M4 and the M3 GTR. If the site ever stops being non-commercial, this model has to go first.
- **Author link.** `license.txt` links the author as `sketchfab.com/3Duae`. The Sketchfab API now gives the uploader's username as `Lambo_SC04` (display name still "SDC PERFORMANCE™️"), so the account was renamed; the credit keeps the `license.txt` wording, as the licence asks.
- **Provenance.** For the owner's information. No game tells: no `CSR2_`, `MI_*_Inst`, `TwiXeR_`-style names, and the description names no game (its tags include "game" and "low poly" among 35 search tags, apparently for search). The description says the model was made in Blender 3.0 by SDC, and the kit, the wheels and the uploader's logos are named in French (`Sous`, `plaquette de frein`, `visse`, `CRBN JANTE`, `Vitres`, `Fond`), consistent with that. The base body, though, sits under its own `Chassis / Lamborghini_Urus_1` hierarchy with objects named by paint colour (`yellow`, `gloss_black_00x`, `matt_black`, `silver_00x`, `lights_0xx`, `glass_00x`), a different naming style from the kit, so the stock Urus body may come from another source that the listing does not credit. Nothing found identifies it. The site relies on the published licence, as it does for the other cars. Backing out is one change: delete `public/models/lamborghini-urus/car.glb`, or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-lamborghini-urus.sh` runs two steps:

1. **`scripts/blender/build_lamborghini-urus.py`** (headless Blender), copied from the M3 GTR script. Sketchfab exported one node per Blender object and material, so the node name says which object a piece came from (`yellow` = the painted shell, `gloss_black_004` = the skirts, `<Wheel.001` = the front axle's wheels and brakes) and the material what it is. The paint material (`Material`) is shared with the rim spokes and some trim, so the **node** decides, not the material. Most panels are already separate islands of the painted shell: front bumper, both front fenders, all four doors, the tailgate panels. The script:
   - imports the glTF, bakes every mesh to world space (flattening the Sketchfab wrappers) and drops the studio prop (a transparent ground plane carrying the uploader's logo);
   - classifies every connected island by node, material and position (`classify`), splitting left/right and front/rear: four doors, each with its handle, belt-line trim and window; mirrors with their caps, bases and indicators; the taillights split at the tailgate edge (the inner halves go with `decklid`); wheels vs brakes by how far outboard they sit (the caliper is inboard of the spokes);
   - gives every piece a role material: paint, the kit's carbon (`carbon`), black trim, glass, the lamp roles. Kept with their original materials (`keep_*`): the uploader's logos, the two plates, the tailgate's "Lamborghini" lettering and the amber indicators;
   - **decimates the wheels and brakes** (Blender's collapse decimation; custom normals dropped and rebuilt from a 35° sharp-edge angle). They are 1.15M of the 1.26M source triangles: each rim spoke is ~20k triangles and each tyre ~116k, as thousands of small separate islands (every tread block is its own mesh). `optimize-model.mjs` locks island borders, so it could only take a rim from 142k to ~25k; the decimation takes it to 14k (tyres 9k, discs 4k);
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` has no part map.
2. **`scripts/optimize-model.mjs`**: trims the honeycomb grille mesh (777 small islands, so it stays at ~38k), the diffuser fins, the tailgate lettering and the blackout panels; leaves the painted panels, carbon kit, glass and lamps alone. Textures (the logo and the plate) go to 512px WebP; geometry is Meshopt-compressed.

|           | Source                     | Shipped |
| --------- | -------------------------- | ------- |
| Triangles | 1,257,465                  | 239,685 |
| Wheels    | 1,034k                     | 94k     |
| Brakes    | 98k                        | 28k     |
| Grille    | 39k                        | 38k     |
| The rest  | 87k                        | 79k     |
| File size | 59 MB (glTF + bin + JPEGs) | 2.25 MB |

Every source material is double-sided and the kit's flares and blades are single sheets, so the binding sets **`doubleSided: true`** rather than the script adding back faces.

Parts: the usual ids where the car has the part, plus **four doors** (`door_fl`, `door_fr`, `door_rl`, `door_rr`) and the kit's `skirt_l` / `skirt_r`, `diffuser` and `wing` (not inspectable: they are the kit's, and the copy describes the stock car). `decklid` is the tailgate, with its spoiler, the band between the taillights and the inner taillight halves. There are no `glass_side_*` parts: the door glass moves with its door, the fixed quarter glass stays with the body.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/lamborghini-urus/source/
#    (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-lamborghini-urus.sh
#    -> public/models/lamborghini-urus/car.glb, then prints the binding check
# 3. pnpm dev and open /lamborghini-urus
```

Built and checked with Blender 5.3.1 (the script also uses only APIs present in 4.2+). Unknown material names are printed as `UNKNOWN MATERIALS`, unplaced islands as `UNCLASSIFIED`.

Known rough edges, all in `classify()`: the chrome window surround runs across both doors in one piece, so it stays with the body when the doors open; the rear quarter panels, rear arch flares and B-pillar trim are part of the body; the roof spoiler exists twice in the source (a painted and a carbon copy in the same place), and both are kept; the grille part is the whole honeycomb mesh, which also fills both side intakes.

---

## The Rolls-Royce Ghost model

|                 |                                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Model           | ["Rolls-Royce Ghost"](https://sketchfab.com/3d-models/rolls-royce-ghost-4a590f4afa094fa8b407a14db77a63a8) (first generation, Series II) |
| Author          | Black Snow ([sketchfab.com/BlackSnow02](https://sketchfab.com/BlackSnow02)), the uploader of the Porsche                                |
| Licence         | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) per the download's `license.txt`. See the provenance note below                |
| Source file     | glTF download: 374 nodes, 281 meshes, 70 materials, no textures, 765,829 triangles, 37 MB                                               |
| In the repo     | `public/models/rolls-royce-ghost/car.glb` (**2.44 MB**, 350,333 triangles, 98 mesh nodes, no textures) + `binding.json`                 |
| Not in the repo | the raw download, which lives in the git-ignored `public/models/local/rolls-royce-ghost/source/`                                        |

Required credit (also in the README, `docs/SOURCES.md` and the site UI), from the download's `license.txt`:

> This work is based on "Rolls-Royce Ghost" (https://sketchfab.com/3d-models/rolls-royce-ghost-4a590f4afa094fa8b407a14db77a63a8) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified: repainted, split into parts, simplified and compressed.

### What this particular car is

The listing says only "Rolls-Royce Ghost", a name Rolls-Royce has used for two generations (2009–2020 and 2020 on), each with a "Series II" facelift (2014 and 2024). The geometry is the **first-generation Ghost in its Series II form (2014–2020)**:

- the body is the first generation's: the upright rear with the number-plate recess under a full-width bright strip and the RR badge, the vertical inverted-U tail lamps, and the indicator repeater with an RR badge low on each front wing. The 2020 car's flush, smoother body and slimmer lamps are not there;
- the headlamps are the 2014 Series II units, which Rolls-Royce describes as re-sculpted and framed by an unbroken daytime running light (`docs/SOURCES.md`, `rr-ghost-ii-kit-2014`): in the model the running light is a line drawn beneath and around each lamp;
- the bonnet has the tapered "wake channel" that Series II introduced: two creases running back from the Spirit of Ecstasy.

It is a standard-wheelbase car (3.21 m between the axles in the model's own units), right-hand drive, with coach doors at the rear, a sunroof, and screens and wooden tables in the backs of the front seats. The download is painted two-tone, grey with a black bonnet and grille shell, which the site repaints black like every other car.

Things the model gets wrong or simplifies, and the site's copy (which describes the stock car from Rolls-Royce's own material) does not follow:

- the wheels are a split five-spoke design that could not be matched to any wheel in Rolls-Royce's Series II material (19-inch standard, 21-inch forged optional);
- the brakes are borrowed from another car's asset (`amdb11_*`, see below), with purple calipers;
- the engine is a stand-in built from game parts (see below), not a V12;
- the proportions are slightly off: scaled to the real car's 5.40 m length, the model's wheelbase is 3.25 m (the real one is 3.295 m);
- the materials are flat colours: the download carries no textures, so badges and dials are modelled shapes only.

### A note on provenance

The names inside the download point to a mod for the driving simulator **BeamNG.drive**, as the Porsche's did to a game:

- **`etk_engine_i6`**, **`etk_wheel_05a`** and **`gavril_v8`** are material names. ETK and Gavril are fictional car brands of BeamNG.drive, and the names read as that game's own engine and wheel materials: the engine under the bonnet is shaded with the materials of that game's inline-six and V8, and the wheel's polished faces use an ETK wheel material.
- **`vehicle_generic_glasswindows2`** (the windscreen's material) is a shared BeamNG material name.
- The part list follows a BeamNG vehicle's jbeam layout, prefixed with the mod's name **`rrghost_`**: `engbaycrap`, `strutbrace_F`, `radsupport`, `tierod_F`, `swaybar_R`, `halfshaft_F`, `bumperbar_F`, `decals_gauges_abs` / `_esc` / `_tcs` / `_parkingbrake`, `needle_speedo`, `needle_tacho`, and a `_b` variant beside most parts (`trunk_b`, `fender_R_b`, `grille_b`, `exhausttip_L_b`), as mod configurators lay out alternatives. Two tailpipe variants sit in the same place.
- The brakes are named **`amdb11_*`** (Aston Martin DB11) and the tyres `Object_4.00x` with the material `Scene_-_Root`: the same borrowed brake and tyre assets, under the same names, as in this uploader's Porsche download.
- The Sketchfab file was converted from `rolls-royce ghost.fbx` (generator `Sketchfab-15.83.0`), and carries no textures.

So it is likely the uploader could not grant CC-BY on this geometry, as with the Porsche. The owner accepted this model on the strength of its published licence. Backing out is one change: delete `public/models/rolls-royce-ghost/car.glb` (the page then says "model unavailable"), or remove the car from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-rolls-royce-ghost.sh` runs two steps:

1. **`scripts/blender/build_rolls-royce-ghost.py`** (headless Blender), copied from the Porsche script: the download is organised by **part** (each mesh hangs under a group such as `rrghost_door_FL`, `rrghost_hood`, `rrghost_taillightglass_R` and has one material), so the script mostly renames. It
   - bakes every mesh to world space (flattening the `Sketchfab_model / rolls-royce ghost.fbx / RootNode` wrappers);
   - drops the duplicate tailpipe variants, the transparent RR decals on the headrests (alpha 0), the two-triangle warning-lamp decals on the dash and a decal on each caliper;
   - maps each mesh to a manifest part from its group name (wheels, tyres and brakes by position) and to a **role** material from its source material. The four doors are separate parts (`door_fl`, `door_fr`, `door_rl`, `door_rr`), each with its window and door card; the fixed quarter windows are `glass_side_*`; the strip of running lights behind the bumper is split between the two headlights;
   - **keeps** the Rolls-Royce badges with their original materials: the RR on the grille, on the boot lid and on the two indicator repeaters (`*__keep_badge`), and the RR on the engine cover (`engine__keep_badge_engine`). The Spirit of Ecstasy is modelled as part of the grille's bright metal and is shaded with it (`grille__chrome`);
   - cuts the **roof** out of the body shell. The real roof has no shut line, so the shell is sliced along three planes (along the cant rails at `ROOF_Z`, and across the roof just behind the windscreen and just ahead of the rear window, `ROOF_Y`) and the panel between them becomes `roof`, with the sunroof and the headlining;
   - **decimates** the cabin (207k triangles, 89k of them in the dashboard) and the mesh in the lower front grilles in Blender. They are made of many small open pieces, and the optimiser locks open borders, so it could not thin them;
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` needs no part map.

2. **`scripts/optimize-model.mjs`** with per-part budgets: the 21-inch rims (44k triangles each), the tyre tread, the cabin, the chassis underneath, the engine and the grille vanes are simplified, with a looser error bound (`--error 0.005`) that applies only to simplified nodes. Painted panels, glass and lamps are left alone. Geometry is Meshopt-compressed.

|           | Source                    | Shipped |
| --------- | ------------------------- | ------- |
| Triangles | 765,829                   | 350,333 |
| Wheels    | 228k (44k rim + 13k tyre) | 72k     |
| Cabin     | 207k                      | 52k     |
| File size | 37 MB (glTF + bin)        | 2.44 MB |

Parts: the same ids as the Porsche where the car has the part, plus **`grille`** and four doors (`door_fl` / `door_fr` / `door_rl` / `door_rr`); no `wing`, `diffuser`, `radiator` or `skirt_*`. The binding does not set `doubleSided`.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/rolls-royce-ghost/source/  (scene.gltf, scene.bin, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-rolls-royce-ghost.sh
#    -> public/models/rolls-royce-ghost/car.glb, then prints the binding check
```

Built and checked with **Blender 5.3.1** against the download whose `scene.gltf` / `scene.bin` SHA-256 start `63e2da6284eeca13` / `46d46b58d9969b55`. The script only skips `Material.use_nodes = False` on Blender 5 (deprecated there); it should also run on 4.5 LTS.

Known rough edges: the roof is a straight three-plane cut (the real car has no roof seam to follow); the rear quarter panels, sills and C-pillars stay with the body; the front wings carry the headlamp surrounds while the lamps leave separately; the Spirit of Ecstasy is part of `grille` rather than its own part; the cabin is decimated hard and shows it at close range.

---

## The S 1000 RR model

|             |                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Model       | ["BMW S1000RR 2019"](https://sketchfab.com/3d-models/bmw-s1000rr-2019-f842e86791ae4820aa7d45f76ecc94dc), a motorcycle: the site's first  |
| Author      | VTX ([sketchfab.com/VTX_car](https://sketchfab.com/VTX_car)), the uploader of the M4 model                                               |
| Licence     | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) (from `license.txt`): **non-commercial**, **ShareAlike**. See below |
| Source file | glTF download: 50 meshes, 30 materials, 35 textures, 272,653 triangles, 33 MB                                                            |
| In the repo | `public/models/bmw-s1000rr/car.glb` (**1.30 MB**, 208,471 triangles, 58 mesh nodes, 4 textures) + `binding.json`                         |
| Not in repo | the raw download, which lives in the git-ignored `public/models/local/bmw-s1000rr/source/`                                               |

Required credit (also in the README, `docs/SOURCES.md` and the site UI, from the download's `license.txt`):

> This work is based on "BMW S1000RR 2019" (https://sketchfab.com/3d-models/bmw-s1000rr-2019-f842e86791ae4820aa7d45f76ecc94dc) by VTX (https://sketchfab.com/VTX_car) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). Modified: repainted, add-on parts removed, split into parts, simplified and compressed. The modified model (`public/models/bmw-s1000rr/car.glb`) is licensed under CC-BY-NC-SA-4.0.

### Licence

The same three conditions as the M4's bind this repo: **attribution** (the credit above, in the README, `docs/SOURCES.md` and on the Sources page from `binding.json`); **non-commercial** (the owner has confirmed the site is non-commercial; if that changes, this model goes with the M4); and **ShareAlike**: our `car.glb` is an adaptation, so it is distributed under CC-BY-NC-SA-4.0 too. That applies to the model file only, not to the code. The owner accepted this model and its terms.

### What this particular bike is

A 2019 S 1000 RR (K67, the generation launched at EICMA in November 2018) in the **Motorsport** livery (Light White, Racing Blue, Racing Red, with the S1000 RR lettering on the fairing), which BMW offered with the M package. Otherwise it is the standard bike: cast-look wheels rather than the M package's carbon wheels, and the stock exhaust (see below). Two things on it are not on the 2019 bike, and the build drops them: a pair of **winglets** on the side fairings (`bmws19_wings`, an add-on), and an **aftermarket slip-on exhaust** (`bmws19_exh_1`: its own headers, link pipe, tail hanger and a black silencer with a maker's label) drawn over the stock one. The stock silencer is in the file too, but the upload hides it behind a fully transparent material, so on Sketchfab the aftermarket can is the one that shows.

The site paints the bike black metallic like every car, which removes the livery; the stock bike was also offered in Black Storm metallic. The copy describes the standard 2019 S 1000 RR from BMW Motorrad's press material (`docs/SOURCES.md`), not the M package.

### A note on provenance

For the owner's information, as for the other cars:

- Every mesh is skinned to a motorcycle rig whose bone names are the **GTA V vehicle skeleton** for bikes: `chassis`, `chassis_dummy`, `forks_u` / `forks_l`, `wheel_lf` / `wheel_lr`, `bikedisc_f` / `bikedisc_r`, `swingarm`, `petroltank`, `overheat`, `handlebars`, `hbgrip_l` / `hbgrip_r`, `dials`, `dashglow`, `bodyshell`, `platelight`, `extra_1`, and the mod-kit slots `misc_a` .. `misc_g`.
- Several material names are GTA V vehicle shader and texture names: `vehicle_generic_glasswindows2`, `vehicle_generic_smallspecmap`, `vehicle_licenseplate`, `script_rt_dials_race` (a render-target dial face).
- The nodes are prefixed `bmws19_` (`bmws19_94`, `bmws19_wings_3`, `bmws19_exh_1_100`, `bmws19_null_11`) inside `GLTF_created_0` .. `GLTF_created_4` wrappers, one per armature. The winglets and the aftermarket exhaust are separate rigs (`bmws19_wings`, `bmws19_exh_1`), the way an add-on vehicle mod packages its tuning parts.
- The frame-and-engine texture carries a mirrored, VIN-style string that starts with BMW Motorrad's manufacturer code `WB1` (not reproduced here: it may be a real bike's), and BMW's own decals (warning labels, caliper lettering).

So the geometry most likely comes from a GTA V add-on vehicle mod, converted, rather than from the uploader; the M4 from the same uploader showed a similar pattern. A Creative Commons label only covers what the uploader could license. The site relies on the published licence, as it does for the other cars; that is the owner's call. Backing out is one change: delete `public/models/bmw-s1000rr/car.glb` (the row then says the model is not in the build), or remove the bike from `cars` in `src/cars/index.ts`.

### What the pipeline does

`scripts/build-bmw-s1000rr.sh` runs two steps:

1. **`scripts/blender/build_bmw-s1000rr.py`** (headless Blender, written against 5.3). The download is organised by _material_, like the M4's, but every mesh is also skinned rigidly to one bone, so the source object already says which assembly it is: the fork, the front wheel, the swingarm, the headlights. The script:
   - imports the glTF and bakes every mesh to world space (the rigs are at rest), flattening the wrappers;
   - drops the winglets, the aftermarket exhaust and two 12-triangle helper boxes (`DROP`), and keeps the stock exhaust: headers, the pre-silencer under the engine, link pipe and silencer;
   - maps each remaining object to a part (`SOURCES`). Only the three big meshes are split by connected island: the painted panels (`classify_paint`: nose, side fairings, tank cover, tail), the black panels (`classify_black`; one island holds both lower fairings and the belly, cut at the centreline) and the frame-and-engine atlas (`classify_chassis`: the bridge frame and rear subframe rails, the radiator, the engine). Fasteners, and trim pieces that sit in the panels, go to the nearest part (a KD-tree over the classified faces), so they come away with what they hold;
   - assigns **role materials** (`paint`, `trim`, `chrome`, `rim`, `tire`, `disc`, `caliper`, `glass`, ...): that is what makes it black metallic. The livery is in the paint texture and goes black with it;
   - **keeps the two BMW roundels**: they are printed in the livery texture (whose UVs repeat outside 0..1), so the faces under each are copied 0.4 mm above the paint as a decal, textured with a crop of that roundel, transparent outside its black ring (`add_badges`). The headlight internals keep their original material (`keep_light`);
   - joins everything into one node per part and material, named `<part>__<material>`, so `binding.json` has no part map. The binding sets `doubleSided: true`: every source material is double-sided, and the panels are single sheets.
2. **`scripts/optimize-model.mjs`**: the engine, the switch gear on the bars, the exhaust, the calipers and the swingarm are simplified, with the Mercedes' looser error bound (`--error 0.002`, which only applies to the nodes being simplified); the painted panels, windscreen and lamps are left alone. Textures go to 512 px WebP.

|           | Source                    | Built                            |
| --------- | ------------------------- | -------------------------------- |
| Triangles | 272,653                   | 208,471 (add-ons dropped, ~20 k) |
| File size | 33 MB (glTF + bin + PNGs) | 1.30 MB                          |

Parts: `wheel_f` / `wheel_r`, `brake_fl` / `brake_fr` (a disc and caliper each) and `brake_r`, `fork`, `mudguard`, `radiator`, `fairing_front` (the nose), `headlight_l` / `headlight_r`, `windscreen`, `dash`, `handlebars`, `mirror_l` / `mirror_r`, `fairing_l` / `fairing_r`, `tank`, `seat`, `tail`, `swingarm` (with the chain and the hugger), `exhaust`, `taillight`, `plate`, and the static `frame`, `engine` and `body`. `_l` / `_r` are the rider's left and right.

**A motorcycle in the app.** The manifest says `kind: "motorcycle"`; the scene then stages it at a bike's proportions (`src/components/scene/staging.ts`): in the lineup it is drawn at the cars' scale, but moved towards its edge so that 78% of its length shows (`rowLayout` in `src/components/lineup/layout.ts`); in the viewer it is framed closer, on a 1.35 m ring, with a contact shadow and an airflow wake sized to it.

### Rebuilding it

```bash
# 1. download the glTF ("Autoconverted format (glTF)") from Sketchfab (needs a free account)
#    and unzip it to  public/models/local/bmw-s1000rr/source/   (scene.gltf, scene.bin, textures/, license.txt)
# 2. build
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender scripts/build-bmw-s1000rr.sh
#    -> public/models/bmw-s1000rr/car.glb, then prints the binding check
# 3. pnpm dev and open /bmw-s1000rr
```

Built and checked with Blender 5.3.1 against the download whose `scene.gltf` / `scene.bin` SHA-256 start `02a9631899aaac3a` / `ba2e89cfd82d0d73`. Object names (`Object_39`, ...) are the download's own; a different revision of the upload may need `SOURCES` updated (the script prints `UNCLASSIFIED` for any object it does not know).

Known rough edges, all in the `classify_*` functions: the lower fairings and the belly pan are one island in the source, cut straight at the centreline; the roundels move with the side fairings, as on the bike, but their decal patches follow the source's triangles, so they are slightly larger than the roundel (transparent outside it); the brake discs are solid (the source draws their drilling in a texture, which the `disc` role does not use); the airbox and throttle bodies under the tank stay with the frame (`body`); the rear shock and footrest hangers are part of the frame, not the swingarm.

---

## Candidates

_This is the research done before the owner picked the first M4 model ("BMW M4" by Huzaifa Zaeem; the model above is the same mesh under another upload). It is kept because it explains what else is out there._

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
  bmw-m3-gtr-e46/     the M3 GTR
  local/              git-ignored: raw downloads and anything you can't redistribute
    bmw-m4-modified-widebody/  the Sketchfab download the M4 is built from
    bmw-m3-gtr-e46/   the M3 GTR download (source/)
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

  "doubleSided": false, // true: role materials render both faces (for single-surface panels authored double-sided)

  // shown on the Sources page (/sources). `basedOn` is for remixes: CC-BY needs both credited.
  "credit": {
    "title": "…",
    "author": "…",
    "license": "CC-BY-4.0",
    "url": "…",
    "authorUrl": "…",
    "licenseUrl": "…",
    "changes": "modified: …",
    "basedOn": { "title": "…", "author": "…", "license": "CC-BY-4.0", "url": "…", "authorUrl": "…" },
  },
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

A material whose name _is_ a role name gets that role automatically (again how the shipped models work).

`pick` is not a role. A mesh whose material is named `pick` is never drawn: it only catches the pointer for its part, and it adds nothing to the part's framing or triangle count (`bindModel.ts`). The M4 uses one across the openings of its kidney grille. Everything except `keep` is replaced by the app's own material for that role, which is how any model ends up as the same blacked-out black-metallic car.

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

Budget: aim for under ~15 MB and roughly 500k triangles. The M4 is **2.29 MB, 333,220 triangles, 72 mesh nodes**; the stand-in is 2.07 MB, 499,568 triangles, 65 mesh nodes.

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
