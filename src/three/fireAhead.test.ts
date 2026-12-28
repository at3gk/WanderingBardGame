import { describe, expect, it } from 'vitest';
import { glanceToward } from './CameraRig';
import { generateRoad, sampleRoad } from '../core/road';
import { campfireLayout, hidesFire, roadOffset } from './scenes/campfireLayout';

const PHONE_HALF = 0.18;

describe('the camp seen from the road (M103)', () => {
  it('leaves the walk alone until the camp is near, then turns toward the fire', () => {
    expect(glanceToward(0.4, 90, PHONE_HALF)).toBeCloseTo(0);
    expect(glanceToward(0.01, 30, PHONE_HALF)).toBeCloseTo(0);
    expect(glanceToward(0.4, 15, PHONE_HALF)).toBeGreaterThan(0.3);
    expect(glanceToward(-0.4, 15, PHONE_HALF)).toBeCloseTo(-glanceToward(0.4, 15, PHONE_HALF));
    expect(glanceToward(1.4, 3, PHONE_HALF)).toBeLessThanOrEqual(0.8);
  });

  it('keeps tall things out of every line from the lane to the fire, and only those', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const road = generateRoad(seed, '2026-12-28');
      const stop = road.stops[road.stops.length - 1];
      expect(stop.kind).toBe('campfire');
      const { heading } = sampleRoad(road, stop.s);
      const { fire } = campfireLayout(stop.seed, heading);
      const fireU = roadOffset(fire.x, fire.z, heading);
      for (let from = 60; from > 5; from -= 5) {
        for (let k = 0; k <= 1; k += 0.1) expect(hidesFire(fireU, -from * (1 - k), fireU * k)).toBe(true);
      }
      expect(hidesFire(fireU, -30, -fireU * 1.5)).toBe(false);
      expect(hidesFire(fireU, 20, fireU)).toBe(false);
    }
  });
});
