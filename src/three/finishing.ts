/**
 * The post pipeline: everything between the scene and the screen.
 *
 * It began (task 168) as one offscreen target and one grade. The grade is
 * still the last thing that happens to every pixel; run 421 put the rest of a
 * modern pipeline in front of it. In order, for the tiers that run it all:
 *
 *   1. scene          HDR half-float, camera jittered under a pixel
 *   2. occlusion      ambient occlusion + contact shadows, half resolution
 *   3. velocity       only the figures; the world's comes from depth
 *   4. temporal       lays 2 over 1, accumulates it against last frame (TAA)
 *   5. motion blur    along the same velocities
 *   6. overlay        particles, then the staff and its notes, onto the result
 *   7. bloom, shafts  from the finished HDR picture
 *   8. composite      sharpen, bloom, vignette, ACES, sRGB, LUT grade, dither
 *
 * Step 6 is where it is to protect the game. The notes are what the player
 * reads and taps, they move across the screen all the time, and they are
 * exactly what temporal accumulation ghosts and motion blur smears. So they
 * are drawn after both, still tested against the scene's depth, and come out
 * as sharp as they did before any of this existed. Particles go with them for
 * a plainer reason: they write no depth, so nothing knows where a firefly was
 * last frame, and accumulating one averages it away.
 *
 * Colour: three applies tone mapping and the sRGB encode only when drawing to
 * the *canvas*, so every target up to 8 holds linear light and the composite
 * owns the whole display transform. The curve stays ACES filmic: the sky and
 * fog palettes are written to pay back what that curve takes off them (see
 * FOG_CHROMA in painterly.ts), so another curve would re-colour every hour.
 *
 * If the device cannot render to half float (vanishingly rare on WebGL2) the
 * pass disables itself and frames draw straight to the canvas: ungraded, but
 * never black.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Color,
  Data3DTexture,
  DepthTexture,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
  type Material,
  type Object3D,
} from 'three';
import { buildLutData, LUT_SIZE } from './finishingGrade';
import type { PainterlyGlobals } from './painterly';
import { bloomChain, isCameraCut, jitterFor, type PostSettings } from './post/settings';
import {
  BLOOM_DOWN_FRAGMENT,
  BLOOM_UP_FRAGMENT,
  COMPOSITE_FRAGMENT,
  FULLSCREEN_VERTEX,
  MOTION_BLUR_FRAGMENT,
  OCCLUSION_BLUR_FRAGMENT,
  OCCLUSION_FRAGMENT,
  SHAFTS_FRAGMENT,
  TEMPORAL_FRAGMENT,
  VELOCITY_FRAGMENT,
  VELOCITY_VERTEX,
} from './post/shaders';

/**
 * The scene renders at 0.8 of the canvas in each axis (0.64 of the
 * fragments). On a phone that drops the shaded work by a third, and it is
 * what pays for most of the passes above.
 */
export const RENDER_SCALE = 0.8;

/** How much of each frame is the past. Higher is smoother and ghosts more. */
const HISTORY_WEIGHT = 0.88;
/** The camera's shutter, in seconds: short, so walking stays readable. */
const EXPOSURE_S = 1 / 90;
const BLOOM_THRESHOLD = 1.0;
const BLOOM_STRENGTH = 0.35;
const SHAFT_STRENGTH = 0.22;
const VIGNETTE = 0.32;
/** Frames drawn before the post passes come in; see render(). */
const OPENING_FRAMES = 2;
/** The layer the velocity pass draws. Nothing else in the game uses layers. */
const VELOCITY_LAYER = 2;

/** What a stage tells the pipeline about the frame, beyond scene and camera. */
export interface FrameSubjects {
  /** Holds everything that moves by itself. */
  actors?: Object3D | null;
  /** Drawn after anti-aliasing and motion blur, so it stays sharp. */
  overlay?: readonly Object3D[];
}

/** One triangle covering the screen — no quad seam, no camera maths. */
function fullscreenTriangle(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  return geometry;
}

const PASS_CAMERA = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

class FullscreenPass {
  readonly uniforms: Record<string, IUniform>;
  readonly scene = new Scene();
  private readonly material: ShaderMaterial;

  constructor(
    geometry: BufferGeometry,
    fragmentShader: string,
    uniforms: Record<string, IUniform>,
    defines: Record<string, string | number> = {},
    toCanvas = false,
    additive = false,
  ) {
    this.uniforms = uniforms;
    this.material = new ShaderMaterial({
      defines,
      uniforms,
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: toCanvas,
      ...(additive ? { blending: AdditiveBlending, transparent: true } : {}),
    });
    const mesh = new Mesh(geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.scene.matrixWorldAutoUpdate = false;
  }

  draw(renderer: WebGLRenderer, target: WebGLRenderTarget | null): void {
    renderer.setRenderTarget(target);
    renderer.render(this.scene, PASS_CAMERA);
  }

  dispose(): void {
    this.material.dispose();
  }
}

function colorTarget(filter: typeof LinearFilter | typeof NearestFilter = LinearFilter) {
  return new WebGLRenderTarget(2, 2, {
    type: HalfFloatType,
    depthBuffer: false,
    minFilter: filter,
    magFilter: filter,
  });
}

interface Tracked {
  previous: Matrix4;
  frame: number;
}

/** Everything that only exists when the tier keeps history. */
class TemporalChain {
  readonly depth = new DepthTexture(2, 2, UnsignedIntType);
  readonly occlusionRaw = colorTarget(NearestFilter);
  readonly occlusion = colorTarget();
  readonly velocity: WebGLRenderTarget;
  readonly history = [colorTarget(), colorTarget()];
  /** After motion blur; carries the scene's depth for the overlay to test. */
  readonly resolved: WebGLRenderTarget;

  constructor() {
    this.velocity = new WebGLRenderTarget(2, 2, {
      type: HalfFloatType,
      depthBuffer: true,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    });
    this.resolved = new WebGLRenderTarget(2, 2, {
      type: HalfFloatType,
      depthBuffer: true,
      depthTexture: this.depth,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });
  }

  setSize(w: number, h: number): void {
    const hw = Math.max(1, Math.round(w / 2));
    const hh = Math.max(1, Math.round(h / 2));
    this.occlusionRaw.setSize(hw, hh);
    this.occlusion.setSize(hw, hh);
    // Full size: at half, a figure's outline came out as a row of teeth.
    this.velocity.setSize(w, h);
    this.history[0].setSize(w, h);
    this.history[1].setSize(w, h);
    this.resolved.setSize(w, h);
  }

  dispose(): void {
    for (const t of [this.occlusionRaw, this.occlusion, this.velocity, this.resolved, ...this.history]) {
      t.dispose();
    }
    this.depth.dispose();
  }
}

export class FinishingPass {
  /** False only when the device cannot render to half float; see above. */
  readonly enabled: boolean;
  readonly settings: PostSettings;

  private readonly globals: PainterlyGlobals;
  private readonly geometry = fullscreenTriangle();
  private readonly passes: FullscreenPass[] = [];
  private readonly target!: WebGLRenderTarget;
  private readonly lut!: Data3DTexture;
  private readonly composite!: FullscreenPass;
  private readonly bloomDown!: FullscreenPass;
  private readonly bloomUp!: FullscreenPass;
  private readonly bloomDownTargets: WebGLRenderTarget[] = [];

  private readonly chain: TemporalChain | null = null;
  private readonly occlusionPass: FullscreenPass | null = null;
  private readonly occlusionBlur: FullscreenPass | null = null;
  private readonly temporal: FullscreenPass | null = null;
  private readonly motionBlur: FullscreenPass | null = null;
  private readonly shafts: FullscreenPass | null = null;
  private readonly shaftTarget: WebGLRenderTarget | null = null;

  private readonly velocityScene = new Scene();
  private readonly velocityMaterial: ShaderMaterial;
  private readonly tracked = new WeakMap<Object3D, Tracked>();

  private frame = 0;
  private historyValid = false;
  private historyIndex = 0;
  private readonly viewProjection = new Matrix4();
  private readonly previousViewProjection = new Matrix4();
  private readonly reproject = new Matrix4();
  private readonly position = new Vector3();
  private readonly forward = new Vector3();
  private readonly previousPosition = new Vector3();
  private readonly previousForward = new Vector3();
  private readonly scratch = new Vector3();
  private readonly clearColor = new Color();
  private readonly texel = new Vector2();
  private readonly halfTexel = new Vector2();
  private readonly frustum = new Vector4();

  constructor(renderer: WebGLRenderer, settings: PostSettings, globals: PainterlyGlobals) {
    this.settings = settings;
    this.globals = globals;
    this.velocityMaterial = new ShaderMaterial({
      uniforms: {
        uPreviousModel: { value: new Matrix4() },
        uPreviousViewProjection: { value: this.previousViewProjection },
        uCurrentViewProjection: { value: this.viewProjection },
        tOcclusion: { value: null },
        uTargetTexel: { value: this.texel },
      },
      vertexShader: VELOCITY_VERTEX,
      fragmentShader: VELOCITY_FRAGMENT,
      side: DoubleSide,
    });
    this.velocityScene.overrideMaterial = this.velocityMaterial;
    this.velocityScene.matrixWorldAutoUpdate = false;

    this.enabled =
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float');
    if (!this.enabled) return;

    if (settings.temporal) this.chain = new TemporalChain();
    const chain = this.chain;

    this.target = new WebGLRenderTarget(2, 2, {
      type: HalfFloatType,
      samples: settings.samples,
      depthBuffer: true,
      ...(chain ? { depthTexture: chain.depth } : {}),
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });

    const lut = new Data3DTexture(buildLutData(), LUT_SIZE, LUT_SIZE, LUT_SIZE);
    lut.format = RGBAFormat;
    lut.type = UnsignedByteType;
    lut.minFilter = LinearFilter;
    lut.magFilter = LinearFilter;
    lut.wrapS = ClampToEdgeWrapping;
    lut.wrapT = ClampToEdgeWrapping;
    lut.wrapR = ClampToEdgeWrapping;
    lut.needsUpdate = true;
    this.lut = lut;

    const pass = (
      shader: string,
      uniforms: Record<string, IUniform>,
      defines: Record<string, string | number> = {},
      toCanvas = false,
      additive = false,
    ): FullscreenPass => {
      const made = new FullscreenPass(this.geometry, shader, uniforms, defines, toCanvas, additive);
      this.passes.push(made);
      return made;
    };
    // Shared by reference, so each is written once a frame.
    const uFrame = { value: 0 };
    const uNear = { value: 0.1 };
    const uFar = { value: 700 };
    const uTexel = { value: this.texel };
    const uHalfTexel = { value: this.halfTexel };
    const uFrustum = { value: this.frustum };
    const uReproject = { value: this.reproject };

    if (chain) {
      const tDepth = { value: chain.depth };
      const tOcclusion = { value: chain.occlusion.texture };
      const tVelocity = { value: chain.velocity.texture };
      this.occlusionPass = pass(
        OCCLUSION_FRAGMENT,
        {
          tDepth,
          uNear,
          uFar,
          uFrustum,
          uTexel: uHalfTexel,
          uFrame,
          uSunView: { value: new Vector3(0, 1, 0) },
          uSunUp: { value: 0 },
        },
        { OCCLUSION_SAMPLES: settings.occlusionSamples, CONTACT_STEPS: settings.contactSteps },
      );
      this.occlusionBlur = pass(OCCLUSION_BLUR_FRAGMENT, {
        tOcclusion: { value: chain.occlusionRaw.texture },
        uTexel: uHalfTexel,
      });
      this.velocityMaterial.uniforms.tOcclusion = tOcclusion;
      this.temporal = pass(TEMPORAL_FRAGMENT, {
        tDepth,
        uNear,
        uFar,
        uFrustum,
        tVelocity,
        uReproject,
        tScene: { value: this.target.texture },
        tHistory: { value: null },
        tOcclusion,
        uTexel,
        uJitter: { value: new Vector2() },
        uHistory: { value: 0 },
        uShadowTint: { value: new Color(0.3, 0.3, 0.4) },
      },
      settings.wideNeighbourhood ? {} : { CROSS_NEIGHBOURHOOD: '' });
      this.motionBlur = pass(
        MOTION_BLUR_FRAGMENT,
        {
          tScene: { value: null },
          tOcclusion,
          tVelocity,
          uReproject,
          uNear,
          uFar,
          uTexel,
          uShutter: { value: 0 },
          uFrame,
        },
        { MOTION_SAMPLES: settings.motionBlurSamples },
      );
      if (settings.shaftSamples > 0) {
        this.shaftTarget = colorTarget();
        this.shafts = pass(
          SHAFTS_FRAGMENT,
          { tOcclusion, uSunUv: { value: new Vector2() }, uAspect: { value: 1 }, uFrame },
          { SHAFT_SAMPLES: settings.shaftSamples },
        );
      }
    }

    this.bloomDown = pass(BLOOM_DOWN_FRAGMENT, {
      tInput: { value: null },
      uTexel: { value: new Vector2() },
      uThreshold: { value: 0 },
    });
    this.bloomUp = pass(
      BLOOM_UP_FRAGMENT,
      { tInput: { value: null }, uTexel: { value: new Vector2() } },
      {},
      false,
      true,
    );
    for (let i = 0; i < settings.bloomLevels; i++) this.bloomDownTargets.push(colorTarget());

    this.composite = pass(
      COMPOSITE_FRAGMENT,
      {
        tScene: { value: (chain ? chain.resolved : this.target).texture },
        tBloom: { value: this.bloomDownTargets[0].texture },
        tShafts: { value: this.shaftTarget?.texture ?? null },
        tLut: { value: lut },
        uTexel,
        uBloom: { value: BLOOM_STRENGTH / settings.bloomLevels },
        uShaftColor: { value: new Color(0, 0, 0) },
        uSharpen: { value: chain ? 0.55 : 0 },
        uVignette: { value: VIGNETTE },
      },
      { LUT_SIZE_F: `${LUT_SIZE}.0` },
      true,
    );
  }

  /** Width/height are CSS pixels, exactly what App.resize works in. */
  setSize(width: number, height: number, pixelRatio: number): void {
    if (!this.enabled) return;
    const w = Math.max(1, Math.round(width * pixelRatio * RENDER_SCALE));
    const h = Math.max(1, Math.round(height * pixelRatio * RENDER_SCALE));
    this.target.setSize(w, h);
    this.chain?.setSize(w, h);
    this.shaftTarget?.setSize(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
    bloomChain(w, h, this.settings.bloomLevels).forEach(([bw, bh], i) => {
      this.bloomDownTargets[i].setSize(bw, bh);
    });
    this.texel.set(1 / w, 1 / h);
    this.halfTexel.set(1 / Math.max(1, Math.round(w / 2)), 1 / Math.max(1, Math.round(h / 2)));
    this.historyValid = false;
  }

  /** The whole pipeline. `frameDt` is seconds since the last frame. */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    subjects: FrameSubjects = {},
    frameDt = 1 / 60,
  ): void {
    if (!this.enabled) {
      renderer.render(scene, camera);
      return;
    }
    // The first frames show the graded scene and nothing else. Every pass is a
    // program to link and none of them is worth making a player wait for the
    // road; they arrive two frames later.
    const opening = this.frame < OPENING_FRAMES;
    this.composite.uniforms.tScene.value = (
      this.chain && !opening ? this.chain.resolved : this.target
    ).texture;
    this.composite.uniforms.uBloom.value = opening
      ? 0
      : BLOOM_STRENGTH / this.settings.bloomLevels;
    if (opening) {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
    } else if (this.chain) this.renderTemporal(renderer, scene, camera, subjects, frameDt, this.chain);
    else {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
      this.renderBloom(renderer, this.target);
    }
    this.composite.draw(renderer, null);
    this.frame++;
  }

  private renderTemporal(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    subjects: FrameSubjects,
    frameDt: number,
    chain: TemporalChain,
  ): void {
    const { globals } = this;
    camera.updateMatrixWorld();
    this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.position.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(this.forward);
    if (
      isCameraCut(
        this.position.distanceTo(this.previousPosition),
        this.forward.dot(this.previousForward),
      )
    ) {
      this.historyValid = false;
    }
    if (!this.historyValid) this.previousViewProjection.copy(this.viewProjection);
    this.reproject
      .copy(this.viewProjection)
      .invert()
      .premultiply(this.previousViewProjection);

    // --- 1. the scene, jittered -------------------------------------------
    const past = chain.history[this.historyIndex];
    const now = chain.history[1 - this.historyIndex];
    globals.uSceneColor.value = past.texture;
    globals.uSceneGeometry.value = chain.occlusion.texture;
    globals.uPrevViewProjection.value.copy(this.previousViewProjection);
    globals.uReflections.value = this.historyValid && this.settings.reflectionSteps > 0 ? 1 : 0;

    const projection = camera.projectionMatrix.elements;
    const [shiftX, shiftY] = [projection[8], projection[9]];
    const [jx, jy] = jitterFor(this.frame);
    projection[8] -= 2 * jx * this.texel.x;
    projection[9] -= 2 * jy * this.texel.y;
    const overlay = (subjects.overlay ?? []).filter((o) => o.visible);
    for (const o of overlay) o.visible = false;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    for (const o of overlay) o.visible = true;
    projection[8] = shiftX;
    projection[9] = shiftY;

    // --- 2. occlusion and contact shadows ---------------------------------
    const occlusion = this.occlusionPass!.uniforms;
    occlusion.uNear.value = camera.near;
    occlusion.uFar.value = camera.far;
    occlusion.uFrame.value = this.frame % 64;
    this.frustum.set(1 / projection[0], 1 / projection[5], shiftX, shiftY);
    const sun = globals.uSunDirection.value;
    (occlusion.uSunView.value as Vector3)
      .copy(sun)
      .normalize()
      .transformDirection(camera.matrixWorldInverse);
    occlusion.uSunUp.value = Math.min(1, Math.max(0, sun.y / 0.08));
    this.occlusionPass!.draw(renderer, chain.occlusionRaw);
    this.occlusionBlur!.draw(renderer, chain.occlusion);

    // --- 3. the figures' own velocity -------------------------------------
    this.renderVelocity(renderer, camera, subjects.actors ?? null, chain);

    // --- 4. temporal resolve ----------------------------------------------
    const temporal = this.temporal!.uniforms;
    temporal.tHistory.value = past.texture;
    temporal.uHistory.value = this.historyValid ? HISTORY_WEIGHT : 0;
    (temporal.uJitter.value as Vector2).set(jx * this.texel.x, jy * this.texel.y);
    // Occluded places keep a third of the sky's light, in the sky's colour.
    const sky = globals.uSkyColor.value;
    const peak = Math.max(sky.r, sky.g, sky.b, 1e-3);
    (temporal.uShadowTint.value as Color)
      .setRGB(sky.r / peak, sky.g / peak, sky.b / peak)
      .lerp(this.clearColor.setRGB(1, 1, 1), 0.4)
      .multiplyScalar(0.34);
    this.temporal!.draw(renderer, now);

    // --- 5. motion blur ---------------------------------------------------
    const blur = this.motionBlur!.uniforms;
    blur.tScene.value = now.texture;
    blur.uShutter.value = this.historyValid ? Math.min(1, EXPOSURE_S / Math.max(frameDt, 1e-3)) : 0;
    this.motionBlur!.draw(renderer, chain.resolved);

    // --- 6. particles and notation ----------------------------------------
    if (overlay.length > 0) {
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(chain.resolved);
      for (const o of overlay) renderer.render(o, camera);
      renderer.autoClear = autoClear;
    }

    // --- 7. bloom and shafts ----------------------------------------------
    this.renderBloom(renderer, chain.resolved);
    this.renderShafts(renderer, camera);

    this.historyIndex = 1 - this.historyIndex;
    this.historyValid = true;
    this.previousViewProjection.copy(this.viewProjection);
    this.previousPosition.copy(this.position);
    this.previousForward.copy(this.forward);
  }

  /**
   * The world stands still, so its motion across the screen is the camera's
   * and depth is enough to recover it. The figures are the exception, the
   * bard most of all: he walks *with* the camera, so read as scenery he would
   * be smeared backwards at walking pace while standing dead centre.
   */
  private renderVelocity(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    actors: Object3D | null,
    chain: TemporalChain,
  ): void {
    const previousColor = renderer.getClearColor(this.clearColor).getHex();
    const previousAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(chain.velocity);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (actors) {
      actors.traverseVisible((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh || (mesh.material as Material).transparent) return;
        let entry = this.tracked.get(mesh);
        if (!entry) {
          entry = { previous: new Matrix4(), frame: -2 };
          this.tracked.set(mesh, entry);
          mesh.layers.enable(VELOCITY_LAYER);
          const own = entry;
          mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
            if ((material as Material) !== this.velocityMaterial) return;
            this.velocityMaterial.uniforms.uPreviousModel.value = own.previous;
            this.velocityMaterial.uniformsNeedUpdate = true;
          };
        }
        // Unseen last frame: it has no past to have moved from.
        if (entry.frame !== this.frame - 1 || !this.historyValid) {
          entry.previous.copy(mesh.matrixWorld);
        }
      });
      const mask = camera.layers.mask;
      camera.layers.set(VELOCITY_LAYER);
      // Borrowed, not re-parented: `add` would take them out of the real scene.
      this.velocityScene.children = [actors];
      renderer.render(this.velocityScene, camera);
      this.velocityScene.children = [];
      camera.layers.mask = mask;
      actors.traverseVisible((object) => {
        const entry = this.tracked.get(object);
        if (!entry) return;
        entry.previous.copy(object.matrixWorld);
        entry.frame = this.frame;
      });
    }
    renderer.setClearColor(previousColor, previousAlpha);
  }

  private renderBloom(renderer: WebGLRenderer, source: WebGLRenderTarget): void {
    const down = this.bloomDown.uniforms;
    let input = source;
    for (let i = 0; i < this.bloomDownTargets.length; i++) {
      down.tInput.value = input.texture;
      (down.uTexel.value as Vector2).set(1 / input.width, 1 / input.height);
      down.uThreshold.value = i === 0 ? BLOOM_THRESHOLD : 0;
      this.bloomDown.draw(renderer, this.bloomDownTargets[i]);
      input = this.bloomDownTargets[i];
    }
    // Each level is added onto the one above it, so the widest glow is
    // blurred by every step on the way up and never shows its texels.
    const up = this.bloomUp.uniforms;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    for (let i = this.bloomDownTargets.length - 1; i > 0; i--) {
      const from = this.bloomDownTargets[i];
      up.tInput.value = from.texture;
      (up.uTexel.value as Vector2).set(1 / from.width, 1 / from.height);
      this.bloomUp.draw(renderer, this.bloomDownTargets[i - 1]);
    }
    renderer.autoClear = autoClear;
  }

  /** Low sun through trees. Skipped, for free, whenever it is not in shot. */
  private renderShafts(renderer: WebGLRenderer, camera: PerspectiveCamera): void {
    if (!this.shafts || !this.shaftTarget) return;
    const color = this.composite.uniforms.uShaftColor.value as Color;
    const sun = this.globals.uSunDirection.value;
    const low = Math.min(1, Math.max(0, (sun.y + 0.03) / 0.06)) * (1 - Math.min(1, Math.max(0, (sun.y - 0.25) / 0.35)));
    const ahead = Math.min(1, Math.max(0, (sun.dot(this.forward) - 0.2) / 0.3));
    const strength = SHAFT_STRENGTH * low * ahead;
    if (strength <= 0.001) {
      color.setRGB(0, 0, 0);
      return;
    }
    this.scratch.copy(this.position).addScaledVector(sun, 500).applyMatrix4(this.viewProjection);
    const uniforms = this.shafts.uniforms;
    (uniforms.uSunUv.value as Vector2).set(this.scratch.x * 0.5 + 0.5, this.scratch.y * 0.5 + 0.5);
    uniforms.uAspect.value = camera.aspect;
    this.shafts.draw(renderer, this.shaftTarget);
    color.copy(this.globals.uSunColor.value).multiplyScalar(strength);
  }

  /**
   * Task 263: link every program the first frame will need before it is
   * drawn. Programs are keyed by the target they draw into (tone mapping and
   * output colour space are off inside an offscreen one), so the scene
   * compiles with the target bound, exactly as render() will draw it, and the
   * composite compiles against the canvas.
   */
  compileAsync(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
  ): Promise<unknown> {
    if (!this.enabled) return renderer.compileAsync(scene, camera);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    const work: Promise<unknown>[] = [renderer.compileAsync(scene, camera)];
    for (const pass of this.passes) {
      if (pass === this.composite) continue;
      work.push(renderer.compileAsync(pass.scene, PASS_CAMERA));
    }
    renderer.setRenderTarget(null);
    work.push(renderer.compileAsync(this.composite.scene, PASS_CAMERA));
    renderer.setRenderTarget(previous);
    return Promise.all(work);
  }

  dispose(): void {
    this.geometry.dispose();
    this.velocityMaterial.dispose();
    for (const pass of this.passes) pass.dispose();
    for (const target of this.bloomDownTargets) target.dispose();
    this.shaftTarget?.dispose();
    this.chain?.dispose();
    this.target?.dispose();
    this.lut?.dispose();
  }
}
