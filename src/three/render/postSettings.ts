/**
 * The post chain's decisions, kept free of three so they can be tested.
 */

export interface PostSettings {
  /**
   * Scene size over canvas size, each axis. Physically based shading costs
   * more per pixel than what it replaced, so phones shade fewer of them: the
   * temporal pass rebuilds the detail from its jittered frames, and on low
   * a single-frame anti-alias smooths what the upscale stretches.
   */
  renderScale: number;
  /** Temporal anti-aliasing and upscaling. Needs the depth texture. */
  temporal: boolean;
  /** Directions x steps of ambient occlusion, 0 = off. */
  aoSamples: number;
  /** Steps of the screen-space contact-shadow march, 0 = off. */
  contactSteps: number;
  /** Taps along the velocity vector, 0 = off. */
  motionBlurTaps: number;
  /** Levels in the bloom pyramid. */
  bloomLevels: number;
  /** Taps toward the sun for light shafts, 0 = off. */
  shaftTaps: number;
  /** Screen-space reflections on water. */
  reflections: boolean;
  /** Filtering of the material maps, and how far out they are read. */
  anisotropy: number;
  detailReachM: number;
}

/**
 * Low is the no-shadow-map tier: old iPads and the weakest phones. It keeps
 * everything that lives in the material (PBR, image-based light, haze) plus a
 * short bloom, and none of the passes that need depth.
 */
export const POST_BY_TIER: Record<'low' | 'medium' | 'high', PostSettings> = {
  low: {
    renderScale: 0.7,
    temporal: false, aoSamples: 0, contactSteps: 0, motionBlurTaps: 0,
    bloomLevels: 3, shaftTaps: 0, reflections: false, anisotropy: 1, detailReachM: 20,
  },
  medium: {
    renderScale: 0.72,
    temporal: true, aoSamples: 6, contactSteps: 6, motionBlurTaps: 4,
    bloomLevels: 4, shaftTaps: 8, reflections: true, anisotropy: 2, detailReachM: 35,
  },
  high: {
    renderScale: 0.8,
    temporal: true, aoSamples: 12, contactSteps: 12, motionBlurTaps: 8,
    bloomLevels: 5, shaftTaps: 16, reflections: true, anisotropy: 4, detailReachM: 60,
  },
};

/** How many sub-pixel positions the camera cycles through. */
export const JITTER_PHASES = 8;

function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

/** Sub-pixel camera offset for a frame, in pixels, each axis in -0.5..0.5. */
export function jitterAt(frame: number): [number, number] {
  const i = (((frame % JITTER_PHASES) + JITTER_PHASES) % JITTER_PHASES) + 1;
  return [halton(i, 2) - 0.5, halton(i, 3) - 0.5];
}

/** The virtual shutter: how long each picture is exposed for. */
export const SHUTTER_S = 1 / 110;

/**
 * Fraction of one frame's motion to smear. Tied to seconds, not frames, so a
 * 120 Hz tablet and a 30 fps phone show the same blur, and a hitch shows none.
 */
export function shutterFraction(frameDt: number): number {
  if (!(frameDt > 0) || frameDt > 0.1) return 0;
  return Math.min(1, SHUTTER_S / frameDt);
}

/**
 * Whether the camera moved too far for last frame's picture to mean anything:
 * a scene cut, a posed shot, a stage change.
 */
export function isCameraCut(movedM: number, forwardDot: number): boolean {
  return movedM > 2.5 || forwardDot < 0.9;
}
