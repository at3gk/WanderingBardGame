/**
 * Is this tap an answer, or a thumb that has not stopped? (ROADMAP M45, run 476.)
 *
 * The road stops for people, and at the fire, and there a tap means "walk on".
 * A child tapping along to the tune does not stop when the road does, so the
 * next tap after a short guard sent the bard past somebody nobody had looked at.
 * A longer guard would only make a reader wait. What tells the two apart is a
 * breath: a person who has looked up from the notes stops tapping first.
 *
 * So a tap answers when it comes after a pause, or is the second since one (the
 * first may have landed inside the guard). The third and on, each soon after the
 * last, is drumming. Whoever asks must have an end of their own, so that nobody
 * who never pauses is kept anywhere.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** A gap this long is a breath. A gentle beat for a small child is under a second. */
export const BREATH_MS = 1200;
/** Taps after a breath that still count as an answer. */
const ANSWERS = 2;

export class Drumming {
  private run = 0;
  private lastMs = Number.NEGATIVE_INFINITY;

  /** Any touch, anywhere, at `atMs` on a steady clock. Call it before asking. */
  touch(atMs: number): void {
    if (!Number.isFinite(atMs)) return;
    this.run = atMs - this.lastMs >= BREATH_MS ? 1 : this.run + 1;
    this.lastMs = atMs;
  }

  /** Whether the latest touch was one of a run, and so meant for no one thing. */
  get going(): boolean {
    return this.run > ANSWERS;
  }
}
