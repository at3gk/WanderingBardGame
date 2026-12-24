/**
 * What happens at a view (ROADMAP M24, run 446).
 *
 * The staff used to go away for six silent seconds, and a newcomer took that
 * for a stall. Now the bard stops and plays the last line of the tune they
 * were walking to, and a bird goes up for every note, higher for a higher one.
 *
 * It plays by itself, so somebody who only watches hears a whole line. But the
 * thumb is still going when the staff leaves, so a tap plays the next note:
 * the one verb keeps its meaning, and nothing here is timed, marked or paid.
 */

import type { Song } from './song';

export interface ViewNote {
  semitone: number;
  /** Until the next note, any rest after it included. */
  beats: number;
}

/** A line this short is a scrap; longer than this and the walk is kept waiting. */
export const VIEW_MIN_NOTES = 5;
export const VIEW_MAX_NOTES = 11;

/** The tune's last line: from where a singer would last breathe to the end. */
export function viewLine(song: Song): ViewNote[] {
  const line: ViewNote[] = [];
  const barAt = (beat: number) => Math.abs(beat / song.beatsPerBar - Math.round(beat / song.beatsPerBar)) < 1e-6;
  const starts: number[] = [];
  const breaths: number[] = [];
  let beat = -(song.pickupBeats ?? 0);
  let afterBreath = false;
  for (const note of song.notes) {
    if (note.rest) {
      if (line.length > 0) line[line.length - 1].beats += note.beats;
      afterBreath = true;
    } else {
      if (barAt(beat)) starts.push(line.length);
      if (afterBreath) breaths.push(line.length);
      line.push({ semitone: note.semitone, beats: note.beats });
      afterBreath = note.beats >= 2;
    }
    beat += note.beats;
  }
  const fits = (from: number) => line.length - from >= VIEW_MIN_NOTES && line.length - from <= VIEW_MAX_NOTES;
  // After a breath if there is one, else the earliest bar line that fits.
  const from = breaths.filter(fits).pop() ?? starts.find(fits) ?? Math.max(0, line.length - VIEW_MAX_NOTES);
  return line.slice(from);
}

/** The camera has begun to turn before the first note. */
export const VIEW_LEAD_MS = 700;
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
  /** The last note was the player's, so the next is left to them a little longer. */
  private patient = false;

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
    if (this.dueMs > (this.patient ? -VIEW_PATIENCE_MS : 0)) return null;
    // Kept, so that he keeps time whatever the frame rate.
    const late = this.patient ? 0 : this.dueMs;
    this.byHim = true;
    this.patient = false;
    return this.next(late);
  }

  /** The player's tap: the next note now, or null when the tap was for the last one. */
  tap(): ViewNote | null {
    if (this.played >= this.notes.length) {
      if (this.sinceMs >= TAIL_GUARD_MS) this.dueMs = 0;
      return null;
    }
    this.patient = true;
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
