import { describe, expect, it } from 'vitest';
import { TRAVEL_TIME_MS } from './beats';
import { expandSong } from './song';
import { BOOK_TWO_SONGS, SONGS as BOOK_ONE_SONGS } from './songs';
import { STAFF_BACK_SEC, STAFF_FADE_SEC, staffPresence, tuneLeadSec } from './staffReturn';

const SONGS = [...BOOK_ONE_SONGS, ...BOOK_TWO_SONGS];

describe('a tune that begins by itself', () => {
  it('lets every song cross the whole paper before its first note is due', () => {
    for (const song of SONGS) {
      for (const bpm of [60, 90, 120]) {
        const beats = expandSong(song, bpm);
        const first = beats.find((beat) => !beat.rest)!;
        for (const after of [0, STAFF_BACK_SEC]) {
          const due = tuneLeadSec(beats, after) + first.hitTimeMs / 1000;
          expect(due - after - STAFF_FADE_SEC, song.id).toBeGreaterThanOrEqual(TRAVEL_TIME_MS / 1000 - 1e-9);
        }
      }
    }
  });

  it('does not leave a long hole in the walk', () => {
    for (const song of SONGS) {
      const beats = expandSong(song, 90);
      const first = beats.find((beat) => !beat.rest)!;
      expect(tuneLeadSec(beats, STAFF_BACK_SEC) + first.hitTimeMs / 1000, song.id).toBeLessThan(4);
    }
  });

  it('never winds the clock forward, and copes with nothing to play', () => {
    expect(tuneLeadSec([{ hitTimeMs: 60_000 }], 0)).toBe(0);
    expect(tuneLeadSec([], 1)).toBeGreaterThan(0);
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

  it('begins as long after walking on as it was asked to', () => {
    const start = -tuneLeadSec(beats, STAFF_BACK_SEC) * 1000;
    expect(staffPresence(start + STAFF_BACK_SEC * 1000, beats)).toBeCloseTo(0);
    expect(staffPresence(start + (STAFF_BACK_SEC + STAFF_FADE_SEC) * 1000, beats)).toBeCloseTo(1);
  });

  it('hides nothing when there is nothing to wait for', () => {
    expect(staffPresence(0, [])).toBe(1);
  });
});
