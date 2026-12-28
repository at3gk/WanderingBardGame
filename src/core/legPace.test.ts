import { describe, expect, it } from 'vitest';
import { ENCOUNTER_HOLD_CAP_SEC, ENCOUNTER_HOLD_SEC } from './encounters';
import { dailySeed } from './rng';
import { generateRoad, type DailyRoad } from './road';
import { WALK_SPEED } from './walk';

/**
 * A leg takes five to seven minutes, stops included (DESIGN.md, "Done means").
 *
 * Checked over two years of real days, because one day's road is not the road.
 */

/** Shortest and longest busk on the lute: whole passes of a tune, at least 30 s of them (`startBusk`). */
const BUSK_SEC: [number, number] = [33, 45];
const VISTA_SEC = 6;

function legSec(road: DailyRoad, end: 0 | 1): number {
  const meeting = end === 0 ? ENCOUNTER_HOLD_SEC : ENCOUNTER_HOLD_CAP_SEC;
  const meetings = road.stops.filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').length;
  return road.lengthM / WALK_SPEED + BUSK_SEC[end] + VISTA_SEC + meetings * meeting;
}

const days = Array.from({ length: 730 }, (_, i) =>
  generateRoad(dailySeed(new Date(Date.UTC(2026, 11, 24) + i * 86_400_000)), 'day'),
);

describe('the length of a leg', () => {
  it('is five to seven minutes of steady play, every day for two years', () => {
    for (const road of days) {
      expect(legSec(road, 0)).toBeGreaterThan(5 * 60);
      expect(legSec(road, 1)).toBeLessThan(7 * 60);
    }
    const mean = days.reduce((sum, road) => sum + (legSec(road, 0) + legSec(road, 1)) / 2, 0) / days.length;
    expect(mean / 60).toBeGreaterThan(5.3);
    expect(mean / 60).toBeLessThan(6.5);
  });

  it('never leaves much more than a minute and a half of plain road before anything', () => {
    for (const road of days) {
      let last = 0;
      for (const stop of road.stops) {
        expect((stop.s - last) / WALK_SPEED).toBeLessThan(95);
        last = stop.s;
      }
    }
  });
});
