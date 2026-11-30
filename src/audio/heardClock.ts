/**
 * How much later a scheduled sound reaches the ear than `ctx.currentTime`
 * says it plays. The beat clock (`RoadStage.tuneNowMs`) runs on
 * `currentTime`, so without this the staff and the judge run ahead of the
 * music by the output latency: ~40 ms on a desktop, 150-250 ms on
 * Bluetooth headphones and many Android phones — past the tap window.
 *
 * `outputLatency` is the honest number (whole path to the speaker) but is
 * missing in some engines and reads 0 in others until audio has flowed;
 * `baseLatency` is the context's own processing delay, a smaller but real
 * floor. Neither is trusted past `MAX_HEARD_OFFSET_SEC`: a bogus report
 * must not be able to throw the staff off by seconds.
 *
 * Pure: takes anything shaped like an AudioContext, so it tests headless.
 * `RoadStage.tuneNowMs` subtracts it (task 274): read when a tune is
 * anchored, and re-checked every frame through `settleHeardOffsetMs`.
 */

export interface LatencyReport {
  outputLatency?: number;
  baseLatency?: number;
}

/** The most the heard clock will ever trail `currentTime`, in seconds. */
export const MAX_HEARD_OFFSET_SEC = 0.3;

function usable(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/** Seconds between `currentTime` and the ear, clamped to [0, 0.3]. */
export function heardOffsetSec(ctx: LatencyReport | null | undefined): number {
  if (!ctx) return 0;
  const raw = usable(ctx.outputLatency)
    ? ctx.outputLatency
    : usable(ctx.baseLatency)
      ? ctx.baseLatency
      : 0;
  return Math.min(MAX_HEARD_OFFSET_SEC, raw);
}

/**
 * How far a fresh reading must move before the beat clock follows it, in
 * ms. Big enough that `outputLatency`'s small frame-to-frame wobble never
 * nudges the staff; small enough that a headphone swap (tens to hundreds
 * of ms) or the first real reading after audio starts flowing is picked up
 * within a frame.
 */
export const HEARD_OFFSET_SETTLE_MS = 15;

/**
 * The offset the beat clock should use now, given the one it has been
 * using. Returns `currentMs` unchanged unless the context's report has
 * moved by more than `HEARD_OFFSET_SETTLE_MS`.
 */
export function settleHeardOffsetMs(
  currentMs: number,
  ctx: LatencyReport | null | undefined,
): number {
  const fresh = heardOffsetSec(ctx) * 1000;
  return Math.abs(fresh - currentMs) > HEARD_OFFSET_SETTLE_MS ? fresh : currentMs;
}
