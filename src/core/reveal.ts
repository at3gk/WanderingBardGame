/**
 * The letter-reveal schedule for one scheduled tune — the bridge between
 * the scaffold (which knows how well each staff position is known) and the
 * staff renderer (which needs one number per note: how many milliseconds
 * before the barline its letter becomes readable).
 *
 * This is the moment the learning model stops being decorative: it has
 * been complete and tested since v0.4, but until this bridge nothing in
 * the live game asked it anything — every letter simply printed at spawn.
 * The wiring is deliberately computed at schedule time, once per tune,
 * because the model's own contract says display support is derived per
 * note and never written back (`displaySupport`); what changes mid-tune is
 * handled by the answer rule instead (a struck or missed note always shows
 * its letter — the renderer owns that).
 *
 * The kindness default falls out of the arithmetic rather than being a
 * special case: a brand-new scaffold holds every position at full support,
 * full support's lead is the whole flight, so a new player's staff is
 * byte-identical to the old always-labelled one. Fading only ever begins
 * where strength has been earned.
 */

import { markInKey, type KeySignature } from './notation';
import {
  displaySupport,
  leadMsFor,
  supportFor,
  type ScaffoldState,
} from './scaffold';

export interface TuneContext {
  /** The meter is sagging as this tune is scheduled — one extra band of help. */
  struggling: boolean;
  /** The player is plainly lost — full help, whatever the model says. */
  lost: boolean;
  /** The tune's key, if its signature alters anything. */
  key?: KeySignature | null;
}

/**
 * One reveal lead per beat, in flight milliseconds before the hit.
 *
 * `steps` carries the staff step of each beat in schedule order, or null
 * for a rest (rests carry no letter; they get the full lead so nothing
 * downstream has to special-case them). `notesPerPass` is the song's own
 * note count, so a tune expanded into several passes labels the first
 * sighting of each position *per pass* — these songs are built of exact
 * repeats, and the teacher points at the note once each time through.
 */
export function revealLeads(
  scaffold: ScaffoldState,
  steps: ReadonlyArray<number | null>,
  notesPerPass: number,
  ctx: TuneContext,
  /** `STANDING_LEAD_MS` where the notes wait to be tapped. */
  table?: readonly number[],
): number[] {
  const per = notesPerPass > 0 ? Math.floor(notesPerPass) : steps.length;
  const leads: number[] = [];
  let seen = new Set<number>();
  for (let i = 0; i < steps.length; i++) {
    if (per > 0 && i % per === 0) seen = new Set<number>();
    const step = steps[i];
    if (step === null || !Number.isFinite(step)) {
      leads.push(leadMsFor(4));
      continue;
    }
    const firstInPass = !seen.has(step);
    seen.add(step);
    const support = displaySupport(supportFor(scaffold, step), {
      firstInPass,
      altered: markInKey(step, ctx.key ?? null) !== null,
      struggling: ctx.struggling,
      lost: ctx.lost,
    });
    leads.push(leadMsFor(support, table));
  }
  return leads;
}

/** The answer arrives rather than pops. */
const LETTER_IN_MS = 150;

/**
 * How much of a coming note's letter is to be seen, 0 to 1, `remainingMs`
 * before it is at the barline and `stoodMs` after it began to wait there.
 */
export function letterShown(leadMs: number, remainingMs: number, stoodMs = 0): number {
  return Math.min(1, Math.max(0, (leadMs - remainingMs + stoodMs) / LETTER_IN_MS));
}

/** A letter up for less than this has not been read. */
const READ_MS = 600;

/**
 * Struck after it stood `stoodMs`: has it still to say its letter? Only where notes
 * stand to be tapped; on the walk the letter is always there before the tap.
 */
export function owesAnswer(leadMs: number, stoodMs: number): boolean {
  return leadMs < 0 && stoodMs < READ_MS - leadMs;
}

/**
 * A note struck before its letter could be read stays on the paper this long with the
 * letter in it, then goes. A struck note is otherwise gone in under half a
 * second, which would be asking and not telling.
 */
export const ANSWER_MS = 1100;
/** The last part of it, in which the note fades; it begins at once when the next is struck, or two letters lie on each other. */
export const ANSWER_OUT_MS = 300;

/** How present such a note is, `sinceMs` after it was struck. */
export function answerAlpha(sinceMs: number): number {
  return Math.min(1, Math.max(0, (ANSWER_MS - sinceMs) / ANSWER_OUT_MS));
}
