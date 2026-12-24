/**
 * The last stage of the sound, and the backing band's voices.
 *
 * Here rather than in `RoadStage.ts` so that `tools/phone-mix.mjs` can render
 * the game's own mix offline and measure it, instead of a copy of it.
 */
import type { AdaptiveLayerId } from './adaptive';

/**
 * The whole mix, with the sound switch on.
 *
 * Well over 1 because a plucked note is short: `MELODY_GAIN` is its first
 * instant, and what the ear gets is some 20 dB less. Until run 439 this was
 * 0.9 and a lute played at -33 LUFS, with the drone 17 dB on top of it. Games
 * for phones aim near -18. What this pushes past full scale, `limitCurve` rounds.
 */
export const MASTER_GAIN = 4;

/**
 * The backing's real level. A held oscillator never dies away, so at the same
 * number it is far louder than a pluck; the table in `adaptive.ts` compares
 * layers with each other, and this puts all of them under the player's note.
 */
export const BACKING_LEVEL = 0.045;

/**
 * The outdoors' real level. Birds and wind at -56 LUFS were not on a phone at
 * all; this keeps them about 15 dB under the tune, where weather belongs.
 */
export const OUTDOORS_LEVEL = 2;

/** Below this the output is untouched; above it, peaks are rounded, never cut. */
const LIMIT_KNEE = 0.7;
const LIMIT_CEILING = 0.97;
/** The loudest input the curve covers. Past it the output just stays at the ceiling. */
const LIMIT_RANGE = 4;

/** What a peak of size `x` comes out as. */
export function limited(x: number): number {
  const size = Math.abs(x);
  if (size <= LIMIT_KNEE) return x;
  const room = LIMIT_CEILING - LIMIT_KNEE;
  return Math.sign(x) * (LIMIT_KNEE + room * Math.tanh((size - LIMIT_KNEE) / room));
}

/**
 * The volume, then a soft limit, then the speaker, and the way in for the
 * outdoors. Music connects to `volume`; the sound switch is its gain. A shaper
 * and not a compressor: a compressor holds the sound back 6 ms to look ahead,
 * and pumps the outdoors every time a note lands.
 */
export function makeOutput(ctx: BaseAudioContext): { volume: GainNode; outdoors: GainNode } {
  const volume = ctx.createGain();
  volume.gain.value = MASTER_GAIN;
  const fit = ctx.createGain();
  fit.gain.value = 1 / LIMIT_RANGE;
  const limit = ctx.createWaveShaper();
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) curve[i] = limited(LIMIT_RANGE * (i / 2048 - 1));
  limit.curve = curve;
  volume.connect(fit).connect(limit).connect(ctx.destination);
  const outdoors = ctx.createGain();
  outdoors.gain.value = OUTDOORS_LEVEL;
  outdoors.connect(volume);
  return { volume, outdoors };
}

const LAYER_WAVEFORMS: Record<AdaptiveLayerId, OscillatorType> = {
  drone: 'sawtooth',
  pulse: 'triangle',
  harmony: 'sine',
  counter: 'triangle',
  shimmer: 'sine',
};

export const BACKING_LAYER_IDS = Object.keys(LAYER_WAVEFORMS) as AdaptiveLayerId[];

export interface BackingVoice {
  gain: GainNode;
  oscillators: OscillatorNode[];
  filter: BiquadFilterNode;
}

/**
 * One filtered pair of detuned oscillators, running at zero gain until a ramp
 * from `adaptive.ts` brings it in. Continuous rather than started and stopped
 * per phrase, because starting an oscillator clicks.
 */
export function makeBackingVoice(ctx: BaseAudioContext, destination: AudioNode, id: AdaptiveLayerId): BackingVoice {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  // Dark. These sit under a melody and under the outdoors; anything with top
  // end on it stops being a backing and starts being a synth.
  filter.frequency.value = id === 'shimmer' ? 3200 : 1400;
  filter.Q.value = 0.6;
  filter.connect(gain).connect(destination);
  const level = ctx.createGain();
  level.gain.value = BACKING_LEVEL;
  // Lifts the harmonics a phone can play, so the band can be heard joining in
  // on one. The low end it cannot play stays as it was for headphones.
  const body = ctx.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = 1100;
  body.Q.value = 0.7;
  body.gain.value = 10;
  level.connect(body).connect(filter);
  const oscillators = [-5, 5].map((detune) => {
    const osc = ctx.createOscillator();
    osc.type = LAYER_WAVEFORMS[id];
    osc.frequency.value = 110;
    osc.detune.value = detune;
    osc.connect(level);
    osc.start();
    return osc;
  });
  return { gain, oscillators, filter };
}
