/**
 * Playing for whoever is met (ROADMAP M78, run 504).
 *
 * A meeting stopped the tune, and for five seconds all a tap could do was
 * leave. Now the thumb goes on: each tap is the next note of the tune the walk
 * broke off, and whoever stands there takes it up with what they have. A line
 * played to its end is the end of the meeting; somebody with their own idea of
 * it gives the last notes back first.
 *
 * The line stands on the staff meanwhile, its next note waiting (`meetingStaff.ts`,
 * run 568). Nothing plays by itself here (a view does that), so somebody who only looks
 * has the same quiet stop as before. Nothing is timed or marked. Some
 * travellers hold up a coin (`rollPay`, run 516), and it comes over at the end.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

import { songLines } from './roadAnswer';
import type { Song } from './song';
import type { ViewNote } from './viewTune';

/** Less than this left of a line is a scrap: the next line is played instead. */
const REST_MIN_NOTES = 4;
/** A longer line than this ends at a bar line inside it. */
export const MEETING_MAX_NOTES = 12;

/**
 * The line to play, as places in `song.notes`, from `place`: the rest of the line
 * the walk was in, or the next one if that was all but over.
 */
export function meetingPlaces(song: Song, place = 0): number[] {
  const lines = songLines(song);
  if (lines.length === 0) return [];
  const at = Math.max(0, lines.findIndex((line) => line[line.length - 1] >= place));
  const rest = lines[at].filter((i) => i >= place);
  const chosen = rest.length >= REST_MIN_NOTES ? rest : lines[(at + 1) % lines.length];
  return chosen.slice(0, lineEnd(song, chosen));
}

/** The same line, as what sounds. */
export function meetingLine(song: Song, place = 0): ViewNote[] {
  return meetingPlaces(song, place).map((i) => ({ semitone: song.notes[i].semitone, beats: song.notes[i].beats }));
}

/** How many of a line's notes to play: all of them, or up to the last bar line that fits. */
function lineEnd(song: Song, line: readonly number[]): number {
  if (line.length <= MEETING_MAX_NOTES) return line.length;
  let beat = -(song.pickupBeats ?? 0);
  let end = MEETING_MAX_NOTES;
  song.notes.forEach((note, i) => {
    const bars = beat / song.beatsPerBar;
    const at = line.indexOf(i);
    if (at >= REST_MIN_NOTES && at <= MEETING_MAX_NOTES && Math.abs(bars - Math.round(bars)) < 1e-6) end = at;
    beat += note.beats;
  });
  return end;
}

/** What somebody met makes a sound with. */
export type MeetingVoice = 'hum' | 'low hum' | 'pans' | 'fiddle' | 'whistle' | 'knock' | 'clap' | 'hoot' | 'bird';

export interface MeetingPart {
  /** Sounds with every note played. */
  with?: MeetingVoice;
  /** Gives the end of the line back: so many of its last notes, moved by so many semitones. */
  back?: { voice: MeetingVoice; notes: number; shift: number };
}

/**
 * Who does what, held to their words in `encounters.ts`. Somebody who is not
 * here only listens, and the picture says so (`StagedCreature.heard`).
 */
export const MEETING_PARTS: Readonly<Record<string, MeetingPart>> = {
  'pan-cart-tinker': { with: 'pans' },
  lamplighter: { with: 'hum' },
  'late-baker': { with: 'low hum' },
  'upstairs-window': { with: 'hum' },
  'charcoal-burner': { with: 'low hum' },
  'hedge-fiddler': { with: 'fiddle' },
  'ferryman-off-duty': { with: 'knock' },
  'late-washing': { with: 'hum' },
  'barge-family': { with: 'whistle' },
  // Too tired to talk, walking in step.
  'three-pilgrims': { with: 'knock' },
  'night-post': { with: 'clap' },
  // Exactly one note.
  'old-teacher': { back: { voice: 'hum', notes: 1, shift: 0 } },
  // A tone flat.
  'answering-owl': { back: { voice: 'hoot', notes: 3, shift: -2 } },
  // Improved.
  nightingale: { back: { voice: 'bird', notes: 4, shift: 0 } },
  // One blue note.
  kingfisher: { back: { voice: 'bird', notes: 1, shift: 0 } },
};

export function meetingPart(id: string): MeetingPart {
  return Object.prototype.hasOwnProperty.call(MEETING_PARTS, id) ? MEETING_PARTS[id] : {};
}

/** Two fingers, or a bounce, are one tap. */
const BOUNCE_MS = 110;
/** Once the next note stands at the barline the meeting waits at least this long for it, so its letter has long come. */
export const MEETING_PATIENCE_MS = 3000;
/** From the last note, theirs or the player's, to walking on. */
export const MEETING_TAIL_MS = 1500;
/** From the last note to the coin, so the note has landed first. */
export const MEETING_PAY_MS = 700;
/** The coin's way over, and a look at the purse. */
export const MEETING_PAID_TAIL_MS = 1900;
/** However fast the line went by: the camera's turn, and a look at who it is. */
export const MEETING_SEEN_MS = 5000;
/** Their notes keep the tune's time, but a slow tune does not keep the walk waiting. */
const BACK_LONGEST_MS = 700;

export type MeetingStep = { kind: 'back'; note: ViewNote } | { kind: 'pay' } | { kind: 'done' };

export class MeetingTune {
  /** How many notes the player has played. */
  played = 0;
  private sinceMs = Infinity;
  private seenMs = 0;
  /** Once the line is over: what is still to be given back, and when. */
  private back: ViewNote[] = [];
  private dueMs = 0;

  constructor(
    readonly notes: readonly ViewNote[],
    private readonly part: MeetingPart,
    private readonly beatMs: number,
    /** They hold up a coin, and have not given it yet. */
    private owed = false,
  ) {}

  get voice(): MeetingVoice | undefined {
    return this.part.with;
  }

  get backVoice(): MeetingVoice | undefined {
    return this.part.back?.voice;
  }

  /** The line has been played: nothing is left for a tap to do. */
  get over(): boolean {
    return this.played >= this.notes.length;
  }

  /** The player's tap: the next note, or null when it was a bounce or the line is over. */
  tap(): ViewNote | null {
    if (this.over || this.sinceMs < BOUNCE_MS) return null;
    const note = this.notes[this.played];
    this.played += 1;
    this.sinceMs = 0;
    if (this.over) {
      const { back } = this.part;
      if (back) {
        this.back = this.notes
          .slice(-back.notes)
          .map(({ semitone, beats }) => ({ semitone: semitone + back.shift, beats }));
      }
      this.dueMs = this.back.length > 0 ? this.stepMs(note) + this.beatMs / 2 : this.lastWaitMs();
    }
    return note;
  }

  /** Time passes. Only a line that has been played ends a meeting; one that has not is the stop's own to end. */
  tick(dtMs: number): MeetingStep | null {
    this.sinceMs += dtMs;
    this.seenMs += dtMs;
    if (!this.over || this.notes.length === 0) return null;
    this.dueMs -= dtMs;
    if (this.dueMs > 0) return null;
    const note = this.back.shift();
    if (!note && this.owed) {
      this.owed = false;
      this.dueMs = MEETING_PAID_TAIL_MS;
      return { kind: 'pay' };
    }
    if (!note) return this.seenMs >= MEETING_SEEN_MS ? { kind: 'done' } : null;
    this.dueMs = this.back.length > 0 ? this.stepMs(note) : this.lastWaitMs();
    return { kind: 'back', note };
  }

  private lastWaitMs(): number {
    return this.owed ? MEETING_PAY_MS : MEETING_TAIL_MS;
  }

  private stepMs(note: ViewNote): number {
    return Math.min(BACK_LONGEST_MS, note.beats * this.beatMs);
  }
}
