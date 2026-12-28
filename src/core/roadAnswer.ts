/**
 * The road answers a line played (ROADMAP M26, run 448).
 *
 * From the first note to the first crowd is about a hundred seconds, and nothing
 * out there used to notice the music. Now, when a line of the tune has been played to its end,
 * birds go up from the grass ahead and call back the note it ended on.
 *
 * It only ever answers. A line that was not played gets nothing said about it,
 * no count is shown or kept, and nothing is won. Lines are answered now and
 * then rather than every time, so that it stays an event and leaves the eye free for the staff.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

import type { Song } from './song';

/** Fewer notes than this is half a line. */
export const LINE_MIN_NOTES = 5;
/** A tune that never draws breath is cut at the next bar line after this many. */
const LINE_LONG_NOTES = 12;
/** A note this long, in beats, is where a singer breathes. */
const BREATH_BEATS = 2;
/** So much of a line has to have been played. */
const LINE_SHARE = 0.75;
/** At least this long from one answer to the next. */
export const ANSWER_GAP_MS = 20000;
/** How many go up. Enough the first time to be seen by somebody watching the staff; never a cloud,
 * which looks like bats by moonlight. */
const FLIGHTS = [3, 2, 4, 3];
export const FLIGHT_MOST = 4;

/** The tune's lines, each as the places in `song.notes` that sound. */
export function songLines(song: Song): number[][] {
  const lines: number[][] = [];
  let line: number[] = [];
  let beat = -(song.pickupBeats ?? 0);
  song.notes.forEach((note, i) => {
    beat += note.beats;
    if (note.rest) return;
    line.push(i);
    const bars = beat / song.beatsPerBar;
    const atBar = Math.abs(bars - Math.round(bars)) < 1e-6;
    const breath = note.beats >= BREATH_BEATS || song.notes[i + 1]?.rest === true;
    if ((line.length >= LINE_MIN_NOTES && breath) || (line.length >= LINE_LONG_NOTES && atBar)) {
      lines.push(line);
      line = [];
    }
  });
  // A scrap left at the end belongs to the line before it.
  if (line.length >= LINE_MIN_NOTES || lines.length === 0) {
    if (line.length > 0) lines.push(line);
  } else {
    lines[lines.length - 1].push(...line);
  }
  return lines;
}

export class RoadAnswer {
  private lines = new Map<number, number[]>();
  private notesPerPass = 1;
  private from = 0;
  private readonly hits = new Set<number>();
  private lastMs = Number.NEGATIVE_INFINITY;
  private flights = 0;

  /** A new stretch of walking, with its own tune and its own clock. */
  begin(song: Song): void {
    this.lines = new Map(songLines(song).map((line) => [line[line.length - 1], line]));
    this.notesPerPass = Math.max(1, song.notes.length);
    this.from = 0;
    this.hits.clear();
    this.lastMs = Number.NEGATIVE_INFINITY;
  }

  /** Another tune on the same clock, its first note being number `from`. */
  change(song: Song, from: number): void {
    const { lastMs } = this;
    this.begin(song);
    this.from = from;
    this.lastMs = lastMs;
  }

  /**
   * A note was played: `index` counts on through repeats of the tune. Gives how
   * many birds go up, 0 nearly always. `free` is false when the road is about
   * to do something else, and then the line is simply not answered.
   */
  hit(index: number, atMs: number, free = true): number {
    this.hits.add(index);
    const place = (index - this.from) % this.notesPerPass;
    const line = this.lines.get(place);
    if (!line) return 0;
    const passStart = index - place;
    const played = line.filter((i) => this.hits.has(passStart + i)).length;
    this.hits.clear();
    if (!free || played < line.length * LINE_SHARE || atMs - this.lastMs < ANSWER_GAP_MS) return 0;
    this.lastMs = atMs;
    return FLIGHTS[this.flights++ % FLIGHTS.length];
  }
}

/** Birds sing high: the same note, in whichever octave starts at `BIRD_LOW_HZ`. */
const BIRD_LOW_HZ = 1700;
export function birdPitchHz(hz: number): number {
  let up = hz;
  while (up > 0 && up < BIRD_LOW_HZ) up *= 2;
  return up;
}
