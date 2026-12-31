import { describe, expect, it } from 'vitest';
import { purseOpacity, type PurseMoment } from './purseShown';

const at = (moment: Partial<PurseMoment>) =>
  purseOpacity({ mode: 'walking', coins: 86, lately: false, awaited: false, sign: false, cloaks: false, covered: false, ...moment });

describe('when the purse is shown (M111)', () => {
  it('is away while nothing happens to it on the walk or at a meeting', () => {
    expect(at({})).toBe(0);
    expect(at({ mode: 'encounter' })).toBe(0);
  });

  it('comes up for a change, a coin on its way, the sign and the cloaks', () => {
    for (const why of [{ lately: true }, { awaited: true }, { sign: true }, { cloaks: true }]) expect(at(why)).toBe(1);
  });

  it('is there at the busk, faintly, and at the fire', () => {
    expect(at({ mode: 'busking' })).toBeGreaterThan(0);
    expect(at({ mode: 'resting' })).toBeGreaterThan(at({ mode: 'busking' }));
  });

  it("waits while a busk's tune is named in its row (M192)", () => {
    expect(at({ mode: 'busking', covered: true })).toBe(0);
    expect(at({ mode: 'busking', covered: true, lately: true })).toBe(0);
  });

  it('never shows a nought, but where a price is being read', () => {
    for (const mode of ['walking', 'busking', 'encounter', 'resting'] as const) {
      expect(at({ mode, coins: 0, lately: true, awaited: true, sign: true })).toBe(0);
    }
    expect(at({ coins: 0, cloaks: true })).toBe(1);
  });
});
