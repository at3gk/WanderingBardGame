import { describe, expect, it } from 'vitest';
import { BACKING_LEVEL, MASTER_GAIN, OUTDOORS_LEVEL, limited } from './output';
import { bodyGain, planVoice } from './instrumentVoice';
import { instrumentById } from '../core/instruments';

// Loudness itself is measured by tools/phone-mix.mjs, which needs a browser.
describe('the output stage', () => {
  it('leaves ordinary sound alone and never reaches full scale', () => {
    expect(limited(0.5)).toBe(0.5);
    expect(limited(-0.7)).toBe(-0.7);
    let last = 0;
    for (let x = 0; x <= 4; x += 0.01) {
      const y = limited(x);
      expect(y).toBeGreaterThanOrEqual(last);
      expect(y).toBeLessThanOrEqual(0.97);
      expect(limited(-x)).toBeCloseTo(-y, 12);
      last = y;
    }
  });

  it('keeps the band and the weather under the played note', () => {
    expect(BACKING_LEVEL * MASTER_GAIN).toBeLessThan(0.3);
    expect(OUTDOORS_LEVEL).toBeLessThanOrEqual(2);
  });
});

describe('the body', () => {
  it('helps low notes most, through the harmonics a phone can play', () => {
    expect(bodyGain(1800, 262)).toBeGreaterThan(3);
    expect(bodyGain(1800, 784)).toBeLessThan(2);
    expect(bodyGain(262, 262)).toBeLessThan(1.2);
  });

  it('is safe with nonsense', () => {
    expect(bodyGain(NaN, 262)).toBe(1);
    expect(bodyGain(500, 0)).toBe(1);
  });

  it('gives each voice its own trim', () => {
    const lute = instrumentById('lute').voice;
    expect(planVoice({ ...lute, level: 2 }, 262, { gain: 0.2 }).gain).toBeCloseTo(0.4);
  });
});
