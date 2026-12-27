import { describe, expect, it } from 'vitest';
import { LEGAL_DURATIONS } from './customSongs';
import { NOTE_VALUES, noteShape, valueIndex } from './noteShape';
import { BOOK_TWO_SONGS, SONGS } from './songs';

describe('how a length is written', () => {
  it('knows every length a song may write', () => {
    expect([...NOTE_VALUES]).toEqual(LEGAL_DURATIONS);
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      for (const note of song.notes) expect(NOTE_VALUES, song.id).toContain(note.beats);
    }
  });

  it('writes them as a printed page does', () => {
    const plain = { hollow: false, stem: true, flag: false, dot: false };
    expect(noteShape(0.5)).toEqual({ ...plain, flag: true });
    expect(noteShape(1)).toEqual(plain);
    expect(noteShape(1.5)).toEqual({ ...plain, dot: true });
    expect(noteShape(2)).toEqual({ ...plain, hollow: true });
    expect(noteShape(3)).toEqual({ ...plain, hollow: true, dot: true });
    expect(noteShape(4)).toEqual({ ...plain, hollow: true, stem: false });
  });

  it('writes the nearest length for one with no sign, and a quarter for nonsense', () => {
    expect(NOTE_VALUES[valueIndex(2.2)]).toBe(2);
    expect(NOTE_VALUES[valueIndex(9)]).toBe(4);
    expect(NOTE_VALUES[valueIndex(Number.NaN)]).toBe(1);
  });
});
