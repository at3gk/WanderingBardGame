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

function crowds(): Array<BuskCrowd | null> {
  const shapes: Array<BuskCrowd | null> = [null];
  for (let cap = 0; cap <= 4; cap++) {
    shapes.push(createBuskCrowd(cap)); // nobody left
    if (cap >= 2) {
      shapes.push({ ...createBuskCrowd(cap), departures: 1, returns: 1 }); // mended
      shapes.push({ ...createBuskCrowd(cap), present: 1, departures: cap - 1 }); // thinned
    }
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

  it('starts with the summary and adds at most one sentence after it', () => {
    for (const { summary, crowd } of PAIRS) {
      const line = closingLine(summary, crowd);
      expect(line.startsWith(summary.line)).toBe(true);
      const tail = line.slice(summary.line.length).trim();
      if (tail) expect(tail.split(/(?<=\.)\s+/).length).toBeLessThanOrEqual(2);
    }
  });

  it('leaves the quiet evenings their own account of the listeners', () => {
    // Two travellers who went on, a dog and "mostly for yourself", a busk
    // that never began or never found its feet: a farewell about who
    // stayed would contradict each.
    for (const { summary, crowd } of PAIRS) {
      if (summary.hits > 0 && summary.crowd !== 'none' && summary.crowd !== 'passers-by') continue;
      expect(closingLine(summary, crowd)).toBe(summary.line);
    }
  });

  it('never says listeners both went on and stayed', () => {
    for (const { summary, crowd } of PAIRS) {
      const line = closingLine(summary, crowd);
      const wentOn = /went on|drifted off/.test(line);
      const allStayed = /Nobody who stopped left|and then stayed\b.*The ones who stayed/.test(line);
      if (/went on humming/.test(line)) {
        expect(line).not.toMatch(/stayed|heard it through|Nobody who stopped/);
      }
      if (/Nobody who stopped left/.test(line)) expect(line).not.toMatch(/drifted off/);
      expect(wentOn && allStayed).toBe(false);
    }
  });

  it('a gathering that thinned concedes it as an aside', () => {
    const summary = performanceSummary(evening(20, 4, 0.5));
    const thinned = { ...createBuskCrowd(4), present: 2, departures: 2 };
    expect(closingLine(summary, thinned)).toBe(
      `${summary.line} Most of them, anyway: one or two drifted off along the way.`,
    );
    const mended = { ...createBuskCrowd(4), departures: 2, returns: 2 };
    expect(closingLine(summary, mended)).toMatch(/drifted back before the end/);
  });

  it('a crowd or a square keeps the crowd farewell', () => {
    for (const w of [0.7, 0.9]) {
      const summary = performanceSummary(evening(20, 4, w));
      expect(closingLine(summary, createBuskCrowd(4))).toMatch(/Nobody who stopped left before the end\.$/);
      expect(closingLine(summary, { ...createBuskCrowd(4), present: 2, departures: 2 })).toMatch(
        /The ones who stayed heard it through\.$/,
      );
      expect(closingLine(summary, createBuskCrowd(2))).toBe(summary.line);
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
