import {
  type Camera,
  Color,
  CustomBlending,
  DoubleSide,
  MaxEquation,
  NoBlending,
  OneFactor,
  type Object3D,
  type Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FULLSCREEN_VERTEX, FullscreenPass } from "./fullscreen";
import { COLORS, LAYER_CAR, LAYER_REFLECT } from "./stage";

/**
 * A soft floor reflection, as a screen-space mask.
 *
 * Each car on screen is rendered once more, mirrored through the floor, into a
 * half-resolution mask (unlit, fading with height), and the mask is blurred: a satin
 * floor, not a mirror. It is then laid over the screen in one draw, under the cars.
 *
 * All the cars of a frame go into the same mask, each through its own camera, before
 * anything is drawn to the screen (see ./Render): a mobile GPU then fills the canvas
 * in one go, instead of putting it aside and fetching it back for every car.
 */

/** metres of car that reflect before fading out */
const REFLECTION_HEIGHT = 1.15;
/** opacity of the reflection where it is strongest */
export const REFLECTION_STRENGTH = 0.34;

const mirrorMaterial = new ShaderMaterial({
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
    uniform float uStrength;
    void main() {
      // mirrored geometry lives below the floor: fade with depth below it
      float f = 1.0 - smoothstep(0.0, uHeight, -vY);
      gl_FragColor = vec4(f * f * uStrength, 0.0, 0.0, 1.0);
    }
  `,
  uniforms: { uHeight: { value: REFLECTION_HEIGHT }, uStrength: { value: 1 } },
  side: DoubleSide,
  // several cars share the mask: where two overlap, the stronger one wins
  blending: CustomBlending,
  blendEquation: MaxEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
});

const blurFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap;
  uniform vec2 uStep;
  void main() {
    float sum = texture2D(tMap, vUv).r * 0.227;
    sum += (texture2D(tMap, vUv + uStep * 1.385).r + texture2D(tMap, vUv - uStep * 1.385).r) * 0.316;
    sum += (texture2D(tMap, vUv + uStep * 3.231).r + texture2D(tMap, vUv - uStep * 3.231).r) * 0.0703;
    gl_FragColor = vec4(sum, 0.0, 0.0, 1.0);
  }
`;

const compositeFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMask;
  uniform float uStrength;
  uniform vec3 uInk;
  void main() {
    gl_FragColor = vec4(uInk, texture2D(tMask, vUv).r * uStrength);
    #include <colorspace_fragment>
  }
`;

const savedColor = new Color();

export class FloorReflection {
  private a = new WebGLRenderTarget(4, 4, { depthBuffer: true });
  private b = new WebGLRenderTarget(4, 4, { depthBuffer: false });
  private texel = new Vector2();
  private blur = new FullscreenPass(
    new ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: blurFragment,
      uniforms: { tMap: { value: null }, uStep: { value: new Vector2() } },
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    }),
  );
  private composite = new FullscreenPass(
    new ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: compositeFragment,
      uniforms: { tMask: { value: this.a.texture }, uStrength: { value: REFLECTION_STRENGTH }, uInk: { value: new Color(COLORS.ink) } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  /** something has been drawn into the mask since `begin` */
  private drawn = false;

  /** `width` x `height`: the drawing buffer, in device pixels. Half of that is plenty for something that gets blurred. */
  setSize(width: number, height: number) {
    const w = Math.max(2, Math.round(width / 2));
    const h = Math.max(2, Math.round(height / 2));
    this.a.setSize(w, h);
    this.b.setSize(w, h);
    this.texel.set(1 / w, 1 / h);
  }

  /** Start a frame's mask: empty. */
  begin() {
    this.drawn = false;
  }

  /**
   * Mirror `subject` (a group standing on the floor) through the floor and draw it, as `camera`
   * sees it, into the mask; `strength` (0..1) scales how much of it shows. With `whole`, the
   * cabin too (an exploded car has it in the open).
   */
  add(gl: WebGLRenderer, scene: Scene, camera: Camera, subject: Object3D, strength: number, whole = false) {
    const layers = camera.layers.mask;
    const background = scene.background;
    const clearAlpha = gl.getClearAlpha();
    const autoClear = gl.autoClear;
    gl.getClearColor(savedColor);

    gl.setRenderTarget(this.a);
    gl.autoClear = false;
    if (!this.drawn) {
      gl.setClearColor(0x000000, 1);
      gl.clear();
      this.drawn = true;
    } else gl.clearDepth(); // each car through its own camera: they must not hide one another

    subject.scale.y = -1;
    subject.updateMatrixWorld(true);
    scene.background = null;
    scene.overrideMaterial = mirrorMaterial;
    mirrorMaterial.uniforms.uStrength.value = strength;
    camera.layers.set(whole ? LAYER_CAR : LAYER_REFLECT);
    gl.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = background;
    camera.layers.mask = layers;
    subject.scale.y = 1;
    subject.updateMatrixWorld(true);
    gl.setClearColor(savedColor, clearAlpha);
    gl.autoClear = autoClear;
  }

  /** Blur what was drawn. Returns whether there is anything to lay over the screen. */
  finish(gl: WebGLRenderer) {
    if (!this.drawn) return false;
    const u = this.blur.material.uniforms;
    u.tMap.value = this.a.texture;
    (u.uStep.value as Vector2).set(this.texel.x * 1.6, 0);
    this.blur.render(gl, this.b);
    u.tMap.value = this.b.texture;
    (u.uStep.value as Vector2).set(0, this.texel.y * 1.6);
    this.blur.render(gl, this.a);
    gl.setRenderTarget(null);
    return true;
  }

  /** Lay the finished mask over what is being drawn to the screen (call with the screen as the target). */
  draw(gl: WebGLRenderer) {
    this.composite.render(gl, null, false);
  }

  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.blur.dispose();
    this.composite.dispose();
  }
}
