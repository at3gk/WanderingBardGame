import { describe, expect, it } from 'vitest';
import { applausePlan } from './applause';

describe('applausePlan', () => {
  it('is silent for nobody, for no tune, and for nonsense', () => {
    expect(applausePlan(0, 1, 1, 3)).toEqual([]);
    expect(applausePlan(3, 0, 1, 3)).toEqual([]);
    expect(applausePlan(3, Number.NaN, 1, 3)).toEqual([]);
  });

  it('is over before the bard walks on, and more people clap more', () => {
    for (let seed = 0; seed < 50; seed++) {
      const two = applausePlan(2, 0.8, seed, 3);
      const four = applausePlan(4, 0.8, seed, 3);
      expect(four.length).toBeGreaterThan(two.length);
      for (const clap of four) {
        expect(clap.atSec).toBeGreaterThanOrEqual(0);
        expect(clap.atSec).toBeLessThan(3);
        expect(clap.level).toBeGreaterThan(0);
        expect(clap.level).toBeLessThanOrEqual(1);
      }
    }
  });

  it('is the same crowd every time', () => {
    expect(applausePlan(3, 0.5, 9, 3)).toEqual(applausePlan(3, 0.5, 9, 3));
  });
});
