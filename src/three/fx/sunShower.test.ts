import { describe, expect, it } from 'vitest';
import { sunShower } from './Particles';

// Task 309: the sun-shower meeting's rain falls as thin, fast, warm streaks.
describe('sunShower', () => {
  const o = sunShower(420);

  it('draws streaks, not motes: tall and narrow', () => {
    expect(o.aspect).toBeGreaterThan(8);
    // The tallest streak (size x 1.4 x aspect) stays under a metre.
    expect(o.size * 1.4 * (o.aspect ?? 1)).toBeLessThan(1);
    expect(o.size).toBeLessThan(0.08);
  });

  it('falls fast and straight', () => {
    expect(o.fall).toBeGreaterThan(4);
    expect(o.wanderY).toBe(0);
    expect(o.wander).toBeLessThan(0.1);
  });

  it('falls on the bard: the box reaches the road and over his head', () => {
    const c = o.centreY ?? 0;
    expect(c - o.extent.y).toBeLessThanOrEqual(0);
    expect(c + o.extent.y).toBeGreaterThan(2.5);
  });

  it('is light, not a storm: normal-blended, thin, warm', () => {
    expect(o.additive).toBe(false);
    expect(o.peak).toBeLessThan(0.7);
    const r = (o.color >> 16) & 0xff;
    const b = o.color & 0xff;
    expect(r).toBeGreaterThanOrEqual(b);
  });

  it('fades before it scratches the lens', () => {
    expect(o.nearFade).toBeGreaterThanOrEqual(2);
  });
});
