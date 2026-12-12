import { describe, expect, it } from 'vitest';
import { seedFluffTide, sunShower, unseasonalSnow } from './Particles';

// Task 310: the unseasonal-snow meeting's flakes must read as snow, not as
// the seed-fluff meeting's tide and not as the sun-shower's rain.
describe('unseasonalSnow', () => {
  const o = unseasonalSnow(1100);
  const fluff = seedFluffTide(260);
  const rain = sunShower(900);

  it('is whiter than the fluff: no warm or green cast', () => {
    const channels = (c: number) => [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
    for (const c of [o.color, o.colorAlt ?? o.color]) {
      const [r, g, b] = channels(c);
      expect(Math.min(r, g, b)).toBeGreaterThanOrEqual(0xe8);
      // Blue at least as strong as red: cool white, never cream.
      expect(b).toBeGreaterThanOrEqual(r);
    }
  });

  it('falls steadily and slowly: faster than fluff, far slower than rain', () => {
    expect(o.fall ?? 0).toBeGreaterThan((fluff.fall ?? 0) * 3);
    expect(o.fall ?? 0).toBeLessThan(1.2);
    expect(o.fall ?? 0).toBeLessThan((rain.fall ?? 0) / 5);
  });

  it('drifts less sideways than fluff on the wind', () => {
    expect(o.wander ?? 0).toBeLessThan(fluff.wander ?? 0);
  });

  it('is denser than the fluff tide in the same kind of close box', () => {
    const vol = (e: { x: number; y: number; z: number }) => e.x * e.y * e.z;
    expect(o.count / vol(o.extent)).toBeGreaterThan(fluff.count / vol(fluff.extent));
  });

  it('falls on the bard: the box reaches the road and over his head', () => {
    const c = o.centreY ?? 0;
    expect(c - o.extent.y).toBeLessThanOrEqual(0);
    expect(c + o.extent.y).toBeGreaterThan(2.5);
  });

  it('flakes, not streaks or blots, and they fade before the lens', () => {
    expect(o.aspect ?? 1).toBe(1);
    expect(o.size).toBeLessThan(0.2);
    expect(o.additive).toBe(false);
    expect(o.nearFade ?? 0).toBeGreaterThanOrEqual(1.5);
  });
});
