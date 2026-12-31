import { describe, expect, it } from 'vitest';
import { DAWN_FRACTION, DUSK_FRACTION } from '../core/journey';
import { BUSK_COMPANIES } from '../core/buskCompany';
import { MORNINGS, morningOf } from './mornings';
import { SKY_KEYS, skyStateAt } from './sky';

const light = (hex: number): number => 0.2126 * (hex >> 16) + 0.7152 * ((hex >> 8) & 255) + 0.0722 * (hex & 255);

describe('the kind of morning a road opens on', () => {
  it('is the pink one on the first road, and never the same two roads running', () => {
    expect(morningOf(0, 0)).toBeNull();
    for (let fires = 1; fires < 30; fires++) expect(morningOf(fires, 0)).not.toBe(morningOf(fires - 1, 0));
    expect(MORNINGS.length % BUSK_COMPANIES).not.toBe(0);
  });

  it('leaves a road by moonlight alone, and nonsense', () => {
    expect(morningOf(1, 1)).toBeNull();
    expect(morningOf(Number.NaN, 0)).toBeNull();
    expect(morningOf(-3, 0)).toBeNull();
  });

  it('is over by the time it is morning, with no step on the way', () => {
    for (const morning of MORNINGS) {
      let before = skyStateAt(DAWN_FRACTION, morning);
      for (let t = DAWN_FRACTION; t <= DUSK_FRACTION; t += 0.001) {
        const now = skyStateAt(t, morning);
        expect(Math.abs(now.horizon.g - before.horizon.g)).toBeLessThan(0.02);
        expect(Math.abs(now.reach - before.reach)).toBeLessThan(0.02);
        before = now;
      }
      expect(skyStateAt(0.42, morning)).toEqual(skyStateAt(0.42));
      expect(skyStateAt(0.7, morning)).toEqual(skyStateAt(0.7));
    }
  });

  it('keeps the sun where the shadows are measured for it', () => {
    for (const morning of MORNINGS) {
      expect(skyStateAt(DAWN_FRACTION, morning).sunDirection).toEqual(skyStateAt(DAWN_FRACTION).sunDirection);
    }
  });

  it('looks different from every other, and none is dark', () => {
    const dawn = SKY_KEYS.find((key) => key.name === 'dawn')!;
    const skies = MORNINGS.map((m) => m ?? dawn);
    skies.forEach((a, i) => {
      expect(light(a.horizon)).toBeGreaterThan(165);
      for (const b of skies.slice(i + 1)) {
        const apart = [16, 8, 0].map((s) => Math.abs(((a.horizon >> s) & 255) - ((b.horizon >> s) & 255)) + Math.abs(((a.zenith >> s) & 255) - ((b.zenith >> s) & 255)));
        expect(apart.reduce((x, y) => x + y)).toBeGreaterThan(50);
      }
    });
  });
});
