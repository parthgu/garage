"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, type Mesh, NoBlending, OrthographicCamera, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { FULLSCREEN_VERTEX, FullscreenPass } from "./fullscreen";
import { type CarSlot, runtime } from "./runtime";
import { LAYER_CAR } from "./stage";

/**
 * Baked contact shadow - no realtime shadow maps anywhere.
 *
 * An orthographic camera under the floor looks up at the car and records how
 * close each point is to the ground; that is blurred twice and laid on the
 * floor. It is re-baked only when the car's geometry actually moves (model
 * load, exploded-view scrubbing), never per frame.
 *
 * One per car, inside the car's group. Every car stands at the origin, so the
 * others are hidden while this one is baked.
 */

// The patch it covers - metres along the car (X) and across (Z) - and how far above the floor
// still casts come from the vehicle's staging (./staging): 9.6 x 6.4 m and 1.25 m for a car.
const RES = 512;

const savedColor = new Color();

const heightMaterial = new ShaderMaterial({
  vertexShader: /* glsl */ `
    varying float vY;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vY = world.y;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vY;
    uniform float uHeight;
    void main() {
      float a = 1.0 - clamp(vY / uHeight, 0.0, 1.0);
      gl_FragColor = vec4(a * a, 0.0, 0.0, 1.0);
    }
  `,
  // (shared by every car: set to each one's height before its bake)
  uniforms: { uHeight: { value: 1.25 } },
  side: DoubleSide,
  blending: NoBlending,
});

const blurFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap;
  uniform vec2 uStep;
  void main() {
    float sum = 0.0;
    sum += texture2D(tMap, vUv - 4.0 * uStep).r * 0.051;
    sum += texture2D(tMap, vUv - 3.0 * uStep).r * 0.0918;
    sum += texture2D(tMap, vUv - 2.0 * uStep).r * 0.12245;
    sum += texture2D(tMap, vUv - 1.0 * uStep).r * 0.1531;
    sum += texture2D(tMap, vUv).r * 0.1633;
    sum += texture2D(tMap, vUv + 1.0 * uStep).r * 0.1531;
    sum += texture2D(tMap, vUv + 2.0 * uStep).r * 0.12245;
    sum += texture2D(tMap, vUv + 3.0 * uStep).r * 0.0918;
    sum += texture2D(tMap, vUv + 4.0 * uStep).r * 0.051;
    gl_FragColor = vec4(sum, 0.0, 0.0, 1.0);
  }
`;

const floorMaterial = () =>
  new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tSoft;
      uniform sampler2D tTight;
      uniform float uOpacity;
      void main() {
        // the bake camera looks up, so its image is mirrored across the car's length
        vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
        float soft = texture2D(tSoft, uv).r;
        float tight = texture2D(tTight, uv).r;
        float a = clamp(soft * 0.85 + tight * 0.55, 0.0, 1.0);
        // feather the quad's border so it can never show as a rectangle
        vec2 e = smoothstep(vec2(0.0), vec2(0.08), vUv) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - vUv);
        gl_FragColor = vec4(vec3(0.02, 0.02, 0.025), a * uOpacity * e.x * e.y);
      }
    `,
    uniforms: { tSoft: { value: null }, tTight: { value: null }, uOpacity: { value: 0.78 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

export function ContactShadow({ slot, size }: { slot: CarSlot; size: [number, number, number] }) {
  const [WIDTH, DEPTH, HEIGHT] = size;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const plane = useRef<Mesh>(null);
  const baked = useRef(-1);

  const r = useMemo(() => {
    const h = Math.round((RES * DEPTH) / WIDTH);
    const make = () => new WebGLRenderTarget(RES, h, { depthBuffer: true });
    const camera = new OrthographicCamera(-WIDTH / 2, WIDTH / 2, DEPTH / 2, -DEPTH / 2, 0, HEIGHT);
    camera.rotation.x = Math.PI / 2; // look up
    camera.layers.set(LAYER_CAR);
    const blur = new FullscreenPass(
      new ShaderMaterial({
        vertexShader: FULLSCREEN_VERTEX,
        fragmentShader: blurFragment,
        uniforms: { tMap: { value: null }, uStep: { value: new Vector2() } },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      }),
    );
    return { raw: make(), a: make(), tight: make(), soft: make(), camera, blur, material: floorMaterial(), size: new Vector2(RES, h) };
  }, [WIDTH, DEPTH, HEIGHT]);

  useEffect(
    () => () => {
      for (const t of [r.raw, r.a, r.tight, r.soft]) t.dispose();
      r.blur.dispose();
      r.material.dispose();
    },
    [r],
  );

  useFrame(() => {
    // the shadow belongs to the whole car: let it recede with the ghosting in inspect mode
    r.material.uniforms.uOpacity.value = 0.78 - 0.56 * slot.bound.staticPart.ghost;
    if (baked.current === slot.shadowVersion) return;
    baked.current = slot.shadowVersion;
    // (the render pass decides who is visible for every pass it draws, so nothing to restore)
    for (const other of runtime.cars) if (other) other.group.visible = other === slot;

    const prevTarget = gl.getRenderTarget();
    const prevBackground = scene.background;
    const prevOverride = scene.overrideMaterial;
    const prevAlpha = gl.getClearAlpha();
    const prevColor = gl.getClearColor(savedColor);
    scene.background = null;
    scene.overrideMaterial = heightMaterial;
    heightMaterial.uniforms.uHeight.value = HEIGHT;
    gl.setClearColor(0x000000, 1);
    r.camera.updateMatrixWorld();
    gl.setRenderTarget(r.raw);
    gl.clear();
    gl.render(scene, r.camera);
    scene.overrideMaterial = prevOverride;
    scene.background = prevBackground;
    gl.setClearColor(prevColor, prevAlpha);

    const u = r.blur.material.uniforms;
    const pass = (from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
      u.tMap.value = from.texture;
      (u.uStep.value as Vector2).set(x / r.size.x, y / r.size.y);
      r.blur.render(gl, to);
    };
    // tight: the dark seat right under the tyres and sills
    pass(r.raw, r.a, 1.6, 0);
    pass(r.a, r.tight, 0, 1.6);
    // soft: the wide ambient pool
    pass(r.tight, r.a, 5, 0);
    pass(r.a, r.soft, 0, 5);
    pass(r.soft, r.a, 9, 0);
    pass(r.a, r.soft, 0, 9);

    r.material.uniforms.tSoft.value = r.soft.texture;
    r.material.uniforms.tTight.value = r.tight.texture;
    gl.setRenderTarget(prevTarget);
  });

  return (
    <>
      <primitive object={r.camera} />
      <mesh ref={plane} rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={1} material={r.material}>
        <planeGeometry args={[WIDTH, DEPTH]} />
      </mesh>
    </>
  );
}
