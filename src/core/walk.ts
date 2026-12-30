/**
 * The walk, played rather than watched (DESIGN.md v0.8).
 *
 * v0.6 quietly made walking automatic and inputless. This module is the pure
 * half of putting the core mechanic back: while the bard walks, the current
 * song's notes scroll toward the barline exactly as they do at a busk, and
 * the song meter — the same meter, `songMeter.ts`, held in [0,1] by
 * `performance.ts` — decides the stride.
 *
 * Two jobs, both free of any rendering:
 *
 *   - `walkPaceFactor` maps the meter to a walking speed multiplier. Healthy
 *     meter, full stride; drained, the bard slows and then stands, playing
 *     quietly in place. There is no fail state anywhere in this: missing
 *     costs meter, the meter costs stride, and both come straight back with
 *     the rhythm. The map is a pure function of the meter, so recovery is as
 *     instant as the meter itself — a hit moves the meter, and the pace
 *     moves with it on the same frame.
 *
 *   - `startWalkTune`/`extendWalkTune` keep an endless schedule of one song
 *     under the walk. A busk expands a fixed number of passes up front
 *     because a busk ends; the walk does not end, so passes are appended as
 *     the clock approaches the horizon, seamlessly (the seam between passes
 *     is exactly the last note's written length — `expandSong`'s contract).
 *     Every half minute or so the seam has a bar's rest in it (M143, run 572):
 *     the tune used to run into itself from the first note to the busk, 112
 *     seconds and 132 taps with nowhere to look up. It is written on the
 *     staff like any other rest, and the band plays through it.
 */

import { PERFORMANCE_METER_CONFIG } from './performance';
import type { SongMeterConfig } from './songMeter';
import { beatIntervalMs } from './beats';
import { expandSong, songDurationMs, type Song, type SongBeat } from './song';

/**
 * Metres per second at full stride.
 *
 * Here rather than in the scene because it is half of how long a leg takes;
 * `legPace.test.ts` divides the road by it.
 */
export const WALK_SPEED = 2.2;

/**
 * At or below this meter the bard has stopped walking.
 *
 * Deliberately well below the meter's own `fullStrideMeter` rather than at
 * it: the threshold is where the stride is *full*, and the band between the
 * two is where the bard visibly slows — which is the whole feedback. A
 * binary walk/stop at one threshold reads as punishment; a stride that eases
 * off reads as the tune winding down, which is what is actually happening.
 */
export const WALK_STOP_METER = 0.05;

/**
 * How far ahead of the clock the schedule must always reach, in ms.
 *
 * Comfortably longer than a note's flight down the staff, so a note is
 * always scheduled well before it would need to spawn, and short enough
 * that a backgrounded tab returning after an hour appends passes in a few
 * frames rather than all at once.
 */
export const WALK_TUNE_HORIZON_MS = 8000;

/** Most passes one `extendWalkTune` call may append. A guard, not a tuning. */
const MAX_PASSES_PER_EXTEND = 64;

/**
 * The walking-speed multiplier for a meter value in [0,1].
 *
 * 1 at or above the meter's walking threshold, 0 at or below
 * `WALK_STOP_METER`, linear between. Linear rather than eased because the
 * bottom of the ramp is where recovery lives: the first hit out of a stall
 * (+0.12 with the default meter) must visibly move the bard, and an eased
 * curve spends that first hit on almost nothing.
 *
 * A non-finite meter reads as full stride. A bad number must never stop the
 * walk — the same stance every sanitiser in `performance.ts` takes.
 */
export function walkPaceFactor(
  meter: number,
  config: SongMeterConfig = PERFORMANCE_METER_CONFIG,
): number {
  const value = Number.isFinite(meter) ? Math.min(1, Math.max(0, meter)) : 1;
  const full = Math.max(WALK_STOP_METER + 1e-6, config.fullStrideMeter);
  if (value <= WALK_STOP_METER) return 0;
  if (value >= full) return 1;
  return (value - WALK_STOP_METER) / (full - WALK_STOP_METER);
}

/**
 * A song kept endlessly under the walk.
 *
 * `beats` is grown *in place* by `extendWalkTune`, on purpose: the scene
 * hands the same array to the performance judge and to the staff renderer,
 * both of which track their position in it by index, so appending to one
 * shared array is what keeps the three views of the schedule from ever
 * disagreeing. (Replacing the array would reset the renderer's scan and
 * re-spawn every note on screen.)
 */
export interface WalkTune extends TunePart {
  bpm: number;
  beats: SongBeat[];
  /** The tune this one gives way to, or null. Its notes may be on the staff already. */
  next: TunePart | null;
}

/** One song's share of the schedule. */
interface TunePart {
  song: Song;
  /** One pass of the song, in ms: the offset between repetitions. */
  passLengthMs: number;
  /** Passes scheduled so far. */
  passes: number;
  /** Where on the tune clock its first pass begins. */
  fromMs: number;
  /** The index of its first note. */
  fromIndex: number;
  /** Passes played before he draws breath. */
  versePasses: number;
  /** The rests that make up that breath, in beats: together, one bar. */
  breath: number[];
}

/**
 * A tune is played for at least this long before a breath, in whole passes. Then it
 * comes round again, or another takes over.
 */
export const VERSE_MS = 30_000;
/** With less road than this left after the change, there is no change: a tune begun and dropped is worse. */
export const CHANGE_LEAVES_MS = 10_000;

function tunePart(song: Song, bpm: number, fromMs = 0, fromIndex = 0): TunePart {
  const passLengthMs = songDurationMs(song, bpm);
  const pickup = song.pickupBeats ?? 0;
  return {
    song,
    passLengthMs,
    passes: 0,
    fromMs,
    fromIndex,
    // Not a hair over 30 s: a pass that ends at 29.99 is not worth another.
    versePasses: passLengthMs > 0 ? Math.max(1, Math.ceil((VERSE_MS - 50) / passLengthMs)) : 1,
    // A tune with an upbeat ends in a short bar: that is filled first, and the next one left short for the upbeat.
    breath: pickup > 0 ? [pickup, song.beatsPerBar - pickup] : [song.beatsPerBar],
  };
}

const breathMs = (part: TunePart, bpm: number) => part.breath.reduce((sum, beats) => sum + beats, 0) * beatIntervalMs(bpm);

/** Schedule one more pass, and the breath after it if it ends a verse. */
function appendPass(part: TunePart, bpm: number, beats: SongBeat[]): void {
  const { song, passLengthMs, versePasses, breath } = part;
  const breaths = Math.floor(part.passes / versePasses);
  const startMs = part.fromMs + passLengthMs * part.passes + breaths * breathMs(part, bpm);
  const startIndex = part.fromIndex + song.notes.length * part.passes + breaths * breath.length;
  beats.push(...expandSong(song, bpm, startMs, startIndex));
  part.passes += 1;
  if (part.passes % versePasses !== 0) return;
  let atMs = startMs + passLengthMs + beatIntervalMs(bpm);
  breath.forEach((length, i) => {
    const rest: SongBeat = { index: startIndex + song.notes.length + i, hitTimeMs: atMs, semitone: 0, beats: length, rest: true, breath: true };
    // A bar's silence is written as a whole rest, however many beats the bar has.
    if (length === song.beatsPerBar) rest.beats = 4;
    if (i === breath.length - 1) rest.opensBar = true;
    beats.push(rest);
    atMs += length * beatIntervalMs(bpm);
  });
}

/** `index` with the breaths left out: what it would be if the passes ran straight on. */
export function sungIndex(part: Pick<TunePart, 'song' | 'fromIndex' | 'versePasses' | 'breath'>, index: number): number {
  const verse = part.versePasses * part.song.notes.length;
  const per = verse + part.breath.length;
  const since = Math.max(0, index - part.fromIndex);
  const verses = Math.floor(since / per);
  return part.fromIndex + verses * verse + Math.min(since - verses * per, verse);
}

/** How long after `index` is struck the next breath begins, in ms. */
export function untilBreathMs(tune: WalkTune, beat: SongBeat): number {
  const verse = tune.versePasses * tune.song.notes.length + tune.breath.length;
  const verses = Math.floor(Math.max(0, beat.index - tune.fromIndex) / verse);
  const verseMs = tune.versePasses * tune.passLengthMs;
  return tune.fromMs + (verses + 1) * verseMs + verses * breathMs(tune, tune.bpm) + beatIntervalMs(tune.bpm) - beat.hitTimeMs;
}

/** Is `nowMs` inside a breath, when there is nothing to tap? */
export function isBreath(beats: readonly SongBeat[], nowMs: number): boolean {
  for (let i = beats.length - 1; i >= 0; i--) if (beats[i].hitTimeMs <= nowMs) return beats[i].breath === true;
  return false;
}

/**
 * Begin a tune at clock zero, with one pass scheduled.
 *
 * `change` is a second tune to go over to, after the first breath, and how much
 * road (in ms at full stride) there is to play both on (M113, run 543).
 */
export function startWalkTune(song: Song, bpm: number, change?: { song: Song; roadMs: number }): WalkTune {
  const part = tunePart(song, bpm);
  const tune: WalkTune = { ...part, bpm, beats: [], next: null };
  appendPass(tune, bpm, tune.beats);
  if (change && change.song.id !== song.id && part.passLengthMs > 0) {
    const fromMs = part.versePasses * part.passLengthMs + breathMs(part, bpm);
    if (change.roadMs - fromMs >= CHANGE_LEAVES_MS) {
      const fromIndex = part.versePasses * song.notes.length + part.breath.length;
      tune.next = tunePart(change.song, bpm, fromMs, fromIndex);
    }
  }
  return tune;
}

/** Go over to the next tune once this one, and the breath after it, is behind (`noteIndex`). True when it just did. */
export function turnWalkTune(tune: WalkTune, noteIndex: number): boolean {
  if (!tune.next || noteIndex < tune.next.fromIndex) return false;
  Object.assign(tune, tune.next);
  tune.next = null;
  return true;
}

/**
 * Append passes until the schedule reaches `nowMs + horizonMs`.
 *
 * Returns how many passes were appended, which is 0 whenever the horizon is
 * already covered — the ordinary case, so the per-frame cost is one
 * comparison. A degenerate song (no notes, or a non-positive pass length)
 * appends nothing rather than looping.
 */
export function extendWalkTune(
  tune: WalkTune,
  nowMs: number,
  horizonMs: number = WALK_TUNE_HORIZON_MS,
): number {
  if (tune.passLengthMs <= 0 || tune.song.notes.length === 0) return 0;
  const target = (Number.isFinite(nowMs) ? nowMs : 0) + Math.max(0, horizonMs);
  let appended = 0;
  while (appended < MAX_PASSES_PER_EXTEND) {
    const last = tune.beats[tune.beats.length - 1];
    if (last && last.hitTimeMs >= target) break;
    const part = tune.next && tune.beats.length >= tune.next.fromIndex ? tune.next : tune;
    appendPass(part, tune.bpm, tune.beats);
    appended += 1;
  }
  return appended;
}
