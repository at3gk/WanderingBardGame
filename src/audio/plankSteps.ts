/**
 * The bard's steps on the bridge (M126, run 556).
 *
 * He takes two steps a beat at the tune's own pace, near enough (2.2 m a second,
 * 0.72 m a step, 92 beats a minute). So the planks are sounded on the tune's
 * beats and halfway between, not off the drawn legs: a knock beside the beat
 * would put a beginner out, and one on it is somebody keeping time with them.
 */
import { type Footfall, playFoot } from './crowdPart';

const STEPS_A_BEAT = 2;

/** Under the played note, and heard on a phone: `tools/phone-mix.mjs` measures them. */
const ON_THE_BEAT: Footfall = { gain: 0.5, thump: 0.13, thumpHz: 125, knockHz: 760, q: 3.5, ringSec: 0.11 };
const BETWEEN: Footfall = { gain: 0.34, thump: 0.1, thumpHz: 140, knockHz: 870, q: 3.5, ringSec: 0.09 };

/** The number of the last step due by `ms` on the tune's clock. Even ones are beats, 0 begins the first bar. */
export function stepBy(ms: number, firstBarMs: number, beatMs: number): number {
  return Math.floor(((ms - firstBarMs) * STEPS_A_BEAT) / beatMs);
}

/** When a step is due, on the same clock. */
export function stepAtMs(step: number, firstBarMs: number, beatMs: number): number {
  return firstBarMs + (step * beatMs) / STEPS_A_BEAT;
}

export function playPlankStep(ctx: BaseAudioContext, destination: AudioNode, step: number, atSec: number): void {
  playFoot(ctx, destination, atSec, step % STEPS_A_BEAT === 0 ? ON_THE_BEAT : BETWEEN);
}
