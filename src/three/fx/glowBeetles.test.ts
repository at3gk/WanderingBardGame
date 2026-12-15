import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { fireflies, glowBeetles } from './Particles';

// Task 317: "Beetles come up out of the bracken with their small green
// lights, about one to a bar." Low, green, few, rising.
describe('glowBeetles', () => {
  const o = glowBeetles(28);
  const centre = o.centreY ?? 0;

  it('lives in the bracken: the box tops out below the bard\'s shoulder and starts at the ground', () => {
    expect(centre + o.extent.y).toBeLessThan(1.6);
    expect(centre - o.extent.y).toBeGreaterThanOrEqual(0);
  });

  it('comes up rather than drifting down or hanging', () => {
    expect(o.fall ?? 0).toBeLessThan(0);
  });

  it('is green, both colours, with no firefly yellow', () => {
    for (const hex of [o.color, o.colorAlt ?? o.color]) {
      const c = new Color(hex);
      expect(c.g).toBeGreaterThan(c.r * 1.4);
      expect(c.g).toBeGreaterThan(c.b * 1.4);
    }
  });

  it('is closer and lower than the dusk fireflies, so a phone sees it', () => {
    const f = fireflies(80);
    expect(o.extent.x).toBeLessThan(f.extent.x);
    expect(o.extent.z).toBeLessThan(f.extent.z);
    expect(centre).toBeLessThan(f.centreY ?? 0);
  });

  it('blinks, a light each, not a glow', () => {
    expect(o.blink ?? 0).toBeGreaterThan(0.3);
    expect(o.additive).toBe(true);
  });
});
