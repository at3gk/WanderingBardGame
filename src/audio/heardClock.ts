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
 * Not wired yet (task 274 subtracts it in `tuneNowMs`).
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
