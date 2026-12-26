/**
 * Image-based lighting from the game's own sky.
 *
 * A shipped .hdr would be one fixed hour of somebody else's weather, and this
 * road's light moves from dawn to midnight. So the HDRI is captured live: the
 * sky dome is rendered in linear half float into a small cube map, and its mip
 * chain is what every material reads, sharp levels for polished things and
 * blurred ones for rough ones and for diffuse light.
 *
 * The sun's disc is left out of the capture. The sun is already an analytic
 * light with a shadow map; leaving it in would light everything twice, and
 * would shine through the shadows.
 *
 * Budget: one 64 px face every other frame, and one mip rebuild per lap. The
 * first capture, and any jump in the hour, does all six faces at once.
 */
import {
  Color,
  CubeCamera,
  CubeTexture,
  DirectionalLight,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  Scene,
  WebGLCubeRenderTarget,
  WebGLRenderer,
  type Mesh,
} from 'three';

export const ENV_SIZE = 64;
/** The mip read at roughness 1: 2x2 texels a face. */
export const ENV_MAX_LOD = Math.log2(ENV_SIZE) - 1;
const FACE_EVERY = 2;
/** Channel jump in the sky's colours that counts as a cut, not a drift. */
const CUT = 0.03;

export class EnvironmentLight {
  readonly enabled: boolean;
  private readonly target: WebGLCubeRenderTarget | null = null;
  private readonly rig: CubeCamera | null = null;
  private readonly scene = new Scene();
  private readonly lastSky = new Color(-1, -1, -1);
  private readonly lastHorizon = new Color(-1, -1, -1);
  private frame = 0;
  private face = 0;

  constructor(renderer: WebGLRenderer) {
    this.enabled =
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float');
    if (!this.enabled) return;
    this.target = new WebGLCubeRenderTarget(ENV_SIZE, {
      type: HalfFloatType,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
    });
    this.rig = new CubeCamera(0.1, 10, this.target);
    this.rig.coordinateSystem = renderer.coordinateSystem;
    this.rig.updateCoordinateSystem();
    this.rig.updateMatrixWorld(true);
  }

  get texture(): CubeTexture | null {
    return this.target?.texture ?? null;
  }

  /** Hand over the dome to photograph (Sky's `envMesh`). */
  setDome(dome: Mesh, castShadow = false): void {
    this.scene.clear();
    this.scene.add(dome);
    // Lights nothing. three builds a program per number of lights in the
    // scene, so without one the sky's own program was built twice (run 477).
    const standIn = new DirectionalLight(0xffffff, 0);
    standIn.castShadow = castShadow;
    this.scene.add(standIn);
    this.lastSky.setRGB(-1, -1, -1);
  }

  update(renderer: WebGLRenderer, sky: Color, horizon: Color): void {
    if (!this.target || !this.rig || this.scene.children.length === 0) return;
    if (distance(sky, this.lastSky) > CUT || distance(horizon, this.lastHorizon) > CUT) {
      for (let i = 0; i < 6; i++) this.shoot(renderer, i, i === 5);
      this.face = 0;
      this.lastSky.copy(sky);
      this.lastHorizon.copy(horizon);
      return;
    }
    if (this.frame++ % FACE_EVERY !== 0) return;
    this.shoot(renderer, this.face, this.face === 5);
    this.face = (this.face + 1) % 6;
    if (this.face === 0) {
      this.lastSky.copy(sky);
      this.lastHorizon.copy(horizon);
    }
  }

  private shoot(renderer: WebGLRenderer, face: number, mips: boolean): void {
    const target = this.target!;
    const previous = renderer.getRenderTarget();
    target.texture.generateMipmaps = mips;
    renderer.setRenderTarget(target, face);
    renderer.render(this.scene, this.rig!.children[face] as PerspectiveCamera);
    target.texture.generateMipmaps = true;
    renderer.setRenderTarget(previous);
  }

  dispose(): void {
    this.target?.dispose();
    this.scene.clear();
  }
}

function distance(a: Color, b: Color): number {
  return Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
}
