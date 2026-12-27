/**
 * The tune waits for the player (ROADMAP M4: shown, not told).
 *
 * A newcomer used to get a sentence to read while notes went past. Now the
 * note to play stands at the barline until it is tapped, and the tune moves
 * because they tapped it. The same rule covers a bard who has stopped: there
 * is always a note waiting to start him again, never a tune running past
 * someone who has put the phone down.
 *
 * It waits for a few notes in a row, not one, so the first bar follows the
 * player however slowly they find it. Somebody already in time never sees it:
 * a note tapped on its beat has nothing to wait for.
 *
 * A held note cannot lapse, because the clock never passes its beat. That is
 * all this module does: hold a clock. Judging stays in `performance.ts`.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** Notes in a row that wait to be tapped, each time the waiting begins. */
export const PATIENT_NOTES = 4;

/** Held longer than this, the bard stops walking until the note is played. */
export const STAND_AFTER_MS = 1500;

export interface WaitableBeat {
  index: number;
  hitTimeMs: number;
  rest?: boolean;
}

export class TuneWait {
  private left = 0;
  private target: WaitableBeat | null = null;
  private held = 0;

  /** The note the tune will stop for, or null when it runs freely. */
  get beat(): WaitableBeat | null {
    return this.target;
  }

  /** How long the tune has been held on this note, in ms. */
  get heldMs(): number {
    return this.held;
  }

  /** True while the bard should stand still for the note at the barline. */
  get standing(): boolean {
    return this.held > 0 && (this.left === PATIENT_NOTES || this.held > STAND_AFTER_MS);
  }

  /** Wait for the first playable note at or after `fromMs`, and the few after it. */
  begin(beats: readonly WaitableBeat[], fromMs: number): void {
    this.held = 0;
    this.left = PATIENT_NOTES;
    this.target = beats.find((b) => !b.rest && b.hitTimeMs >= fromMs) ?? null;
  }

  /**
   * Wait again after an interruption, for the first note not yet settled,
   * however late the clock says it is: on a slow phone the last frame drawn
   * can be well behind the clock, and that note was still theirs to play. If a
   * note was being waited for, it still is, unless one before it could still be
   * tapped: that one would go by on the way back.
   */
  pickUp(beats: readonly WaitableBeat[], settledBefore: number): void {
    const open = beats.filter((b) => !b.rest && b.index >= settledBefore);
    if (this.target && !(open.length > 0 && open[0].index < this.target.index)) return;
    this.begin(open, Number.NEGATIVE_INFINITY);
  }

  cancel(): void {
    this.left = 0;
    this.target = null;
    this.held = 0;
  }

  /** The tune clock, which never passes the note being waited for. */
  clock(rawMs: number): number {
    return this.target ? Math.min(rawMs, this.target.hitTimeMs) : rawMs;
  }

  /** One frame. Returns true while the clock is being held. */
  tick(rawMs: number, dtMs: number): boolean {
    if (!this.target || rawMs < this.target.hitTimeMs) return false;
    this.held += Math.max(0, dtMs);
    return true;
  }

  /** A note was played. If it was the one waited for, wait for the next. */
  played(beats: readonly WaitableBeat[], index: number): void {
    if (!this.target || index < this.target.index) return;
    this.held = 0;
    this.left -= 1;
    this.target =
      this.left > 0 ? (beats.find((b) => !b.rest && b.index > index) ?? null) : null;
  }
}
