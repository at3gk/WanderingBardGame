/**
 * The journal's one line, and the one line waiting behind it (task 279).
 *
 * The journal speaks one line at a time, and `say` replaces whatever is up
 * — that is the design (one voice, never a scrolling log). But a few lines
 * must not be eaten by the line that happens to land in the same frame:
 * the walk's one instruction, raised in the same constructor as the road's
 * greeting, was never seen by a new player (run 361). `sayAfter` puts a
 * line in a single waiting slot: it is shown when the current line's hold
 * runs out, and a later `say` that replaces the current line leaves it
 * waiting rather than lost. One slot, not a queue — a queue is a log.
 *
 * Every hold is a reading hold (task 285): the caller's hold is a floor,
 * and a long line stays up long enough to read while tapping
 * (`readingHoldSec`). The hold `say` returns is the one actually used.
 *
 * Pure (no DOM) so it can be tested headless; `Hud` owns the element and
 * applies what `tick` tells it.
 */

import { readingHoldSec } from './readingHold';

export interface JournalLine {
  readonly line: string;
  readonly holdSec: number;
}

/** What the card should do this frame. */
export type JournalChange =
  | { readonly kind: 'show'; readonly line: string; readonly holdSec: number }
  | { readonly kind: 'hide' }
  | null;

const MIN_HOLD_SEC = 0.5;

export class JournalSlot {
  private hold = 0;
  private waiting: JournalLine | null = null;

  /** Seconds the current line has left (0 when the card is down). */
  get holdLeft(): number {
    return this.hold;
  }

  /** The line waiting behind the current one, if any. */
  get pending(): JournalLine | null {
    return this.waiting;
  }

  /**
   * Replace the current line now with `line`, held at least `holdSec` and
   * long enough to read. Returns the hold actually used.
   */
  say(holdSec: number, line: string = ''): number {
    this.hold = Math.max(MIN_HOLD_SEC, readingHoldSec(line, holdSec));
    return this.hold;
  }

  /**
   * Show `line` after the current one. If nothing is up, it is shown now
   * (returned as a `show`); otherwise it takes the waiting slot (replacing
   * any line already waiting there — one slot) and `null` is returned.
   */
  sayAfter(line: string, holdSec: number): JournalChange {
    if (this.hold <= 0) {
      const hold = this.say(holdSec, line);
      return { kind: 'show', line, holdSec: hold };
    }
    this.waiting = { line, holdSec };
    return null;
  }

  /** Take the card down early. A waiting line comes up on the next tick. */
  clear(): void {
    this.hold = 0;
  }

  /** Advance by `dt` seconds and report whether the card changes. */
  tick(dt: number): JournalChange {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (this.hold > 0) {
      this.hold -= step;
      if (this.hold > 0) return null;
      this.hold = 0;
      if (!this.waiting) return { kind: 'hide' };
    }
    if (!this.waiting) return null;
    const next = this.waiting;
    this.waiting = null;
    const hold = this.say(next.holdSec, next.line);
    return { kind: 'show', line: next.line, holdSec: hold };
  }
}
