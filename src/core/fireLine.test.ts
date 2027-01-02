import { describe, expect, it } from 'vitest';
import {
  lineByKey,
  LINES_REMEMBERED,
  LINE_MAX_NOTES,
  LINE_START,
  dotShown,
  fireLine,
  helpLine,
  isAgain,
  lineFound,
  LINE_FOUND_BRIEF,
  lineFoundLine,
  lineKey,
  lineTap,
  mostUsefulLine,
  nameWasEnough,
  rememberLine,
} from './fireLine';
import { BOOK_TWO_SONGS, HOT_CROSS_BUNS, MARY_HAD_A_LITTLE_LAMB, ODE_TO_JOY, SONGS } from './songs';
import { markInKey } from './notation';
import { songKey, type Song } from './song';

const mary = fireLine(MARY_HAD_A_LITTLE_LAMB);

describe('fireLine', () => {
  it('stops where a singer would', () => {
    expect(mary.map((n) => n.step)).toEqual([2, 1, 0, 1, 2, 2, 2]);
  });

  it('gives a rest to the note before it, so the line keeps its rhythm', () => {
    const buns = fireLine(HOT_CROSS_BUNS);
    expect(buns.map((n) => n.step)).toEqual([2, 1, 0, 2, 1, 0]);
    expect(buns.map((n) => n.beats)).toEqual([1, 1, 2, 1, 1, 2]);
  });

  it('cuts a long opening at a bar', () => {
    expect(fireLine(ODE_TO_JOY)).toHaveLength(8);
  });

  it('is a short line with something to recall in every song we ship', () => {
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      const line = fireLine(song);
      expect(line.length, song.title).toBeGreaterThanOrEqual(5);
      expect(line.length, song.title).toBeLessThanOrEqual(LINE_MAX_NOTES);
      expect(line.some((n) => n.asked), song.title).toBe(true);
      expect(line[0].asked, song.title).toBe(false);
    }
  });

  it('shows a place first and asks for it after', () => {
    expect(mary.map((n) => n.asked)).toEqual([false, false, false, true, true, false, false]);
  });

  it('never asks for the note that was just written', () => {
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      const line = fireLine(song, () => true);
      line.forEach((note, i) => expect(note.asked, `${song.title} ${i}`).toBe(!isAgain(i, line)));
    }
  });

  it('asks straight away for a place whose letter has faded', () => {
    const line = fireLine(MARY_HAD_A_LITTLE_LAMB, (step) => step === 2);
    expect(line.slice(0, 3).map((n) => n.asked)).toEqual([true, false, false]);
  });

  it('offers nothing when there is no tune to find', () => {
    const one: Song = { id: 'x', title: 'x', beatsPerBar: 4, notes: [{ semitone: 0, beats: 1 }] };
    expect(fireLine(one)).toEqual([]);
    expect(fireLine({ ...one, notes: [] })).toEqual([]);
  });
});

describe('finding the line', () => {
  const at = (index: number) => ({ ...LINE_START, index });

  it('moves on only for the right place', () => {
    expect(lineTap(LINE_START, 2, mary).index).toBe(1);
    expect(lineTap(LINE_START, 5, mary).index).toBe(0);
  });

  it('keeps the dot away when asking, and brings it back on the second stray', () => {
    let p = at(3);
    expect(dotShown(p, mary)).toBe(false);
    p = lineTap(p, 4, mary);
    expect(dotShown(p, mary)).toBe(false);
    p = lineTap(p, 5, mary);
    expect(dotShown(p, mary)).toBe(true);
    p = lineTap(p, 1, mary);
    expect(p).toEqual(at(4));
    expect(dotShown(p, mary)).toBe(false);
  });

  it('shows at once which one is meant when the name was right an octave off', () => {
    expect(dotShown(lineTap(at(3), 8, mary), mary)).toBe(true);
  });

  it('helps when asked', () => {
    expect(dotShown(helpLine(at(3)), mary)).toBe(true);
  });

  it('ends, and stays ended', () => {
    let p = LINE_START;
    for (const note of mary) p = lineTap(p, note.step, mary);
    expect(lineFound(p, mary)).toBe(true);
    expect(dotShown(p, mary)).toBe(false);
    expect(lineTap(p, 0, mary)).toBe(p);
  });

  it('is written down without a verdict', () => {
    expect(lineFoundLine('Ode to Joy')).toContain('Ode to Joy');
    for (const said of [lineFoundLine('x'), LINE_FOUND_BRIEF]) expect(said).not.toMatch(/fail|lose|lost|wrong|miss|streak|score|perfect|well done/i);
  });
});

describe('mostUsefulLine', () => {
  const nothing = () => false;
  const only = (weak: number) => (step: number) => (step === weak ? 0 : 1);

  it('is the opening of the first tune when nothing is between them', () => {
    const best = mostUsefulLine([MARY_HAD_A_LITTLE_LAMB, ODE_TO_JOY], nothing, () => 0);
    expect(best?.song.id).toBe('mary');
    expect(best?.line).toEqual(mary);
  });

  it('looks past the openings for the place known least', () => {
    // Low F, which no opening in the book asks for.
    const best = mostUsefulLine(SONGS, nothing, only(3));
    expect(best?.line.some((note) => note.asked && note.step === 3)).toBe(true);
  });

  it('brings back a name that was not enough before one that is known less (M232)', () => {
    const claim = (step: number) => (step === 3 ? ('owed' as const) : null);
    const best = mostUsefulLine(SONGS, nothing, only(1), [], claim);
    expect(best?.line.some((note) => note.asked && note.step === 3)).toBe(true);
    // But never with a line from the last fires.
    const again = mostUsefulLine(SONGS, nothing, only(1), [lineKey(best!.line)], claim);
    expect(lineKey(again!.line)).not.toBe(lineKey(best!.line));
  });

  it('leaves the last fires\' lines until the others have had a turn', () => {
    let lately: string[] = [];
    const asked = Array.from({ length: 6 }, () => {
      const { line } = mostUsefulLine([ODE_TO_JOY, MARY_HAD_A_LITTLE_LAMB], nothing, () => 0, lately)!;
      lately = rememberLine(lately, line);
      return lineKey(line);
    });
    asked.slice(1).forEach((line, i) => expect(line).not.toBe(asked[i]));
    expect(lately.length).toBeLessThanOrEqual(LINES_REMEMBERED);
  });

  it('still has a line when the tune is one note over and over', () => {
    const drone: Song = { id: 'x', title: 'x', beatsPerBar: 4, notes: Array.from({ length: 6 }, () => ({ semitone: 0, beats: 1 })) };
    expect(mostUsefulLine([drone], nothing, () => 0)?.line).toHaveLength(6);
  });

  it('can ask for every place from middle C to the G above the staff', () => {
    for (let step = 0; step <= 11; step++) {
      const line = mostUsefulLine(SONGS, () => true, only(step))?.line ?? [];
      expect(line.some((note) => note.asked && note.step === step), String(step)).toBe(true);
      expect(line.length).toBeLessThanOrEqual(LINE_MAX_NOTES);
    }
  });
});

describe('nameWasEnough', () => {
  const askedAt = { ...LINE_START, index: 3 }; // D, back again
  const after = (step: number) => lineTap(askedAt, step, mary);

  it('says nothing about a place the dot was showing', () => {
    expect(nameWasEnough(LINE_START, lineTap(LINE_START, mary[0].step, mary), mary)).toBeNull();
  });

  it('is yes when the place is found, even after one stray', () => {
    expect(nameWasEnough(askedAt, after(1), mary)).toBe(true);
    const strayed = after(4);
    expect(nameWasEnough(askedAt, strayed, mary)).toBeNull();
    expect(nameWasEnough(strayed, lineTap(strayed, 1, mary), mary)).toBe(true);
  });

  it('is no once the dot has to come back, and only once', () => {
    const helped = helpLine(askedAt);
    expect(nameWasEnough(askedAt, helped, mary)).toBe(false);
    expect(nameWasEnough(helped, lineTap(helped, 1, mary), mary)).toBeNull();
  });
});

describe('an evening with a tune from the second book (M156, run 582)', () => {
  const asksMarked = (got: ReturnType<typeof mostUsefulLine>) =>
    got!.line.some((note) => note.asked && markInKey(note.step, songKey(got!.song)) !== null);

  it('asks for a sharp or a flat, whichever tunes were walked beside it', () => {
    for (const song of BOOK_TWO_SONGS) {
      const tonight = [SONGS[3], song, SONGS[5]];
      const got = mostUsefulLine(tonight, () => true, () => 1);
      expect(got!.song.id).toBe(song.id);
      expect(asksMarked(got), song.id).toBe(true);
    }
  });

  it('still asks for another line once that one has been asked lately', () => {
    const tonight = [SONGS[3], BOOK_TWO_SONGS[0]];
    const first = lineKey(mostUsefulLine(tonight, () => true, () => 1)!.line);
    expect(lineKey(mostUsefulLine(tonight, () => true, () => 1, [first])!.line)).not.toBe(first);
  });
});

describe('lineByKey (M233, run 647)', () => {
  it('finds again every line any tune can be asked for', () => {
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      const { line } = mostUsefulLine([song], () => true, () => 0)!;
      expect(lineByKey(song, lineKey(line), () => true)).toEqual(line);
    }
  });

  it('is null for a line the tune does not have', () => {
    expect(lineByKey(HOT_CROSS_BUNS, '9 9 9', () => false)).toBeNull();
    expect(lineByKey(HOT_CROSS_BUNS, '', () => false)).toBeNull();
  });
});
