/**
 * Holding the frame rate by drawing the world with fewer pixels.
 *
 * Physically based shading made every pixel dearer, and no table of devices
 * can say which phone that is too much for, or when one has warmed up. So the
 * world's resolution gives a little when frames run late and comes back when
 * they stop. Nothing in the picture appears, vanishes or changes: scenery,
 * draw distance, effects and the full-resolution notes stay as they were, and
 * the upscale at the end of the frame hides most of the step. That is why it
 * does not break App.ts's rule against dropping quality behind the player's
 * back. A tier picked by hand is never adjusted.
 *
 * The only clock available is the time between frames, which also grows when
 * the CPU is slow or the display is capped at 30 (a phone saving battery).
 * Fewer pixels cannot fix those, so a drop that buys nothing is undone.
 */

/**
 * Multipliers on the tier's own render scale. The last one is 58% of the
 * pixels, about what run 421's shading added to a frame.
 */
export const RESOLUTION_STEPS = [1, 0.88, 0.76] as const;

/** Later than this on average is a dropped-frame feel on a 60 Hz screen. */
export const SLOW_S = 1 / 48;
/** Only better than this is good enough to ask for the pixels back. */
export const SMOOTH_S = 1 / 55;
/** A pause, not a pace: a hitch, or a tab coming back. */
const PAUSE_S = 0.25;
const WINDOW_S = 1.5;
const WINDOW_FRAMES = 20;
/** Shaders compile and the first stretch of road builds in here. */
const WARM_UP_S = 5;
/** New render targets cost a frame or two of their own. */
const SETTLE_S = 0.4;
/** A drop must take this share off the frame to have been worth it. */
const WORTH_IT = 0.93;
const UP_WAIT_S = 30;
const DOWN_WAIT_S = 60;
const LONGEST_WAIT_S = 480;

export class ResolutionGovernor {
  private level = 0;
  private held = false;
  private settle = WARM_UP_S;
  private readonly window: number[] = [];
  private windowS = 0;
  /** A drop being judged: where it started and how slow it was there. */
  private drop: { from: number; pace: number } | null = null;
  private raised = false;
  private smoothS = 0;
  private upWait = UP_WAIT_S;
  private downWait = DOWN_WAIT_S;
  private restS = 0;

  get scale(): number {
    return RESOLUTION_STEPS[this.level];
  }

  /** Full resolution from here on, for tools that photograph the game. */
  hold(): void {
    this.held = true;
    this.level = 0;
  }

  /** Report one frame's duration, in seconds. */
  sample(dt: number): void {
    if (this.held || !(dt > 0)) return;
    if (dt > PAUSE_S) {
      this.clearWindow();
      return;
    }
    if (this.settle > 0) {
      this.settle -= dt;
      return;
    }
    this.restS -= dt;
    this.window.push(dt);
    this.windowS += dt;
    if (this.windowS < WINDOW_S || this.window.length < WINDOW_FRAMES) return;

    const span = this.windowS;
    const pace = this.pace();
    this.clearWindow();
    this.judge(pace, span);
  }

  private judge(pace: number, span: number): void {
    const slow = pace > SLOW_S;
    const lowest = RESOLUTION_STEPS.length - 1;

    if (this.raised) {
      this.raised = false;
      if (slow) {
        // It was the pixels. Wait longer before asking again.
        this.upWait = Math.min(this.upWait * 2, LONGEST_WAIT_S);
        this.go(this.level + 1);
        return;
      }
    }

    if (this.drop) {
      if (pace <= this.drop.pace * WORTH_IT) {
        this.drop = null;
        this.downWait = DOWN_WAIT_S;
      } else if (this.level < lowest) {
        // A display that waits for the next refresh can hide a real saving
        // until there is enough of it, so go all the way before judging.
        this.go(this.level + 1);
        return;
      } else {
        this.restS = this.downWait;
        this.downWait = Math.min(this.downWait * 2, LONGEST_WAIT_S);
        const { from } = this.drop;
        this.drop = null;
        this.go(from);
        return;
      }
    }

    if (slow) {
      this.smoothS = 0;
      if (this.level < lowest && this.restS <= 0) {
        this.drop = { from: this.level, pace };
        this.go(this.level + 1);
      }
      return;
    }
    this.smoothS = pace < SMOOTH_S ? this.smoothS + span : 0;
    if (this.level > 0 && this.smoothS >= this.upWait) {
      this.raised = true;
      this.go(this.level - 1);
    }
  }

  private go(level: number): void {
    this.level = level;
    this.settle = SETTLE_S;
    this.smoothS = 0;
  }

  /** Mean frame time without the worst tenth: one hitch is not a pace. */
  private pace(): number {
    const kept = this.window.sort((a, b) => a - b).slice(0, Math.ceil(this.window.length * 0.9));
    return kept.reduce((sum, dt) => sum + dt, 0) / kept.length;
  }

  private clearWindow(): void {
    this.window.length = 0;
    this.windowS = 0;
  }
}
