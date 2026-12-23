/**
 * Which post-processing each quality tier runs, and the pure maths behind it.
 *
 * Tiers follow App.ts: picked once at boot and never changed mid-session.
 */

import type { QualityTier } from '../App';

export interface PostSettings {
  /** MSAA samples on the scene target. */
  samples: number;
  /** Temporal anti-aliasing. Everything that needs history depends on it. */
  temporal: boolean;
  /** Read all eight neighbours in the resolve, or just the nearest four. */
  wideNeighbourhood: boolean;
  /** Screen-space occlusion and contact-shadow ray counts; 0 turns both off. */
  occlusionSamples: number;
  contactSteps: number;
  /** Samples along the velocity vector; 0 = no motion blur. */
  motionBlurSamples: number;
  bloomLevels: number;
  /** Screen-space ray steps for water; 0 = sky reflections only. */
  reflectionSteps: number;
  /** Samples in the low-sun light shafts; 0 = none. */
  shaftSamples: number;
}

/**
 * `medium` is every phone and tablet that is not old, so it is the one that
 * has to be cheap: TAA takes over from the 4x MSAA it used to run, which is
 * what pays for the rest. `low` keeps no history and no depth texture at all.
 */
export const POST_BY_TIER: Record<QualityTier, PostSettings> = {
  low: {
    samples: 0,
    temporal: false,
    wideNeighbourhood: false,
    occlusionSamples: 0,
    contactSteps: 0,
    motionBlurSamples: 0,
    bloomLevels: 3,
    reflectionSteps: 0,
    shaftSamples: 0,
  },
  medium: {
    samples: 0,
    temporal: true,
    wideNeighbourhood: false,
    occlusionSamples: 6,
    contactSteps: 6,
    motionBlurSamples: 5,
    bloomLevels: 4,
    reflectionSteps: 10,
    shaftSamples: 10,
  },
  high: {
    samples: 4,
    temporal: true,
    wideNeighbourhood: true,
    occlusionSamples: 10,
    contactSteps: 10,
    motionBlurSamples: 9,
    bloomLevels: 5,
    reflectionSteps: 20,
    shaftSamples: 20,
  },
};

/** A player who asked their device for less motion gets no motion blur. */
export function postSettingsFor(tier: QualityTier, reducedMotion: boolean): PostSettings {
  const base = POST_BY_TIER[tier];
  return reducedMotion ? { ...base, motionBlurSamples: 0 } : { ...base };
}

/** Radical inverse: the low-discrepancy sequence TAA jitters along. */
export function halton(index: number, base: number): number {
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

export const JITTER_LENGTH = 8;

/** Sub-pixel offset for a frame, in pixels, each axis within ±0.5. */
export function jitterFor(frame: number): [number, number] {
  const i = (frame % JITTER_LENGTH) + 1;
  return [halton(i, 2) - 0.5, halton(i, 3) - 0.5];
}

/** Sizes of the bloom chain, starting at half resolution and never below 2px. */
export function bloomChain(width: number, height: number, levels: number): [number, number][] {
  const out: [number, number][] = [];
  let w = width;
  let h = height;
  for (let i = 0; i < levels; i++) {
    w = Math.max(2, Math.round(w / 2));
    h = Math.max(2, Math.round(h / 2));
    out.push([w, h]);
  }
  return out;
}

/** Past these, last frame is a picture of somewhere else. */
export const CUT_DISTANCE_M = 1.5;
export const CUT_COS = Math.cos(0.35);

/**
 * Did the camera cut rather than move? History and motion blur are both wrong
 * across a cut: one ghosts the old view, the other smears between the two.
 */
export function isCameraCut(movedM: number, forwardDot: number): boolean {
  return movedM > CUT_DISTANCE_M || forwardDot < CUT_COS;
}
