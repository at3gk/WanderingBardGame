/**
 * What is said when a busk ends (M21 run 436, M100 run 531): eight words at most,
 * read while the listeners clap.
 *
 * By turns it is about the whole crowd and about one of them. The one is somebody
 * who is standing there, and what is said is what they did: whoever kept time,
 * clapped or hummed is named for it, and they are the one who cheers most. So the
 * words point at something to look at and, next time, to listen for.
 *
 * Counted by fires, one busk a road, so nothing is said twice inside
 * `NOT_AGAIN_FIRES`. Until run 531 a slow player heard one of three lines a week
 * and a long account went into the journal that one fire in ninety showed.
 *
 * Pure: no DOM, no audio, no Three.js.
 */
import type { BuskCrowd, PerformanceSummary } from './performance';

/** What a listener does to the tune (`audio/crowdPart.ts`). */
export type ListenerPart = 'foot' | 'hands' | 'low voice' | 'voice';
export type ListenerKind = 'walker' | 'elder' | 'child' | 'pedlar';

export interface Listener {
  kind: ListenerKind;
  /** What they were really doing by the end. Null for somebody who only listened. */
  part: ListenerPart | null;
  /** "The baker": somebody he has met, who has come to hear him (`buskFriends.ts`). */
  name?: string;
}

export interface BuskThanks {
  said: string;
  /** Which of the listeners it is about, if it is about one. */
  who: number | null;
}

/** Nothing is said again within this many fires. */
export const NOT_AGAIN_FIRES = 6;

const NAMES: Readonly<Record<ListenerKind, string>> = {
  walker: 'The traveller',
  elder: 'The old woman',
  child: 'The child',
  pedlar: 'The pedlar',
};

/** Each is true of the figure on the road: she is built smiling, the child jumps, the cart is there. */
const OWN: Readonly<Record<ListenerKind, string>> = {
  walker: 'was in no hurry to go.',
  elder: 'smiled the whole way through.',
  child: 'is jumping for one more.',
  pedlar: 'parked the cart to hear you.',
};

const DID: Readonly<Record<ListenerPart, readonly [string, string]>> = {
  foot: ['kept time with one foot.', 'stamped on the strong beats.'],
  hands: ['clapped along with you.', 'clapped between the stamps.'],
  'low voice': ['hummed along, down low.', 'is still humming your tune.'],
  voice: ['hummed along with you.', 'is still humming your tune.'],
};

// Four of each: every other fire has one, so each comes round after eight.
const QUIET = [
  'The tune never found its feet today.',
  'Your strings had a rest today.',
  'The birds had this one to themselves.',
  'A quiet stop. The road waits well.',
];
const ONE = [
  'Somebody stopped to hear you.',
  'One listener is an audience.',
  'You made somebody stop and smile.',
  'Somebody will remember that tune.',
];
const HUMMING = [
  'They are humming it already.',
  'That one will follow them home.',
  'They will know it next time.',
  'They are glad they came this way.',
];
const STAYED = [
  'A few people stopped, and stayed.',
  'They stayed right to the last note.',
  'They were in no hurry to leave.',
  'They only meant to stop a moment.',
];
const CROWD = [
  'A proper little crowd, and coins too.',
  'They would have stayed for one more.',
  'A crowd, and the case is heavier.',
  'They asked if you know another one.',
];
const SQUARE = [
  'Everybody stopped to hear you.',
  'Nobody walked past while you played.',
  'The whole road came over to listen.',
  'They will talk about this one tonight.',
];

function ofThemAll(summary: PerformanceSummary, present: number): readonly string[] {
  if (present === 1) return ONE;
  if (summary.crowd === 'square') return SQUARE;
  if (summary.crowd === 'crowd') return CROWD;
  if (summary.crowd === 'gathering') return STAYED;
  return present > 0 || summary.crowd !== 'none' ? HUMMING : ['Mostly for yourself. That counts.'];
}

/**
 * `listeners` are those who have come over, in any fixed order; `crowd` counts the
 * same people. Never a grade, and nobody is said to have done what they did not.
 */
export function buskThanks(
  summary: PerformanceSummary,
  crowd: BuskCrowd | null,
  listeners: readonly Listener[] = [],
  fires = 0,
): BuskThanks {
  const night = Number.isFinite(fires) ? Math.max(0, Math.floor(fires)) : 0;
  const pair = Math.floor(night / 2);
  // A tune that never sounded is only let go: nobody pretends.
  if (summary.hits === 0) return { said: QUIET[night % QUIET.length], who: null };
  if (night % 2 === 1 && listeners.length > 0) {
    const way = pair % 3;
    // A friend is who it is about, if one came: they are what is new in the picture.
    const friend = listeners.findIndex(({ name }) => name);
    const who = friend < 0 ? pair % listeners.length : friend;
    const { kind, part, name } = listeners[who];
    const did = way > 0 && part ? DID[part][way - 1] : name ? 'came to hear you again.' : OWN[kind];
    return { said: `${name ?? NAMES[kind]} ${did}`, who };
  }
  const lines = ofThemAll(summary, crowd?.present ?? 0);
  return { said: lines[pair % lines.length], who: null };
}
