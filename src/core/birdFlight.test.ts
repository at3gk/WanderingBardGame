import { describe, expect, it } from 'vitest';
import { FLIGHTS, FLOWN_SEC, flightAt, type FlyingBird } from './birdFlight';

describe('a bird leaving its post (run 520)', () => {
  for (const bird of Object.keys(FLIGHTS) as FlyingBird[]) {
    it(`${bird} starts from where it sat, without a jump, and never comes back or down`, () => {
      expect(flightAt(bird, 5, 0)).toEqual({ on: 0, right: 5, up: 0 });
      let last = flightAt(bird, 5, 0);
      for (let t = 1 / 60; t < FLOWN_SEC; t += 1 / 60) {
        const now = flightAt(bird, 5, t);
        expect(now.on).toBeGreaterThan(last.on);
        expect(now.up).toBeGreaterThanOrEqual(last.up);
        expect(Math.hypot(now.on - last.on, now.right - last.right)).toBeLessThan(0.4);
        last = now;
      }
    });

    it(`${bird} is beside the road ahead once the camera looks there, whichever side it sat`, () => {
      for (const right of [5, -5]) {
        const there = flightAt(bird, right, 2.4);
        expect(there.on).toBeGreaterThan(8);
        expect(there.right * Math.sign(right)).toBeCloseTo(1.8);
        expect(there.up).toBeGreaterThan(0.6);
      }
    });
  }
});
