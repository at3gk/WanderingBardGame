import { describe, expect, it } from 'vitest';
import { ROAD_LINE_WORDS, readingHoldSec, wordCount } from '../ui/readingHold';
import { letGoFarewell } from './customSongs';
import { ENCOUNTERS, resolveAsk, rollAsk } from './encounters';
import { idleWords } from './idle';
import { closingWords, createBuskCrowd, createPerformance, performanceSummary, thanksFor } from './performance';

/**
 * M21 (run 436). A line that can be up while notes are moving has to be read by
 * somebody who is also playing, so it is short. New lines of that kind go here.
 */
describe('words on the road', () => {
  const busks = [0, 0.2, 0.5, 0.7, 0.95].flatMap((peakWarmth) =>
    [[0, 0], [0, 12], [8, 14], [40, 2]].flatMap(([hits, misses]) =>
      [null, createBuskCrowd(3), { capacity: 3, present: 3 }].map((crowd) => ({
        crowd,
        summary: performanceSummary({ ...createPerformance(), hits, misses, peakWarmth, bestStreak: hits }),
      })),
    ),
  );

  it('ends a busk in words that are read before the bard walks on', () => {
    for (const { summary, crowd } of busks) {
      for (let fires = 0; fires < 12; fires++) {
        const said = closingWords(summary, crowd, fires);
        expect(wordCount(said)).toBeLessThanOrEqual(8);
        expect(readingHoldSec(said, 3)).toBeLessThan(3.6);
        expect(said).not.toMatch(/!|fail|lose|lost|poor|score/i);
        // Never counts a person as a crowd, or a crowd as nobody.
        if (crowd && crowd.present === 1) expect(said).not.toMatch(/Everybody|crowd|people|They|whole road/);
        if (crowd && crowd.present > 1) expect(said).not.toMatch(/for yourself/);
      }
    }
  });

  it('does not tell somebody who plays well the same thing every day (run 497)', () => {
    for (const { summary, crowd } of busks) {
      if (summary.crowd === 'none' || summary.hits === 0 || crowd?.present === 1) continue;
      const week = [0, 1, 2].map((fires) => closingWords(summary, crowd, fires));
      expect(new Set(week).size, week[0]).toBe(3);
    }
  });

  it('thanks any tune that sounded, and pretends about none that did not', () => {
    for (const { summary } of busks) {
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

  it('keeps every request, its ending, the welcome and the farewell short', () => {
    const lines = [letGoFarewell('Hush')];
    for (const def of ENCOUNTERS) {
      for (let seed = 0; seed < 40; seed++) {
        const ask = rollAsk(seed, def);
        if (ask) lines.push(ask.line, resolveAsk(ask, 0).said, resolveAsk(ask, 8).said);
      }
    }
    for (let coins = 0; coins <= 70; coins++) {
      lines.push(idleWords({ coins, delight: 3, elapsedMs: 1e7, cappedAtMs: null }));
    }
    for (const line of lines) expect(wordCount(line), line).toBeLessThanOrEqual(ROAD_LINE_WORDS);
    expect(idleWords({ coins: 1, delight: 0, elapsedMs: 1, cappedAtMs: null })).toBe(
      'One coin in the case while you were away.',
    );
  });
});
