# garage

A for-fun interactive site for exploring sports cars: pick a car from the lineup, click it, swoop to a top-down view, orbit around it, and inspect how it fits together — exploded view, airflow, and spec callouts.

The cars: **BMW M4 Competition xDrive (G82)**, **Porsche 911 GT3 RS (992)**, **Mercedes-AMG GT3 Evo** and **BMW M3 GTR (E46)**. Every car is shown in black metallic.

![The lineup: the front half of a black metallic M4, cropped by the left edge of the screen, in front of a giant grey "M4"](docs/screenshots/lineup.jpg)

The site opens on the lineup: one row per car, alternating sides, each showing the front of the car in profile with its model word standing behind the nose. Scroll through and click the one you want: the camera swoops from that row straight into the 3D viewer, on the same canvas, and the address becomes `/<slug>`.

![The viewer: the M4 from its front right, standing on a ground ring, with the explode slider and the airflow, parts and specs buttons underneath](docs/screenshots/viewer.jpg)

| Exploded view                                   | Inspect a part                                          | Airflow                                       |
| ----------------------------------------------- | ------------------------------------------------------- | --------------------------------------------- |
| ![Exploded view](docs/screenshots/exploded.jpg) | ![Inspecting a headlight](docs/screenshots/inspect.jpg) | ![Airflow mode](docs/screenshots/airflow.jpg) |

- [`docs/BRIEF.md`](docs/BRIEF.md) — the design and build brief (source of truth)
- [`docs/MODEL.md`](docs/MODEL.md) — the 3D model: source and licence, the build pipeline, how models bind to the app
- [`docs/SOURCES.md`](docs/SOURCES.md) — where every spec number comes from, with the exact wording quoted

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

| Script                                                    |                                                          |
| --------------------------------------------------------- | -------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start`                  | Next.js                                                  |
| `pnpm lint` / `pnpm typecheck` / `pnpm format`            | ESLint, `tsc --noEmit`, Prettier                         |
| `pnpm model:inspect <model.glb> [--binding binding.json]` | List a GLB's nodes/materials; check a binding against it |
| `pnpm model:optimize <in.glb> <out.glb>`                  | Simplify + Meshopt-compress a GLB (repeatable)           |

Append `?debug` to the URL for a small performance read-out (frame time, draw calls, triangles, DPR).

## How it's put together

- **Next.js** (App Router, TypeScript) + **Tailwind** for the DOM UI. Fully static — no backend.
- **React Three Fiber + drei** for the single WebGL canvas, rendered **on demand** (no frames while nothing moves). **GSAP** drives the camera transitions.
- `src/cars/` — the **part manifest**: logical parts, explode vectors, inspect framing, copy and specs for a car. No mesh names in here.
- `src/cars/index.ts` — the **registry** of cars. The lineup lists them in this order; every car has an address, `/<slug>`, and its model lives in `public/models/<slug>/`.
- `public/models/<slug>/binding.json` — maps one model file onto the car's manifest. `NEXT_PUBLIC_MODEL_DIR=/models/standin` swaps the first car's model for the stand-in.
- `src/components/Garage.tsx` — the **whole site on one page**. The lineup scrolls natively, but everything you see sits in a stage pinned to the viewport: the giant words, the canvas, the rows of links and the viewer's controls. The words and rows are moved by the scroll position in the same frame as the canvas, so the type and the cars never drift apart. `/` and `/<slug>` both render it; picking a car changes the address with `history.pushState`, not a page load.
- `src/components/scene/` — the 3D scene on **one transparent canvas**, shared by the lineup and the viewer. Every car stands at the origin; `Render.tsx` draws a frame as a series of passes, each showing one car through one camera (a lineup row's, with the picture shifted to where the row is, or the viewer's). `poses.ts` has those cameras, `Rig.tsx` tweens between them and handles orbiting. Also here: car loading/binding, ground ring + floor reflection, baked contact shadows, hover outline, airflow. `Cars.tsx` decides which models are loaded: the first ones side by side behind the loading screen, then one at a time, a row ahead of the scroll; when nothing is left to load, the files of the other cars are downloaded in the background.
- `src/components/lineup/layout.ts` — where everything in a lineup row goes, shared by the canvas and the DOM.
- `src/components/ui/Loader.tsx` — the **loading screen**: the wordmark, filling as the first cars download and get ready to draw (shaders compiled, textures on the GPU). It lifts when they are all in place, or after 20 seconds.
- `src/cars/models.ts` — finds each model at build time and gives it an address with a hash of its contents (`car.glb?v=…`), which browsers may cache for good (`headers` in `next.config.ts`).
- `src/components/ui/` — the viewer's DOM: corner label, controls, inspect / spec panel; and the Cars dropdown that both headers share.
- `src/app/sources/` — the **Sources page**: each 3D model with its author, licence and what was changed (from its `binding.json`), and the documents the figures come from (read from `docs/SOURCES.md` at build time).
- `scripts/` — model tooling (Blender split scripts, glTF-Transform optimiser, inspector).

## Adding a car

1. **Manifest:** `src/cars/<slug>/manifest.ts` + `info.ts`, shaped like `src/cars/m4/` — `slug`, `make`, the names, dimensions, the three headline numbers (the same three for every car, in this order: acceleration, top speed, power; where the manufacturer gives none, a best estimate flagged `estimate: true`, with its basis in `docs/SOURCES.md`), the parts (explode vectors, inspect framing), panel copy and specs. Every number needs a source in `docs/SOURCES.md`.
2. **Model:** a build script that turns the download into `public/models/<slug>/car.glb` with nodes named `<part>__<material>`, plus `binding.json` next to it (see [`docs/MODEL.md`](docs/MODEL.md); `scripts/blender/build_m4.py` and `scripts/build-m4.sh` are the template). If a model's licence does not allow committing it, keep the GLB in the git-ignored `public/models/local/<slug>/` and point the binding's `file` at it (`"/models/local/<slug>/car.glb"`): the page then shows "model unavailable" on machines that have not built it, instead of breaking.
3. **Register it:** add the manifest to `cars` in `src/cars/index.ts`. That adds a row to the lineup (the side alternates by itself), the `/<slug>` address and an entry on the Sources page.
4. **Check it:** `pnpm car:check <slug>` reads everything above and prints ok / WARN / FAIL per item: the car is registered, its parts all have geometry in the model, every figure has a source entry, the model is credited in the README, `docs/SOURCES.md` and `docs/MODEL.md`, and the GLB is within budget. `pnpm car:check` with no slug checks every car.

With Claude Code, `/add-car <downloaded model> <which car>` runs these steps in order (`.claude/skills/add-car/SKILL.md`). It stops for the decisions that are the owner's: the licence, which real car the copy describes, any estimated figure, and where the row goes.

Code that runs only in the browser (the 3D scene, the store) reads the car with `getCar()`; components that are prerendered use `useCar()`.

## Credits

- **3D model (BMW M4):** This work is based on "BMW M4 Modified Widebody" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1) by VTX (https://sketchfab.com/VTX_car) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). VTX credits "BMW M4 Modified Widebody @knitro_builds" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8) by keyframesvisual (knitro_builds) (https://sketchfab.com/keyframesvisual), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-m4.sh`; details in `docs/MODEL.md`). The modified model, `public/models/m4/car.glb`, is licensed under CC-BY-NC-SA-4.0 (ShareAlike), and this site is non-commercial.
- **3D model (Porsche 911 GT3 RS):** This work is based on "Porsche GT3 RS" (https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-porsche-911-gt3-rs.sh`; details in `docs/MODEL.md`).
- **3D model (Mercedes-AMG GT3 Evo):** This work is based on "Mercedes AMG GT3 Evo 2020 | www.vecarz.com" (https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-2020-wwwvecarzcom-39e77243109f4e5cb7134b6f31c8f619) by vecarz (https://sketchfab.com/heynic) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); its description thanks Gin Kern Creative Cloud for sharing the model. Modified for this project: repainted, stickers removed, split into parts, simplified and compressed (`scripts/build-mercedes-amg-gt3-evo.sh`; details and a provenance note in `docs/MODEL.md`).
- **3D model (M3 GTR):** This work is based on "BMW M3 GTR E46 Street ACschnitzer BlackEdition" (https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) by Alex.Ka. (https://sketchfab.com/Alex.Ka.) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts and compressed (`scripts/build-bmw-m3-gtr-e46.sh`). **NonCommercial:** this site is non-commercial; see the licence and provenance notes in `docs/MODEL.md`.
- **3D model (McLaren Senna):** This work is based on "McLaren Senna Free" (https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-mclaren-senna.sh`; details and a provenance note in `docs/MODEL.md`).
- **3D model (Ferrari LaFerrari):** This work is based on "Ferrari Laferrari | www.vecarz.com" (https://sketchfab.com/3d-models/ferrari-laferrari-wwwvecarzcom-979f7085012e4d6399f38de3f9c39012) by vecarz (https://sketchfab.com/heynic) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). vecarz credits "2013 Ferrari laferrari" (https://sketchfab.com/3d-models/2013-ferrari-laferrari-f75b682bb0de4a14b3b6c1f52862ca48) by XENVOR creations (srineshchethiya) (https://sketchfab.com/srineshchethiya), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-ferrari-laferrari.sh`; details and a provenance note in `docs/MODEL.md`). The modified model, `public/models/ferrari-laferrari/car.glb`, is licensed under CC-BY-NC-SA-4.0 (ShareAlike), and this site is non-commercial.
- **3D model (Aventador SVJ):** This work is based on "Aventador SVJ Black-Ghost™️" (https://sketchfab.com/3d-models/aventador-svj-black-ghosttm-412e5ba4c1264a4fab97660ebc0695a4) by SDC PERFORMANCE™️ (https://sketchfab.com/3Duae) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-lamborghini-aventador-svj.sh`). **NonCommercial:** this site is non-commercial; see the licence and provenance notes in `docs/MODEL.md`.
- **3D model (Pagani Utopia):** This work is based on "Pagani Utopia 2023" (https://sketchfab.com/3d-models/pagani-utopia-2023-a8a0264c80714a21b6f3e2ab4b538b0b) by DFLEX (https://sketchfab.com/DFLEX) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-pagani-utopia.sh`; details and a provenance note in `docs/MODEL.md`).
- **3D model (Bugatti Tourbillon):** This work is based on "2026 Bugatti Tourbillon" (https://sketchfab.com/3d-models/2026-bugatti-tourbillon-4f63f5a74611477989cefd9861b9784a) by Ddiaz Design (https://sketchfab.com/ddiaz-design) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-bugatti-tourbillon.sh`; details and a provenance note in `docs/MODEL.md`). The modified model, `public/models/bugatti-tourbillon/car.glb`, is licensed under CC-BY-NC-SA-4.0 (ShareAlike), and this site is non-commercial.
- **3D model (Lamborghini Urus):** This work is based on "Urus Absolut™️" (https://sketchfab.com/3d-models/urus-absoluttm-914bbca2f7f54783a00062a695bae0ea) by SDC PERFORMANCE™️ (https://sketchfab.com/3Duae) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-lamborghini-urus.sh`). **NonCommercial:** this site is non-commercial; see the licence and provenance notes in `docs/MODEL.md`.
- **3D model (Rolls-Royce Ghost):** This work is based on "Rolls-Royce Ghost" (https://sketchfab.com/3d-models/rolls-royce-ghost-4a590f4afa094fa8b407a14db77a63a8) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-rolls-royce-ghost.sh`; details and a provenance note in `docs/MODEL.md`).
- **3D model (BMW S 1000 RR):** This work is based on "BMW S1000RR 2019" (https://sketchfab.com/3d-models/bmw-s1000rr-2019-f842e86791ae4820aa7d45f76ecc94dc) by VTX (https://sketchfab.com/VTX_car) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). Modified for this project: repainted, add-on parts removed, split into parts, simplified and compressed (`scripts/build-bmw-s1000rr.sh`; details and a provenance note in `docs/MODEL.md`). The modified model, `public/models/bmw-s1000rr/car.glb`, is licensed under CC-BY-NC-SA-4.0 (ShareAlike), and this site is non-commercial.
- **Fallback stand-in model** (`public/models/standin`, not an M4): from the "BMW27" Blender demo scene by Mike Pan, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), via [blender.org demo files](https://www.blender.org/download/demo-files/). Split into parts and stripped of textures.
- **Typefaces:** [Tomorrow](https://fonts.google.com/specimen/Tomorrow) (Tony de Marco and Monika Bartels) and [Inter](https://rsms.me/inter/) (Rasmus Andersson), both SIL Open Font License 1.1, self-hosted by `next/font`.

> Not affiliated with or endorsed by BMW or any other manufacturer. Car names are used descriptively.
