import { describe, expect, it } from 'vitest';
import {
  type BuskCrowd,
  type PerformanceState,
  closingLine,
  createBuskCrowd,
  createPerformance,
  performanceSummary,
} from './performance';

/** A finished busk's record with just the fields the summary reads. */
function evening(hits: number, misses: number, peakWarmth: number, bestStreak = 0): PerformanceState {
  return { ...createPerformance(), hits, misses, peakWarmth, bestStreak };
}

const WARMTHS = [0, 0.2, 0.5, 0.7, 0.9]; // none, passers-by, gathering, crowd, square
const EVENINGS: PerformanceState[] = [
  evening(0, 0, 0),
  evening(0, 12, 0),
  ...WARMTHS.flatMap((w) => [
    evening(20, 4, w), // no coda
    evening(40, 2, w, 20), // the long stretch
    evening(8, 14, w), // wandered off the beat
  ]),
];

/** Nobody to ask, an empty road, and every size of crowd part gathered or whole. */
function crowds(): Array<BuskCrowd | null> {
  const shapes: Array<BuskCrowd | null> = [null, createBuskCrowd(0)];
  for (let capacity = 1; capacity <= 4; capacity++) {
    for (let present = 1; present <= capacity; present++) shapes.push({ capacity, present });
  }
  return shapes;
}

const PAIRS = EVENINGS.flatMap((state) =>
  crowds().map((crowd) => ({ summary: performanceSummary(state), crowd })),
);

describe('closingLine — a busk tells one story', () => {
  it('covers every opening the summary can say', () => {
    const kinds = new Set(PAIRS.map((p) => (p.summary.hits === 0 ? `h0:${p.summary.notes}` : p.summary.crowd)));
    expect([...kinds].sort()).toEqual(
      ['crowd', 'gathering', 'h0:0', 'h0:12', 'none', 'passers-by', 'square'].sort(),
    );
  });

  it('is the summary, unless the summary says nobody came and somebody did', () => {
    for (const { summary, crowd } of PAIRS) {
      const line = closingLine(summary, crowd);
      if (summary.hits > 0 && summary.crowd === 'none' && crowd?.present) {
        expect(line).not.toMatch(/for yourself|dog/);
        expect(line).toMatch(crowd.present === 1 ? /^Somebody put their bags down/ : /^A few people came over/);
      } else {
        expect(line).toBe(summary.line);
      }
    }
  });

  it('never tells the fire that anybody left', () => {
    for (const { summary, crowd } of PAIRS) {
      expect(closingLine(summary, crowd)).not.toMatch(/drifted off|the ones who stayed/i);
    }
  });

  it('keeps the busk copy rules in every pairing', () => {
    for (const { summary, crowd } of PAIRS) {
      const line = closingLine(summary, crowd);
      expect(line).not.toContain('!');
      expect(line).not.toMatch(/\b(fail\w*|lose|lost|badly|poor|score|grade)\b|%/i);
      expect(line.endsWith('.')).toBe(true);
      expect(line.match(/which is/g)?.length ?? 0).toBeLessThanOrEqual(1);
      expect(closingLine(summary, crowd)).toBe(line); // deterministic
    }
  });
});
