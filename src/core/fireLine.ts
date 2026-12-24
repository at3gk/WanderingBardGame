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
 * brings the dot back. Whether a name was enough does quietly set how soon that
 * letter shows on tomorrow's walk (`askedByName` in `core/scaffold.ts`).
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

/** A run of the song's notes, from the first up to but not including the last. */
type Phrase = [from: number, to: number];

/** The song cut where a singer would breathe. Scraps too short to ask about are left out. */
function phrases(song: Song): Phrase[] {
  const found: Phrase[] = [];
  let beat = -(song.pickupBeats ?? 0);
  const beatAt = song.notes.map((note) => (beat += note.beats) - note.beats);
  const onBar = (i: number) => {
    const bars = beatAt[i] / song.beatsPerBar;
    return Math.abs(bars - Math.round(bars)) < 1e-6;
  };
  const endOf = (from: number): number => {
    let sounded = 0;
    let lastBar = 0;
    for (let i = from; i < song.notes.length; i++) {
      const note = song.notes[i];
      if (i > from && onBar(i) && sounded >= LINE_MIN_NOTES) lastBar = i;
      if (note.rest) continue;
      if (sounded === LINE_MAX_NOTES) return lastBar || i;
      sounded += 1;
      // A held note or a breath is where a singer would stop.
      const next = song.notes[i + 1];
      if (sounded >= LINE_MIN_NOTES && (note.beats >= 2 || next?.rest)) return next?.rest ? i + 2 : i + 1;
    }
    return song.notes.length;
  };
  for (let from = 0; from < song.notes.length; ) {
    const to = endOf(from);
    const sounded = song.notes.slice(from, to).filter((note) => !note.rest).length;
    if (from === 0 || sounded >= LINE_MIN_NOTES) found.push([from, to]);
    from = to;
  }
  return found;
}

function lineOf(song: Song, [from, to]: Phrase, known: (step: number) => boolean): LineNote[] {
  const key = practiceKey(song);
  const seen = new Set<number>();
  const line: LineNote[] = [];
  for (const note of song.notes.slice(from, to)) {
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

/**
 * The tune's opening line. `known` says whether the walk has already faded the
 * letter off a place. Empty when there is not enough of a tune to find.
 */
export function fireLine(song: Song, known: (step: number) => boolean = () => false): LineNote[] {
  const [opening] = phrases(song);
  return opening ? lineOf(song, opening, known) : [];
}

/**
 * Of all the lines in tonight's tunes, the one that asks for the place this
 * player knows least; the earlier one when nothing is between them.
 *
 * Openings alone never ask for low F, and hardly ever for A or B, in the whole
 * songbook (run 437). `reading` is `readingOf` in `core/scaffold.ts`.
 */
export function mostUsefulLine(
  songs: readonly Song[],
  known: (step: number) => boolean,
  reading: (step: number) => number,
): { song: Song; line: LineNote[] } | null {
  let best: { song: Song; line: LineNote[] } | null = null;
  let weakest = Infinity;
  for (const song of songs) {
    for (const phrase of phrases(song)) {
      const line = lineOf(song, phrase, known);
      const least = Math.min(...line.filter((note) => note.asked).map((note) => reading(note.step)));
      if (line.length === 0 || (best && least >= weakest)) continue;
      best = { song, line };
      weakest = least;
    }
  }
  return best;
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

/**
 * What one tap, or one asking for help, says about the note being found: true
 * when its name alone was enough, false when the dot had to come back, null
 * when it says nothing yet or the dot was there from the start.
 */
export function nameWasEnough(
  before: LineProgress,
  after: LineProgress,
  line: readonly LineNote[],
): boolean | null {
  if (!line[before.index]?.asked || before.helped) return null;
  if (after.index > before.index) return true;
  return after.helped ? false : null;
}

/** Tonight's page, once the line is found. Never says how. */
export function lineFoundLine(title: string): string {
  return `You found a line of ${title} on the staff.`;
}
