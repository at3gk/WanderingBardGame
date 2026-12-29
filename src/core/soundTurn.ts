/**
 * Whose turn is it to be heard? (ROADMAP M119)
 *
 * On a phone one app plays at a time. Android leaves that to each app's manners: it must
 * ask before it plays, and stop when another asks. A web view's Web Audio never asks, so
 * somebody's podcast went on over the tune, and a video started over the game played with
 * it. The shell asks for us (`MainActivity.java`), and calls `bard.hush` when it is
 * another app's turn. A browser and the iPhone see to it themselves (`audioSession.ts`).
 *
 * With the sound switch off the game never asks, so their own music can play on.
 */

export interface SoundTurn {
  /** Ask to be the one heard, or say it is anybody's again. */
  take(on: boolean): void;
}

/** Says so only when it changes: the game asks for sound on every touch. */
export class Turn {
  private mine = false;

  constructor(private readonly phone = (globalThis as { BardSound?: SoundTurn }).BardSound) {}

  want(on: boolean): void {
    if (on === this.mine) return;
    this.mine = on;
    try {
      this.phone?.take(on);
    } catch {
      // Two sounds at once is still a walk.
    }
  }
}
