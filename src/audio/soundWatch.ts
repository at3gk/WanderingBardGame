/**
 * Is sound really coming out? (ROADMAP M6)
 *
 * The staff runs on the audio clock, and a phone can stop that clock whenever
 * it likes: a call, an unplugged headset, another app. `AudioContext.state` is
 * not a safe thing to ask, since iOS has been seen to say "running" over a
 * clock that stands still. So this watches the clock itself. While it stands
 * still the tune runs on the game's own clock, silently, and goes back to the
 * audio clock once that is moving again.
 *
 * Pure: takes the two clock readings, so it tests headless.
 */

/** An audio clock this long without moving has stopped. */
export const STALL_AFTER_MS = 500;

/** Moves in a row before a stopped clock is trusted again. */
const MOVES_TO_TRUST = 2;

export type SoundChange = 'stopped' | 'back' | null;

export class SoundWatch {
  private lastSec = Number.NaN;
  private movedAtMs = 0;
  private moves = 0;
  private isStopped = false;

  get stopped(): boolean {
    return this.isStopped;
  }

  /** Call when the game itself stops the sound: no need to wait to find out. */
  stop(audioSec: number): void {
    this.isStopped = true;
    this.moves = 0;
    this.lastSec = audioSec;
  }

  /** One frame. Says when the sound stops and when it is back, once each. */
  look(audioSec: number, wallMs: number): SoundChange {
    if (audioSec !== this.lastSec) {
      this.lastSec = audioSec;
      this.movedAtMs = wallMs;
      this.moves += 1;
      if (!this.isStopped || this.moves < MOVES_TO_TRUST) return null;
      this.isStopped = false;
      return 'back';
    }
    if (this.isStopped || wallMs - this.movedAtMs < STALL_AFTER_MS) return null;
    this.isStopped = true;
    this.moves = 0;
    return 'stopped';
  }
}
