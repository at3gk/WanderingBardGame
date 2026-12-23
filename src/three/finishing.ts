/**
 * The finishing chain: everything that happens to a frame after the world is
 * drawn. Task 168 made this one composite pass; run 421 made it a pipeline.
 *
 *   scene      linear HDR below canvas size, sub-pixel jittered, with depth
 *   velocity   screen motion of things that move on their own
 *   occlusion  ambient occlusion + sun contact shadows, half that size
 *   temporal   anti-aliases and upscales to full resolution
 *   motion     velocity-based motion blur; sharpens where nothing moves
 *   notation   the staff and its notes, crisp, over the finished picture
 *   bloom      soft-threshold pyramid
 *   shafts     sunlight through gaps, when the sun is in view
 *   composite  ACES, sRGB, the graded LUT, dither
 *
 * The low tier runs scene, spatial, notation, bloom and composite: `spatial`
 * is a single-frame anti-alias and upscale in place of everything temporal
 * (postSettings.ts). The world's own size can also give a little to hold the
 * frame rate (resolution.ts); everything after the upscale stays full size.
 *
 * Colour pipeline: three applies tone mapping and the sRGB encode only when
 * drawing to the *canvas*, so every target here holds raw linear light in
 * half float, transparent surfaces blend in linear light, and the composite
 * owns the display transform.
 *
 * Two kinds of frame. The loop's frames are live and lean on history. A
 * `still` (the pressed postcard, and every tool that reads pixels back) owes
 * nothing to earlier frames: it accumulates its own samples from scratch.
 *
 * If the device cannot render to half float the chain disables itself and
 * frames draw straight to the canvas: ungraded, but never black.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Data3DTexture,
  DepthTexture,
  DoubleSide,
  HalfFloatType,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Color,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
  type Material,
  type Object3D,
} from 'three';
import { buildLutData, LUT_SIZE } from './finishingGrade';
import type { PainterlyGlobals } from './painterly';
import { NOTATION_LAYER, notationUniforms } from './render/notationPass';
import { isCameraCut, jitterAt, shutterFraction, type PostSettings } from './render/postSettings';
import {
  BLOOM_DOWN_FRAGMENT,
  BLOOM_UP_FRAGMENT,
  COMPOSITE_FRAGMENT,
  MOTION_FRAGMENT,
  OCCLUSION_BLUR_FRAGMENT,
  OCCLUSION_FRAGMENT,
  SCREEN_VERTEX,
  SHAFT_FRAGMENT,
  SPATIAL_FRAGMENT,
  TEMPORAL_FRAGMENT,
  VELOCITY_FRAGMENT,
  VELOCITY_VERTEX,
} from './render/postShaders';

/** Subtle on purpose: a lamp should glow, a noon sky should not. */
const BLOOM_STRENGTH = 0.32;
const BLOOM_THRESHOLD = 1.05;
const SHAFT_STRENGTH = 0.5;
const VIGNETTE = 0.16;
const SHARPEN = 0.35;

type Uniforms = Record<string, IUniform>;

/** One screen-covering triangle and its material. */
class ScreenPass {
  readonly scene = new Scene();
  readonly material: ShaderMaterial;
  private static geometry: BufferGeometry | null = null;

  constructor(
    fragmentShader: string,
    readonly u: Uniforms,
    defines: Record<string, string | number> = {},
    additive = false,
  ) {
    this.material = new ShaderMaterial({
      defines,
      uniforms: u,
      vertexShader: SCREEN_VERTEX,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NoBlending,
      transparent: additive,
    });
    if (!ScreenPass.geometry) {
      ScreenPass.geometry = new BufferGeometry();
      ScreenPass.geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
      );
    }
    const mesh = new Mesh(ScreenPass.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }
}

export class FinishingPass {
  /** False only when the device cannot render to half float; see above. */
  readonly enabled: boolean;
  /** Live frames only: multiplies the tier's renderScale. */
  resolution = 1;

  private readonly screen = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly lut: Data3DTexture | null = null;

  /** Two when temporal: water reflects the one not being drawn into. */
  private readonly scenes: WebGLRenderTarget[] = [];
  private velocity: WebGLRenderTarget | null = null;
  private occlusionRaw: WebGLRenderTarget | null = null;
  private occlusion: WebGLRenderTarget | null = null;
  private readonly history: WebGLRenderTarget[] = [];
  private resolved: WebGLRenderTarget | null = null;
  private readonly bloom: WebGLRenderTarget[] = [];
  private shafts: WebGLRenderTarget | null = null;

  private readonly passes: Record<string, ScreenPass> = {};
  private composite: ScreenPass | null = null;

  // Per-object velocity: stand-ins share the movers' geometry, so the game's
  // own meshes are never touched.
  private readonly movers = new Scene();
  private readonly standIns: Mesh[] = [];
  private readonly standInBefore: Matrix4[] = [];
  private readonly lastWorld = new WeakMap<Object3D, { matrix: Matrix4; seen: number }>();
  private velocityFrame = 0;
  private velocityMaterial: ShaderMaterial | null = null;

  private frame = 0;
  private write = 0;
  private hasHistory = false;
  private hasPrevious = false;
  private lastTime = 0;
  private readonly before = new Matrix4();
  private readonly now = new Matrix4();
  private readonly nowInverse = new Matrix4();
  private readonly savedProjection = new Matrix4();
  private readonly savedInverse = new Matrix4();
  private readonly lastPosition = new Vector3();
  private readonly lastForward = new Vector3();
  private readonly position = new Vector3();
  private readonly forward = new Vector3();
  private readonly sun = new Vector3();
  private readonly depthRow = new Vector2();
  private outW = 1;
  private outH = 1;
  private readonly calmMotion: MediaQueryList | null;

  constructor(
    renderer: WebGLRenderer,
    private readonly post: PostSettings,
    private readonly globals: PainterlyGlobals,
  ) {
    this.calmMotion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    this.enabled =
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float');
    if (!this.enabled) return;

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

    const target = () =>
      new WebGLRenderTarget(2, 2, {
        type: HalfFloatType,
        depthBuffer: false,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
      });

    for (let i = 0; i < (post.temporal ? 2 : 1); i++) {
      const scene = target();
      scene.depthBuffer = true;
      const depth = new DepthTexture(2, 2, UnsignedIntType);
      depth.minFilter = NearestFilter;
      depth.magFilter = NearestFilter;
      scene.depthTexture = depth;
      this.scenes.push(scene);
    }

    for (let i = 0; i < post.bloomLevels; i++) this.bloom.push(target());
    this.passes.down = new ScreenPass(BLOOM_DOWN_FRAGMENT, {
      tSource: { value: null },
      uTexel: { value: new Vector2() },
      uThreshold: { value: 0 },
    });
    this.passes.up = new ScreenPass(
      BLOOM_UP_FRAGMENT,
      { tSource: { value: null }, uTexel: { value: new Vector2() } },
      {},
      true,
    );

    this.composite = new ScreenPass(
      COMPOSITE_FRAGMENT,
      {
        tScene: { value: null },
        tBloom: { value: this.bloom[0].texture },
        tShafts: { value: null },
        uBloom: { value: BLOOM_STRENGTH },
        uShaftColor: { value: new Color(0, 0, 0) },
        uVignette: { value: VIGNETTE },
        tLut: { value: lut },
      },
      { LUT_SIZE_F: `${LUT_SIZE}.0` },
    );

    this.resolved = target();
    if (!post.temporal) {
      this.passes.spatial = new ScreenPass(SPATIAL_FRAGMENT, {
        tScene: { value: this.scenes[0].texture },
        uTexel: { value: new Vector2() },
      });
      return;
    }

    this.velocity = target();
    this.velocity.texture.minFilter = NearestFilter;
    this.velocity.texture.magFilter = NearestFilter;
    this.occlusionRaw = target();
    this.occlusion = target();
    this.history.push(target(), target());
    this.shafts = target();
    this.composite.u.tShafts.value = this.shafts.texture;

    const depth: Uniforms = { tDepth: { value: null }, uDepthRow: { value: this.depthRow } };
    const motion: Uniforms = {
      ...depth,
      tVelocity: { value: this.velocity.texture },
      uReproject: { value: new Matrix4() },
    };
    const sceneSize = { value: new Vector2() };
    const outputSize = { value: new Vector2() };
    const halfTexel = { value: new Vector2() };

    this.passes.occlude = new ScreenPass(
      OCCLUSION_FRAGMENT,
      {
        ...depth,
        uTexel: halfTexel,
        uFocal: { value: new Vector2() },
        uSunView: { value: new Vector3() },
        uSunUp: { value: 0 },
        uPhase: { value: 0 },
      },
      { AO_SAMPLES: post.aoSamples, CONTACT_STEPS: post.contactSteps },
    );
    this.passes.smooth = new ScreenPass(OCCLUSION_BLUR_FRAGMENT, {
      ...depth,
      tOcclusion: { value: this.occlusionRaw.texture },
      uTexel: halfTexel,
    });
    this.passes.temporal = new ScreenPass(TEMPORAL_FRAGMENT, {
      ...motion,
      tScene: { value: null },
      tOcclusion: { value: this.occlusion.texture },
      tHistory: { value: null },
      uSceneSize: sceneSize,
      uOutputSize: outputSize,
      uJitterUv: { value: new Vector2() },
      uOcclusion: { value: 1 },
      uStill: { value: 0 },
      uHistoryValid: { value: 0 },
    });
    this.passes.motion = new ScreenPass(
      MOTION_FRAGMENT,
      {
        ...motion,
        tResolved: { value: null },
        uOutputSize: outputSize,
        uShutter: { value: 0 },
        uSharpen: { value: SHARPEN },
      },
      { MOTION_TAPS: post.motionBlurTaps },
    );
    this.passes.shafts = new ScreenPass(
      SHAFT_FRAGMENT,
      { tDepth: depth.tDepth, uSunUv: { value: new Vector2() }, uAspect: { value: 1 } },
      { SHAFT_TAPS: post.shaftTaps },
    );

    this.velocityMaterial = new ShaderMaterial({
      uniforms: {
        ...depth,
        uSize: sceneSize,
        uModelBefore: { value: new Matrix4() },
        uViewProjection: { value: this.now },
        uViewProjectionBefore: { value: this.before },
      },
      vertexShader: VELOCITY_VERTEX,
      fragmentShader: VELOCITY_FRAGMENT,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    });
    this.movers.matrixWorldAutoUpdate = false;
  }

  /** Width/height are CSS pixels, exactly what App.resize works in. */
  setSize(width: number, height: number, pixelRatio: number): void {
    if (!this.enabled) return;
    const outW = Math.max(1, Math.floor(width * pixelRatio));
    const outH = Math.max(1, Math.floor(height * pixelRatio));
    this.outW = outW;
    this.outH = outH;
    for (const scene of this.scenes) this.fitScene(scene, this.resolution);
    this.resolved!.setSize(outW, outH);

    let bw = outW;
    let bh = outH;
    for (const level of this.bloom) {
      bw = Math.max(1, Math.round(bw / 2));
      bh = Math.max(1, Math.round(bh / 2));
      level.setSize(bw, bh);
    }
    if (!this.post.temporal) return;

    for (const target of this.history) target.setSize(outW, outH);
    this.shafts!.setSize(Math.max(1, Math.round(outW / 4)), Math.max(1, Math.round(outH / 4)));
    (this.passes.temporal.u.uOutputSize.value as Vector2).set(outW, outH);
    this.passes.shafts.u.uAspect.value = outW / outH;
    this.hasHistory = false;
    this.hasPrevious = false;
  }

  /**
   * Size the target about to be drawn into, and what is measured against it.
   * Only that one: when the resolution moves, last frame's picture keeps its
   * old size, so the water still has something to reflect. The history is at
   * output size and never notices.
   */
  private fitScene(target: WebGLRenderTarget, resolution: number): void {
    const scale = this.post.renderScale * resolution;
    const w = Math.max(1, Math.round(this.outW * scale));
    const h = Math.max(1, Math.round(this.outH * scale));
    target.setSize(w, h);
    if (!this.post.temporal) {
      (this.passes.spatial.u.uTexel.value as Vector2).set(1 / w, 1 / h);
      return;
    }
    const hw = Math.max(1, Math.round(w / 2));
    const hh = Math.max(1, Math.round(h / 2));
    this.velocity!.setSize(w, h);
    this.occlusionRaw!.setSize(hw, hh);
    this.occlusion!.setSize(hw, hh);
    (this.passes.occlude.u.uTexel.value as Vector2).set(1 / hw, 1 / hh);
    (this.passes.temporal.u.uSceneSize.value as Vector2).set(w, h);
  }

  /**
   * Draw one frame. `still` 0 is a live frame of the loop; 1 or more is a
   * picture on its own, built from that many jittered samples.
   */
  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, still = 0): void {
    if (!this.enabled || !this.composite) {
      renderer.render(scene, camera);
      return;
    }
    if (!this.post.temporal) {
      const target = this.scenes[0];
      this.fitScene(target, still > 0 ? 1 : this.resolution);
      const { elements } = camera.projectionMatrix;
      this.depthRow.set(elements[10], elements[14]);
      camera.layers.disable(NOTATION_LAYER);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      this.draw(renderer, this.passes.spatial, this.resolved);
      this.drawNotation(renderer, scene, camera, target);
      this.finish(renderer, this.resolved!);
      return;
    }
    if (still > 0) {
      for (let i = 0; i < still; i++) this.temporalFrame(renderer, scene, camera, i, 1 / (i + 1));
      this.hasHistory = false;
      return;
    }
    this.temporalFrame(renderer, scene, camera, this.frame++, 0);
  }

  private temporalFrame(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    index: number,
    still: number,
  ): void {
    const time = performance.now();
    const frameDt = (time - this.lastTime) / 1000;
    this.lastTime = time;

    camera.updateMatrixWorld();
    camera.getWorldPosition(this.position);
    camera.getWorldDirection(this.forward);
    if (isCameraCut(this.position.distanceTo(this.lastPosition), this.forward.dot(this.lastForward))) {
      this.hasHistory = false;
      this.hasPrevious = false;
    }
    this.lastPosition.copy(this.position);
    this.lastForward.copy(this.forward);

    this.now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!this.hasPrevious) this.before.copy(this.now);
    const reproject = this.passes.temporal.u.uReproject.value as Matrix4;
    reproject.multiplyMatrices(this.before, this.nowInverse.copy(this.now).invert());

    const target = this.scenes[this.write];
    this.fitScene(target, still > 0 ? 1 : this.resolution);
    const previous = this.scenes[1 - this.write];
    const p = camera.projectionMatrix.elements;
    this.depthRow.set(p[10], p[14]);

    // Water reflects the frame before this one.
    const g = this.globals;
    g.uPrevColor.value = previous.texture;
    g.uPrevDepth.value = previous.depthTexture;
    g.uPrevDepthRow.value.copy(this.depthRow);
    g.uPrevViewProjection.value.copy(this.before);
    g.uReflections.value = this.post.reflections && this.hasPrevious ? 1 : 0;

    // A single still has nothing to average its offset with, so it gets none.
    const [jx, jy] = still === 1 ? [0, 0] : jitterAt(index);
    this.savedProjection.copy(camera.projectionMatrix);
    this.savedInverse.copy(camera.projectionMatrixInverse);
    p[8] += (2 * jx) / target.width;
    p[9] += (2 * jy) / target.height;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    (this.passes.temporal.u.uJitterUv.value as Vector2).set(-jx / target.width, -jy / target.height);

    // --- scene, without the notation
    camera.layers.disable(NOTATION_LAYER);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);

    this.passes.temporal.u.tDepth.value = target.depthTexture;
    this.drawVelocity(renderer, scene, camera);

    camera.projectionMatrix.copy(this.savedProjection);
    camera.projectionMatrixInverse.copy(this.savedInverse);

    // --- occlusion
    const occlude = this.passes.occlude.u;
    (occlude.uFocal.value as Vector2).set(p[0], p[5]);
    this.sun.copy(g.uSunDirection.value);
    const up = Math.min(1, Math.max(0, (this.sun.y - 0.01) / 0.1));
    occlude.uSunUp.value = up;
    occlude.uPhase.value = index % 8;
    (occlude.uSunView.value as Vector3).copy(this.sun).transformDirection(camera.matrixWorldInverse);
    this.draw(renderer, this.passes.occlude, this.occlusionRaw);
    this.draw(renderer, this.passes.smooth, this.occlusion);

    // --- temporal
    const temporal = this.passes.temporal.u;
    const into = this.history[index % 2];
    temporal.tScene.value = target.texture;
    temporal.tHistory.value = this.history[1 - (index % 2)].texture;
    temporal.uHistoryValid.value = this.hasHistory ? 1 : 0;
    temporal.uStill.value = still;
    this.draw(renderer, this.passes.temporal, into);

    // --- motion blur
    const motion = this.passes.motion.u;
    motion.tResolved.value = into.texture;
    motion.uShutter.value =
      still || !this.hasPrevious || this.calmMotion?.matches ? 0 : shutterFraction(frameDt);
    this.draw(renderer, this.passes.motion, this.resolved);

    this.drawNotation(renderer, scene, camera, target);

    // --- shafts
    const lit = this.drawShafts(renderer, camera, up);
    (this.composite!.u.uShaftColor.value as Color)
      .copy(g.uSunColor.value)
      .multiplyScalar(lit * SHAFT_STRENGTH);

    this.finish(renderer, this.resolved!);

    this.before.copy(this.now);
    this.hasPrevious = true;
    this.hasHistory = true;
    this.write = 1 - this.write;
  }

  /** The staff and its notes, sharp, over the picture and behind the world. */
  private drawNotation(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    from: WebGLRenderTarget,
  ): void {
    notationUniforms.uSceneDepth.value = from.depthTexture;
    notationUniforms.uSceneDepthRow.value.copy(this.depthRow);
    notationUniforms.uNotationSize.value.set(this.resolved!.width, this.resolved!.height);
    notationUniforms.uNotationOver.value = 1;
    const mask = camera.layers.mask;
    const autoClear = renderer.autoClear;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.autoClear = false;
    renderer.shadowMap.autoUpdate = false;
    camera.layers.set(NOTATION_LAYER);
    renderer.setRenderTarget(this.resolved);
    renderer.render(scene, camera);
    camera.layers.mask = mask;
    camera.layers.enable(NOTATION_LAYER);
    renderer.autoClear = autoClear;
    renderer.shadowMap.autoUpdate = shadows;
    notationUniforms.uNotationOver.value = 0;
  }

  /** Bloom from the finished picture, then the display transform. */
  private finish(renderer: WebGLRenderer, source: WebGLRenderTarget): void {
    const down = this.passes.down.u;
    let from = source;
    this.bloom.forEach((level, i) => {
      down.tSource.value = from.texture;
      (down.uTexel.value as Vector2).set(1 / from.width, 1 / from.height);
      down.uThreshold.value = i === 0 ? BLOOM_THRESHOLD : 0;
      this.draw(renderer, this.passes.down, level);
      from = level;
    });
    const up = this.passes.up.u;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    for (let i = this.bloom.length - 1; i > 0; i--) {
      up.tSource.value = this.bloom[i].texture;
      (up.uTexel.value as Vector2).set(0.5 / this.bloom[i].width, 0.5 / this.bloom[i].height);
      this.draw(renderer, this.passes.up, this.bloom[i - 1]);
    }
    renderer.autoClear = autoClear;
    this.composite!.u.tScene.value = source.texture;
    this.draw(renderer, this.composite!, null);
  }

  private draw(renderer: WebGLRenderer, pass: ScreenPass, target: WebGLRenderTarget | null): void {
    renderer.setRenderTarget(target);
    renderer.render(pass.scene, this.screen);
  }

  /**
   * Find what moved by itself since last frame and write its screen motion.
   * Instanced scatter never moves after placement, and wind sway is small
   * enough for the temporal pass's own clamp, so both are left to the camera.
   */
  private drawVelocity(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    let count = 0;
    this.velocityFrame++;
    scene.traverseVisible((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh || (mesh as unknown as InstancedMesh).isInstancedMesh) return;
      const material = mesh.material as Material;
      if (Array.isArray(material) || material.transparent || !material.depthWrite) return;
      const known = this.lastWorld.get(mesh);
      if (!known) {
        this.lastWorld.set(mesh, { matrix: mesh.matrixWorld.clone(), seen: this.velocityFrame });
        return;
      }
      const last = known.matrix;
      // Out of the picture last frame (a hidden creature, put down somewhere
      // new): where it was then is not motion.
      const fresh = known.seen !== this.velocityFrame - 1;
      known.seen = this.velocityFrame;
      if (fresh) {
        last.copy(mesh.matrixWorld);
        return;
      }
      if (last.equals(mesh.matrixWorld)) return;
      const standIn = this.standIns[count] ?? this.addStandIn();
      standIn.geometry = mesh.geometry;
      standIn.frustumCulled = mesh.frustumCulled;
      standIn.matrixWorld.copy(mesh.matrixWorld);
      this.standInBefore[count].copy(last);
      last.copy(mesh.matrixWorld);
      count++;
    });
    this.standIns.forEach((standIn, i) => {
      standIn.visible = i < count;
    });
    // Always cleared: last frame's movers may be standing still now.
    renderer.setRenderTarget(this.velocity);
    renderer.getClearColor(this.clearColor);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    if (count > 0) renderer.render(this.movers, camera);
    else renderer.clear(true, false, false);
    renderer.setClearColor(this.clearColor, alpha);
  }
  private readonly clearColor = new Color();

  private addStandIn(): Mesh {
    const before = new Matrix4();
    const material = this.velocityMaterial!;
    const mesh = new Mesh(new BufferGeometry(), material);
    mesh.matrixAutoUpdate = false;
    mesh.matrixWorldAutoUpdate = false;
    mesh.onBeforeRender = () => {
      material.uniforms.uModelBefore.value = before;
      material.uniformsNeedUpdate = true;
    };
    this.standIns.push(mesh);
    this.standInBefore.push(before);
    this.movers.add(mesh);
    return mesh;
  }

  /** Returns how strongly to add the shafts; 0 means the pass was skipped. */
  private drawShafts(renderer: WebGLRenderer, camera: PerspectiveCamera, sunUp: number): number {
    if (sunUp <= 0) return 0;
    const facing = this.sun.dot(this.forward);
    if (facing < 0.2) return 0;
    const at = this.sun.clone().multiplyScalar(500).add(this.position).project(camera);
    const off = Math.max(Math.abs(at.x), Math.abs(at.y));
    const strength = 1 - Math.min(1, Math.max(0, (off - 1) / 0.35));
    if (strength <= 0) return 0;
    (this.passes.shafts.u.uSunUv.value as Vector2).set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5);
    this.draw(renderer, this.passes.shafts, this.shafts);
    return strength * sunUp;
  }

  /**
   * Task 263: link every program the first frame will need before it is
   * drawn. Programs are keyed by whether they draw to a target (no tone
   * mapping, linear output) or to the canvas, so the scene and the inner
   * passes compile with a target bound and the composite against the canvas.
   */
  compileAsync(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): Promise<unknown> {
    if (!this.enabled || !this.composite) return renderer.compileAsync(scene, camera);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.scenes[0]);
    const jobs: Promise<unknown>[] = [renderer.compileAsync(scene, camera)];
    for (const pass of Object.values(this.passes)) {
      jobs.push(renderer.compileAsync(pass.scene, this.screen));
    }
    renderer.setRenderTarget(null);
    jobs.push(renderer.compileAsync(this.composite.scene, this.screen));
    renderer.setRenderTarget(previous);
    return Promise.all(jobs);
  }

  dispose(): void {
    const targets = [
      ...this.scenes, ...this.history, ...this.bloom,
      this.velocity, this.occlusionRaw, this.occlusion, this.resolved, this.shafts,
    ];
    for (const target of targets) {
      target?.depthTexture?.dispose();
      target?.dispose();
    }
    this.lut?.dispose();
    for (const pass of Object.values(this.passes)) pass.material.dispose();
    this.composite?.material.dispose();
    this.velocityMaterial?.dispose();
  }
}
