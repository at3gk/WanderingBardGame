/**
 * A light tick under the thumb when a note is played (ROADMAP M9).
 *
 * Only the phone app has one. Its shell (`MainActivity.java`, `BardViewController.swift`) asks the system
 * for a touch tick, which follows the phone's own touch-feedback setting and
 * needs no permission. `navigator.vibrate` can promise neither, so in a browser
 * this does nothing. A miss never ticks: the thumb is not told off.
 */

export interface Touch {
  tick(): void;
}

export function touchTick(touch = (globalThis as { BardTouch?: Touch }).BardTouch): void {
  try {
    touch?.tick();
  } catch {
    // A note without a tick is still a note.
  }
}
