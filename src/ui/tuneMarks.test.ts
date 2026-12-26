import { describe, expect, it } from 'vitest';
import { BOOK_TWO_SONGS, SONGS } from '../core/songs';
import { TUNE_PICTURES } from './tuneMarks';

const ALL = [...SONGS, ...BOOK_TWO_SONGS];

describe('the pictures in the songbook (M49)', () => {
  it('has one for every tune the book holds, and none for a tune it does not', () => {
    expect(Object.keys(TUNE_PICTURES).sort()).toEqual(ALL.map((s) => s.id).sort());
  });

  it('gives no two tunes the same picture', () => {
    const drawn = ALL.map((s) => JSON.stringify(TUNE_PICTURES[s.id]));
    expect(new Set(drawn).size).toBe(ALL.length);
  });
});
