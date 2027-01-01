/** A forest you walk through, and a view with nothing across it (M64, M66, run 493). */
import { describe, expect, it } from 'vitest';
import { biomeAt, generateRoad } from '../../core/road';
import { CHUNK_LENGTH, growsFromMet, hangsOverMeeting, inView, treeOffset, woodOver, waysideSentinelSites } from './WorldStreamer';

const ROADS = Array.from({ length: 40 }, (_, i) => generateRoad(9000 + i * 7919, `2026-07-${(i % 28) + 1}`));
const DRAWS = Array.from({ length: 200 }, (_, i) => (i + 0.5) / 200);
/** The share of trees that stand within 20 m of the road's middle at `s`. */
const near = (road: (typeof ROADS)[number], s: number) =>
  DRAWS.filter((draw) => treeOffset(road, s, draw) < 20).length / DRAWS.length;

describe('where trees stand', () => {
  it('brings a wood to the roadside, and leaves fields open', () => {
    let woods = 0;
    for (const road of ROADS) {
      for (let s = 10; s < road.lengthM; s += 10) {
        const atStop = road.stops.some((stop) => Math.abs(s - stop.s) <= 12);
        if (biomeAt(road, s) === 'forest' && !atStop) {
          woods += 1;
          expect(near(road, s)).toBeGreaterThan(0.4);
        } else {
          expect(near(road, s)).toBeLessThan(0.1);
        }
      }
    }
    expect(woods).toBeGreaterThan(100);
  });

  it('never stands one nearer the road than the verge allows', () => {
    for (const s of [5, 150, 400]) expect(treeOffset(ROADS[0], s, 0)).toBeCloseTo(7.2);
  });

  it('keeps the country up the road from a view open, wayside trees too', () => {
    let views = 0;
    for (const road of ROADS) {
      for (const stop of road.stops.filter((each) => each.kind === 'vista')) {
        views += 1;
        for (const u of [-5.5, 5.5]) {
          expect(inView(road, stop.s + 2, u)).toBe(true);
          expect(inView(road, stop.s + 50, u * 2)).toBe(true);
          expect(inView(road, stop.s + 80, u)).toBe(false);
        }
        expect(inView(road, stop.s + 20, 30)).toBe(false);
        const first = Math.floor(stop.s / CHUNK_LENGTH);
        for (const index of [first, first + 1]) {
          for (const site of waysideSentinelSites(road, index, (s, u) => inView(road, s, u))) {
            expect(inView(road, site.s, site.u)).toBe(false);
          }
        }
      }
    }
    expect(views).toBeGreaterThan(10);
  });
});

describe('how much of a wood stands over the road (M167)', () => {
  it('is all of it inside a forest and none outside', () => {
    expect(woodOver('forest', 'forest', 0.4)).toBeCloseTo(1);
    expect(woodOver('village', 'riverside', 0.4)).toBe(0);
  });

  it('comes in and goes out along the join, with no step', () => {
    expect(woodOver('village', 'forest', 0)).toBe(0);
    expect(woodOver('village', 'forest', 1)).toBe(1);
    expect(woodOver('forest', 'riverside', 0.25)).toBeCloseTo(0.75);
  });
});

// The numbers are the drawn frame's, from the settled shot of `CameraRig`; `tools/meeting-sky.mjs` asks the picture.
describe('a tree over a meeting (M195)', () => {
  it('is not left where only its boughs would be in the picture', () => {
    expect(hangsOverMeeting(3, -5, 0, 9, 2.5)).toBe(true);
    expect(hangsOverMeeting(8, -9, 0, 12, 2.5)).toBe(true);
  });

  it('may stand whole behind them, or out of the picture', () => {
    expect(hangsOverMeeting(12, -13, 0, 5, 2)).toBe(false);
    expect(hangsOverMeeting(3, -5, 0, 2, 1)).toBe(false);
    expect(hangsOverMeeting(3, 8, 0, 12, 2.5)).toBe(false);
    expect(hangsOverMeeting(-14, -8, 0, 12, 2.5)).toBe(false);
    expect(hangsOverMeeting(30, -30, 0, 14, 3)).toBe(false);
  });

  it('counts the ground it stands on', () => {
    expect(hangsOverMeeting(12, -13, 0, 7, 2)).toBe(false);
    expect(hangsOverMeeting(12, -13, 3, 7, 2)).toBe(true);
  });
});

describe('what grows out of whoever is met (M214)', () => {
  it('is a bush or a rock just behind them in the picture', () => {
    expect(growsFromMet(3.4, -3.7, 0.8)).toBe(true);
    expect(growsFromMet(7.8, -7.7, 0.8)).toBe(true);
  });

  it('is nothing in front, off to the side or far behind', () => {
    expect(growsFromMet(-2, -1, 0.5)).toBe(false);
    expect(growsFromMet(-6, -10, 0.8)).toBe(false);
    expect(growsFromMet(12, -2, 0.8)).toBe(false);
    expect(growsFromMet(20, -24, 1)).toBe(false);
  });
});
