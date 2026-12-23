import { describe, expect, it } from 'vitest';
import {
  bloomChain,
  isCameraCut,
  jitterFor,
  JITTER_LENGTH,
  POST_BY_TIER,
  postSettingsFor,
} from './settings';

describe('post settings', () => {
  it('keeps the low tier free of history, depth reads and MSAA', () => {
    const low = POST_BY_TIER.low;
    expect(low.temporal).toBe(false);
    expect(low.samples).toBe(0);
    expect(low.occlusionSamples + low.contactSteps + low.reflectionSteps + low.motionBlurSamples).toBe(0);
  });

  it('never asks more of a phone than of a desktop', () => {
    const { medium, high } = POST_BY_TIER;
    for (const key of Object.keys(medium) as (keyof typeof medium)[]) {
      expect(Number(medium[key]), key).toBeLessThanOrEqual(Number(high[key]));
    }
  });

  it('drops motion blur, and only that, for reduced motion', () => {
    expect(postSettingsFor('high', true)).toEqual({ ...POST_BY_TIER.high, motionBlurSamples: 0 });
  });
});

describe('jitter', () => {
  it('stays inside the pixel, never repeats in a lap, and averages to its middle', () => {
    const seen = new Set<string>();
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < JITTER_LENGTH; i++) {
      const [x, y] = jitterFor(i);
      expect(Math.abs(x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(y)).toBeLessThanOrEqual(0.5);
      seen.add(`${x},${y}`);
      sx += x;
      sy += y;
    }
    expect(seen.size).toBe(JITTER_LENGTH);
    expect(Math.abs(sx / JITTER_LENGTH)).toBeLessThan(0.08);
    expect(Math.abs(sy / JITTER_LENGTH)).toBeLessThan(0.08);
  });
});

describe('camera cuts', () => {
  it('lets a walking camera keep its history and drops it on a jump or a whip', () => {
    // 3 m/s at 15 fps, the worst walk a slow phone could show.
    expect(isCameraCut(0.2, Math.cos(0.02))).toBe(false);
    expect(isCameraCut(5, 1)).toBe(true);
    expect(isCameraCut(0, Math.cos(1))).toBe(true);
  });
});

describe('bloom chain', () => {
  it('halves each level and never reaches nothing', () => {
    expect(bloomChain(100, 60, 3)).toEqual([[50, 30], [25, 15], [13, 8]]);
    for (const [w, h] of bloomChain(3, 3, 5)) expect(Math.min(w, h)).toBeGreaterThanOrEqual(2);
  });
});
