/**
 * The staff at a meeting (ROADMAP M139, run 568), and at a view (M142, run 570).
 *
 * A tap at a meeting has played the tune on since run 504, and nothing on the
 * screen said so: the staff went away, and somebody who follows the notes stood
 * there for five seconds and never heard who they had met join in. Now the line
 * stays up. Its next note comes to the barline and stands there until it is
 * tapped, as the first note of the game does.
 *
 * Nothing is timed. The clock runs at the tune's pace up to the next note and no
 * further, so the notes keep the spacing that says how long they are; a thumb
 * that goes faster pulls the staff along after it.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

import type { Song, SongBeat } from './song';

/** The first note is at the barline this long after he stops: the camera is still turning. */
export const MEETING_FIRST_MS = 900;
/** How much faster than the tune the staff runs after a thumb that is ahead of it. */
const CATCH_UP = 5;

/**
 * The written line: `places` are the sounded notes, as `meetingPlaces` gives them,
 * and the rests between them are written too. Sounded notes are numbered from 0,
 * as `MeetingTune.played` counts; rests have numbers no note has.
 */
export function meetingBeats(song: Song, places: readonly number[], beatMs: number): SongBeat[] {
  const beats: SongBeat[] = [];
  const last = places[places.length - 1] ?? -1;
  let beat = -(song.pickupBeats ?? 0);
  let at = MEETING_FIRST_MS;
  let sounded = 0;
  for (let i = 0; i <= last; i++) {
    const note = song.notes[i];
    if (i >= places[0]) {
      const bars = beat / song.beatsPerBar;
      beats.push({
        index: note.rest ? places.length + i : sounded++,
        hitTimeMs: at,
        semitone: note.semitone,
        beats: note.beats,
        ...(note.rest ? { rest: true as const } : {}),
        ...(Math.abs(bars - Math.round(bars)) < 1e-6 ? { opensBar: true as const } : {}),
      });
      at += note.beats * beatMs;
    }
    beat += note.beats;
  }
  return beats;
}

export class MeetingStaff {
  /** The staff's own clock, on which `beats` are scheduled. */
  nowMs = 0;
  /** How long the next note has stood at the barline, untapped: its letter goes by this. */
  stoodMs = 0;
  private standing = -1;
  private readonly hits: number[];

  constructor(readonly beats: readonly SongBeat[]) {
    this.hits = beats.filter((beat) => !beat.rest).map((beat) => beat.hitTimeMs);
  }

  /** Time passes, with so many notes `played`. The next one is never carried past the barline. */
  tick(dtMs: number, played: number): void {
    const behind = Math.max(0, (this.hits[played - 1] ?? 0) - this.nowMs);
    const pulled = Math.min(behind, dtMs * (CATCH_UP - 1));
    const next = this.waiting(played);
    this.stoodMs = next !== null && next === this.standing ? this.stoodMs + dtMs : 0;
    this.standing = next ?? -1;
    this.nowMs = Math.min(this.nowMs + dtMs + pulled, this.hits[played] ?? Infinity);
  }

  /** How long until the next note is at the barline, if nobody hurries it. */
  comingMs(played: number): number {
    return Math.max(0, (this.hits[played] ?? 0) - this.nowMs);
  }

  /** The note standing at the barline to be tapped, or null while it is on its way or there is none. */
  waiting(played: number): number | null {
    const hit = this.hits[played];
    return hit !== undefined && this.nowMs >= hit ? played : null;
  }
}
