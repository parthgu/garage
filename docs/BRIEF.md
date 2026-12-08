# Garage — Design & Build Brief

A for-fun website where you look at a sports car, click it, and explore how it's put together. First (and only, for now) car: **2025 BMW M4 Competition xDrive (G82, LCI)**. Later: other sports cars (Porsche, Mercedes, …) using the same experience as a template.

This brief is the source of truth. If something here turns out to be impossible or a bad idea, say so in the PR description and propose an alternative rather than silently diverging.

---

## 1. The experience

### Act 1 — Hero (side profile)
- The car, side-on, in a single full-viewport WebGL canvas.
- Behind it: **huge, heavy, aggressive type** with the make/model (e.g. `M4` massive, `COMPETITION xDRIVE` and `G82` as secondary lines). Think tight-tracked, heavy grotesk, partially cropped by the viewport edges.
- Behind the type: an **original** bold graphic — big slanted speed-stripe/ribbon shapes (inspired by, but NOT, the F1 logo). Solid red-ish accent on an off-white/light-grey textured background is the starting palette; the car is the dark element.
- **Parallax**: background stripes, type, and car move at different rates on pointer move (and subtly on scroll). Depth is the point.
- **Logos.** The car's own brand marks are allowed: the badges on the car itself stay (see section 2), and the car brand's own logo (e.g. the BMW roundel, M logo) may be used in the UI if it helps the design. **Still out:** the F1 logo, Red Bull, and any other third-party logo. The stripe graphic stays an original design. Text names of the car are fine.

### Act 2 — The swoop (click the car)
- Clicking the car animates the camera in ~0.8–1.0s (eased, snappy) from side profile to a **top-down** view.
- It must be **one continuous scene** — the hero car IS the 3D model, so the transition is a camera move, not an image swap.
- The huge type collapses into a small corner label. The stripe graphic carries over and becomes the "ground" the car sits on (e.g. render it as a ground-plane decal/texture so it persists in 3D).
- `Esc` / a back control returns to the hero with the reverse animation.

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
Pulsing hotspots, sound, comparisons/year scrubber, reassembly game, interior, multiple cars, any backend.

---

## 2. Look

- **The car is entirely black, matte/satin** (think "frozen black" satin): body paint roughness ~0.45–0.6, very low/no clearcoat, so it reads as satin rather than gloss or flat primer. Trim, wheels, grille: black too (blacked-out look). **Do not de-badge the car:** keep the real badges (BMW roundel, M / Competition badges) with their original materials and colors — they are the only non-black accents on the body. Keep glass (dark tinted), lights (subtle emissive), tires (rubber), and brake discs (metal) as distinct materials so the car still reads.
- **It must look like the real car** — realistic model, not low-poly. The black-on-light-background contrast and studio lighting do the work: use a soft studio HDRI/environment, a strong rim/edge light so the black silhouette and body lines are readable, and a baked/contact shadow.
- Typography and stripes carry the energy; UI chrome stays minimal.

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
2. **Hero** — studio scene, satin-black car (stand-in or real), giant type, stripe graphic, parallax.
3. **Swoop** — side → top-down camera transition and back; type collapse; stripes as ground.
4. **Explore & inspect** — orbit, hover outline, click-to-focus, ghosting, side panel.
5. **Exploded-view slider.**
6. **Airflow mode.**
7. **Spec callouts** with verified numbers + `docs/SOURCES.md`.
8. **Polish & perf pass** — responsive layout, reduced-motion support, perf numbers in PR.

---

## 6. Later (not now — just don't paint us into a corner)
- **Anatomy-style mechanical explainers** (https://github.com/wheresryan22/anatomy) for internals the exterior model doesn't have — e.g. the S58 twin-turbo inline-6, the xDrive system, the brakes. The owner isn't sure the illustrated isometric style will mesh with the 3D look, so this will start as a single test figure in the inspect panel. Keep the inspect panel able to host arbitrary React content.
- More cars via the same manifest/template.
