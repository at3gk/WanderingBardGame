/**
 * The application shell: renderer, frame loop, resize, quality tiers.
 *
 * Deliberately thin. It owns exactly the things that must be owned once —
 * the WebGL context, the clock, the sun, the shared painterly uniforms —
 * and knows nothing about the road, the bard, or the song. Everything else
 * plugs in as a `Stage`.
 *
 * The frame loop is fixed-step for simulation and interpolated for
 * rendering. A rhythm game cannot have its timing wander with the frame
 * rate, and this one has to feel identical on a 60 Hz phone and a 120 Hz
 * tablet.
 */

import {
  ACESFilmicToneMapping,
  Clock,
  Color,
  DirectionalLight,
  BoxGeometry,
  InstancedMesh,
  Mesh,
  type Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createFoliageMaterial, createPainterlyGlobals, createPainterlyMaterial, type PainterlyGlobals } from './painterly';
import { FinishingPass, type LateScenery } from './finishing';
import { DetailMaker } from './render/detailMaps';
import { ENV_MAX_LOD, EnvironmentLight } from './render/environment';
import { FigureShadow, snapToTexels, SunShadowClock } from './render/figureShadow';
import { NOTATION_LAYER } from './render/notationPass';
import { POST_BY_TIER } from './render/postSettings';
import { computeFixedSteps, FIXED_STEP_MS } from './fixedStep';
import { FramePace, type Looking } from './framePace';
import { bootMark } from '../core/bootMarks';
import { settleWithin, type Settled } from '../core/settle';

/**
 * The longest the boot waits for the shader warm-up before it starts the
 * loop anyway (task 263). Generous next to the ~0.9 s the phone profile's
 * first draw spent linking, and short enough that a driver that never
 * reports ready costs a moment, not the road.
 */
export const WARM_UP_TIMEOUT_MS = 2500;

/** The grain of all but the ground is made from this frame on (run 506), this long in each. */
const DETAIL_FROM_FRAME = 4;
const DETAIL_BUDGET_MS = 4;
/** Seconds for it to come up once it is made, so that nothing pops. */
const DETAIL_EASE_S = 1.2;

/** Anything the app can run. Stages own their own content and disposal. */
export interface Stage {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** The sky to light the world from, without its sun disc. */
  readonly envDome?: Mesh;
  /** Everything that walks, for the close shadow map (render/figureShadow.ts). */
  readonly figures?: Object3D;
  /** What the road does without until the first note can be tapped (lateStart.ts). */
  readonly late?: LateScenery;
  /** How much the picture matters just now (framePace.ts). Absent: moving. */
  readonly looking?: Looking;
  /** Set on every step of a frame but the first: a slow phone catching up, so put big jobs off. */
  catchingUp?: boolean;
  /** Fixed-step simulation. `dt` is always `FIXED_STEP_MS / 1000`. */
  update(dt: number, elapsed: number): void;
  /** Per-frame, post-simulation. Camera smoothing and anything visual-only. */
  render?(alpha: number, frameDt: number): void;
  resize?(width: number, height: number): void;
  dispose?(): void;
}

/**
 * Quality tiers. Picked once at boot from a cheap capability probe and
 * then *never* changed automatically mid-session: a game that silently
 * drops its own foliage density while you are looking at it is worse than
 * one that is honestly a bit slower.
 */
export type QualityTier = 'low' | 'medium' | 'high';

export interface QualitySettings {
  tier: QualityTier;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  /** Multiplier on instanced scatter counts. */
  foliageDensity: number;
  /** Multiplier on particle budgets. */
  particleDensity: number;
  /** How far the world is drawn, in metres. */
  viewDistance: number;
}

/**
 * Everything the tier decision reads, gathered in one bag so the decision
 * itself can be a pure function with a test for every device family
 * (task 174). The real values come from `readProbe`; tests hand in
 * fixtures.
 */
export interface CapabilityProbe {
  dpr: number;
  cores: number;
  /** navigator.deviceMemory — Chromium-only; WebKit never reports it. */
  memory: number | null;
  coarse: boolean;
  userAgent: string;
  /** iPadOS 13+ masquerades as a Mac; touch points are how it shows. */
  maxTouchPoints: number;
  /** `'gpu' in navigator` — Safari 17+/recent hardware when true on WebKit. */
  hasWebGPU: boolean;
  /** The graphics chip's own name, where the browser says (Android does). */
  gpu?: string;
}

function readProbe(gl?: WebGLRenderingContext | WebGL2RenderingContext): CapabilityProbe {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  return {
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    cores: nav?.hardwareConcurrency || 4,
    memory: (nav as unknown as { deviceMemory?: number })?.deviceMemory ?? null,
    coarse:
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)').matches
        : false,
    userAgent: nav?.userAgent ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    hasWebGPU: !!nav && 'gpu' in nav,
    gpu: gl ? gpuName(gl) : '',
  };
}

function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') : '';
  } catch {
    return '';
  }
}

/**
 * Chips in the cheapest Android phones. Many come with eight cores and 4 GB,
 * so nothing else here tells them from a good phone (run 440). Only ones far
 * below the middle: a chip that might manage gets the better picture, and
 * `noteStruggle` corrects it if it does not.
 */
export function isEntryGpu(gpu: string): boolean {
  if (/PowerVR|Mali-T\d|Mali-4\d\d|Mali-G(31|51|52)\b/i.test(gpu)) return true;
  const adreno = /Adreno\D*(\d{3})\b/i.exec(gpu);
  // Four digits is a laptop's Adreno; 5xx includes the once-fast 530 and 540.
  return !!adreno && (Number(adreno[1]) <= 512 || (Number(adreno[1]) >= 600 && Number(adreno[1]) <= 612));
}

/**
 * This device was once too slow for the picture `Auto` gave it, measured over
 * 40 s of walking at under 24 frames a second (framePace.ts). Read at the next
 * boot and never in the middle of a walk; a tier chosen by hand beats it.
 */
export const STRUGGLED_KEY = 'wb.quality.struggled.v1';

export function hasStruggled(): boolean {
  try {
    return storage()?.getItem(STRUGGLED_KEY) === '1';
  } catch {
    return false;
  }
}

export function noteStruggle(): void {
  try {
    storage()?.setItem(STRUGGLED_KEY, '1');
  } catch {
    // It will be measured again next time.
  }
}

/**
 * A hand-picked tier from a future campfire/title-card toggle (ROADMAP task
 * 192, piece 1 — mobile-friendly.md recommendation 6). `detectQuality()`
 * silently re-running the probe every boot is the right default, but the
 * research is explicit that a *hand* toggle is the honest tool for the
 * devices this game will actually meet — deviceMemory's absence on every
 * Apple engine already means an old iPad and a new one both read 'medium',
 * and only a real playtest can tell the two apart. No mid-session
 * auto-degradation, per the same research: this is read once at boot,
 * exactly like the probe it can override.
 *
 * Deliberately its own top-level key rather than riding a bookmark's — see
 * `profiles.ts`'s header on why per-player data is bookmark-keyed and a
 * device's own hardware is not: two bookmarks on one iPad share one GPU.
 */
export const QUALITY_OVERRIDE_KEY = 'wb.quality.v1';

/** Matches the storage wrapper idiom in scaffoldStorage.ts / profiles.ts. */
function storage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

/** The stored override, or null when nothing was ever chosen (or storage is unavailable/unreadable). */
export function loadQualityOverride(): QualityTier | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(QUALITY_OVERRIDE_KEY);
    return raw === 'low' || raw === 'medium' || raw === 'high' ? raw : null;
  } catch {
    return null;
  }
}

/** Choose a tier by hand, or pass `null` to go back to auto-detection. */
export function saveQualityOverride(tier: QualityTier | null): void {
  const store = storage();
  if (!store) return;
  try {
    if (tier === null) store.removeItem(QUALITY_OVERRIDE_KEY);
    else store.setItem(QUALITY_OVERRIDE_KEY, tier);
  } catch {
    // Quota or private browsing: the choice quietly doesn't stick, and the
    // game boots on whatever the probe decides — the same kind failure
    // every other storage write in this codebase falls back to.
  }
}

/**
 * Which tier a device gets (task 174). The old rule read
 * `deviceMemory ?? 4` — but deviceMemory is Chromium-only, so every
 * Apple device fell through the default and every iPad landed 'medium',
 * old and new alike, with the 'low' tier effectively unreachable on the
 * family this game is built for.
 *
 * What WebKit actually offers, and what it refuses: the GPU string is
 * privacy-gated and reads "Apple GPU" on every iOS device (the reason
 * nothing here reads it — the task's own suggested fix, refuted by the
 * code it would replace); deviceMemory never exists. The honest signals
 * are the ones Apple ties to hardware anyway: the *OS major version* in
 * the UA (an iPad stuck on iOS 12 is an old iPad, because Apple stops
 * updating old hardware) and *WebGPU's presence* (Safari 17+, which only
 * runs on hardware comfortably able to draw this game). An iPadOS 13+
 * device reports a Macintosh UA — `maxTouchPoints > 1` is the tell.
 */
export function tierFor(probe: CapabilityProbe): QualityTier {
  const appleTouch =
    /iPad|iPhone|iPod/.test(probe.userAgent) ||
    (/Macintosh/.test(probe.userAgent) && probe.maxTouchPoints > 1);

  if (appleTouch) {
    // "OS 12_5" in iPhone/iPad UAs; "Version/17.4" when masquerading.
    const os = /OS (\d+)_/.exec(probe.userAgent);
    const safari = /Version\/(\d+)/.exec(probe.userAgent);
    const major = os ? Number(os[1]) : safari ? Number(safari[1]) : null;
    if (major !== null && major < 15) return 'low';
    // Every other Apple touch device — including WebGPU-era iPads that
    // could plausibly take 'high' — stays 'medium' until the scene is
    // measured on real hardware (the task's re-measure half, which a
    // desktop's headless GL cannot answer; flagged in STATE).
    return 'medium';
  }

  // Chromium and friends: the original heuristics, with the honest
  // fallback — an ABSENT deviceMemory on a non-Apple engine reads as 4,
  // exactly as before.
  const memory = probe.memory ?? 4;
  if (probe.coarse && (probe.cores <= 4 || memory <= 3 || isEntryGpu(probe.gpu ?? ''))) return 'low';
  if (probe.coarse || probe.cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export function detectQuality(
  probe: CapabilityProbe = readProbe(),
  override: QualityTier | null = loadQualityOverride(),
): QualitySettings {
  const dpr = probe.dpr;
  const tier = override ?? (hasStruggled() ? 'low' : tierFor(probe));

  const byTier: Record<QualityTier, QualitySettings> = {
    low: {
      tier: 'low',
      pixelRatio: Math.min(dpr, 1.5),
      // Genuinely low (task 174): no shadow map at all. The sun's shadow
      // pass was the one renderer-wide cost the old 'low' tier still
      // paid, and the bard keeps his grounding without it — the contact
      // shadow (task 179) is a textured disc, not a shadow map.
      shadows: false,
      shadowMapSize: 0,
      foliageDensity: 0.45,
      particleDensity: 0.5,
      viewDistance: 180,
    },
    medium: {
      tier: 'medium',
      pixelRatio: Math.min(dpr, 2),
      shadows: true,
      shadowMapSize: 2048,
      foliageDensity: 0.75,
      particleDensity: 0.8,
      viewDistance: 240,
    },
    high: {
      tier: 'high',
      pixelRatio: Math.min(dpr, 2),
      shadows: true,
      shadowMapSize: 2048,
      foliageDensity: 1,
      particleDensity: 1,
      viewDistance: 300,
    },
  };
  return byTier[tier];
}

export class App {
  readonly renderer: WebGLRenderer;
  readonly globals: PainterlyGlobals;
  readonly quality: QualitySettings;
  /**
   * The one shadow-casting light in the world. Stages move it; nobody adds
   * a second, because two shadow-casting directionals is both a doubled
   * shadow-map cost and an instant tell that the lighting is fake.
   */
  readonly sun: DirectionalLight;
  /** Task 168: every frame leaves through this — see finishing.ts. */
  readonly finishing: FinishingPass;
  /** The live HDR capture of the sky that lights every material. */
  readonly environment: EnvironmentLight;

  /** Makes the surfaces' grain once a note can be tapped; null when it is all there. */
  private detail: DetailMaker | null;

  /** Null on the tier without shadow maps. */
  private readonly figureShadow: FigureShadow | null;
  private readonly sunShadowClock = new SunShadowClock();

  private stage: Stage | null = null;
  private readonly clock = new Clock();
  private accumulatorMs = 0;
  private elapsedMs = 0;
  private frameHandle = 0;
  private running = false;
  private readonly host: HTMLElement;
  private readonly onResize = () => this.resize();
  private readonly onVisibility = () => {
    // Coming back from a backgrounded tab: throw away the wall-clock gap so
    // the accumulator doesn't try to simulate it. Idle progress that
    // *should* accrue while away is credited by the idle system from real
    // timestamps, not by replaying frames.
    if (!document.hidden) {
      this.clock.getDelta();
      this.pace.interrupted();
      this.lastTickMs = null;
    }
  };

  constructor(host: HTMLElement, chosen?: QualitySettings) {
    this.host = host;

    this.renderer = new WebGLRenderer({
      // Only the composite's one triangle reaches the canvas; edges are the
      // temporal pass's job (finishing.ts).
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      // The sky is a full-screen gradient drawn every frame, so there is
      // never anything to preserve and never a reason to read back.
      preserveDrawingBuffer: false,
      stencil: false,
    });
    const quality = chosen ?? detectQuality(readProbe(this.renderer.getContext()));
    this.quality = quality;
    this.renderer.setPixelRatio(quality.pixelRatio);
    this.renderer.outputColorSpace = SRGBColorSpace;
    // ACES compresses the highlights on the sun-facing bands so a bright
    // dawn doesn't clip to white paper. The exposure is pulled slightly
    // above 1 to keep the midtones from going muddy after that compression.
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = quality.shadows;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.setClearColor(new Color(0x9fc6e8), 1);

    host.appendChild(this.renderer.domElement);

    this.globals = createPainterlyGlobals();
    this.finishing = new FinishingPass(this.renderer, POST_BY_TIER[quality.tier], this.globals);

    this.environment = new EnvironmentLight(this.renderer);
    this.globals.uEnvMap.value = this.environment.texture;
    this.globals.uEnvMaxLod.value = ENV_MAX_LOD;
    const { anisotropy, detailReachM } = POST_BY_TIER[quality.tier];
    this.detail = new DetailMaker(
      Math.min(anisotropy, this.renderer.capabilities.getMaxAnisotropy()),
    );
    this.globals.uDetailReach.value = detailReachM;

    this.figureShadow = quality.shadows ? new FigureShadow(this.globals) : null;
    this.renderer.shadowMap.autoUpdate = false;

    this.sun = new DirectionalLight(0xffffff, 1);
    this.sun.castShadow = quality.shadows;
    this.sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    // How far shadows reach, and what it costs.
    //
    // This was 42 metres, on the reasoning that a tight ortho frustum buys
    // crisp shadows from a 2K map and the road only needs shadows near the
    // bard. The second half of that is wrong. Forty-two metres is roughly
    // the bard and the grass immediately around him: everything from the
    // first row of shrubs outward — the whole treeline, every rock, the
    // stones on the ridge road — sat on the ground without touching it, and
    // a low-poly landscape whose mid-ground casts nothing reads as props
    // arranged on a plane rather than as one place. Contact is what welds
    // them together, and the mid-ground is where the eye actually goes.
    //
    // 110 metres covers out to about where the fog takes over. The texel
    // goes from four centimetres to eleven, so the bard's own contact
    // shadow is softer than it was; that is the trade and it is worth it,
    // because a soft shadow under one character costs far less than no
    // shadow under a hundred trees. The alternative was a second cascade,
    // which means a second shadow-casting light — two shadow maps to
    // sample in every painterly material, and a seam where they meet.
    const extent = 110;
    this.sun.shadow.camera.left = -extent;
    this.sun.shadow.camera.right = extent;
    this.sun.shadow.camera.top = extent;
    this.sun.shadow.camera.bottom = -extent;
    this.sun.shadow.camera.near = 1;
    // Deep enough that a caster near the far corner of the widened frustum
    // is still in front of the near plane when the sun rakes in low.
    this.sun.shadow.camera.far = 400;
    // Normal bias rather than constant bias: it scales with the surface's
    // angle to the light, which is what stops raking dawn light from
    // shadow-acneing every blade of grass.
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.bias = -0.0004;

    this.linkEarly();

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /**
   * Hand the browser the world's three big shader programs now, so that it
   * links them while the road is being built instead of after (run 506).
   * Nothing here waits. The real materials find them by their text, so these
   * must be made the way those are: `links` in first-tap.mjs goes up if not.
   */
  private linkEarly(): void {
    const scene = new Scene();
    scene.add(this.sun);
    const shape = new BoxGeometry();
    const thing = createPainterlyMaterial(this.globals);
    // What grows on the road is seen from both sides.
    const many = new InstancedMesh(shape, createFoliageMaterial(this.globals), 1);
    many.setColorAt(0, new Color());
    const ground = createPainterlyMaterial(this.globals, { surface: 'soil', vertexColors: true, groundTones: 1 });
    scene.add(new Mesh(shape, ground), new Mesh(shape, thing), many);
    this.finishing.compileFor(this.renderer, scene, new PerspectiveCamera());
  }

  setStage(stage: Stage): void {
    if (this.stage && this.stage !== stage) this.stage.dispose?.();
    this.stage = stage;
    stage.camera.layers.enable(NOTATION_LAYER);
    if (stage.envDome) this.environment.setDome(stage.envDome, this.quality.shadows);
    this.finishing.setLateScenery(stage.late ?? null);
    this.globals.uEnvAmount.value = stage.envDome && this.environment.enabled ? 1 : 0;
    // The sun belongs to the app but has to live in whichever scene graph is
    // currently being rendered, along with its target.
    stage.scene.add(this.sun);
    stage.scene.add(this.sun.target);
    this.resize();
  }

  get currentStage(): Stage | null {
    return this.stage;
  }

  /** Frames drawn so far; the first few are boot-marked (task 261). */
  private framesDrawn = 0;

  /**
   * Task 263: compile the current stage's shaders before the first frame,
   * so the first draw does not sit on 21 program links. Never rejects and
   * never waits longer than `timeoutMs`: a warm-up that hangs or fails
   * just means the first frame compiles whatever is left, as it always did.
   *
   * Only where the browser has KHR_parallel_shader_compile. Without it the
   * links still happen at the first draw (three fetches uniforms there,
   * which waits on the link), so warming up first only adds the JS half of
   * program setup in front of a frame that pays the rest anyway: headless
   * SwiftShader measured warm 0.23-0.33 s with frame 1 barely faster.
   */
  warmUp(timeoutMs = WARM_UP_TIMEOUT_MS): Promise<Settled | 'skipped'> {
    const stage = this.stage;
    if (!stage || !this.renderer.extensions.has('KHR_parallel_shader_compile')) {
      return Promise.resolve('skipped');
    }
    const settled = settleWithin(
      () => this.finishing.compileAsync(this.renderer, stage.scene, stage.camera),
      timeoutMs,
    );
    // While the browser links: that wait is there anyway.
    this.grainGround();
    return settled;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.pace.interrupted();
    this.lastTickMs = null;
    const tick = (nowMs: number) => {
      this.frameHandle = requestAnimationFrame(tick);
      const due = this.pace.due(nowMs, this.stage?.looking ?? 'moving');
      if (due === 'wait') return;
      // The screen's own time, not when this callback got its turn: the
      // second wobbles by milliseconds on a busy phone.
      const dt = this.lastTickMs === null ? 0 : (nowMs - this.lastTickMs) / 1000;
      this.lastTickMs = nowMs;
      this.frame(dt, due === 'draw' || this.redraw);
      if (this.pace.struggling && !this.struggleNoted) {
        this.struggleNoted = true;
        if (this.quality.tier !== 'low' && loadQualityOverride() === null) noteStruggle();
      }
    };
    this.frameHandle = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
  }

  /** What `Auto` would draw at the next start, whatever is chosen by hand. */
  get autoTier(): QualityTier {
    return detectQuality(readProbe(this.renderer.getContext()), null).tier;
  }

  readonly pace = new FramePace();
  private lastTickMs: number | null = null;
  private struggleNoted = false;
  /** The canvas was cleared under a covering screen, and must not stay blank. */
  private redraw = false;

  private frame(frameDt = this.clock.getDelta(), draw = true): void {
    const stage = this.stage;
    if (!stage) return;

    const n = this.framesDrawn + 1;
    if (n <= 4) bootMark(`frame${n}-start`);
    const { steps, accumulatorMs } = computeFixedSteps(this.accumulatorMs, frameDt * 1000);
    this.accumulatorMs = accumulatorMs;

    for (let i = 0; i < steps; i++) {
      this.elapsedMs += FIXED_STEP_MS;
      stage.catchingUp = i > 0;
      stage.update(FIXED_STEP_MS / 1000, this.elapsedMs / 1000);
    }
    stage.catchingUp = false;
    if (n <= 4) bootMark(`frame${n}-update`);

    this.globals.uTime.value = this.elapsedMs / 1000;
    stage.render?.(this.accumulatorMs / FIXED_STEP_MS, frameDt);
    if (!draw) return;
    this.redraw = false;
    this.framesDrawn = n;
    if (n <= 4) bootMark(`frame${n}-prep`);
    this.lightFromSky();
    this.castShadows(frameDt);
    this.finishing.render(this.renderer, stage.scene, stage.camera);
    // The first draws are where every material's shader gets compiled.
    if (n <= 4) bootMark(`frame${n}-draw`);
    if (n === 1 && this.globals.uDetailGround.value === 0) this.grainGround();
    if (n >= DETAIL_FROM_FRAME) this.bringDetail(DETAIL_BUDGET_MS, frameDt / DETAIL_EASE_S);
  }

  /**
   * The ground is half of the first picture, so its grain is there before the
   * opening hat has faded off it (run 637): made while the shaders link, or else
   * right after the first frame, so that it never holds the first note up.
   */
  private grainGround(): void {
    if (!this.detail) return;
    this.globals.uDetailMap.value = this.detail.ground();
    this.globals.uDetailGround.value = 1;
  }

  /** Make a little more of the grain, or show a little more of it. */
  private bringDetail(budgetMs: number, more: number): void {
    if (!this.detail) return;
    const { uDetailAmount } = this.globals;
    if (!this.detail.work(budgetMs)) return;
    uDetailAmount.value = Math.min(1, uDetailAmount.value + Math.min(more, 0.1));
    if (uDetailAmount.value === 1) this.detail = null;
  }

  /**
   * Draw one frame through the full pipeline. Anything that renders
   * explicitly and then reads the canvas back (the pressed postcard) must
   * come through here, or it captures the ungraded scene — a postcard that
   * doesn't match the screen it was pressed from.
   *
   * It is a still: nothing of earlier frames is in it, so a tool that hides
   * an object and reads back sees it gone. More `samples` buy smoother edges.
   */
  renderFrame(scene: Scene, camera: PerspectiveCamera, samples = 1): void {
    if (this.detail) {
      this.grainGround();
      this.detail.work(Infinity);
      this.globals.uDetailAmount.value = 1;
      this.detail = null;
    }
    this.lightFromSky();
    this.castShadows(0, true);
    this.finishing.render(this.renderer, scene, camera, samples);
  }

  /** Figures every frame, the standing world when its map is stale. */
  private castShadows(dt: number, force = false): void {
    if (!this.figureShadow || !this.stage) return;
    if (!this.sun.castShadow) {
      this.globals.uFigureFrame.value.x = 0;
      return;
    }
    const { figures } = this.stage;
    const changed = figures
      ? this.figureShadow.update(this.renderer, figures, this.sunTarget)
      : false;
    // Without a figures group anything may be moving, so redraw every time.
    const now = force || changed || !figures;
    if (!this.sunShadowClock.due(this.sunTarget, this.globals.uSunDirection.value, dt, now)) return;
    // Far enough back that the widened shadow frustum's near plane clears
    // the tallest thing on the road even with the sun near the horizon.
    const { heldDirection } = this.sunShadowClock;
    const { camera, mapSize } = this.sun.shadow;
    const at = this.sun.target.position.copy(this.sunTarget);
    snapToTexels(at, heldDirection, (camera.right - camera.left) / mapSize.x);
    this.sun.position.copy(at).addScaledVector(heldDirection, 170);
    this.sun.target.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate = true;
  }
  private readonly sunTarget = new Vector3();

  private lightFromSky(): void {
    this.environment.update(
      this.renderer,
      this.globals.uSkyColor.value,
      this.globals.uHorizonColor.value,
    );
  }

  resize(): void {
    const width = this.host.clientWidth || window.innerWidth;
    const height = this.host.clientHeight || window.innerHeight;
    // `updateStyle` left at its default of true, and this matters far more
    // than it looks. setSize's third argument suppresses three writing
    // canvas.style.width/height, which is only correct if CSS sizes the
    // canvas instead — and index.html's stylesheet only sets `display:
    // block` on it. With the style never written, the canvas lays out at
    // its *drawing buffer* size, which is CSS size times the device pixel
    // ratio. On any phone or retina display that is a canvas twice the
    // width and height of the viewport, of which the player sees the
    // top-left quarter.
    //
    // It went unnoticed for a while because it is invisible at ratio 1 —
    // the desktop shader check never saw it, and the screenshot tool, which
    // shoots at ratio 2, was quietly cropping every frame it took. A whole
    // round of art critique was made against quarter-frames as a result.
    this.renderer.setSize(width, height);
    this.redraw = true;
    this.finishing.setSize(width, height, this.renderer.getPixelRatio());
    const stage = this.stage;
    if (stage) {
      stage.camera.aspect = width / Math.max(1, height);
      stage.camera.updateProjectionMatrix();
      stage.resize?.(width, height);
    }
  }

  /** Say where the sun's shadows are needed; castShadows does the rest. */
  aimSunAt(target: Vector3): void {
    this.sunTarget.copy(target);
  }

  dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.stage?.dispose?.();
    this.finishing.dispose();
    this.environment.dispose();
    this.figureShadow?.dispose();
    this.globals.uDetailMap.value?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
