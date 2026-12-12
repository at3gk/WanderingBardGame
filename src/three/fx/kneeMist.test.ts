import { describe, expect, it } from 'vitest';
import { kneeMist } from './Particles';

// Task 308: the knee-mist meeting's mist lies at the knee and is thin.
describe('kneeMist', () => {
  const o = kneeMist(110);
  // The shader scales each quad by 0.6-1.4 of `size` (see VERTEX).
  const halfHeight = (o.size * 1.4 * (o.aspect ?? 1)) / 2;
  const centre = o.centreY ?? 0;

  it('never bobs, so the ground cannot cut a quad into a hard line', () => {
    expect(o.wanderY).toBe(0);
    // The biggest quad's bottom edge sits at the road, not under it.
    expect(centre - o.extent.y - halfHeight).toBeGreaterThan(-0.05);
  });

  it('lies at knee height: the biggest quad tops out below a walker\'s waist', () => {
    expect(centre + o.extent.y + halfHeight).toBeLessThan(1.1);
  });

  it('is soft and thin: no bright core, each quad well under half alpha', () => {
    expect(o.core).toBe(0);
    expect(o.additive).toBe(false);
    expect(o.peak).toBeLessThan(0.5);
  });

  it('lies flat and wide, not as round puffs', () => {
    expect(o.aspect).toBeLessThan(0.3);
    expect(o.size).toBeGreaterThan(2);
  });
});

describe('kneeMist near the lens', () => {
  it('fades out before it reaches the camera (~5 m behind the bard)', () => {
    expect(kneeMist(1).nearFade).toBeGreaterThanOrEqual(4);
  });
});
