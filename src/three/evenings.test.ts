import { describe, expect, it } from 'vitest';
import { DAWN_FRACTION, DUSK_FRACTION } from '../core/journey';
import { EVENINGS, eveningOf } from './evenings';
import { MORNINGS } from './mornings';
import { SKY_KEYS, skyStateAt } from './sky';

const light = (hex: number): number => 0.2126 * (hex >> 16) + 0.7152 * ((hex >> 8) & 255) + 0.0722 * (hex & 255);
const key = (name: string) => SKY_KEYS.find((k) => k.name === name)!;

describe('the kind of evening a road ends in', () => {
  it('is the old one on the first road, never the same two days running, and out of step with the mornings', () => {
    const on = (campfires: number) => eveningOf({ campfires, legIndex: 0, phase: 'walking' });
    expect(on(0)).toBeNull();
    for (let fires = 1; fires < 30; fires++) expect(on(fires)).not.toBe(on(fires - 1));
    expect(MORNINGS.length % EVENINGS.length).not.toBe(0);
    expect(on(Number.NaN)).toBeNull();
    expect(on(-3)).toBeNull();
  });

  it('does not turn as he sits down, nor as he walks on by moonlight', () => {
    for (let campfires = 0; campfires < 6; campfires++) {
      const walking = eveningOf({ campfires, legIndex: 0, phase: 'walking' });
      expect(eveningOf({ campfires: campfires + 1, legIndex: 0, phase: 'resting' })).toBe(walking);
      expect(eveningOf({ campfires: campfires + 1, legIndex: 1, phase: 'walking' })).toBe(walking);
      expect(eveningOf({ campfires: campfires + 2, legIndex: 1, phase: 'resting' })).toBe(walking);
    }
  });

  it('has no step on the way, and leaves the day before it alone', () => {
    for (const evening of EVENINGS) {
      let before = skyStateAt(DAWN_FRACTION, null, evening);
      for (let t = DAWN_FRACTION; t <= DUSK_FRACTION + 0.3; t += 0.001) {
        const now = skyStateAt(t, null, evening);
        expect(Math.abs(now.horizon.g - before.horizon.g)).toBeLessThan(0.02);
        expect(Math.abs(now.reach - before.reach)).toBeLessThan(0.02);
        before = now;
      }
      expect(skyStateAt(0.7, null, evening)).toEqual(skyStateAt(0.7));
    }
  });

  it('keeps the sun, the stars and the strength of the light', () => {
    for (const evening of EVENINGS) {
      for (const t of [0.82, 0.86, 0.9, 0.95]) {
        const [now, was] = [skyStateAt(t, null, evening), skyStateAt(t)];
        expect(now.sunDirection).toEqual(was.sunDirection);
        expect([now.exposure, now.starness]).toEqual([was.exposure, was.starness]);
      }
    }
  });

  it('looks different from every other at both hours; dusk is never bright enough to drown a fire', () => {
    for (const [name, pick] of [['golden hour', 'golden'], ['dusk', 'dusk']] as const) {
      const skies = EVENINGS.map((e) => (e ? e[pick] : key(name)));
      skies.forEach((a, i) => {
        if (pick === 'golden') expect(light(a.horizon)).toBeGreaterThan(160);
        else expect(light(a.zenith)).toBeLessThan(90);
        for (const b of skies.slice(i + 1)) {
          const apart = [16, 8, 0].map((s) => Math.abs(((a.horizon >> s) & 255) - ((b.horizon >> s) & 255)) + Math.abs(((a.zenith >> s) & 255) - ((b.zenith >> s) & 255)));
          expect(apart.reduce((x, y) => x + y)).toBeGreaterThan(50);
        }
      });
    }
  });
});
