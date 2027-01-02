/**
 * How a tune begins when nobody has asked for it: after a stop, or as the
 * crowd settles at a busk (ROADMAP M35, run 466).
 *
 * Two things were wrong with it. The staff came back while the camera was
 * still down with whoever had been met, and lay across the bard to the hat.
 * And the clock started a fifth of a second ahead of the tune, so the first
 * note reached the barline half a second after anybody could see it. A note
 * that cannot be read in time teaches nothing and feels like a mistake.
 *
 * So the first note always crosses the whole paper, entering as the paper has
 * finished arriving. The wait for the camera is gone again (M239, run 653): since
 * runs 568 and 570 a stop has its own line on the staff, and a shot that leaves
 * room for it, so the staff never goes away. Waiting for it to come back left
 * five seconds after the last note in which a tap did nothing.
 *
 * Pure: no DOM, no audio, no Three.js.
 */
import { TRAVEL_TIME_MS } from './beats';

/** Seconds the staff takes to arrive. */
export const STAFF_FADE_SEC = 0.4;

interface PlayableBeat {
  hitTimeMs: number;
  rest?: boolean;
}

/**
 * Seconds to start a tune's clock ahead of now, so that its first playable
 * note enters just as the staff has arrived; at once when it is `up` already.
 */
export function tuneLeadSec(beats: readonly PlayableBeat[], up = false): number {
  const first = beats.find((beat) => !beat.rest);
  const enters = up ? 0 : STAFF_FADE_SEC;
  return Math.max(0, enters + (TRAVEL_TIME_MS - (first?.hitTimeMs ?? 0)) / 1000);
}

/**
 * How present the staff is, 0..1, at `nowMs` on the tune's own clock. The same
 * clock as the notes, so on a slow phone the paper cannot come after them.
 */
export function staffPresence(nowMs: number, beats: readonly PlayableBeat[]): number {
  const first = beats.find((beat) => !beat.rest);
  if (!first) return 1;
  const arrivedMs = first.hitTimeMs - TRAVEL_TIME_MS;
  const u = Math.min(1, Math.max(0, 1 + (nowMs - arrivedMs) / 1000 / STAFF_FADE_SEC));
  return u * u * (3 - 2 * u);
}
