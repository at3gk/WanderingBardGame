import { describe, expect, it } from 'vitest';
import { ENCOUNTERS, keepsCompany } from './encounters';
import {
  MEETING_MAX_NOTES,
  MEETING_PARTS,
  MEETING_SEEN_MS,
  MEETING_TAIL_MS,
  meetingLine,
  meetingPart,
  MeetingTune,
  type MeetingStep,
} from './meetingTune';
import { BOOK_TWO_SONGS, SONGS } from './songs';

const all = [...SONGS, ...BOOK_TWO_SONGS];
const line = [0, 2, 4, 5].map((semitone) => ({ semitone, beats: 1 }));
const BEAT = 600;

const run = (tune: MeetingTune, ms: number, step = 20) => {
  const out: Array<MeetingStep & { at: number }> = [];
  for (let at = step; at <= ms; at += step) {
    const did = tune.tick(step);
    if (did) out.push({ ...did, at });
    if (did?.kind === 'done') break;
  }
  return out;
};
const playAll = (tune: MeetingTune, gapMs: number) => {
  while (!tune.over) {
    tune.tick(gapMs);
    tune.tap();
  }
};

describe('the line a meeting is played', () => {
  it.each(all.map((s) => [s.id, s] as const))('%s: goes on from wherever the walk broke off', (_id, song) => {
    for (let place = 0; place < song.notes.length; place++) {
      const notes = meetingLine(song, place);
      expect(notes.length).toBeGreaterThanOrEqual(4);
      // A child who taps slowly is not kept there all day.
      expect(notes.length).toBeLessThanOrEqual(MEETING_MAX_NOTES);
      const sung = song.notes.filter((n) => !n.rest).map((n) => n.semitone).join(',');
      expect(sung).toContain(notes.map((n) => n.semitone).join(','));
    }
  });

  it('starts on the very next note, unless the line is all but over', () => {
    const song = all[0];
    expect(meetingLine(song, 0)[0].semitone).toBe(song.notes[0].semitone);
    expect(meetingLine(song, 1)[0].semitone).toBe(song.notes[1].semitone);
  });
});

describe('who plays along', () => {
  it('is only somebody the game has, and somebody who is there', () => {
    for (const id of Object.keys(MEETING_PARTS)) {
      const def = ENCOUNTERS.find((d) => d.id === id);
      expect(def && keepsCompany(def), id).toBe(true);
    }
  });

  it('gives every traveller a part', () => {
    for (const def of ENCOUNTERS.filter((d) => d.kind === 'traveller')) {
      const part = meetingPart(def.id);
      expect(part.with ?? part.back, def.id).toBeDefined();
    }
  });

  it('keeps to the words: the owl is a tone flat, the teacher corrects one note', () => {
    expect(meetingPart('answering-owl').back?.shift).toBe(-2);
    expect(meetingPart('old-teacher').back?.notes).toBe(1);
    expect(meetingPart('still-deer')).toEqual({});
  });
});

describe('a meeting', () => {
  it('answers the first tap at once', () => {
    expect(new MeetingTune(line, {}, BEAT).tap()).toEqual(line[0]);
  });

  it('plays nothing by itself, and leaves the end to the stop', () => {
    const tune = new MeetingTune(line, {}, BEAT);
    expect(run(tune, 20000)).toEqual([]);
    tune.tap();
    expect(run(tune, 20000)).toEqual([]);
  });

  it('takes two fingers for one tap', () => {
    const tune = new MeetingTune(line, {}, BEAT);
    tune.tap();
    tune.tick(30);
    expect(tune.tap()).toBeNull();
    expect(tune.played).toBe(1);
  });

  it('ends once the line is played, and more taps change nothing', () => {
    const tune = new MeetingTune(line, {}, BEAT);
    playAll(tune, 1500);
    expect(tune.tap()).toBeNull();
    const [end] = run(tune, 9000);
    expect(end.kind).toBe('done');
    expect(end.at).toBeCloseTo(MEETING_TAIL_MS, -2);
  });

  it('is long enough to see who it is, however fast the thumb', () => {
    const tune = new MeetingTune(line, {}, BEAT);
    playAll(tune, 120);
    const [end] = run(tune, 9000);
    expect(end.at + 480).toBeGreaterThanOrEqual(MEETING_SEEN_MS);
  });

  it('pays once, for a line played to its end, after anything given back', () => {
    const kinds = (part: ReturnType<typeof meetingPart>) => {
      const tune = new MeetingTune(line, part, BEAT, true);
      playAll(tune, 700);
      return run(tune, 12000).map((s) => s.kind);
    };
    expect(kinds({})).toEqual(['pay', 'done']);
    expect(kinds(meetingPart('old-teacher'))).toEqual(['back', 'pay', 'done']);
    const half = new MeetingTune(line, {}, BEAT, true);
    half.tap();
    expect(run(half, 20000)).toEqual([]);
  });

  it('gives the end of the line back, then ends', () => {
    const tune = new MeetingTune(line, meetingPart('answering-owl'), BEAT);
    playAll(tune, 700);
    const steps = run(tune, 12000);
    expect(steps.map((s) => (s.kind === 'back' ? s.note.semitone : s.kind))).toEqual([0, 2, 3, 'done']);
    expect(steps[3].at).toBeLessThan(6000);
  });
});
