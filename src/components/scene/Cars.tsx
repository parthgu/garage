"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { cars } from "@/cars";
import { downloadAhead } from "@/cars/download";
import type { ModelSource, ModelSources } from "@/cars/types";
import { firstCars, LOAD_AHEAD, rowsAway, useGarage } from "@/state/store";
import type { BoundCar } from "./bindModel";
import { Car } from "./Car";
import { loadModel, releaseModel, texturesOf } from "./loadModel";
import { ModelBoundary } from "./ModelBoundary";

/**
 * How many rows beyond the screen a loaded car is kept. Further away, it is unloaded and its
 * memory freed (a long lineup would otherwise hold every car scrolled past). More than
 * LOAD_AHEAD, so a row at the edge of that range doesn't load and unload over and over.
 */
const KEEP = 2;

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * The cars in the scene: only the ones near the rows on screen.
 *
 * While the loading screen is up, the first cars load side by side, and it lifts when they are
 * all standing in their rows. From then on models load one at a time, so the one on screen gets
 * the whole connection instead of sharing it with the rows around it: the car waiting to open
 * first, then the car in the viewer, then the rows nearest the screen. When there is nothing
 * left to load, the files of all the other cars are downloaded (and only that) in the background.
 *
 * A car that ends up more than KEEP rows away is unloaded - not while a car is on its way in or
 * out (the rows are moving then), not the car in the viewer, and not a model still loading (it is
 * let go once it has arrived). A car whose model is missing stays: it costs nothing, and trying
 * again would only fail again.
 */
export function Cars({ models }: { models: ModelSources }) {
  const get = useThree((s) => s.get);
  const intro = useGarage((s) => s.intro);
  const status = useGarage((s) => s.status);
  const rows = useGarage((s) => s.rows);
  const active = useGarage((s) => s.active);
  const pending = useGarage((s) => s.pending);
  const swooping = useGarage((s) => s.swooping);
  const inViewer = useGarage((s) => s.mode !== "lineup");

  /** the cars in the scene or on their way there, and the models of those that have loaded */
  const [mounted, setMounted] = useState<number[]>([]);
  const [bound, setBound] = useState<Record<number, BoundCar>>({});

  const state = (i: number) => status[cars[i].slug] ?? "idle";
  const opened = (i: number) => i === pending || (i === active && (inViewer || swooping));
  const kept = swooping ? mounted : mounted.filter((i) => state(i) !== "ready" || opened(i) || rowsAway(rows, i) <= KEEP);
  const busy = kept.some((i) => state(i) === "idle");
  let next = kept;
  if (intro === "loading") {
    const first = firstCars(rows).filter((i) => !kept.includes(i));
    if (first.length) next = [...kept, ...first];
  } else if (!busy) {
    const wanted = [...cars.keys()]
      .filter((i) => rowsAway(rows, i) <= LOAD_AHEAD)
      .sort((a, b) => rowsAway(rows, a) - rowsAway(rows, b) || a - b);
    const first = [pending, inViewer ? active : null, ...wanted].find((i) => i !== null && !kept.includes(i));
    if (first != null) next = [...kept, first];
  }
  if (next.length !== mounted.length || next.some((i, k) => i !== mounted[k])) {
    setMounted(next);
    // (a car that comes back is a new model)
    if (mounted.some((i) => !next.includes(i))) setBound(Object.fromEntries(Object.entries(bound).filter(([i]) => next.includes(+i))));
  }

  // Load the models of the cars that have just been added. A model joins the scene when it can be
  // drawn without a hitch: its shaders are compiled (in parallel, where the browser can) and its
  // textures are on the GPU. That includes what the lineup doesn't show, which would otherwise be
  // compiled mid-swoop, freezing everything on screen while the camera pulls back.
  const asked = useRef(new Set<number>());
  useEffect(() => {
    const load = async (i: number) => {
      const source = models[cars[i].slug];
      if (!source) throw new Error("it is not in this build");
      const model = await loadModel(cars[i], source);
      const { gl, camera, scene } = get();
      for (const part of model.all) for (const m of part.materials) for (const texture of texturesOf(m)) gl.initTexture(texture);
      await gl.compileAsync(model.root, camera, scene);
      return model;
    };
    for (const i of mounted) {
      if (asked.current.has(i)) continue;
      asked.current.add(i);
      load(i).then(
        (model) => setBound((b) => ({ ...b, [i]: model })),
        (error) => {
          console.error(`[garage] could not load the model of ${cars[i].slug}: ${error instanceof Error ? error.message : error}`);
          useGarage.getState().settle(cars[i].slug, "missing");
        },
      );
    }
  }, [mounted, models, get]);

  // free the models of the cars that have just left the scene (their <Car> has unmounted by now)
  const previous = useRef<Record<number, BoundCar>>({});
  useEffect(() => {
    for (const [i, model] of Object.entries(previous.current)) {
      if (bound[+i] === model) continue;
      releaseModel(model);
      asked.current.delete(+i);
    }
    previous.current = bound;
  }, [bound]);

  // the first cars are in place, and so is the type: once they have been drawn, lift the loading screen
  const first = firstCars(rows);
  const ready = first.length > 0 && first.every((i) => state(i) !== "idle");
  useEffect(() => {
    if (!ready || intro !== "loading") return;
    let cancelled = false;
    void (async () => {
      await document.fonts?.ready;
      get().invalidate();
      await frame();
      await frame();
      if (!cancelled) useGarage.getState().reveal();
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, intro, get]);

  // nothing left to load: have the rest of the cars ready in the browser's cache, nearest first
  const idle = intro === "done" && !busy;
  useEffect(() => {
    if (!idle) return;
    const { rows } = useGarage.getState();
    const nearest = [...cars.keys()].sort((a, b) => rowsAway(rows, a) - rowsAway(rows, b));
    const stop = new AbortController();
    void downloadAhead(
      nearest.map((i) => models[cars[i].slug]).filter((source): source is ModelSource => source !== null),
      stop.signal,
    );
    return () => stop.abort();
  }, [idle, models]);

  return cars.map(
    (car, i) =>
      mounted.includes(i) &&
      bound[i] && (
        <ModelBoundary key={car.slug} slug={car.slug}>
          <Car car={car} index={i} bound={bound[i]} binding={models[car.slug]!.binding} />
        </ModelBoundary>
      ),
  );
}
