"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { Component, type ReactNode, Suspense, use, useEffect, useMemo, useRef } from "react";
import { Color, type Group, MathUtils, type Mesh, type PerspectiveCamera, ShaderMaterial, Vector2, Vector3 } from "three";
import { cars, modelDirFor } from "@/cars";
import type { CarManifest } from "@/cars/types";
import { HERO_ELEVATION } from "../heroLayout";
import { AdaptiveResolution } from "../scene/AdaptiveResolution";
import type { BoundCar } from "../scene/bindModel";
import { ContactShadow } from "../scene/ContactShadow";
import { bindOnce, loadBinding, modelUrl } from "../scene/loadModel";
import { FloorReflection, REFLECTION_STRENGTH } from "../scene/reflection";
import { COLORS, stage } from "../scene/stage";
import { StudioLights } from "../scene/StudioLights";
import { facing, lineupLayout, rowTop, rowTravel } from "./layout";
import { lineupFrame, lineupStage } from "./stage";
import { useLineup } from "./store";

/**
 * The lineup's canvas: every car in one scene, each on its own patch of floor.
 *
 * Nothing in here scrolls. The canvas is pinned to the viewport and, on every frame,
 * each row that is on screen is drawn with the camera's picture shifted to where that
 * row currently is (a view offset, so the car keeps its pure side profile wherever it
 * is on screen). The DOM layers are moved by the same scroll position in the same
 * frame, so type and cars never drift apart.
 */

/** metres between two cars' patches of floor: far enough that no camera or shadow bake sees a neighbour */
const SPACING = 40;
/** camera distance, metres - about where the hero camera of a car page stands, so the perspective matches */
const DISTANCE = 16;
/** how far a car rolls forward while its row scrolls through the viewport, metres per screen of travel */
const DRIVE = 0.7;
/** ...and when its row is hovered */
const NUDGE = 0.16;
/** where a car comes in from when its model arrives, metres behind its place */
const ARRIVE = 7;
/** parallax: sideways shift at full pointer deflection (metres) and the pivot depth behind the car */
const PARALLAX_CAR = 0.18;
const PARALLAX_PIVOT = 10.5;

interface Slot {
  group: Group | null;
  bound: BoundCar | null;
  /** 1 = still off stage, 0 = in place */
  arrive: number;
  /** 0..1, follows hover */
  nudge: number;
}
const slots: Slot[] = cars.map(() => ({ group: null, bound: null, arrive: 0, nudge: 0 }));

function LineupCar({ car, index }: { car: CarManifest; index: number }) {
  const dir = modelDirFor(car);
  const binding = use(loadBinding(dir));
  // Meshopt is decoded locally; Draco is off so nothing is fetched from a third-party CDN.
  const gltf = useGLTF(modelUrl(dir, binding), false, true);
  const bound = useMemo(() => bindOnce(gltf.scene, binding, car), [gltf, binding, car]);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<Group>(null);

  useEffect(() => {
    const slot = slots[index];
    slot.group = group.current;
    slot.bound = bound;
    stage.shadowVersion++;
    useLineup.getState().settle(car.slug, "ready");
    let tween: gsap.core.Tween | undefined;
    if (!lineupStage.reducedMotion) {
      slot.arrive = 1;
      tween = gsap.to(slot, { arrive: 0, duration: 1.25, ease: "expo.out", onUpdate: invalidate });
    }
    invalidate();
    return () => {
      tween?.kill();
      slot.group = null;
      slot.bound = null;
      slot.arrive = 0;
    };
  }, [bound, car, index, invalidate]);

  return (
    // a car on the right is turned round, not mirrored: it shows its other flank
    <group ref={group} position-x={index * SPACING} rotation-y={facing(index) > 0 ? 0 : Math.PI}>
      <primitive object={bound.root} />
      <ContactShadow />
    </group>
  );
}

/** A car whose GLB is missing (a local-only model) leaves its row standing, without the car. */
class CarBoundary extends Component<{ slug: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[garage] could not load the model of ${this.props.slug}: ${error instanceof Error ? error.message : String(error)}`);
    useLineup.getState().settle(this.props.slug, "missing");
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const target = new Vector3();
const DEG = 180 / Math.PI;

/** The floor only draws what a car adds to it: its reflection, looked up by screen position (see scene/reflection). */
const floorMaterial = () =>
  new ShaderMaterial({
    vertexShader: /* glsl */ `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tReflection;
      uniform vec2 uResolution;
      uniform float uStrength;
      uniform vec3 uInk;
      void main() {
        gl_FragColor = vec4(uInk, texture2D(tReflection, gl_FragCoord.xy / uResolution).r * uStrength);
        #include <colorspace_fragment>
      }
    `,
    uniforms: {
      tReflection: { value: null },
      uResolution: { value: new Vector2(1, 1) },
      uStrength: { value: REFLECTION_STRENGTH },
      uInk: { value: new Color(COLORS.ink) },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

function Rows() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);
  const floor = useRef<Mesh>(null);

  const r = useMemo(() => {
    const reflection = new FloorReflection();
    const material = floorMaterial();
    material.uniforms.tReflection.value = reflection.texture;
    return { reflection, material };
  }, []);

  useEffect(() => {
    const w = Math.max(2, Math.round(size.width * dpr));
    const h = Math.max(2, Math.round(size.height * dpr));
    (r.material.uniforms.uResolution.value as Vector2).set(w, h);
    r.reflection.setSize(w, h);
  }, [size, dpr, r]);

  useEffect(
    () => () => {
      r.reflection.dispose();
      r.material.dispose();
    },
    [r],
  );

  useEffect(() => {
    lineupStage.invalidate = invalidate;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      lineupStage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      lineupStage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      invalidate();
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      lineupStage.invalidate = null;
      window.removeEventListener("pointermove", onMove);
    };
  }, [invalidate]);

  // Priority 1: this takes over rendering. The shadow bakes (priority 0) have run by now.
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const { width: w, height: h } = size;
    const layout = lineupLayout(w, h);
    const scroll = lineupStage.scroller?.scrollTop ?? 0;
    const still = lineupStage.reducedMotion;
    let moving = false;

    const p = lineupStage.parallax;
    const px = still ? 0 : lineupStage.pointer.x;
    const py = still ? 0 : lineupStage.pointer.y;
    p.x = MathUtils.damp(p.x, px, 4.5, dt);
    p.y = MathUtils.damp(p.y, py, 4.5, dt);
    if (Math.abs(p.x - px) + Math.abs(p.y - py) > 0.0015) moving = true;

    // one scale for every car: the field of view that makes a metre `ppm` pixels at the car
    const fov = 2 * Math.atan(h / (2 * DISTANCE * layout.ppm)) * DEG;
    if (camera.fov !== fov) camera.fov = fov;
    camera.near = 1;
    camera.far = DISTANCE + 60;
    const lead = 1 + DISTANCE / PARALLAX_PIVOT;
    const tx = p.x * PARALLAX_CAR;
    const ty = p.y * PARALLAX_CAR * 0.3;

    // The canvas is transparent. Say so on every frame: the studio's environment render
    // leaves its own (opaque) clear colour behind, and nothing resets it until a car is drawn.
    gl.setRenderTarget(null);
    gl.setClearColor(0x000000, 0);
    gl.autoClear = false;
    gl.clear();

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      if (!slot.group || !slot.bound) continue;

      const goal = lineupStage.hover === i ? 1 : 0;
      if (slot.nudge !== goal) {
        const next = still ? goal : MathUtils.damp(slot.nudge, goal, 7, dt);
        slot.nudge = Math.abs(next - goal) < 0.003 ? goal : next;
        moving = true;
      }

      // The car rolls forward a little as its row passes through the viewport.
      const side = facing(i);
      const drive = still ? 0 : -rowTravel(layout, i, scroll, h) * DRIVE + slot.nudge * NUDGE;
      slot.group.position.x = i * SPACING + side * (drive - slot.arrive * ARRIVE);

      // where the car's place (centre, on the ground) belongs on screen
      const { min, max } = slot.bound.bounds;
      const oy = rowTop(layout, i, scroll) + layout.groundY;
      const ox = side > 0 ? layout.noseX - max.x * layout.ppm : w - layout.noseX + max.x * layout.ppm;
      // off screen (with room for the shadow underneath and a tall wing on top): nothing to draw
      if (oy - (max.y + 0.4) * layout.ppm > h || oy + (max.z - min.z) * 0.5 * layout.ppm < 0) continue;

      const cx = i * SPACING;
      target.set(cx + tx, ty, 0);
      camera.position.set(
        cx + tx * lead,
        Math.max(0.2, DISTANCE * Math.sin(HERO_ELEVATION) + ty * lead),
        DISTANCE * Math.cos(HERO_ELEVATION),
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      // shift the picture, not the camera: the row's place lands on (ox, oy)
      camera.setViewOffset(w, h, w / 2 - ox, h / 2 - oy, w, h);
      camera.updateMatrixWorld();

      // this car's reflection, then the car on its patch of floor
      r.reflection.render(gl, scene, camera, slot.group);
      if (floor.current) floor.current.position.x = cx;
      gl.clearDepth();
      gl.render(scene, camera);
    }
    gl.autoClear = true;

    if (moving) invalidate();
    for (const listener of lineupFrame) listener();
  }, 1);

  // one floor, moved under whichever car is being drawn
  return (
    <mesh ref={floor} rotation-x={-Math.PI / 2} renderOrder={-10} material={r.material} frustumCulled={false}>
      <planeGeometry args={[SPACING * 0.75, SPACING * 0.75]} />
    </mesh>
  );
}

export default function LineupScene() {
  const status = useLineup((s) => s.status);
  const reach = useLineup((s) => s.reach);
  // Models load one at a time, in order, staying a row ahead of what has been on screen.
  const firstPending = cars.findIndex((car) => !status[car.slug] || status[car.slug] === "idle");
  const limit = Math.max(reach + 1, firstPending < 0 ? cars.length : firstPending);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 13, near: 1, far: DISTANCE + 60, position: [0, 1.6, DISTANCE] }}
      style={{ pointerEvents: "none" }}
    >
      <Rows />
      <AdaptiveResolution ready={() => slots.some((s) => s.bound)} />
      <StudioLights />
      {cars.map(
        (car, i) =>
          i <= limit && (
            <CarBoundary key={car.slug} slug={car.slug}>
              <Suspense fallback={null}>
                <LineupCar car={car} index={i} />
              </Suspense>
            </CarBoundary>
          ),
      )}
    </Canvas>
  );
}
