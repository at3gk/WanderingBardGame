import { describe, expect, it } from 'vitest';
import { ROAD_LINE_WORDS, wordCount } from '../ui/readingHold';
import { letGoFarewell } from './customSongs';
import { ENCOUNTERS } from './encounters';
import { createPerformance, performanceSummary, thanksFor } from './performance';

/**
 * M21 (run 436). A line that can be up while notes are moving has to be read by
 * somebody who is also playing, so it is short. New lines of that kind go here;
 * a busk's own are in `buskWords.test.ts`.
 */
describe('words on the road', () => {
  const busks = [0, 0.2, 0.5, 0.7, 0.95].flatMap((peakWarmth) =>
    [[0, 0], [0, 12], [8, 14], [40, 2]].map(([hits, misses]) =>
      performanceSummary({ ...createPerformance(), hits, misses, peakWarmth, bestStreak: hits }),
    ),
  );

  it('thanks any tune that sounded, and pretends about none that did not', () => {
    for (const summary of busks) {
      if (summary.hits === 0) expect(thanksFor(summary)).toBe(0);
      else expect(thanksFor(summary)).toBeGreaterThanOrEqual(0.5);
      expect(thanksFor(summary)).toBeLessThanOrEqual(1);
    }
  });

  it('says a meeting in a glance, in the voice of the full telling (M22)', () => {
    for (const { id, said, line } of ENCOUNTERS) {
      expect(wordCount(said), id).toBeLessThanOrEqual(ROAD_LINE_WORDS);
      expect(wordCount(said), id).toBeLessThan(wordCount(line));
      expect(said, id).toMatch(/^[A-Z][^!]*\.$/);
      expect(said, id).not.toMatch(/fail|lose|lost|wrong note|score/i);
    }
    expect(new Set(ENCOUNTERS.map((d) => d.said)).size).toBe(ENCOUNTERS.length);
  });

  it('keeps the farewell short', () => {
    expect(wordCount(letGoFarewell('Hush'))).toBeLessThanOrEqual(ROAD_LINE_WORDS);
  });
});
