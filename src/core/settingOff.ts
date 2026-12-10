/**
 * How much of a full stride the bard has as he sets off from a meeting.
 *
 * Run 386's `tools/meeting-leave.mjs` found that leaving any meeting on a
 * phone held upright swung the bard off the left edge of the frame (screen x
 * 0.19 -> 0.09 in the first 0.1 s, 0.00 at 0.6 s). The encounter's tall-screen
 * shot looks most of the way round toward whoever was met (-1.1 rad), and
 * the bard used to stride off at full speed on the first frame, so for the
 * second it takes the camera to turn back to the road, every metre he walked
 * was a metre *across* the frame. He now sets off the way somebody does at
 * the end of a conversation: a step, then the walk.
 *
 * Pure (task 304). A smoothstep from 0 to 1 over `SETTING_OFF_SEC`, so the
 * first few tenths of a second cover a few centimetres and the stride is
 * full by the time the camera's walking blend is mostly done. It multiplies
 * the stride; it never gates the tune (taps count from the first beat).
 */

/** Seconds from leaving a meeting to a full stride. */
export const SETTING_OFF_SEC = 1.5;

/** Fraction of a full stride, 0..1, `sinceSec` after setting off. */
export function settingOffPace(sinceSec: number): number {
  if (!Number.isFinite(sinceSec) || sinceSec >= SETTING_OFF_SEC) return 1;
  if (sinceSec <= 0) return 0;
  const u = sinceSec / SETTING_OFF_SEC;
  return u * u * (3 - 2 * u);
}
