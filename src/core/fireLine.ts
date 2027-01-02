/**
 * The fire asks for one line (ROADMAP M8, run 434).
 *
 * The walk shows where every note sits and says its name, but a tap on the
 * walk only proves timing. Here the opening line of tonight's tune is found on
 * a big still staff, and the asking is the point: the first time a place turns
 * up a dot shows it, and when it comes back only its *name* is given and the
 * player finds the place. That is reading, and recalling is what makes it
 * stick. A place whose letter the walk has already faded is asked straight away, and so is
 * one whose name was enough the last time a fire asked (`askOutright`, run 648).
 * The same note again straight after is never asked: its answer is the note just
 * written (run 487), so the dot stays and the thumb plays on.
 *
 * Nothing is marked. A note that isn't the one only sounds, and a second one
 * brings the dot back. Whether a name was enough does quietly set how soon that
 * letter shows on tomorrow's walk (`askedByName` in `core/scaffold.ts`).
 */

import { FREE_PLAY_HIGH_STEP, FREE_PLAY_LOW_STEP, practiceKey } from './freePlay';
import { markInKey, stepInKey } from './notation';
import type { Song } from './song';

export interface LineNote {
  step: number;
  semitone: number;
  /** Until the next note, any rest after it included, for playing the line back. */
  beats: number;
  /** The note's own length, as it is written. */
  value: number;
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
    const step = stepInKey(note.semitone, key);
    if (step === null || step < FREE_PLAY_LOW_STEP || step > FREE_PLAY_HIGH_STEP) continue;
    line.push({ step, semitone: note.semitone, beats: note.beats, value: note.beats, asked: line.at(-1)?.step !== step && (seen.has(step) || known(step)) });
    seen.add(step);
  }
  return line.length >= 2 ? line : [];
}

/**
 * The tune's opening line, or the first after it that asks for something: some
 * tunes open on one note over and over. `known` says which places need
 * no dot first (`askOutright` in `core/scaffold.ts`). Empty when there is not enough of a
 * tune to find.
 */
export function fireLine(song: Song, known: (step: number) => boolean = () => false): LineNote[] {
  const lines = phrases(song).map((phrase) => lineOf(song, phrase, known));
  return lines.find(asksSomething) ?? lines[0] ?? [];
}

const asksSomething = (line: readonly LineNote[]) => line.some((note) => note.asked);

/**
 * How many fires back a line is remembered, so the next ones ask for another.
 *
 * Every fire from the first to the festival's: a line that comes back can be played from memory,
 * and that is not reading (M186, run 607). With 4, two of the thirteen had been asked before.
 */
export const LINES_REMEMBERED = 12;

/** What makes two lines the same to somebody finding them: the places, in order. */
export function lineKey(line: readonly LineNote[]): string {
  return line.map((note) => note.step).join(' ');
}

/** `lately` with tonight's line added, the oldest first. */
export function rememberLine(lately: readonly string[], line: readonly LineNote[]): string[] {
  const key = lineKey(line);
  return [...lately.filter((one) => one !== key), key].slice(-LINES_REMEMBERED);
}

/**
 * Of all the lines in tonight's tunes, the one that asks for the place this
 * player knows least; the earlier one when nothing is between them. A line
 * that is remembered waits until the others have had their turn (run 487): a
 * child whose letters are slow to come was asked the same one three nights running.
 *
 * Before that come two claims, weighed alike (`claimOf`, M232, run 645): a name that
 * was not enough at the last fire, and a place no fire has asked for; best a line with
 * both. Going by the least known alone, a slow child met a name again at the next fire
 * three times in ten, and a beginner might never be asked for low F. With only the
 * first claim, new places waited too long.
 *
 * A line that asks for a sharp or a flat comes before the rest (M156, run 582).
 * Only an evening with a tune from the second book has one, and weighed by its
 * place alone it lost nearly every time to a plain line walked the same day.
 *
 * Openings alone never ask for low F, and hardly ever for A or B, in the whole
 * songbook (run 437). `reading` is `readingOf` in `core/scaffold.ts`.
 */
export function mostUsefulLine(
  songs: readonly Song[],
  known: (step: number) => boolean,
  reading: (step: number) => number,
  lately: readonly string[] = [],
  claim: (step: number) => 'owed' | 'new' | null = () => null,
): { song: Song; line: LineNote[] } | null {
  let best: { song: Song; line: LineNote[] } | null = null;
  let weakest = Infinity;
  let marked = false;
  let claimed = 0;
  let recent = Infinity;
  for (const song of songs) {
    for (const phrase of phrases(song)) {
      const line = lineOf(song, phrase, known);
      if (!asksSomething(line)) continue;
      const least = Math.min(...line.filter((note) => note.asked).map((note) => reading(note.step)));
      const last = lately.indexOf(lineKey(line)); // -1 is not lately; then the longest ago
      const marks = line.some((note) => note.asked && markInKey(note.step, practiceKey(song)) !== null);
      const asks = [...new Set(line.flatMap((note) => (note.asked ? [note.step] : [])))].map(claim);
      // Between lines with the same claims, the one that asks for more such places.
      const claims = new Set(asks.filter(Boolean)).size + asks.filter(Boolean).length / 100;
      if (last > recent) continue;
      if (last === recent) {
        if (marks !== marked ? marked : claims !== claimed ? claims < claimed : least >= weakest) continue;
      }
      best = { song, line };
      weakest = least;
      marked = marks;
      claimed = claims;
      recent = last;
    }
  }
  if (best) return best;
  // Nothing to ask for in any of them: a line to play through all the same.
  for (const song of songs) {
    const line = fireLine(song, known);
    if (line.length > 0) return { song, line };
  }
  return null;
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

/**
 * Tonight's line as it stands, kept with the walk (M233, run 647): a phone that rings
 * may never bring the app back. Without it a line begun was swapped for another one,
 * and a fire that had been answered asked again.
 */
export interface KeptLine {
  /** The tune's id, and which of its lines (`lineKey`). */
  song: string;
  key: string;
  progress: LineProgress;
  /** Places already answered by name, so none is counted twice. */
  told: number[];
  /** Found to the end, or left early: the fire does not ask again. */
  done?: 'found' | 'left';
}

/** What a save says of tonight's line, or null when it makes no sense. */
export function keptLine(raw: unknown): KeptLine | null {
  if (!raw || typeof raw !== 'object') return null;
  const { song, key, progress, told, done } = raw as Record<string, unknown>;
  if (typeof song !== 'string' || typeof key !== 'string') return null;
  const notes = key.split(' ').length;
  const whole = (value: unknown, most: number) => (Number.isInteger(value) ? Math.max(0, Math.min(most, value as number)) : 0);
  const p = (progress && typeof progress === 'object' ? progress : {}) as Record<string, unknown>;
  return {
    song,
    key,
    progress: { index: whole(p.index, notes), strays: whole(p.strays, LINE_HELP_AFTER), helped: p.helped === true },
    told: Array.isArray(told) ? told.filter((step) => Number.isInteger(step)).slice(0, LINE_MAX_NOTES) : [],
    ...(done === 'found' || done === 'left' ? { done } : {}),
  };
}

/** The line of this tune that goes by `key`, if it still has it. */
export function lineByKey(song: Song, key: string, known: (step: number) => boolean): LineNote[] | null {
  return phrases(song).map((phrase) => lineOf(song, phrase, known)).find((line) => line.length > 0 && lineKey(line) === key) ?? null;
}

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

/** The same beside the tune's picture, where there is no room for its name. */
export const LINE_FOUND_BRIEF = 'You found a line of it.';

/** The same place as the note just written: its dot is up because nothing is being asked. */
export function isAgain(index: number, line: readonly LineNote[]): boolean {
  return index > 0 && line[index]?.step === line[index - 1].step;
}
