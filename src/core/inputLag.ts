/**
 * How long a tap sat in the browser's event queue before its handler ran.
 *
 * `tap()` judges at `tuneNowMs()` when the handler runs, but a pointerdown
 * waits behind whatever frame is rendering, so on a slow or janky phone
 * every tap reads late by up to a frame (headless Chromium measured 74-144
 * ms for mouse taps, run 358). `event.timeStamp` is when the finger landed,
 * on the same `performance.now()` clock in every current engine; the gap
 * between the two is what the judge should subtract.
 *
 * The result is trusted only within reason. Past `MAX_INPUT_LAG_MS` a real
 * stall is clamped, so one bad frame cannot shift a tap by more than a
 * window's width. Past `IMPLAUSIBLE_INPUT_LAG_MS`, or when either number is
 * non-finite or the gap is negative, the reading is not a queue time at
 * all (an older engine's epoch-based `timeStamp`, a synthetic event, a
 * clock mismatch) and reads 0: the status quo, never a guess.
 *
 * Pure (task 276). Wired in task 277: `RoadStage`'s pointer and key handlers
 * pass this into `tap()`, and `playNote()` judges at `tuneNowMs() - lag`.
 */

/** The most a tap will ever be moved back toward the touch, in ms. */
export const MAX_INPUT_LAG_MS = 200;

/** A gap this large is not queue time; it reads 0. */
export const IMPLAUSIBLE_INPUT_LAG_MS = 1000;

/** Milliseconds between the touch and its handler, clamped to [0, 200]. */
export function inputLagMs(handlerNowMs: number, eventStampMs: number): number {
  if (!Number.isFinite(handlerNowMs) || !Number.isFinite(eventStampMs)) return 0;
  const lag = handlerNowMs - eventStampMs;
  if (lag <= 0 || lag > IMPLAUSIBLE_INPUT_LAG_MS) return 0;
  return Math.min(MAX_INPUT_LAG_MS, lag);
}
