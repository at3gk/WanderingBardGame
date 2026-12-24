/**
 * The people who stopped, clapping (run 436).
 *
 * A child who cannot read gets nothing from a closing line. Hands clapping
 * need no reading. Each listener claps at their own pace, a little uneven,
 * and stops when they feel like it, so two people sound like two people.
 */
import { VOICE_SILENCE, noiseBuffer } from './instrumentVoice';
import { mulberry32, randRange } from '../core/rng';

export interface Clap {
  /** Seconds after the applause starts. */
  readonly atSec: number;
  readonly level: number;
  /** Centre of the clap's band: small hands are higher. */
  readonly hz: number;
}

/** Nobody claps at a tune that never sounded, and nobody is told off for it either. */
export function applausePlan(people: number, warmth: number, seed: number, lengthSec: number): Clap[] {
  const keen = Math.min(1, Math.max(0, Number.isFinite(warmth) ? warmth : 0));
  const claps: Clap[] = [];
  if (keen <= 0) return claps;
  for (let i = 0; i < Math.min(6, Math.floor(people)); i++) {
    const rand = mulberry32(seed + i * 7919);
    const gap = randRange(rand, 0.2, 0.27);
    const hz = randRange(rand, 950, 1900);
    const stop = lengthSec * randRange(rand, 0.6, 0.6 + 0.35 * keen);
    for (let at = randRange(rand, 0, 0.3); at < stop; at += gap * randRange(rand, 0.9, 1.12)) {
      // Dying away over the last third, never a cut.
      const fade = Math.min(1, (stop - at) / (lengthSec * 0.33));
      claps.push({ atSec: at, level: (0.3 + 0.7 * fade) * (0.5 + 0.5 * keen) * randRange(rand, 0.7, 1), hz });
    }
  }
  return claps;
}

const CLAP_SEC = 0.05;
/** Under a plucked note: thanks, not a stadium. */
const APPLAUSE_GAIN = 0.3;

/** Play a plan. Returns a stop, for when the player walks on early. */
export function playApplause(ctx: AudioContext, destination: AudioNode, plan: readonly Clap[]): () => void {
  if (plan.length === 0) return () => undefined;
  const now = ctx.currentTime + 0.02;
  const out = ctx.createGain();
  out.gain.value = APPLAUSE_GAIN;
  out.connect(destination);
  let left = plan.length;
  for (const clap of plan) {
    const at = now + clap.atSec;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = clap.hz;
    band.Q.value = 1.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(clap.level, at + 0.002);
    env.gain.exponentialRampToValueAtTime(VOICE_SILENCE, at + CLAP_SEC);
    source.connect(band).connect(env).connect(out);
    source.start(at, (clap.atSec * 0.37) % 1);
    source.stop(at + CLAP_SEC + 0.01);
    source.onended = () => {
      source.disconnect();
      band.disconnect();
      env.disconnect();
      if (--left === 0) out.disconnect();
    };
  }
  return () => out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
}
