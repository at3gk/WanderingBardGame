/**
 * The fire asks for one line (ROADMAP M8, run 434).
 *
 * The walk shows where every note sits and says its name, but a tap on the
 * walk only proves timing. Here the opening line of tonight's tune is found on
 * a big still staff, and the asking is the point: the first time a place turns
 * up a dot shows it, and when it comes back only its *name* is given and the
 * player finds the place. That is reading, and recalling is what makes it
 * stick. A place whose letter the walk has already faded is asked straight away.
 *
 * Nothing is marked. A note that isn't the one only sounds, and a second one
 * brings the dot back. Where the line got to is never written down.
 */

import { FREE_PLAY_HIGH_STEP, FREE_PLAY_LOW_STEP, practiceKey } from './freePlay';
import { spellInKey, staffStepAt } from './notation';
import type { Song } from './song';

export interface LineNote {
  step: number;
  semitone: number;
  /** Until the next note, any rest after it included, for playing the line back. */
  beats: number;
  /** Given by name only; the player finds the place. Otherwise the dot shows it. */
  asked: boolean;
}

/** A line is at least this long if the tune allows, so there is something to find twice. */
export const LINE_MIN_NOTES = 5;
/** And at most this long: about half a minute, on one line of staff. */
export const LINE_MAX_NOTES = 10;
/** This many taps elsewhere bring the dot back. */
export const LINE_HELP_AFTER = 2;

/** How many of the song's notes (rests counted) make its opening line. */
function openingLength(song: Song): number {
  let sounded = 0;
  let beat = -(song.pickupBeats ?? 0);
  let lastBar = 0;
  for (const [i, note] of song.notes.entries()) {
    const atBar = i > 0 && Math.abs(beat / song.beatsPerBar - Math.round(beat / song.beatsPerBar)) < 1e-6;
    if (atBar && sounded >= LINE_MIN_NOTES) lastBar = i;
    if (!note.rest && sounded === LINE_MAX_NOTES) return lastBar || i;
    if (!note.rest) sounded += 1;
    beat += note.beats;
    // A held note or a breath is where a singer would stop.
    const next = song.notes[i + 1];
    if (!note.rest && sounded >= LINE_MIN_NOTES && (note.beats >= 2 || next?.rest)) {
      return next?.rest ? i + 2 : i + 1;
    }
  }
  return song.notes.length;
}

/**
 * The tune's opening line. `known` says whether the walk has already faded the
 * letter off a place. Empty when there is not enough of a tune to find.
 */
export function fireLine(song: Song, known: (step: number) => boolean = () => false): LineNote[] {
  const key = practiceKey(song);
  const seen = new Set<number>();
  const line: LineNote[] = [];
  for (const note of song.notes.slice(0, openingLength(song))) {
    if (note.rest) {
      if (line.length > 0) line[line.length - 1].beats += note.beats;
      continue;
    }
    const step = key ? spellInKey(note.semitone, key).step : staffStepAt(note.semitone);
    if (step === null || step < FREE_PLAY_LOW_STEP || step > FREE_PLAY_HIGH_STEP) continue;
    line.push({ step, semitone: note.semitone, beats: note.beats, asked: seen.has(step) || known(step) });
    seen.add(step);
  }
  return line.length >= 2 ? line : [];
}

export interface LineProgress {
  /** The note being found; the line's length once it is all there. */
  index: number;
  /** Taps elsewhere on this note. */
  strays: number;
  /** The dot has been brought back for this note. */
  helped: boolean;
}

export const LINE_START: LineProgress = { index: 0, strays: 0, helped: false };

export function lineFound(progress: LineProgress, line: readonly LineNote[]): boolean {
  return progress.index >= line.length;
}

/** Whether the dot is up on the note being found. */
export function dotShown(progress: LineProgress, line: readonly LineNote[]): boolean {
  const note = line[progress.index];
  return note !== undefined && (!note.asked || progress.helped);
}

/** Bring the dot back for this note. */
export function helpLine(progress: LineProgress): LineProgress {
  return { ...progress, helped: true };
}

/** One tap on the staff. */
export function lineTap(progress: LineProgress, step: number, line: readonly LineNote[]): LineProgress {
  const note = line[progress.index];
  if (!note) return progress;
  if (step === note.step) return { index: progress.index + 1, strays: 0, helped: false };
  const strays = progress.strays + 1;
  // The right name an octave away is a right answer to the question as asked,
  // so it is shown at once which of the two the tune means.
  const sameName = (step - note.step) % 7 === 0;
  return { ...progress, strays, helped: progress.helped || sameName || strays >= LINE_HELP_AFTER };
}

/** Tonight's page, once the opening is found. Never says how. */
export function lineFoundLine(title: string): string {
  return `You found the opening of ${title} on the staff.`;
}
