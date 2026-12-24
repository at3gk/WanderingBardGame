/**
 * How often to draw (ROADMAP M12): enough to look right, and no more.
 *
 * Every frame costs heat, and a phone that gets hot slows itself down. So:
 * - A walk is drawn at about 60 a second. A 120 Hz screen asks for twice that
 *   and would get twice the heat for a picture nobody can tell apart.
 * - When nothing asks for quick eyes (the fire, an open songbook, a note that
 *   has waited a while) 30 will do, and behind a screen that hides the road,
 *   one a second.
 * - A phone that cannot hold 60 gets a steady 30. Swinging between the two
 *   looks worse than either, and note timing is read off the motion.
 *
 * The picture itself never changes here: tiers are chosen at boot and stay.
 */

/** What the player is looking at. */
export type Looking = 'moving' | 'calm' | 'covered';

/** No more often than this while moving: 60 on 60 and 120 Hz, 45 on 90, 72 on 144. */
const MOVING_GAP_MS = 15;
const CALM_GAP_MS = 1000 / 30;
const COVERED_GAP_MS = 1000;
/** Calm must last this long first, so that a camera still easing is not cut short. */
export const CALM_AFTER_MS = 3000;
/** A rest this long lets the phone cool, and earns another try at 60. */
export const REST_MS = 20_000;

const WINDOW_MS = 4000;
/** Below four fifths of the frames asked for, a window counts as strained. */
const STRAIN = 1.25;
const STRAINED_WINDOWS = 2;
/** Under 24 a second for this many windows on end (40 s): the picture is too much. */
const STRUGGLE_GAP_MS = 1000 / 24;
const STRUGGLE_WINDOWS = 10;
/** Longer than this is a hitch or an absence, not a frame rate. */
const NOT_A_FRAME_MS = 500;

export class FramePace {
  /** The gap between the screen's own refreshes, the smallest seen. */
  private refreshMs = 1000 / 60;
  private readonly asks: number[] = [];
  private lastAskMs: number | null = null;
  private lastFrameMs: number | null = null;
  private lastDrawMs: number | null = null;
  private calmSinceMs: number | null = null;

  private windowMs = 0;
  private windowFrames = 0;
  private strained = 0;
  private slow = 0;

  /** Holding a steady 30 because 60 could not be kept. */
  halved = false;
  /** This phone cannot draw this picture even at 30. Never unset. */
  struggling = false;

  /**
   * Asked at every screen refresh. 'think' runs the game without drawing it:
   * the road is hidden, but its clocks and sound go on.
   */
  due(nowMs: number, looking: Looking): 'draw' | 'think' | 'wait' {
    this.watchScreen(nowMs);
    if (looking === 'moving') {
      if (this.calmSinceMs !== null) {
        if (nowMs - this.calmSinceMs >= REST_MS) this.halved = false;
        this.calmSinceMs = null;
        this.forgetWindow();
        this.lastFrameMs = null;
      }
    } else {
      this.calmSinceMs ??= nowMs;
    }
    const last = this.lastFrameMs;
    if (last !== null && nowMs - last < this.gapMs(nowMs) - this.refreshMs / 2) return 'wait';
    if (last !== null && looking === 'moving') this.watchPhone(nowMs - last);
    this.lastFrameMs = nowMs;
    const hidden = looking === 'covered' && this.settled(nowMs);
    if (hidden && this.lastDrawMs !== null && nowMs - this.lastDrawMs < COVERED_GAP_MS) return 'think';
    this.lastDrawMs = nowMs;
    return 'draw';
  }

  /** Off the screen and back: the time between says nothing about the phone. */
  interrupted(): void {
    this.lastAskMs = null;
    this.lastFrameMs = null;
    this.lastDrawMs = null;
    this.forgetWindow();
  }

  private settled(nowMs: number): boolean {
    return this.calmSinceMs !== null && nowMs - this.calmSinceMs >= CALM_AFTER_MS;
  }

  private gapMs(nowMs: number): number {
    return this.wholeRefreshes(this.settled(nowMs) || this.halved ? CALM_GAP_MS : MOVING_GAP_MS);
  }

  /**
   * Always the same number of refreshes, or the motion stutters. The slack is
   * for a screen measured a little fast.
   */
  private wholeRefreshes(atLeastMs: number): number {
    return Math.max(1, Math.ceil(atLeastMs / this.refreshMs - 0.3)) * this.refreshMs;
  }

  /**
   * Too small a guess is harmless, since a frame can only fall on a refresh
   * that comes; too large would draw too often. So it only ever goes down.
   */
  private watchScreen(nowMs: number): void {
    if (this.lastAskMs !== null) this.asks.push(nowMs - this.lastAskMs);
    this.lastAskMs = nowMs;
    if (this.asks.length < 30) return;
    this.asks.sort((a, b) => a - b);
    this.refreshMs = Math.max(6, Math.min(this.refreshMs, this.asks[10]));
    this.asks.length = 0;
  }

  private watchPhone(gapMs: number): void {
    if (gapMs > NOT_A_FRAME_MS) return;
    this.windowMs += gapMs;
    this.windowFrames++;
    if (this.windowMs < WINDOW_MS) return;
    const mean = this.windowMs / this.windowFrames;
    this.windowMs = 0;
    this.windowFrames = 0;
    this.strained = mean > this.wholeRefreshes(MOVING_GAP_MS) * STRAIN ? this.strained + 1 : 0;
    this.slow = mean > STRUGGLE_GAP_MS ? this.slow + 1 : 0;
    if (this.strained >= STRAINED_WINDOWS) this.halved = true;
    if (this.slow >= STRUGGLE_WINDOWS) this.struggling = true;
  }

  private forgetWindow(): void {
    this.windowMs = 0;
    this.windowFrames = 0;
    this.strained = 0;
    this.slow = 0;
  }
}
