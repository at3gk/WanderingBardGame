import { describe, expect, it } from 'vitest';
import { SETTING_OFF_SEC, settingOffPace } from './settingOff';

describe('settingOffPace', () => {
  it('starts from a standstill and reaches a full stride', () => {
    expect(settingOffPace(0)).toBe(0);
    expect(settingOffPace(SETTING_OFF_SEC)).toBe(1);
    expect(settingOffPace(SETTING_OFF_SEC + 10)).toBe(1);
  });

  it('rises monotonically', () => {
    let last = -1;
    for (let t = 0; t <= SETTING_OFF_SEC; t += 0.05) {
      const p = settingOffPace(t);
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
  });

  it('covers only a few centimetres in the first tenth of a second at 2.2 m/s', () => {
    let metres = 0;
    const dt = 1 / 60;
    for (let t = 0; t < 0.1; t += dt) metres += 2.2 * settingOffPace(t) * dt;
    expect(metres).toBeLessThan(0.02);
  });

  it('reads a full stride for nonsense (never strands him)', () => {
    expect(settingOffPace(Number.NaN)).toBe(1);
    expect(settingOffPace(Number.POSITIVE_INFINITY)).toBe(1);
    expect(settingOffPace(-1)).toBe(0);
  });
});
