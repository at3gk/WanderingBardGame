/**
 * Somebody coming the other way (ROADMAP M110, run 541).
 *
 * A first leg played through had two or three stretches of about a minute with nobody on the
 * road. Now, in the longest of them, somebody walks toward the bard, looks at him, and is gone
 * behind. They wave if the tune is being played as they pass, and if it is not they just go
 * by: it is an answer and not a grade. Nothing stops, nothing is said and nothing is kept.
 *
 * Pure: no DOM, no Three.js.
 */

/** How far off they are when they come into view. */
export const PASSER_SEEN_M = 80;
export const PASSER_MPS = 1.3;
/** To the bard's right of the lane's middle: his lute is on the other side. */
export const PASSER_RIGHT_M = 1.5;
/** And on a wide screen, where the lane runs straight up behind his hat. */
export const PASSER_RIGHT_WIDE_M = 2.4;
/** Behind him by this much they are out of every picture. */
export const PASSER_GONE_M = 9;
/** A shorter stretch than this has enough at its two ends. */
export const PASSER_GAP_M = 90;
/** Never a crowd of them. */
export const PASSER_MOST = 2;
/** He walks about this far while they walk the rest. */
const HIS_SHARE_M = 50;
/** Not while the camera is still coming back from the last stop. */
const CLEAR_M = 8;
/** A wave starts as near as this. Farther off it can't be seen past the staff. */
const WAVE_FROM_M = 14;
const LOOK_FROM_M = 20;
/** A note played this lately means the tune is going. */
export const STILL_PLAYING_SEC = 2.5;

interface Stop {
  readonly s: number;
  readonly kind: string;
}

/** Where on the road the bard is when each of them comes into view, in order. */
export function passerSpots(stops: readonly Stop[]): number[] {
  const inOrder = [...stops].sort((a, b) => a.s - b.s);
  const gaps: { from: number; length: number }[] = [];
  let busked = false;
  for (let i = 0; i < inOrder.length - 1; i++) {
    const stop = inOrder[i];
    const next = inOrder[i + 1];
    // Before the first busk somebody is already waving from it, and the last stretch has the fire.
    busked ||= stop.kind === 'busk';
    const length = next.s - stop.s;
    if (!busked || next.kind === 'campfire' || length < PASSER_GAP_M) continue;
    gaps.push({ from: stop.s + Math.max(CLEAR_M, length / 2 - HIS_SHARE_M), length });
  }
  return gaps
    .sort((a, b) => b.length - a.length)
    .slice(0, PASSER_MOST)
    .map(({ from }) => from)
    .sort((a, b) => a - b);
}

/** How much they are turned to him, 0 to 1, with `forward` metres still between them. */
export function passerLooks(forward: number): number {
  return Math.max(0, Math.min(1, (LOOK_FROM_M - forward) / 6));
}

/** A clump opening on their side now would stand between them and him, and hide all but the face (run 585). */
export function passerNeedsVerge(forward: number): boolean {
  return forward > 3 && forward < 32;
}

export function passerWaves(forward: number, sinceNoteSec: number): boolean {
  return forward < WAVE_FROM_M && forward > -1 && sinceNoteSec < STILL_PLAYING_SEC;
}
