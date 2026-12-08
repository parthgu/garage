"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, DoubleSide, MeshBasicMaterial, NoBlending, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { useGarage } from "@/state/store";
import { FULLSCREEN_VERTEX, FullscreenPass } from "./fullscreen";
import { COLORS, LAYER_CAR, LAYER_OUTLINE } from "./stage";

/**
 * Hover outline, the cheap way.
 *
 * No post-processing chain: the scene renders straight to the canvas as usual
 * (see ./Render). Only while a part is hovered do we draw two extra things - the hovered
 * part's silhouette into a mask (depth-tested against the rest of the car, so
 * hidden bits stay hidden), and one fullscreen triangle that turns the mask's
 * edge into a line. Works for any mesh, hard edges or not.
 */

const OUTLINE_PX = 2;

const depthOnly = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
const white = new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, blending: NoBlending, toneMapped: false });
const savedColor = new Color();

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMask;
  uniform vec2 uTexel;
  uniform float uWidth;
  uniform vec3 uInk;
  const float TAU = 6.2831853;

  // share of a ring of the given radius (px) that lies on the hovered part
  float coverage(float radius) {
    float sum = 0.0;
    for (int i = 0; i < 16; i++) {
      float a = (float(i) + 0.5) / 16.0 * TAU;
      sum += texture2D(tMask, vUv + vec2(cos(a), sin(a)) * uTexel * radius).r;
    }
    return sum / 16.0;
  }

  void main() {
    float centre = texture2D(tMask, vUv).r;
    float outside = 1.0 - centre;
    // Monochrome, so the line is drawn twice: a white stroke hugging the part (reads
    // against the black car) with an ink hairline around it (reads against the paper).
    float white = smoothstep(0.03, 0.4, coverage(uWidth)) * outside;
    float ink = smoothstep(0.03, 0.4, coverage(uWidth * 1.75)) * outside;
    vec3 col = mix(uInk, vec3(1.0), white);
    float alpha = max(white, ink * 0.7);
    // and the part itself lifts very slightly
    alpha = max(alpha, centre * 0.07);
    col = mix(col, vec3(1.0), centre);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function Outline() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const r = useMemo(() => {
    const mask = new WebGLRenderTarget(4, 4, { samples: 4, depthBuffer: true });
    const pass = new FullscreenPass(
      new ShaderMaterial({
        vertexShader: FULLSCREEN_VERTEX,
        fragmentShader,
        uniforms: {
          tMask: { value: mask.texture },
          uTexel: { value: new Vector2() },
          uWidth: { value: 1 },
          uInk: { value: new Color(COLORS.ink).convertLinearToSRGB() },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    return { mask, pass };
  }, []);

  useEffect(() => {
    const w = Math.max(1, Math.round(size.width * dpr));
    const h = Math.max(1, Math.round(size.height * dpr));
    r.mask.setSize(w, h);
    (r.pass.material.uniforms.uTexel.value as Vector2).set(1 / w, 1 / h);
    r.pass.material.uniforms.uWidth.value = OUTLINE_PX * dpr;
  }, [size, dpr, r]);

  useEffect(
    () => () => {
      r.mask.dispose();
      r.pass.dispose();
    },
    [r],
  );

  // after the render pass (priority 1), over what it drew: the car in the viewer, alone
  useFrame(({ scene, camera }) => {
    const { hover, mode } = useGarage.getState();
    if (!hover || mode === "lineup") return;

    const layers = camera.layers.mask;
    const background = scene.background;
    const clearAlpha = gl.getClearAlpha();
    gl.getClearColor(savedColor);

    scene.background = null;
    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(r.mask);
    gl.clear();
    gl.autoClear = false;
    if (mode !== "inspect") {
      // everything on the car occludes; in inspect the rest is ghosted, so the outline shows through
      camera.layers.set(LAYER_CAR);
      scene.overrideMaterial = depthOnly;
      gl.render(scene, camera);
    }
    camera.layers.set(LAYER_OUTLINE);
    scene.overrideMaterial = white;
    gl.render(scene, camera);

    scene.overrideMaterial = null;
    scene.background = background;
    camera.layers.mask = layers;
    gl.setClearColor(savedColor, clearAlpha);
    gl.autoClear = true;

    r.pass.render(gl, null, false);
  }, 1.5);

  return null;
}
