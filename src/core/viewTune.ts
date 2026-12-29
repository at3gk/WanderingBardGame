/**
 * What happens at a view (ROADMAP M24, run 446).
 *
 * This used to be six silent seconds, and a newcomer took that
 * for a stall. Now the bard stops and plays the last line of the tune they
 * were walking to, and a bird goes up for every note, higher for a higher one.
 *
 * It plays by itself, so somebody who only watches hears a whole line. But the
 * thumb is still going when he stops, so a tap plays the next note: the one
 * verb keeps its meaning, and nothing here is timed, marked or paid.
 *
 * Since run 570 the line stands on the staff too (`meetingStaff.ts`), so a tap is
 * asked for as it is everywhere else: the first note waits at the barline a
 * while before he begins without them. The notes go down the paper as the birds
 * go down the sky.
 */

import { MEETING_FIRST_MS } from './meetingStaff';
import type { Song } from './song';

export interface ViewNote {
  semitone: number;
  /** Until the next note, any rest after it included. */
  beats: number;
}

/** A line this short is a scrap; longer than this and the walk is kept waiting. */
export const VIEW_MIN_NOTES = 5;
export const VIEW_MAX_NOTES = 11;

/** The tune's last line, from where a singer would last breathe to the end: its sounded notes, as places in `song.notes`. */
export function viewPlaces(song: Song): number[] {
  const line: number[] = [];
  const barAt = (beat: number) => Math.abs(beat / song.beatsPerBar - Math.round(beat / song.beatsPerBar)) < 1e-6;
  const starts: number[] = [];
  const breaths: number[] = [];
  let beat = -(song.pickupBeats ?? 0);
  let afterBreath = false;
  song.notes.forEach((note, i) => {
    if (note.rest) {
      afterBreath = true;
    } else {
      if (barAt(beat)) starts.push(line.length);
      if (afterBreath) breaths.push(line.length);
      line.push(i);
      afterBreath = note.beats >= 2;
    }
    beat += note.beats;
  });
  const fits = (from: number) => line.length - from >= VIEW_MIN_NOTES && line.length - from <= VIEW_MAX_NOTES;
  // After a breath if there is one, else the earliest bar line that fits.
  const from = breaths.filter(fits).pop() ?? starts.find(fits) ?? Math.max(0, line.length - VIEW_MAX_NOTES);
  return line.slice(from);
}

/** The same line, as what sounds: a rest belongs to the note before it. */
export function viewLine(song: Song): ViewNote[] {
  const places = viewPlaces(song);
  return places.map((place, n) => ({
    semitone: song.notes[place].semitone,
    beats: song.notes.slice(place, places[n + 1]).reduce((sum, note) => sum + note.beats, 0),
  }));
}

/** The first note is at the barline, and the camera has begun to turn. */
export const VIEW_LEAD_MS = MEETING_FIRST_MS;
/** The first note stands there this long to be tapped, as at a meeting, before he begins by himself. */
export const VIEW_FIRST_PATIENCE_MS = 2000;
/** To somebody who is tapping, the bard gives this much longer before he plays a note himself. */
export const VIEW_PATIENCE_MS = 500;
/** A tap just after a note he played was meant for that note. */
const SAME_NOTE_MS = 250;
/** Two fingers, or a bounce, are one tap. */
const BOUNCE_MS = 110;
/** The last note rings, and the birds are away, before the walk goes on. */
export const VIEW_TAIL_MS = 2200;
/** Taps meant for the last notes do not cut that off. */
const TAIL_GUARD_MS = 900;

export class ViewTune {
  /** How many notes have sounded. */
  played = 0;
  private dueMs = VIEW_LEAD_MS;
  private sinceMs = Infinity;
  private byHim = false;
  /** How long past its time the next note is left to the player: the first of all, and any after one of theirs. */
  private patienceMs = VIEW_FIRST_PATIENCE_MS;

  constructor(
    readonly notes: readonly ViewNote[],
    private readonly beatMs: number,
  ) {}

  get done(): boolean {
    return this.played >= this.notes.length && this.dueMs <= 0;
  }

  /** Time passes; the note he plays himself, if one is due. */
  tick(dtMs: number): ViewNote | null {
    this.dueMs -= dtMs;
    this.sinceMs += dtMs;
    if (this.played >= this.notes.length) return null;
    if (this.dueMs > -this.patienceMs) return null;
    // Kept, so that he keeps time whatever the frame rate.
    const late = this.patienceMs > 0 ? 0 : this.dueMs;
    this.byHim = true;
    this.patienceMs = 0;
    return this.next(late);
  }

  /** The player's tap: the next note now, or null when the tap was for the last one. */
  tap(): ViewNote | null {
    if (this.played >= this.notes.length) {
      if (this.sinceMs >= TAIL_GUARD_MS) this.dueMs = 0;
      return null;
    }
    this.patienceMs = VIEW_PATIENCE_MS;
    if (this.sinceMs < (this.byHim ? SAME_NOTE_MS : BOUNCE_MS)) return null;
    this.byHim = false;
    return this.next(0);
  }

  private next(lateMs: number): ViewNote {
    const note = this.notes[this.played];
    this.played += 1;
    this.sinceMs = 0;
    this.dueMs = lateMs + (this.played < this.notes.length ? note.beats * this.beatMs : VIEW_TAIL_MS);
    return note;
  }
}

/** Where a note's bird ends up, 0 (the line's lowest note) to 1 (its highest). */
export function birdHeight(notes: readonly ViewNote[], semitone: number): number {
  const all = notes.map((note) => note.semitone);
  const low = Math.min(...all);
  const high = Math.max(...all);
  return high === low ? 0.5 : (semitone - low) / (high - low);
}
