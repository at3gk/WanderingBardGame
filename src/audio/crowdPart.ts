/**
 * What a busk's crowd adds to the tune (M37, run 471).
 *
 * Somebody who comes over used to be only seen. Now each brings a part, always
 * in the same order: a foot on the strong beats, hands on the others, then a
 * voice humming the tune an octave down, then one humming it where it is
 * written. A tune starts alone and ends with company, and the player did that.
 *
 * The foot and the hands go by the tune's own beats, whatever the player does,
 * so somebody who has lost the place can hear where it is. The voices know only
 * the notes that are played: they never give away one that was missed.
 */
import type { InstrumentVoice } from '../core/instruments';
import { beatIntervalMs } from '../core/beats';
import { type Song, songDurationMs, songLengthBeats } from '../core/song';
import { playClap } from './applause';
import { VOICE_SILENCE, noiseBuffer, playVoiceNote } from './instrumentVoice';

export type CrowdPart = 'foot' | 'hands' | 'low voice' | 'voice';

const PART_ORDER: readonly CrowdPart[] = ['foot', 'hands', 'low voice', 'voice'];

export interface CrowdMember {
  /** Both hands. Nobody holding something is heard to clap. */
  readonly handsFree: boolean;
  /** Small, so the high voice is theirs. */
  readonly child: boolean;
}

/**
 * Who does what, first come first. A part somebody cannot take is kept for the
 * next person who can, and if there is no such person nobody has it.
 */
export function crowdParts(people: readonly CrowdMember[]): CrowdPart[] {
  const left = [...PART_ORDER];
  return people.map(({ handsFree, child }) => {
    const own: CrowdPart = child ? 'voice' : 'low voice';
    const at = left.findIndex((part) => part === 'foot' || part === own || (part === 'hands' && handsFree));
    return at < 0 ? own : left.splice(at, 1)[0];
  });
}

export interface CrowdBeat {
  /** On the tune's clock, like a note's `hitTimeMs`. */
  readonly atMs: number;
  /** 0 is the first beat of the bar. */
  readonly inBar: number;
  /** A beat to stamp on. The hands have the rest. */
  readonly strong: boolean;
}

/**
 * When a tune's bars begin, on its own clock: the first note is one beat in, and
 * any pickup comes before the bar. The backing comes in on these (run 472).
 */
export function firstBarMs(song: Song, bpm: number): number {
  return beatIntervalMs(bpm) * (1 + (song.pickupBeats ?? 0));
}

/** Every beat of a tune played `passes` times, on the same clock as `expandSong`. */
export function crowdBeats(song: Song, bpm: number, passes: number): CrowdBeat[] {
  const interval = beatIntervalMs(bpm);
  const passMs = songDurationMs(song, bpm);
  const perBar = Math.max(1, Math.round(song.beatsPerBar));
  const out: CrowdBeat[] = [];
  for (let pass = 0; pass < passes; pass++) {
    // Counted from each pass, so a borrowed tune with an odd length stays with its notes.
    for (let k = 0; k < songLengthBeats(song); k++) {
      const inBar = (((k - (song.pickupBeats ?? 0)) % perBar) + perBar) % perBar;
      const strong = inBar === 0 || (perBar % 2 === 0 && inBar % 2 === 0);
      out.push({ atMs: passMs * pass + interval * (1 + k), inBar, strong });
    }
  }
  return out;
}

/** When somebody who is ready at `readyMs` comes in: the next bar, or never if there is none. */
export function joinsAt(beats: readonly CrowdBeat[], readyMs: number): number {
  return beats.find((beat) => beat.inBar === 0 && beat.atMs > readyMs)?.atMs ?? Infinity;
}

/** Does this part sound on this beat? The voices follow the notes instead. */
export function soundsOn(part: CrowdPart, beat: CrowdBeat): boolean {
  return part === 'foot' ? beat.strong : part === 'hands' && !beat.strong;
}

/** Seconds ahead a beat is handed to the audio clock, so a slow frame does not make it late. */
export const CROWD_AHEAD_SEC = 0.15;

// Under the played note, and all heard on a phone: `tools/phone-mix.mjs` measures each.
const FOOT: Footfall = { gain: 0.2, thump: 0.3, thumpHz: 150, knockHz: 700, q: 1.6, ringSec: 0.06 };
const HANDS_GAIN = 0.1;

/** A closed-mouth "mm": slow to start, a little unsteady, nearly no edge. */
const HUM: InstrumentVoice = {
  partials: [
    [1, 1],
    [2, 0.4],
    [3, 0.18],
    [4, 0.08],
  ],
  attackMs: 85,
  decayMs: 200,
  sustain: 0.8,
  releaseMs: 200,
  detuneCents: 7,
  cutoffHz: 1800,
  transient: 0,
  vibrato: [4.8, 14],
  level: 0.5,
};

/** An octave down, a phone plays only the upper half of a voice, so this one has more of it. */
const LOW_HUM: InstrumentVoice = {
  ...HUM,
  partials: [
    [1, 1],
    [2, 0.8],
    [3, 0.6],
    [4, 0.5],
    [5, 0.35],
    [6, 0.2],
  ],
  cutoffHz: 2400,
  level: 0.8,
};

/** One stamp or one clap, at a time on the audio clock. */
export function playCrowdBeat(ctx: BaseAudioContext, destination: AudioNode, part: CrowdPart, atSec: number): void {
  if (part === 'hands') playClap(ctx, destination, atSec, HANDS_GAIN, 1350);
  else if (part === 'foot') playFoot(ctx, destination, atSec, FOOT);
}

/** The played note, hummed. `frequencyHz` is the note as written. */
export function hum(ctx: AudioContext, destination: AudioNode, part: CrowdPart, frequencyHz: number, holdSec: number, gain = 0.05): void {
  if (part !== 'voice' && part !== 'low voice') return;
  const low = part === 'low voice';
  playVoiceNote(ctx, destination, low ? LOW_HUM : HUM, low ? frequencyHz / 2 : frequencyHz, ctx.currentTime + 0.02, {
    holdSec: holdSec * 0.85,
    gain,
  });
}

/** What a heel comes down on. */
export interface Footfall {
  gain: number;
  /** The thump beside the knock. */
  thump: number;
  thumpHz: number;
  knockHz: number;
  /** How much the knock rings: packed earth hardly, a board over air more. */
  q: number;
  ringSec: number;
}

/** A heel: a low thump for headphones, and a knock a phone can play. */
export function playFoot(ctx: BaseAudioContext, destination: AudioNode, atSec: number, on: Footfall): void {
  const out = ctx.createGain();
  out.gain.value = on.gain;
  const thump = ctx.createOscillator();
  thump.frequency.setValueAtTime(on.thumpHz, atSec);
  thump.frequency.exponentialRampToValueAtTime(on.thumpHz * 0.47, atSec + 0.07);
  const low = ctx.createGain();
  low.gain.setValueAtTime(0, atSec);
  low.gain.linearRampToValueAtTime(on.thump, atSec + 0.004);
  low.gain.exponentialRampToValueAtTime(VOICE_SILENCE, atSec + 0.11);
  thump.connect(low).connect(out);
  const knock = ctx.createBufferSource();
  knock.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = on.knockHz;
  band.Q.value = on.q;
  const tap = ctx.createGain();
  tap.gain.setValueAtTime(0, atSec);
  tap.gain.linearRampToValueAtTime(1, atSec + 0.002);
  tap.gain.exponentialRampToValueAtTime(VOICE_SILENCE, atSec + on.ringSec);
  knock.connect(band).connect(tap).connect(out);
  out.connect(destination);
  thump.start(atSec);
  knock.start(atSec, (atSec * 0.37) % 0.5);
  knock.stop(atSec + on.ringSec + 0.01);
  thump.stop(atSec + Math.max(0.12, on.ringSec + 0.02));
  thump.onended = () => {
    for (const node of [thump, low, knock, band, tap, out]) node.disconnect();
  };
}
