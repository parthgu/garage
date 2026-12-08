import {
  type Camera,
  Color,
  DoubleSide,
  NoBlending,
  type Object3D,
  type Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FULLSCREEN_VERTEX, FullscreenPass } from "./fullscreen";
import { LAYER_CAR } from "./stage";

/**
 * A soft floor reflection, as a screen-space mask.
 *
 * The car is rendered once more, mirrored through the floor, into a half-resolution
 * mask (unlit, fading with height) and blurred: a satin floor, not a mirror. A floor
 * material then looks the mask up by screen position (`gl_FragCoord / resolution`).
 * The extra pass only runs on frames that are being rendered anyway.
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
    void main() {
      // mirrored geometry lives below the floor: fade with depth below it
      float f = 1.0 - smoothstep(0.0, uHeight, -vY);
      gl_FragColor = vec4(f * f, 0.0, 0.0, 1.0);
    }
  `,
  uniforms: { uHeight: { value: REFLECTION_HEIGHT } },
  side: DoubleSide,
  blending: NoBlending,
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

  /** the blurred mask (red channel), as wide and tall as the screen */
  get texture() {
    return this.a.texture;
  }

  /** `width` x `height`: the drawing buffer, in device pixels. Half of that is plenty for something that gets blurred. */
  setSize(width: number, height: number) {
    const w = Math.max(2, Math.round(width / 2));
    const h = Math.max(2, Math.round(height / 2));
    this.a.setSize(w, h);
    this.b.setSize(w, h);
    this.texel.set(1 / w, 1 / h);
  }

  /** Mirror `subject` (a group standing on the floor) through the floor and draw it, as `camera` sees it, into the mask. */
  render(gl: WebGLRenderer, scene: Scene, camera: Camera, subject: Object3D) {
    const layers = camera.layers.mask;
    const background = scene.background;
    const clearAlpha = gl.getClearAlpha();
    gl.getClearColor(savedColor);

    subject.scale.y = -1;
    subject.updateMatrixWorld(true);
    scene.background = null;
    scene.overrideMaterial = mirrorMaterial;
    camera.layers.set(LAYER_CAR);
    gl.setClearColor(0x000000, 1);
    gl.setRenderTarget(this.a);
    gl.clear();
    gl.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = background;
    camera.layers.mask = layers;
    subject.scale.y = 1;
    subject.updateMatrixWorld(true);
    gl.setClearColor(savedColor, clearAlpha);

    const u = this.blur.material.uniforms;
    u.tMap.value = this.a.texture;
    (u.uStep.value as Vector2).set(this.texel.x * 1.6, 0);
    this.blur.render(gl, this.b);
    u.tMap.value = this.b.texture;
    (u.uStep.value as Vector2).set(0, this.texel.y * 1.6);
    this.blur.render(gl, this.a);
    gl.setRenderTarget(null);
  }

  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.blur.dispose();
  }
}
