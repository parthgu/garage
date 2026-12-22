# Garage — Design & Build Brief

A for-fun website where you pick a sports car from a lineup, and explore how it's put together. It started with one car, the **2025 BMW M4 Competition xDrive (G82, LCI)**; the others (Porsche, Mercedes, …) use the same experience as a template.

This brief is the source of truth. If something here turns out to be impossible or a bad idea, say so in the PR description and propose an alternative rather than silently diverging.

---

## 1. The experience

### Act 1 — Lineup (home page)
- The site opens on **every car**, one per row, and you scroll through them to choose one.
- The cars **alternate sides**: the first stands on the left with its nose pointing right, the next on the right with its nose pointing left, and so on. Each is cropped by its edge of the screen, so only the **front half of the car, in side profile**, is on screen.
- **Monochrome.** Off-white / very light-grey background, near-black type, light-grey secondary tones. No accent colour and no coloured stripes: the black cars are the only heavy dark masses.
- **Giant model word behind the car** (e.g. `M4`), set in the display face, a light-grey tone so it never competes with the car. It stands on the other side of the row: its near end is tucked behind the nose, the rest stands clear so it can be read.
- Next to it, small: the row number, year and chassis, the car's name, and the three headline numbers. **Every car shows the same three, in the same order: acceleration, top speed, power.** Verified numbers where they exist (`docs/SOURCES.md`); a figure the manufacturer never published is a best estimate, shown as a plain number and declared as an estimate on the Sources page (the owner's call, rather than leaving a gap).
- **Under each car:** a baked contact shadow and a soft floor reflection. Every car is drawn at the same scale.
- **Minimal header:** a small `garage` wordmark and very few nav items, one of them a **Cars dropdown** listing every car. It is in the viewer's header too: picking a car opens it from the lineup, or swaps it in for the car on the ring. Credits and sources are **one link to a Sources page** (`/sources`: each model with its author, licence and changes, and the documents the figures come from), not a block of small print.
- **A loading screen comes first:** the wordmark on the paper, filling with ink. The page is only shown once the cars on screen (and the next one) are standing in their rows; the wordmark then flies to its place in the header. Nothing pops or slides in afterwards.
- **Motion comes from the scroll only**: the words lag a little behind their rows and each car rolls forward slightly as its row passes. **No pointer parallax** (tried, and the owner did not like it).
- At the bottom: "Made by Parth Gupta", linked to the owner's GitHub profile.
- A car whose model is not in the build keeps its row (word, name, numbers, link) and says so.
- **Logos.** The car's own brand marks are allowed: the badges on the car itself stay (see section 2), and the car brand's own logo may be used in the UI if it helps the design. **Still out:** the F1 logo, Red Bull, and any other third-party logo. Text names of the car are fine.

#### Typography
- **Display:** [Tomorrow](https://fonts.google.com/specimen/Tomorrow) (via `next/font`): wide, rounded-square letters with flat sides and a sturdy stroke, built like the logo's G. Two voices: **bold italic** for the giant model words and the numbers, **upright** for names, headings and the small labels. It should match the logo without shouting. Chosen over Chakra Petch (cut corners, but thin next to the logo) and Saira, which the site started with: tall, narrow and upright, the opposite posture to the logo.
- **Body:** a neutral small sans (Inter) for running text and stat descriptions.
- **Logo:** the owner's G mark (wide, hard-slanted, one rounded shoulder, diagonally cut bar ends, an arrow-like spur), and "GARAGE" in lettering drawn from the same parts. The G alone is the browser-tab icon. See `src/components/ui/Wordmark.tsx`.

### Act 2 — The swoop (pick a car)
- Clicking a row takes you **straight into the 3D viewer**: no intermediate screen, no second click. The camera animates in about a second (eased, snappy) from that row's side profile to the viewer's opening view.
- It must be **one continuous scene**: the car in the lineup IS the car in the viewer, on the same canvas, so the transition is a camera move, not a page change or an image swap. The other rows slide away and the lineup's type fades.
- **Opening view: a front three-quarter**, at a natural standing height, from the side the car showed in the lineup. A car from the left of the lineup (seen from its right) is approached with its **front-right headlight nearest**; a car from the right, with its front-left headlight nearest.
- The address becomes `/<slug>`. Opening that address directly shows the lineup at the car's row and opens it as soon as its model has loaded. Browser Back, `Esc` and a back control return to the lineup with the reverse animation.
- In the viewer the car stands on a **ground ring with tick marks**, and a small corner label says which car it is.

### Act 3 — Explore & inspect
- Click-drag orbits the camera around the car (sensible polar/zoom limits; never go under the ground or inside the car).
- **No pulsing hotspots / dots.** Instead: when the pointer hovers a part that can be inspected, that part gets a **clean highlight outline** (and cursor change). Non-inspectable parts do nothing on hover.
- Clicking an inspectable part: camera eases to a framed close-up of it, the rest of the car dims/ghosts, and a side panel shows its name, a short "how it works / what it does" blurb, and relevant spec callouts.
- **Exterior only.** No interior interactivity for now.

Candidate inspectable parts (adjust to what the model actually has): front kidney grille & intakes, headlights, carbon hood/power dome, wheels + brakes (calipers/discs), side mirrors & side gills, carbon roof, decklid spoiler, rear diffuser & quad exhausts, taillights.

### Features (in scope)
1. **Exploded-view slider** — a slider (0 → 1) that pulls the car apart along sensible axes (panels outward, wheels out, glass up, etc.) so you can see how it fits together. Smooth, scrubbable, reversible. Works in explore mode.
2. **Airflow mode** — a toggle that shows stylized airflow streamlines/particles flowing over and around the car. This is visual, not real CFD. Must be cheap: GPU/instanced particles or shader-driven lines, ideally a single draw call, with precomputed/procedural paths around the car's shape.
3. **Spec callouts** — real numbers (engine, power, torque, 0–60, transmission, weight, top speed, etc.) shown in the inspect panel and/or as clean leader-line callouts. **Verify every number from a reliable source** (BMW press/USA config site) and list the sources in `docs/SOURCES.md`. Do not invent specs.

### Explicitly out of scope (for now)
Pulsing hotspots, sound, comparisons/year scrubber, reassembly game, interior, any backend.

---

## 2. Look

- **Every car is black metallic** (think "Black Sapphire Metallic"), not matte or satin: a dark metallic flake base coat under a glossy clearcoat, so the panels have a soft metallic sheen, crisp reflections of the studio lights, and visible flake up close. This applies to all cars on the site. Trim, wheels, grille: black too (blacked-out look). **Do not de-badge the car:** keep the real badges (BMW roundel, M / Competition badges) with their original materials and colors — they are the only non-black accents on the body. Keep glass (dark tinted), lights (subtle emissive), tires (rubber), and brake discs (metal) as distinct materials so the car still reads.
- **It must look like the real car** — realistic model, not low-poly. The black-on-light-background contrast and studio lighting do the work: use a soft studio HDRI/environment, a strong rim/edge light so the black silhouette and body lines are readable, and a baked/contact shadow.
- Typography carries the energy; UI chrome stays minimal and monochrome.

---

## 3. The 3D model (biggest risk — handle carefully)

The repo is **public**, so the model's license must allow redistribution.

1. Search for a realistic **G82 M4 (ideally Competition / LCI)** model with a license that allows redistribution in a public repo (CC0 / CC-BY, with attribution in README + `docs/SOURCES.md`).
2. If you find one but cannot download it yourself (e.g. Sketchfab requires login), or the only good options are paid / non-redistributable: **do not purchase anything and do not commit non-redistributable assets.** Instead:
   - Write `docs/MODEL.md` with your top candidates (link, license, poly count, whether parts are separated) and exact steps for the owner to download and drop it in.
   - Make the model path configurable and gitignore the local model location (e.g. `public/models/local/`) so a non-redistributable model can be used locally without being committed.
   - Build everything against a **stand-in**: a permissively-licensed realistic car GLB if one exists, otherwise a clearly temporary blockout with the same named part structure. Make swapping to the real model a config change.
3. **Parts matter.** Inspecting and exploding need separate, named meshes. Define a **part manifest** (TS/JSON) mapping logical parts → mesh/node names, explode vectors, camera framing, copy, and specs. Document how to remap a new model to the manifest. If the chosen model needs splitting, document the Blender steps (or write a script) in `docs/MODEL.md`.
4. Asset pipeline: GLB, compressed (Meshopt or Draco), textures as KTX2/WebP where it helps. Script the optimization (e.g. gltf-transform) so it's repeatable.

---

## 4. Tech

- **Next.js** (App Router, TypeScript, pnpm). Tailwind is fine for the DOM UI.
- **React Three Fiber + drei** for 3D; postprocessing only if the outline effect needs it (prefer the cheapest outline approach that looks clean).
- **GSAP or Motion** for camera/type/parallax animation — pick one, not both.
- Use current stable versions; check docs (Context7) before relying on APIs.
- Keep it static-deployable (Vercel later; no backend).

### Performance (hard requirement)
- Target smooth 60fps on an M1 MacBook Air in Chrome/Safari; usable on a recent phone.
- One canvas. Clamp DPR (e.g. max 2, lower adaptively if frame time suffers).
- Render on demand when idle (no needless continuous frames when nothing moves); airflow mode can run continuously only while on.
- No realtime shadow maps on the car — baked/contact shadow.
- Lazy-load the model with a tasteful loading state; keep the compressed GLB small (aim < ~15 MB, note actual size).
- Check with the browser perf tools / r3f-perf during development and note results in the PR.

---

## 5. Milestones (commit at each; small, logical commits)

1. **Scaffold** — Next.js + R3F, lint/format, README, part manifest skeleton, model research → `docs/MODEL.md`.
2. **Hero** — studio scene, black car (stand-in or real), giant type, ground ring, parallax. (Since replaced by the lineup: see Act 1.)
3. **Swoop** — side → top-down camera transition and back; type collapse; ground ring becomes the orbit ring. (Now lineup row → front three-quarter: see Act 2.)
4. **Explore & inspect** — orbit, hover outline, click-to-focus, ghosting, side panel.
5. **Exploded-view slider.**
6. **Airflow mode.**
7. **Spec callouts** with verified numbers + `docs/SOURCES.md`.
8. **Polish & perf pass** — responsive layout, reduced-motion support, perf numbers in PR.

---

## 6. Later (not now — just don't paint us into a corner)
- **Anatomy-style mechanical explainers** (https://github.com/wheresryan22/anatomy) for internals the exterior model doesn't have — e.g. the S58 twin-turbo inline-6, the xDrive system, the brakes. The owner isn't sure the illustrated isometric style will mesh with the 3D look, so this will start as a single test figure in the inspect panel. Keep the inspect panel able to host arbitrary React content.
- More cars via the same manifest/template.
