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
 * So the staff waits for the camera, and the first note always crosses the
 * whole paper, entering as the paper has finished arriving.
 *
 * Pure: no DOM, no audio, no Three.js.
 */
import { TRAVEL_TIME_MS } from './beats';

/**
 * Seconds from walking on to the staff, after a stop with a camera of its own.
 * By then the bard has climbed clear of where it will lie
 * (`tools/staff-return.mjs`). Seen, not derived.
 */
export const STAFF_BACK_SEC = 1.4;

/** Seconds the staff takes to arrive. */
export const STAFF_FADE_SEC = 0.4;

interface PlayableBeat {
  hitTimeMs: number;
  rest?: boolean;
}

/**
 * Seconds to start a tune's clock ahead of now, so that its first playable
 * note enters just as a staff that comes back `afterSec` from now has arrived.
 */
export function tuneLeadSec(beats: readonly PlayableBeat[], afterSec: number): number {
  const first = beats.find((beat) => !beat.rest);
  const enters = Math.max(0, afterSec) + STAFF_FADE_SEC;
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
