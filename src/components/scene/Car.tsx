"use client";

import { Bvh, useGLTF } from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { use, useEffect, useMemo, useRef } from "react";
import { type Group, MathUtils, type Object3D } from "three";
import { getCar, infoForPart, modelDirFor } from "@/cars";
import type { ModelBinding } from "@/cars/types";
import { useGarage } from "@/state/store";
import { type BoundCar, bindModel, partTravel } from "./bindModel";
import { ContactShadow } from "./ContactShadow";
import { baseOpacity } from "./materials";
import { runtime } from "./runtime";
import { LAYER_OUTLINE, stage } from "./stage";

const GHOST_OPACITY = 0.05;

const bindings = new Map<string, Promise<ModelBinding>>();
function loadBinding(dir: string) {
  if (!bindings.has(dir)) {
    const url = `${dir}/binding.json`;
    bindings.set(
      dir,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${url} (${r.status}). See docs/MODEL.md.`);
        return r.json() as Promise<ModelBinding>;
      }),
    );
  }
  return bindings.get(dir)!;
}

const boundCache = new WeakMap<Object3D, BoundCar>();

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

export function Car() {
  const car = getCar();
  const dir = modelDirFor(car);
  const binding = use(loadBinding(dir));
  // Meshopt is decoded locally; Draco is off so nothing is fetched from a third-party CDN.
  const gltf = useGLTF(binding.file.startsWith("/") ? binding.file : `${dir}/${binding.file}`, false, true);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  const bound = useMemo(() => {
    let b = boundCache.get(gltf.scene);
    if (!b) {
      b = bindModel(gltf.scene, binding, car);
      boundCache.set(gltf.scene, b);
      if (b.missing.length && process.env.NODE_ENV !== "production") {
        console.warn(`[garage] model has no geometry for parts: ${b.missing.join(", ")}`);
      }
    }
    return b;
  }, [gltf, binding, car]);

  const slide = useRef<Group>(null);
  const applied = useRef(-1);

  // ---- arrive -------------------------------------------------------------------
  useEffect(() => {
    runtime.car = bound;
    const { reducedMotion, setReady } = useGarage.getState();
    setReady({ standIn: !!binding.standIn, modelName: binding.name, credit: binding.credit ?? null });
    stage.shadowVersion++;
    const g = slide.current!;
    if (reducedMotion) {
      invalidate();
      return;
    }
    g.position.x = -11;
    const t = gsap.to(g.position, { x: 0, duration: 1.15, ease: "expo.out", onUpdate: invalidate });
    return () => {
      t.kill();
    };
  }, [bound, binding, invalidate]);

  // ---- warm up the "ghosted" shader variants so the first inspect doesn't hitch -----
  useEffect(() => {
    const id = window.setTimeout(() => {
      const opaque = bound.all.flatMap((p) => p.materials).filter((m) => !m.transparent);
      for (const m of opaque) {
        m.transparent = true;
        m.needsUpdate = true;
      }
      gl.compile(scene, camera);
      for (const m of opaque) {
        m.transparent = false;
        m.needsUpdate = true;
      }
    }, 1800);
    return () => window.clearTimeout(id);
  }, [bound, gl, scene, camera]);

  // ---- outline layer follows hover ----------------------------------------------
  const hover = useGarage((s) => s.hover);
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
    let moving = false;

    const next = s.reducedMotion ? s.explode : MathUtils.damp(stage.explode, s.explode, 11, dt);
    stage.explode = Math.abs(next - s.explode) < 5e-4 ? s.explode : next;
    if (stage.explode !== s.explode) moving = true;
    if (applied.current !== stage.explode) {
      applied.current = stage.explode;
      for (const part of bound.all) {
        const t = partTravel(part.def, stage.explode);
        for (const n of part.nodes) n.object.position.copy(n.rest).addScaledVector(n.offset, t);
      }
      stage.shadowVersion++;
    }

    const solid = s.mode === "inspect" ? related(s.focus) : null;
    for (const part of bound.all) {
      const goal = solid && !solid.has(part.def.id) ? 1 : 0;
      if (part.ghost === goal) continue;
      const g = s.reducedMotion ? goal : MathUtils.damp(part.ghost, goal, 9, dt);
      part.ghost = Math.abs(g - goal) < 0.004 ? goal : g;
      moving = true;
      const ghosted = part.ghost > 0;
      for (const m of part.materials) {
        m.opacity = baseOpacity(m) * MathUtils.lerp(1, GHOST_OPACITY, part.ghost);
        const transparent = ghosted || (m.userData.baseTransparent as boolean);
        if (m.transparent !== transparent) {
          // opaque and blended are different shader variants; both stay cached per material
          m.transparent = transparent;
          m.needsUpdate = true;
        }
        m.depthWrite = ghosted ? false : (m.userData.baseDepthWrite as boolean);
      }
    }

    if (moving) invalidate();
  });

  // ---- pointer --------------------------------------------------------------------
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = useGarage.getState();
    if (stage.dragging || stage.transitioning) return;
    if (s.mode === "hero") {
      gl.domElement.style.cursor = s.ready ? "pointer" : "";
      return;
    }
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
    const s = useGarage.getState();
    if (s.mode === "hero") {
      gl.domElement.style.cursor = "";
      s.enterExplore();
      return;
    }
    const id = partOf(e.object);
    if (id && infoForPart(id)) s.inspect(id);
  };

  return (
    <group ref={slide}>
      <Bvh firstHitOnly>
        <primitive object={bound.root} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} />
      </Bvh>
      <ContactShadow />
    </group>
  );
}
