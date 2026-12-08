"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial } from "three";
import { COLORS, STUDIO, stage } from "./stage";

/**
 * The studio: one seamless surface - floor, cove, back wall - like a photo
 * cyclorama. The stripe graphic is painted in the surface's *unrolled*
 * coordinates, so the ribbons you see on the wall behind the car in the hero
 * are the same ribbons that run down across the floor and under the car once
 * the camera swoops overhead. Unlit, one draw call, no textures.
 */

const HALF_WIDTH = 90;
const FRONT = 70; // floor extends this far towards +Z
const WALL_HEIGHT = 40;
const COVE_SEGMENTS = 24;

function buildGeometry() {
  const { wallZ, coveRadius: r } = STUDIO;
  const coveZ = wallZ + r; // where the floor starts curving up

  // profile: [z, y, s] with s = unrolled distance from the car's centreline towards/up the wall
  const profile: [number, number, number][] = [];
  profile.push([FRONT, 0, -FRONT]);
  profile.push([coveZ, 0, -coveZ]);
  for (let i = 1; i <= COVE_SEGMENTS; i++) {
    const a = (i / COVE_SEGMENTS) * (Math.PI / 2);
    profile.push([coveZ - Math.sin(a) * r, r - Math.cos(a) * r, -coveZ + a * r]);
  }
  const sWall = -coveZ + (Math.PI / 2) * r;
  profile.push([wallZ, WALL_HEIGHT, sWall + (WALL_HEIGHT - r)]);

  const positions: number[] = [];
  const unrolled: number[] = [];
  const indices: number[] = [];
  profile.forEach(([z, y, s], i) => {
    positions.push(-HALF_WIDTH, y, z, HALF_WIDTH, y, z);
    unrolled.push(-HALF_WIDTH, s, HALF_WIDTH, s);
    if (i < profile.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute("unrolled", new BufferAttribute(new Float32Array(unrolled), 2));
  g.setIndex(indices);
  return g;
}

const vertexShader = /* glsl */ `
  attribute vec2 unrolled;
  varying vec2 vU;
  varying vec3 vWorld;
  void main() {
    vU = unrolled;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vU;
  varying vec3 vWorld;
  uniform vec3 uPaper;
  uniform vec3 uAccent;
  uniform vec3 uInk;
  uniform vec2 uShift;   // parallax offset of the graphic, metres
  uniform float uSlope;  // dx/ds of the ribbons (their italic lean)

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // anti-aliased band centred at c with width w, in ribbon space
  float band(float t, float c, float w) {
    float aa = fwidth(t) * 0.75;
    return smoothstep(-w * 0.5 - aa, -w * 0.5 + aa, t - c) - smoothstep(w * 0.5 - aa, w * 0.5 + aa, t - c);
  }
  // 1 between s0 and s1 along the ribbon, with slanted (horizontal) cuts
  float span(float s, float s0, float s1) {
    float aa = fwidth(s) * 0.75;
    return smoothstep(s0 - aa, s0 + aa, s) - smoothstep(s1 - aa, s1 + aa, s);
  }

  void main() {
    vec2 u = vU + uShift;
    // ribbon coordinate: x position of this point slid back down the lean to s = 0
    float t = u.x - u.y * uSlope;
    float s = u.y;

    // --- paper: soft large-scale mottling (in the surface) + fine grain (in the pixels,
    // like film grain, so it can never moire when the surface is seen at a distance)
    float mottle = noise(vU * 0.35) * 0.6 + noise(vU * 1.3) * 0.4;
    float grain = hash(gl_FragCoord.xy) - 0.5;
    vec3 col = uPaper * (0.975 + mottle * 0.05) + grain * 0.018;

    // --- quiet tonal ribbons (depth behind the red) ----------------------------
    float tone = band(t, -7.1, 2.6) * 0.055 + band(t, 6.3, 0.9) * 0.05;
    col *= 1.0 - tone;

    // --- the accent ribbons -----------------------------------------------------
    float red = 0.0;
    red = max(red, band(t, -2.05, 2.5));
    red = max(red, band(t, 0.25, 0.62));
    red = max(red, band(t, 1.08, 0.2) * span(s, -30.0, 13.5));
    red = max(red, band(t, 3.9, 0.11) * span(s, -6.5, 40.0));
    // ink hairline riding the fat ribbon
    float ink = band(t, -3.62, 0.07);

    // slightly uneven ink lay-down so the solid colour doesn't look digital
    vec3 accent = uAccent * (0.97 + mottle * 0.06) + grain * 0.022;
    col = mix(col, accent, red);
    col = mix(col, uInk, ink * 0.92);

    // --- fade the surface into the clear colour so the studio has no edges ----
    float d = length(vWorld.xz);
    float fade = smoothstep(26.0, 62.0, d) + smoothstep(16.0, 36.0, vWorld.y);
    col = mix(col, uPaper, clamp(fade, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function Cyclorama() {
  const geometry = useMemo(() => buildGeometry(), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uPaper: { value: new Color(COLORS.paper) },
          uAccent: { value: new Color(COLORS.accent) },
          uInk: { value: new Color(COLORS.ink) },
          uShift: { value: [0, 0] },
          uSlope: { value: 0.3 },
        },
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    [],
  );

  useFrame(() => {
    // extra parallax for the graphic, on top of what the camera move gives for free
    const hero = 1 - stage.swoop;
    const shift = material.uniforms.uShift.value as number[];
    shift[0] = stage.parallax.x * 0.35 * hero;
    shift[1] = (stage.parallax.y * 0.12 + stage.scroll * 0.5) * hero;
  });

  return <mesh geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />;
}
