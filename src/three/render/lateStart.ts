/**
 * The finishing passes that wait until the first note can be tapped (run 478).
 *
 * Occlusion, temporal smoothing, motion blur and light shafts refine a picture
 * that is whole without them (the low tier never has them), and each is a
 * shader program a phone needs tens of ms to build. A new player was looking
 * at nothing meanwhile. So the first frames go out plain, the passes are built
 * one at a time between them, and then they are eased in, so nothing pops.
 *
 * Only the order of things, free of three so it can be tested.
 */

/** Plain frames before anything is built: the first is the player's first sight. */
const PLAIN_FIRST = 3;
/** Frames from one build to the next, so a slow phone never drops several in a row. */
const APART = 4;
/** Seconds for shade, sharpness and reflections to arrive. */
export const EASE_S = 1.2;

export type LateStep =
  /** Hand all of them to the browser, which may link them off the main thread. */
  | 'link'
  | 'plain'
  /** Draw pass number n once, out of sight, so that it is ready. */
  | number
  /** All built: draw the full chain from this frame on. */
  | 'full';

export class LateStart {
  private frames = 0;
  private built = 0;
  private asked = false;
  private linked = false;
  private eased = 0;

  constructor(private readonly passes: number) {}

  /** What to do with this live frame. */
  step(): LateStep {
    if (this.built >= this.passes) return 'full';
    this.frames += 1;
    if (this.frames < PLAIN_FIRST) return 'plain';
    if (!this.asked) {
      this.asked = true;
      return 'link';
    }
    if (!this.linked || this.frames % APART !== 0) return 'plain';
    return this.built++;
  }

  /** The browser has them linked, or can't say. */
  ready(): void {
    this.linked = true;
  }

  /** How much of the refinements to show, 0 to 1, `dt` seconds after the last full frame. */
  ease(dt: number): number {
    this.eased = Math.min(1, this.eased + Math.min(Math.max(dt, 0), 0.1) / EASE_S);
    return this.eased * this.eased * (3 - 2 * this.eased);
  }
}
