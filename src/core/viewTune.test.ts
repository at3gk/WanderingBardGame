import { describe, expect, it } from 'vitest';
import { beatIntervalMs } from './beats';
import { meetingBeats } from './meetingStaff';
import { songLengthBeats } from './song';
import { BOOK_TWO_SONGS, SONGS } from './songs';
import { birdHeight, viewLine, viewPlaces, VIEW_FIRST_PATIENCE_MS, VIEW_LEAD_MS, VIEW_MAX_NOTES, VIEW_MIN_NOTES, VIEW_TAIL_MS, ViewTune } from './viewTune';

const all = [...SONGS, ...BOOK_TWO_SONGS];
const line = [0, 2, 4].map((semitone) => ({ semitone, beats: 1 }));

describe('the closing line', () => {
  it.each(all.map((s) => [s.id, s] as const))('%s: is the end of the tune, a line long', (_id, song) => {
    const notes = viewLine(song);
    if (process.env.PRINT) console.log(song.id, notes.map((n) => `${n.semitone}:${n.beats}`).join(' '));
    expect(notes.length).toBeGreaterThanOrEqual(VIEW_MIN_NOTES);
    expect(notes.length).toBeLessThanOrEqual(VIEW_MAX_NOTES);
    const sounded = song.notes.filter((n) => !n.rest);
    expect(notes.map((n) => n.semitone)).toEqual(sounded.slice(-notes.length).map((n) => n.semitone));
    const beats = notes.reduce((sum, n) => sum + n.beats, 0);
    expect(beats).toBeLessThanOrEqual(songLengthBeats(song));
    // The walk is not kept waiting, even at a slow instrument's pace.
    const lastRings = notes[notes.length - 1].beats;
    expect(VIEW_LEAD_MS + VIEW_FIRST_PATIENCE_MS + VIEW_TAIL_MS + (beats - lastRings) * beatIntervalMs(90)).toBeLessThan(16000);
  });
});

it('the written line is the line that sounds, note for note and in time', () => {
  for (const song of all) {
    const notes = viewLine(song);
    const written = meetingBeats(song, viewPlaces(song), 600).filter((beat) => !beat.rest);
    expect(written.map((beat) => [beat.index, beat.semitone])).toEqual(notes.map((n, i) => [i, n.semitone]));
    let at = VIEW_LEAD_MS;
    written.forEach((beat, i) => {
      expect(beat.hitTimeMs).toBeCloseTo(at);
      at += notes[i].beats * 600;
    });
  }
});

describe('playing at the view', () => {
  const run = (tune: ViewTune, ms: number, step = 16) => {
    let notes = 0;
    for (let t = 0; t < ms; t += step) if (tune.tick(step)) notes++;
    return notes;
  };

  it('plays itself through in time, whatever the frame rate', () => {
    for (const step of [16, 33, 100]) {
      const tune = new ViewTune(line, 600);
      expect(run(tune, VIEW_LEAD_MS + VIEW_FIRST_PATIENCE_MS + 1200 + 200, step)).toBe(3);
      expect(tune.done).toBe(false);
      run(tune, VIEW_TAIL_MS, step);
      expect(tune.done).toBe(true);
    }
  });

  it('leaves the first note to the player, then begins by itself', () => {
    const tune = new ViewTune(line, 600);
    expect(run(tune, VIEW_LEAD_MS + VIEW_FIRST_PATIENCE_MS - 50)).toBe(0);
    expect(run(tune, 100)).toBe(1);
  });

  it('gives a tap the next note at once', () => {
    const tune = new ViewTune(line, 600);
    expect(tune.tap()?.semitone).toBe(0);
    run(tune, 300);
    expect(tune.tap()?.semitone).toBe(2);
  });

  it('waits a little for somebody who is tapping, then goes on without them', () => {
    const tune = new ViewTune(line, 600);
    tune.tap();
    expect(run(tune, 900)).toBe(0);
    expect(run(tune, 300)).toBe(1);
  });

  it('takes a tap just after his own note as meant for it', () => {
    const tune = new ViewTune(line, 600);
    run(tune, VIEW_LEAD_MS + VIEW_FIRST_PATIENCE_MS + 50);
    expect(tune.played).toBe(1);
    expect(tune.tap()).toBeNull();
    expect(tune.played).toBe(1);
  });

  it('lets the end ring before a tap walks on', () => {
    const tune = new ViewTune(line, 600);
    for (let i = 0; i < 3; i++) {
      tune.tap();
      run(tune, 200);
    }
    tune.tap();
    expect(tune.done).toBe(false);
    run(tune, 800);
    tune.tap();
    expect(tune.done).toBe(true);
  });
});

it('a higher note is a higher bird', () => {
  expect(line.map((n) => birdHeight(line, n.semitone))).toEqual([0, 0.5, 1]);
  expect(birdHeight([{ semitone: 7, beats: 1 }], 7)).toBe(0.5);
});
