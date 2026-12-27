import type { Judgement } from './performance';

/**
 * Was that note played, or only hit? (ROADMAP M23, run 445.)
 *
 * The windows are kind, so a thumb drumming anywhere hits every note. It should:
 * the note sounds, pays, and nobody is told anything. But each hit also counts
 * toward taking that place's letter away, and drumming is no sign that anyone
 * looked at it. So a hit teaches only when
 *
 *  - it landed in time (a late answer still needed its letter), and
 *  - no more than one of the last few taps fell where there was no note.
 *
 * It cannot tell a reader from someone tapping a steady beat, and does not try:
 * keeping time with the tune is playing it. When unsure it says no, which only
 * means a letter stays a little longer.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** Taps remembered. About two bars, so one wild moment is soon forgotten. */
const REMEMBERED = 8;
const STRAYS_ALLOWED = 1;
/** One extra tap this soon after a hit is the same thumb bouncing. */
const BOUNCE_MS = 120;
/** A note that goes by this long after the last tap went by nobody. */
const PLAYING_MS = 4000;

export class Attention {
  /** The last few taps, oldest first: true for one that met no note. */
  private strays: boolean[] = [];
  private lastHitMs = Number.NEGATIVE_INFINITY;
  private lastTapMs = Number.NEGATIVE_INFINITY;

  /** A tap with no note under it, at `atMs` on any steady clock. False for a bounce. */
  stray(atMs: number): boolean {
    this.lastTapMs = atMs;
    const bounced = atMs - this.lastHitMs <= BOUNCE_MS;
    // One bounce a hit. A second is drumming.
    this.lastHitMs = Number.NEGATIVE_INFINITY;
    if (!bounced) this.remember(true);
    return !bounced;
  }

  /** A tap that hit a note. True when it should count as learning its place. */
  hit(judgement: Judgement, atMs: number): boolean {
    this.lastHitMs = atMs;
    this.lastTapMs = atMs;
    this.remember(false);
    if (judgement !== 'perfect' && judgement !== 'good') return false;
    return this.strays.filter(Boolean).length <= STRAYS_ALLOWED;
  }

  /**
   * A note went by with no tap. True when somebody was playing, so it says the
   * place was not ready. Looking at the view, or a phone put down, says nothing.
   */
  passed(atMs: number): boolean {
    return atMs - this.lastTapMs <= PLAYING_MS;
  }

  private remember(stray: boolean): void {
    this.strays.push(stray);
    if (this.strays.length > REMEMBERED) this.strays.shift();
  }
}
