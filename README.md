# garage

A for-fun interactive site for exploring sports cars: pick a car from the lineup, click it, swoop to a top-down view, orbit around it, and inspect how it fits together — exploded view, airflow, and spec callouts.

The cars: **BMW M4 Competition xDrive (G82)**, **Porsche 911 GT3 RS (992)**, **Mercedes-AMG GT3 Evo** and **BMW M3 GTR (E46)**. Every car is shown in black metallic.

![The lineup: the front half of a black metallic M4, cropped by the left edge of the screen, in front of a giant grey "M4"](docs/screenshots/lineup.jpg)

The home page is the lineup: one row per car, alternating sides, each showing the front of the car in profile with its model word standing behind the nose. Scroll through and open the one you want.

![A car page: the M4 in side profile in front of a giant grey "M4"](docs/screenshots/hero.jpg)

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
- `src/cars/index.ts` — the **registry** of cars. The home page lists them in this order; every car has a page at `/<slug>`, and its model lives in `public/models/<slug>/`.
- `public/models/<slug>/binding.json` — maps one model file onto the car's manifest. `NEXT_PUBLIC_MODEL_DIR=/models/standin` swaps the first car's model for the stand-in.
- `src/components/scene/` — the 3D scene on a transparent canvas: camera rig, car loading/binding, ground ring + floor reflection, baked contact shadow, hover outline, airflow.
- `src/components/ui/` — the DOM layers: the backdrop behind the canvas (giant model word, faded edge text) and the chrome in front of it (hero overlay, corner label, controls, inspect / spec panel).
- `src/components/lineup/` — the **home page**. The page scrolls natively, but everything you see sits in a stage pinned to the viewport: the giant words, one canvas holding every car, and the rows of links. All three are moved by the scroll position in the same frame, so the type and the cars never drift apart. Each car is drawn with the camera's picture shifted to wherever its row currently is; models load one at a time, a row ahead of the scroll.
- `scripts/` — model tooling (Blender split scripts, glTF-Transform optimiser, inspector).

## Adding a car

1. **Manifest:** `src/cars/<slug>/manifest.ts` + `info.ts`, shaped like `src/cars/m4/` — `slug`, `make`, the names for the hero, dimensions, the parts (explode vectors, inspect framing), panel copy and specs. Every number needs a source in `docs/SOURCES.md`.
2. **Model:** a build script that turns the download into `public/models/<slug>/car.glb` with nodes named `<part>__<material>`, plus `binding.json` next to it (see [`docs/MODEL.md`](docs/MODEL.md); `scripts/blender/build_m4.py` and `scripts/build-m4.sh` are the template). If a model's licence does not allow committing it, keep the GLB in the git-ignored `public/models/local/<slug>/` and point the binding's `file` at it (`"/models/local/<slug>/car.glb"`): the page then shows "model unavailable" on machines that have not built it, instead of breaking.
3. **Register it:** add the manifest to `cars` in `src/cars/index.ts`. That creates the `/<slug>` page, adds a row to the lineup on the home page (the side alternates by itself) and adds it to the car switcher.

Code that runs only in the browser (the 3D scene, the store) reads the car with `getCar()`; components that are prerendered use `useCar()`.

## Credits

- **3D model (BMW M4):** This work is based on "BMW M4 Modified Widebody" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1) by VTX (https://sketchfab.com/VTX_car) licensed under CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). VTX credits "BMW M4 Modified Widebody @knitro_builds" (https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8) by keyframesvisual (knitro_builds) (https://sketchfab.com/keyframesvisual), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-m4.sh`; details in `docs/MODEL.md`). The modified model, `public/models/m4/car.glb`, is licensed under CC-BY-NC-SA-4.0 (ShareAlike), and this site is non-commercial.
- **3D model (Porsche 911 GT3 RS):** This work is based on "Porsche GT3 RS" (https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modified for this project: repainted, split into parts, simplified and compressed (`scripts/build-porsche-911-gt3-rs.sh`; details in `docs/MODEL.md`).
- **3D model (Mercedes-AMG GT3 Evo):** This work is based on "Mercedes AMG GT3 Evo 2020 | www.vecarz.com" (https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-2020-wwwvecarzcom-39e77243109f4e5cb7134b6f31c8f619) by vecarz (https://sketchfab.com/heynic) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); its description thanks Gin Kern Creative Cloud for sharing the model. Modified for this project: repainted, stickers removed, split into parts, simplified and compressed (`scripts/build-mercedes-amg-gt3-evo.sh`; details and a provenance note in `docs/MODEL.md`).
- **3D model (M3 GTR):** This work is based on "BMW M3 GTR E46 Street ACschnitzer BlackEdition" (https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7) by Alex.Ka. (https://sketchfab.com/Alex.Ka.) licensed under CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Modified: repainted, split into parts and compressed (`scripts/build-bmw-m3-gtr-e46.sh`). Non-commercial, and game-derived per its uploader, so the built file is **not** in this repo; see `docs/MODEL.md` to build it locally.
- **Fallback stand-in model** (`public/models/standin`, not an M4): from the "BMW27" Blender demo scene by Mike Pan, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), via [blender.org demo files](https://www.blender.org/download/demo-files/). Split into parts and stripped of textures.
- **Typefaces:** [Saira](https://fonts.google.com/specimen/Saira) (Omnibus-Type) and [Inter](https://rsms.me/inter/) (Rasmus Andersson), both SIL Open Font License 1.1, self-hosted by `next/font`.

> Not affiliated with or endorsed by BMW or any other manufacturer. Car names are used descriptively.
