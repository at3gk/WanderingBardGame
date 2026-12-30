import { describe, expect, it } from 'vitest';
import { MEETING_FIRST_MS, MeetingStaff, meetingBeats } from './meetingStaff';
import { meetingLine, meetingPlaces } from './meetingTune';
import { expandSong } from './song';
import { BOOK_TWO_SONGS, SONGS } from './songs';

const all = [...SONGS, ...BOOK_TWO_SONGS];
const BEAT = 600;

describe('the line written at a meeting', () => {
  it.each(all.map((s) => [s.id, s] as const))('%s: is the line a tap plays, spaced and barred as on the walk', (_id, song) => {
    const walk = expandSong(song, 60_000 / BEAT);
    for (let place = 0; place < song.notes.length; place++) {
      const places = meetingPlaces(song, place);
      const beats = meetingBeats(song, places, BEAT);
      const sounded = beats.filter((beat) => !beat.rest);
      expect(sounded.map(({ semitone, beats: b }) => ({ semitone, beats: b }))).toEqual(meetingLine(song, place));
      expect(sounded.map((beat) => beat.index)).toEqual(places.map((_, i) => i));
      expect(new Set(beats.map((beat) => beat.index)).size).toBe(beats.length);
      const shift = walk[places[0]].hitTimeMs - MEETING_FIRST_MS;
      beats.forEach((beat, i) => {
        const there = walk[places[0] + i];
        expect(beat.hitTimeMs).toBeCloseTo(there.hitTimeMs - shift);
        expect([beat.opensBar, beat.rest]).toEqual([there.opensBar, there.rest]);
      });
    }
  });
});

describe('the staff at a meeting', () => {
  const song = all[0];
  const beats = meetingBeats(song, meetingPlaces(song), BEAT);
  const hits = beats.filter((beat) => !beat.rest).map((beat) => beat.hitTimeMs);
  const run = (staff: MeetingStaff, ms: number, played: number) => {
    for (let t = 0; t < ms; t += 16) staff.tick(16, played);
  };

  it('brings the first note to the barline and keeps it there, however long nobody taps', () => {
    const staff = new MeetingStaff(beats);
    expect(staff.waiting(0)).toBeNull();
    run(staff, 60_000, 0);
    expect(staff.nowMs).toBe(hits[0]);
    expect(staff.waiting(0)).toBe(0);
  });

  it('brings the next one after a tap, in the time the tune gives it', () => {
    const staff = new MeetingStaff(beats);
    run(staff, 3000, 0);
    run(staff, hits[1] - hits[0] - 50, 1);
    expect(staff.waiting(1)).toBeNull();
    run(staff, 100, 1);
    expect(staff.waiting(1)).toBe(1);
  });

  it('says how long the next note takes to come', () => {
    const staff = new MeetingStaff(beats);
    run(staff, 3000, 0);
    expect(staff.comingMs(0)).toBe(0);
    expect(staff.comingMs(1)).toBe(hits[1] - hits[0]);
    expect(staff.comingMs(hits.length)).toBe(0);
  });

  it('counts how long a note has stood, and begins again with the next', () => {
    const staff = new MeetingStaff(beats);
    run(staff, hits[0], 0);
    expect(staff.stoodMs).toBeLessThan(40);
    run(staff, 1000, 0);
    expect(staff.stoodMs).toBeGreaterThan(950);
    run(staff, 100, 1);
    expect(staff.stoodMs).toBe(0);
    run(staff, hits[1] - hits[0] + 500, 1);
    expect(staff.stoodMs).toBeGreaterThan(550);
    expect(staff.stoodMs).toBeLessThan(650);
  });

  it('keeps up with a thumb that is far ahead of it', () => {
    const staff = new MeetingStaff(beats);
    run(staff, 200, 4);
    run(staff, 700, 4);
    expect(staff.nowMs).toBeGreaterThan(hits[3]);
  });

  it('waits for nothing once the line is played', () => {
    const staff = new MeetingStaff(beats);
    run(staff, 9000, hits.length);
    expect(staff.waiting(hits.length)).toBeNull();
    expect(staff.nowMs).toBeGreaterThan(hits[hits.length - 1]);
  });
});
