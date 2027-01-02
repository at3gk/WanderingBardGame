import { describe, expect, it } from 'vitest';
import { TRAVEL_TIME_MS } from './beats';
import { expandSong } from './song';
import { BOOK_TWO_SONGS, SONGS as BOOK_ONE_SONGS } from './songs';
import { STAFF_FADE_SEC, staffPresence, tuneLeadSec } from './staffReturn';

const SONGS = [...BOOK_ONE_SONGS, ...BOOK_TWO_SONGS];

describe('a tune that begins by itself', () => {
  it('lets every song cross the whole paper before its first note is due', () => {
    for (const song of SONGS) {
      for (const bpm of [60, 90, 120]) {
        const beats = expandSong(song, bpm);
        const first = beats.find((beat) => !beat.rest)!;
        for (const up of [false, true]) {
          const due = tuneLeadSec(beats, up) + first.hitTimeMs / 1000;
          expect(due - (up ? 0 : STAFF_FADE_SEC), song.id).toBeGreaterThanOrEqual(TRAVEL_TIME_MS / 1000 - 1e-9);
        }
      }
    }
  });

  it('does not leave a long hole in the walk', () => {
    for (const song of SONGS) {
      const beats = expandSong(song, 90);
      const first = beats.find((beat) => !beat.rest)!;
      expect(tuneLeadSec(beats, true) + first.hitTimeMs / 1000, song.id).toBeLessThan(2.5);
    }
  });

  it('never winds the clock forward, and copes with nothing to play', () => {
    expect(tuneLeadSec([{ hitTimeMs: 60_000 }])).toBe(0);
    expect(tuneLeadSec([])).toBeGreaterThan(0);
  });
});

describe('the staff coming back', () => {
  const beats = [{ hitTimeMs: 400, rest: true }, { hitTimeMs: 1000 }];
  const enters = 1000 - TRAVEL_TIME_MS;

  it('has arrived when the first note enters, and stays', () => {
    expect(staffPresence(enters - STAFF_FADE_SEC * 1000, beats)).toBeCloseTo(0);
    expect(staffPresence(enters - STAFF_FADE_SEC * 500, beats)).toBeCloseTo(0.5);
    expect(staffPresence(enters, beats)).toBe(1);
    expect(staffPresence(90_000, beats)).toBe(1);
  });

  it('begins at once, and is already there when a stop had it up', () => {
    expect(staffPresence(-tuneLeadSec(beats) * 1000, beats)).toBeCloseTo(0);
    expect(staffPresence(-tuneLeadSec(beats, true) * 1000, beats)).toBe(1);
  });

  it('hides nothing when there is nothing to wait for', () => {
    expect(staffPresence(0, [])).toBe(1);
  });
});
