"use client";

import { Bvh, useGLTF } from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { type Group, MathUtils, type Object3D } from "three";
import { getCar, infoForPart, modelDirFor } from "@/cars";
import type { CarManifest } from "@/cars/types";
import { useGarage } from "@/state/store";
import { partTravel } from "./bindModel";
import { ContactShadow } from "./ContactShadow";
import { bindOnce, holdModel, loadBinding, modelUrl } from "./loadModel";
import { applyGhost } from "./ghost";
import { type CarSlot, runtime } from "./runtime";
import { stagingFor } from "./staging";
import { LAYER_OUTLINE, stage } from "./stage";

/** Which parts stay solid / get outlined for a given part id. */
function related(partId: string | null): Set<string> {
  const out = new Set<string>();
  if (!partId) return out;
  out.add(partId);
  const info = infoForPart(partId);
  if (info?.highlightTogether) for (const p of getCar().parts) if (p.info === info.id) out.add(p.id);
  return out;
}

const partOf = (o: Object3D) => o.userData.partId as string | undefined;

/**
 * One car of the registry. Every car stands at the origin, nose to +X: the render
 * pass shows one at a time, so the viewer's code (camera, airflow, ground ring) can
 * treat world space as car space. In the lineup a car is just scenery; once it is
 * the car in the viewer, its parts take the pointer, explode and ghost.
 */
export function Car({ car, index }: { car: CarManifest; index: number }) {
  const dir = modelDirFor(car);
  const binding = use(loadBinding(dir));
  // Meshopt is decoded locally; Draco is off so nothing is fetched from a third-party CDN.
  const gltf = useGLTF(modelUrl(dir, binding), false, true);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const get = useThree((s) => s.get);

  const bound = useMemo(() => bindOnce(gltf.scene, binding, car), [gltf, binding, car]);
  const group = useRef<Group>(null);
  const [slot, setSlot] = useState<CarSlot | null>(null);
  const applied = useRef(0);

  const inViewer = useGarage((s) => s.active === index && s.mode !== "lineup");
  // the pointer needs a BVH to pick parts quickly; build it the first time the car is opened, then keep it
  const [opened, setOpened] = useState(false);
  if (inViewer && !opened) setOpened(true);

  // ---- arrive -------------------------------------------------------------------
  useEffect(() => {
    const reducedMotion = useGarage.getState().reducedMotion;
    const mine: CarSlot = { bound, group: group.current!, arrive: reducedMotion ? 0 : 1, nudge: 0, shadowVersion: 0 };
    runtime.cars[index] = mine;
    holdModel(car.slug, modelUrl(dir, binding), bound);
    setSlot(mine);
    useGarage.getState().settle(car.slug, "ready", { standIn: !!binding.standIn, name: binding.name, credit: binding.credit ?? null });
    // The lineup shows only the front of a car: the rest of it (rear lights, plate, the
    // double-sided panels) is culled there, so its shaders would first be compiled
    // mid-swoop, freezing everything on screen while the camera pulls back. Compile the
    // whole car once it is at rest in its row (in parallel, where the browser can).
    const precompile = () => {
      const { gl, camera, scene } = get();
      void gl.compileAsync(mine.bound.root, camera, scene);
    };
    // the car slides into its row from its own edge of the screen
    const t = reducedMotion
      ? null
      : gsap.to(mine, { arrive: 0, duration: 1.25, ease: "expo.out", onUpdate: invalidate, onComplete: precompile });
    if (!t) precompile();
    invalidate();
    return () => {
      t?.kill();
      if (runtime.cars[index] === mine) runtime.cars[index] = null;
      // unloaded (see Scene): the row waits for its car again
      useGarage.getState().settle(car.slug, "idle");
    };
  }, [bound, binding, car, dir, index, invalidate, get]);

  // ---- warm up the "ghosted" shader variants so the first inspect doesn't hitch -----
  useEffect(() => {
    if (!opened) return;
    const id = window.setTimeout(() => {
      const opaque = bound.all.flatMap((p) => p.materials).filter((m) => !m.transparent);
      // ...and the copies a part is drawn with while it fades (see ./ghost), hidden at rest
      const fade = bound.all.flatMap((p) => p.fade.meshes).filter((m) => !m.visible);
      for (const m of opaque) {
        m.transparent = true;
        m.needsUpdate = true;
      }
      for (const m of fade) m.visible = true;
      gl.compile(scene, camera);
      for (const m of fade) m.visible = false;
      for (const m of opaque) {
        m.transparent = false;
        m.needsUpdate = true;
      }
    }, 1800);
    return () => window.clearTimeout(id);
  }, [opened, bound, gl, scene, camera]);

  // ---- outline layer follows hover ----------------------------------------------
  const hover = useGarage((s) => (s.active === index ? s.hover : null));
  useEffect(() => {
    const ids = related(hover);
    for (const part of bound.all) {
      const on = ids.has(part.def.id);
      for (const mesh of part.meshes) {
        if (on) mesh.layers.enable(LAYER_OUTLINE);
        else mesh.layers.disable(LAYER_OUTLINE);
      }
    }
    invalidate();
  }, [hover, bound, invalidate]);

  // ---- explode + ghosting ---------------------------------------------------------
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const s = useGarage.getState();
    const mine = s.active === index;
    let moving = false;

    // Only the car in the viewer comes apart. (It is still "active" on its way back to the
    // lineup, so it closes up as it goes; any other car is simply at rest.)
    let explode = 0;
    if (mine) {
      const next = s.reducedMotion ? s.explode : MathUtils.damp(stage.explode, s.explode, 11, dt);
      stage.explode = Math.abs(next - s.explode) < 5e-4 ? s.explode : next;
      if (stage.explode !== s.explode) moving = true;
      explode = stage.explode;
    }
    if (applied.current !== explode) {
      applied.current = explode;
      for (const part of bound.all) {
        const t = partTravel(part.def, explode);
        for (const n of part.nodes) n.object.position.copy(n.rest).addScaledVector(n.offset, t);
      }
      if (slot) slot.shadowVersion++;
    }

    const solid = mine && s.mode === "inspect" ? related(s.focus) : null;
    for (const part of bound.all) {
      const goal = solid && !solid.has(part.def.id) ? 1 : 0;
      if (part.ghost === goal) continue;
      const g = s.reducedMotion || !mine ? goal : MathUtils.damp(part.ghost, goal, 9, dt);
      part.ghost = Math.abs(g - goal) < 0.004 ? goal : g;
      moving = true;
      applyGhost(part, part.ghost);
    }

    if (moving) invalidate();
  });

  // ---- pointer (the car in the viewer only) ------------------------------------------
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = useGarage.getState();
    if (stage.dragging || stage.transitioning) return;
    const id = partOf(e.object);
    const inspectable = !!infoForPart(id) && !(s.mode === "inspect" && related(s.focus).has(id!));
    s.setHover(inspectable ? id! : null);
    gl.domElement.style.cursor = inspectable ? "pointer" : "";
  };
  const onOut = () => {
    useGarage.getState().setHover(null);
    if (!stage.dragging) gl.domElement.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (stage.dragging || stage.transitioning || e.delta > 6) return;
    const id = partOf(e.object);
    if (id && infoForPart(id)) useGarage.getState().inspect(id);
  };

  return (
    <group ref={group}>
      <Bvh firstHitOnly enabled={opened}>
        {/* no handlers, no raycasting: the cars that are not in the viewer cost the pointer nothing */}
        <primitive
          object={bound.root}
          onPointerMove={inViewer ? onMove : undefined}
          onPointerOut={inViewer ? onOut : undefined}
          onClick={inViewer ? onClick : undefined}
        />
      </Bvh>
      {slot && <ContactShadow slot={slot} size={stagingFor(car).shadow} />}
    </group>
  );
}
