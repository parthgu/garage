"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import { BufferAttribute, BufferGeometry, Color, DoubleSide, type Mesh, ShaderMaterial, Vector2, Vector3 } from "three";
import { cars } from "@/cars";
import { useGarage } from "@/state/store";
import type { BoundCar } from "./bindModel";
import { runtime } from "./runtime";
import { COLORS } from "./stage";
import { type Staging, stagingFor } from "./staging";

/**
 * Airflow mode: stylised streamlines, not CFD.
 *
 * The paths are computed once, on the CPU, from the loaded car's own shape:
 * its height and half-width are sampled along its length, and every streamline
 * is pushed out of that envelope the way potential flow parts around a body
 * (far away nothing moves; close in, lines hug the surface and close up again
 * in the wake). All lines live in ONE mesh / one draw call; the motion is a
 * dash pattern scrolled in the fragment shader, so animating costs nothing on
 * the CPU. Renders continuously only while the mode is on.
 */

const POINTS = 88; // samples per streamline
// (how much clean air is shown in front of the nose, and of wake behind the tail, is the
// vehicle's: see ./staging)
const BINS = 96;
const PAD = 0.09; // clearance between the smoothed envelope and the lines hugging it, metres
const SQUARENESS = 3.2; // superellipse exponent of the body cross-section (2 = ellipse, higher = boxier)

/** Height and half-width of the car along its length, padded and smoothed into a flow envelope. */
function envelope(car: BoundCar) {
  const { min, max } = car.bounds;
  const length = max.x - min.x;
  const height = new Float32Array(BINS);
  const width = new Float32Array(BINS);
  const v = new Vector3();
  for (const part of car.all) {
    for (const mesh of part.meshes) {
      const pos = mesh.geometry.attributes.position;
      // every few vertices is plenty for a silhouette
      const step = Math.max(1, Math.floor(pos.count / 6000));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        const bin = Math.min(BINS - 1, Math.max(0, Math.floor(((v.x - min.x) / length) * BINS)));
        if (v.y > height[bin]) height[bin] = v.y;
        const z = Math.abs(v.z);
        if (z > width[bin]) width[bin] = z;
      }
    }
  }
  // wide gaussian, twice: the envelope should be a clean streamlined shape, not every mirror and wheel arch
  const blur = (src: Float32Array) => {
    const out = new Float32Array(BINS);
    for (let i = 0; i < BINS; i++) {
      let sum = 0;
      let wsum = 0;
      for (let k = -7; k <= 7; k++) {
        const j = Math.min(BINS - 1, Math.max(0, i + k));
        const w = Math.exp(-(k * k) / 14);
        sum += src[j] * w;
        wsum += w;
      }
      out[i] = sum / wsum;
    }
    return out;
  };
  const smooth = (src: Float32Array) => blur(blur(src));
  const h = smooth(height);
  const w = smooth(width);
  const sample = (arr: Float32Array, t: number) => {
    const f = Math.min(BINS - 1.001, Math.max(0, t * BINS - 0.5));
    const i = Math.floor(f);
    return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
  };
  /** [halfWidth, height] of the body the air has to clear at station x (metres, car space) */
  return (x: number): [number, number] => {
    const t = (x - min.x) / length; // 0 = tail, 1 = nose
    if (t > 1) {
      // air starts to move aside a little before it reaches the nose
      const k = Math.exp(-((x - max.x) * (x - max.x)) / 0.16);
      return [(sample(w, 1) + PAD) * k, (sample(h, 1) + PAD) * k];
    }
    if (t < 0) {
      // the wake closes slowly
      const d = min.x - x;
      const k = Math.exp(-d / 2.4);
      return [(sample(w, 0) + PAD) * k, (sample(h, 0) + PAD) * (0.25 + 0.75 * k) * k];
    }
    return [sample(w, t) + PAD, sample(h, t) + PAD];
  };
}

function buildGeometry(car: BoundCar, { airAhead, airBehind }: Staging) {
  const body = envelope(car);
  const { min, max } = car.bounds;
  const x0 = max.x + airAhead;
  const x1 = min.x - airBehind;
  const halfWidth = Math.max(Math.abs(min.z), max.z);
  const top = max.y;

  // Seeds: rings around the stagnation point. With this mapping a ring at 0.4 already
  // ends up skimming the surface, so starting lower only stacks lines on top of each other.
  const rings = [0.42, 0.64, 0.84, 1.06, 1.38, 1.85];
  const perRing = [13, 15, 15, 15, 14, 12];
  const seeds: { y: number; z: number; ring: number; jitter: number }[] = [];
  let n = 0;
  rings.forEach((rho, r) => {
    for (let i = 0; i < perRing[r]; i++) {
      // deterministic jitter (golden-ratio sequence) so the layout is stable between loads
      const j = (n++ * 0.61803398875) % 1;
      const a = ((i + 0.5 + (j - 0.5) * 0.6) / perRing[r]) * Math.PI;
      const rr = rho * (1 + (j - 0.5) * 0.1);
      seeds.push({ z: Math.cos(a) * rr * halfWidth, y: Math.max(0.06, Math.sin(a) * rr * top), ring: r, jitter: j });
    }
  });

  const lines = seeds.length;
  const verts = lines * POINTS * 2;
  const position = new Float32Array(verts * 3);
  const tangent = new Float32Array(verts * 3);
  const params = new Float32Array(verts * 4); // side, along, seed, heat
  const index = new Uint32Array(lines * (POINTS - 1) * 6);
  const path = new Float32Array(POINTS * 3);

  let vi = 0;
  let ii = 0;
  seeds.forEach((seed, li) => {
    const heat = 1 - seed.ring / (rings.length - 1);
    for (let p = 0; p < POINTS; p++) {
      const x = x0 + ((x1 - x0) * p) / (POINTS - 1);
      const [a, b] = body(x);
      let y = seed.y;
      let z = seed.z;
      if (a > 1e-3 && b > 1e-3) {
        const rho = Math.pow(Math.pow(Math.abs(z) / a, SQUARENESS) + Math.pow(y / b, SQUARENESS), 1 / SQUARENESS);
        const k = Math.pow(1 + Math.pow(Math.max(rho, 1e-3), -SQUARENESS), 1 / SQUARENESS);
        y *= k;
        z *= k;
      }
      path[p * 3] = x;
      path[p * 3 + 1] = Math.max(0.03, y);
      path[p * 3 + 2] = z;
    }
    const base = vi;
    for (let p = 0; p < POINTS; p++) {
      const q = Math.min(POINTS - 1, p + 1);
      const o = Math.max(0, p - 1);
      const tx = path[q * 3] - path[o * 3];
      const ty = path[q * 3 + 1] - path[o * 3 + 1];
      const tz = path[q * 3 + 2] - path[o * 3 + 2];
      for (const side of [-1, 1]) {
        position.set([path[p * 3], path[p * 3 + 1], path[p * 3 + 2]], vi * 3);
        tangent.set([tx, ty, tz], vi * 3);
        params.set([side, p / (POINTS - 1), seed.jitter + li * 0.37, heat], vi * 4);
        vi++;
      }
      if (p < POINTS - 1) {
        const i0 = base + p * 2;
        index.set([i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2], ii);
        ii += 6;
      }
    }
  });

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("aTangent", new BufferAttribute(tangent, 3));
  g.setAttribute("aParams", new BufferAttribute(params, 4));
  g.setIndex(new BufferAttribute(index, 1));
  // where the wake starts, as a fraction of the path, for the flutter
  g.userData.wakeStart = (x0 - min.x) / (x0 - x1);
  return g;
}

const vertexShader = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec4 aParams; // side, along, seed, heat
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uWidth;
  uniform float uWakeStart;
  varying float vSide;
  varying float vAlong;
  varying float vSeed;
  varying float vHeat;

  void main() {
    vSide = aParams.x;
    vAlong = aParams.y;
    vSeed = aParams.z;
    vHeat = aParams.w;

    vec3 p = position;
    // the wake isn't steady: let the lines flutter more the further behind the car they are
    float wake = smoothstep(uWakeStart, 1.0, vAlong);
    float ph = uTime * (2.2 + vHeat) + vSeed * 31.0 - vAlong * 26.0;
    p.y += sin(ph) * wake * (0.02 + 0.05 * vHeat);
    p.z += cos(ph * 0.83) * wake * (0.03 + 0.06 * vHeat);
    p.y = max(p.y, 0.02);

    vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vec4 ahead = projectionMatrix * viewMatrix * vec4(p + normalize(aTangent) * 0.05, 1.0);
    vec2 a = clip.xy / clip.w * uResolution;
    vec2 b = ahead.xy / ahead.w * uResolution;
    vec2 d = b - a;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
    // ribbon of constant on-screen width, a little fatter near the body
    float w = uWidth * (0.85 + 0.4 * vHeat);
    clip.xy += vec2(-d.y, d.x) * vSide * w / uResolution * clip.w;
    gl_Position = clip;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uReveal;
  uniform float uOpacity;
  uniform vec3 uInk;
  uniform vec3 uCore;
  uniform vec3 uAccent;
  varying float vSide;
  varying float vAlong;
  varying float vSeed;
  varying float vHeat;

  void main() {
    // dashes travelling front to back; air near the body moves faster
    float speed = 0.14 + 0.16 * vHeat;
    float phase = fract(vAlong * (1.3 + 0.9 * fract(vSeed * 7.13)) - uTime * speed + vSeed);
    float comet = pow(phase, 2.2);           // bright head, fading tail
    float head = smoothstep(0.86, 1.0, phase);

    float across = abs(vSide);
    float edge = 1.0 - smoothstep(0.6, 1.0, across);
    float core = 1.0 - smoothstep(0.15, 0.6, across);

    // a white core inside an ink edge reads on the pale floor and over the black car alike
    vec3 col = mix(uInk, mix(uCore, uAccent, head * vHeat * 0.9), core * (0.25 + 0.75 * comet));
    float alpha = edge * (0.05 + 0.95 * comet);

    // fade in/out at the ends, and draw in from the nose when switched on
    alpha *= smoothstep(0.0, 0.07, vAlong) * (1.0 - smoothstep(0.8, 1.0, vAlong));
    alpha *= 1.0 - smoothstep(uReveal - 0.12, uReveal, vAlong);

    gl_FragColor = vec4(col, alpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function Airflow() {
  const airflow = useGarage((s) => s.airflow);
  const reducedMotion = useGarage((s) => s.reducedMotion);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);
  const mesh = useRef<Mesh>(null);
  // built the first time the mode is switched on, then kept
  const [used, setUsed] = useState(false);
  if (airflow && !used) setUsed(true);

  // (mounted once per car in the viewer - see Scene - so `runtime.car` is the car it is for)
  const geometry = useMemo(
    () => (used && runtime.car ? buildGeometry(runtime.car, stagingFor(cars[useGarage.getState().active])) : null),
    [used],
  );

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: new Vector2(1, 1) },
          uWidth: { value: 2 },
          uWakeStart: { value: 0.6 },
          uReveal: { value: 0 },
          uOpacity: { value: 0 },
          uInk: { value: new Color(COLORS.ink) },
          uCore: { value: new Color("#ffffff") },
          uAccent: { value: new Color("#ffffff") },
        },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        // screen-space ribbons have no meaningful facing
        side: DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    (material.uniforms.uResolution.value as Vector2).set(size.width * dpr, size.height * dpr);
    material.uniforms.uWidth.value = 2.8 * dpr;
  }, [size, dpr, material]);

  useEffect(() => {
    if (geometry) material.uniforms.uWakeStart.value = geometry.userData.wakeStart;
  }, [geometry, material]);

  // draw in from the nose when switched on, fade when switched off
  useEffect(() => {
    const u = material.uniforms;
    gsap.killTweensOf([u.uReveal, u.uOpacity]);
    if (airflow) {
      if (reducedMotion) {
        u.uReveal.value = 1.15;
        u.uOpacity.value = 1;
        invalidate();
        return;
      }
      u.uReveal.value = 0;
      u.uOpacity.value = 1;
      gsap.to(u.uReveal, { value: 1.15, duration: 1.1, ease: "power2.out" });
    } else {
      gsap.to(u.uOpacity, { value: 0, duration: reducedMotion ? 0 : 0.35, ease: "power1.out", onUpdate: invalidate });
    }
  }, [airflow, reducedMotion, material, invalidate]);

  useFrame((_, dt) => {
    const u = material.uniforms;
    if (mesh.current) mesh.current.visible = u.uOpacity.value > 0.001;
    // frozen (but still drawn) under reduced motion
    if (!useGarage.getState().reducedMotion) u.uTime.value += Math.min(dt, 0.05);
  });

  if (!geometry) return null;
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={8} />;
}
