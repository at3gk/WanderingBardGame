/**
 * The HDR environment every surface is lit and reflected by.
 *
 * An .hdr file would be the usual source and is the wrong one here. The hour
 * moves with the walk, so one captured sky would disagree with the sky
 * overhead for most of the day, and a set of them would outweigh the game.
 * Instead the game's own dome is rendered into a small half-float cube, so
 * the light on a stone comes from exactly the sky the player is looking at:
 * clouds, afterglow, stars and all.
 *
 * One face is redrawn per frame. A 64-pixel face is about a hundredth of the
 * cost of the sky on screen, and six frames of lag is nothing beside a sun
 * that takes minutes to move. The mip chain stands in for a prefiltered
 * radiance map: rougher surfaces read blurrier mips.
 */

import {
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  Scene,
  WebGLCubeRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';

export const ENV_SIZE = 64;
/** Mip levels below the base, which is what roughness is spread across. */
export const ENV_MAX_LOD = Math.log2(ENV_SIZE);

export class SkyEnvironment {
  readonly target: WebGLCubeRenderTarget;
  private readonly scene = new Scene();
  private readonly cube: CubeCamera;
  private face = 0;
  private primed = false;

  constructor(sky: Mesh) {
    this.target = new WebGLCubeRenderTarget(ENV_SIZE, {
      type: HalfFloatType,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
    });
    // Shares the dome's geometry and material, so whatever the stage does to
    // the sky (tomorrow's ridge, a met star) is in the light as well.
    const dome = new Mesh(sky.geometry, sky.material);
    dome.frustumCulled = false;
    this.scene.add(dome);
    this.cube = new CubeCamera(0.1, 10, this.target);
  }

  update(renderer: WebGLRenderer): void {
    if (!this.primed) {
      this.primed = true;
      this.cube.update(renderer, this.scene);
      return;
    }
    const previous = renderer.getRenderTarget();
    // Mips only once per lap, with the last face, the way CubeCamera does it.
    this.target.texture.generateMipmaps = this.face === 5;
    renderer.setRenderTarget(this.target, this.face);
    renderer.render(this.scene, this.cube.children[this.face] as PerspectiveCamera);
    renderer.setRenderTarget(previous);
    this.target.texture.generateMipmaps = true;
    this.face = (this.face + 1) % 6;
  }

  /** Capture all six faces next time: the hour or the place has jumped. */
  invalidate(): void {
    this.primed = false;
  }

  dispose(): void {
    this.target.dispose();
  }
}
