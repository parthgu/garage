import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  OrthographicCamera,
  Scene,
  type ShaderMaterial,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

const triangle = new BufferGeometry();
triangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
triangle.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

export const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Draws one shader over the whole target with a single triangle. */
export class FullscreenPass {
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mesh: Mesh;

  constructor(public material: ShaderMaterial) {
    this.mesh = new Mesh(triangle, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  render(gl: WebGLRenderer, target: WebGLRenderTarget | null, clear = true) {
    const autoClear = gl.autoClear;
    gl.autoClear = clear;
    gl.setRenderTarget(target);
    gl.render(this.scene, this.camera);
    gl.autoClear = autoClear;
  }

  dispose() {
    this.material.dispose();
  }
}
