/** What whoever is met plays along with (core/meetingTune.ts says who has what). */
import { instrumentById, type InstrumentVoice } from '../core/instruments';
import type { MeetingVoice } from '../core/meetingTune';
import { birdPitchHz } from '../core/roadAnswer';
import { playBirdCall } from './ambience';
import { hum, playCrowdBeat } from './crowdPart';
import { VOICE_SILENCE, playVoiceNote } from './instrumentVoice';

/** An owl: nearly a pure tone, and in no hurry to begin. */
const HOOT: InstrumentVoice = {
  partials: [
    [1, 1],
    [2, 0.12],
    [3, 0.05],
  ],
  attackMs: 60,
  decayMs: 180,
  sustain: 0.7,
  releaseMs: 160,
  detuneCents: 0,
  cutoffHz: 1800,
  transient: 0.05,
  vibrato: [5.5, 10],
  level: 0.8,
};

/** Under the played note, which stays the player's. */
const ALONG_GAIN = 0.07;
/** Given back on their own, there is nothing to be under. */
const ALONE_GAIN = 0.14;
const COIN_GAIN = 0.02;
/** Just behind the note, as somebody who is following is. */
const BEHIND_SEC = 0.03;

export function playMeetingVoice(
  ctx: AudioContext,
  destination: AudioNode,
  voice: MeetingVoice,
  frequencyHz: number,
  holdSec: number,
  alone = false,
): void {
  const at = ctx.currentTime + BEHIND_SEC;
  const gain = alone ? ALONE_GAIN : ALONG_GAIN;
  const as = (sound: InstrumentVoice, hz: number, k = 1): void =>
    playVoiceNote(ctx, destination, sound, hz, at, { holdSec: holdSec * 0.85, gain: gain * k });
  switch (voice) {
    case 'hum':
      hum(ctx, destination, 'voice', frequencyHz, holdSec, alone ? ALONE_GAIN : undefined);
      break;
    case 'low hum':
      hum(ctx, destination, 'low voice', frequencyHz, holdSec, alone ? ALONE_GAIN : undefined);
      break;
    case 'pans':
      as(instrumentById('bells').voice, frequencyHz * 2, 0.8);
      break;
    case 'fiddle':
      as(instrumentById('hurdy-gurdy').voice, frequencyHz);
      break;
    case 'whistle':
      as(instrumentById('reed-flute').voice, frequencyHz * 2, 0.75);
      break;
    case 'knock':
      playCrowdBeat(ctx, destination, 'foot', at);
      break;
    case 'clap':
      playCrowdBeat(ctx, destination, 'hands', at);
      break;
    case 'hoot':
      as(HOOT, frequencyHz, 0.35);
      break;
    case 'bird':
      playBirdCall(ctx, destination, birdPitchHz(frequencyHz), at);
      break;
  }
}

/** A coin dropping into a purse: two bright partials that do not agree, gone in a fifth of a second. */
export function playCoin(ctx: BaseAudioContext, destination: AudioNode): void {
  const at = ctx.currentTime + 0.01;
  const out = ctx.createGain();
  out.gain.value = COIN_GAIN;
  out.connect(destination);
  [2950, 4720].forEach((hz, i) => {
    const ring = ctx.createOscillator();
    ring.frequency.value = hz;
    const fall = ctx.createGain();
    fall.gain.setValueAtTime(0, at);
    fall.gain.linearRampToValueAtTime(1 - i * 0.4, at + 0.003);
    fall.gain.exponentialRampToValueAtTime(VOICE_SILENCE, at + 0.22 - i * 0.08);
    ring.connect(fall).connect(out);
    ring.start(at);
    ring.stop(at + 0.24);
    ring.onended = () => {
      ring.disconnect();
      fall.disconnect();
      if (i === 0) out.disconnect();
    };
  });
}
