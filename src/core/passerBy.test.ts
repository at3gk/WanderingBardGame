import { describe, expect, it } from 'vitest';
import { PASSER_GAP_M, PASSER_GONE_M, PASSER_MOST, PASSER_MPS, PASSER_SEEN_M, passerLooks, passerNeedsVerge, passerSpots, passerWaves } from './passerBy';
import { generateRoad } from './road';

/** About what he does with the tune going. */
const BARD_MPS = 2.1;

describe('somebody coming the other way', () => {
  it('comes on most roads, twice at most, after the busk and clear of the next stop', () => {
    let some = 0;
    for (let day = 0; day < 60; day++) {
      const road = generateRoad(1000 + day * 7919, `2027-01-01/${day}`);
      const spots = passerSpots(road.stops);
      if (spots.length > 0) some++;
      expect(spots.length).toBeLessThanOrEqual(PASSER_MOST);
      const busk = road.stops.find((stop) => stop.kind === 'busk')!;
      for (const from of spots) {
        expect(from).toBeGreaterThan(busk.s);
        const goneAt = from + ((PASSER_SEEN_M + PASSER_GONE_M) / (PASSER_MPS + BARD_MPS)) * BARD_MPS;
        const next = road.stops.filter((stop) => stop.s > from).sort((a, b) => a.s - b.s)[0];
        expect(next.kind).not.toBe('campfire');
        expect(goneAt).toBeLessThan(next.s - 4);
      }
    }
    expect(some).toBeGreaterThan(40);
  });

  it('leaves a short stretch alone', () => {
    const at = (s: number, kind: string) => ({ s, kind });
    expect(passerSpots([at(100, 'busk'), at(99 + PASSER_GAP_M, 'encounter'), at(400, 'campfire')])).toEqual([]);
    expect(passerSpots([at(100, 'busk'), at(300, 'encounter'), at(400, 'campfire')])).toEqual([150]);
  });

  it('waves for a tune, near by, and only then', () => {
    expect(passerWaves(8, 0.4)).toBe(true);
    expect(passerWaves(8, 9)).toBe(false);
    expect(passerWaves(30, 0.4)).toBe(false);
    expect(passerLooks(40)).toBe(0);
    expect(passerLooks(8)).toBe(1);
  });

  it('has the verge clear of new flowers as they come near', () => {
    expect([60, 20, 8, 1, -4].map(passerNeedsVerge)).toEqual([false, true, true, false, false]);
  });
});
