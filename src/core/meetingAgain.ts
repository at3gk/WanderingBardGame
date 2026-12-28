/**
 * Met again (ROADMAP M97, run 530).
 *
 * By the eighth leg half of all meetings are with somebody met before, and until
 * run 530 they went word for word as they had the first time: the same stranger
 * twice. Now they know him. A traveller waves as he stops, three animals have
 * brought a young one, the birds have learned something, and the words are other
 * words. Then the first telling comes round again, by turns (`toldOnce` in
 * `journey.ts`), so the third time is not the second over again.
 *
 * Weather is not in here: rain has never met anybody.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

import type { EncounterDef } from './encounters';
import { meetingPart, type MeetingPart } from './meetingTune';

export interface Again {
  /** For the fire. The same rules as `EncounterDef.line`. */
  line: string;
  /** On the road, 12 words at most. */
  said: string;
  /** A young one of its own kind stands beside it. */
  young?: true;
  /** What they make of the tune this time, if not what they did before. */
  part?: MeetingPart;
}

export const AGAIN: Readonly<Record<string, Again>> = {
  'pan-cart-tinker': {
    line: 'The tinker again. He has hung his pans in a new order, and they come out nearer to your tune.',
    said: 'The tinker again. His pans know your tune by now.',
  },
  lamplighter: {
    line: 'The lamplighter knows your step now. She has left one lamp for you to see her light.',
    said: 'The lamplighter waves. She saved a lamp for you to see.',
  },
  'wall-cat': {
    line: 'The same cat, the same wall, and a kitten on it, learning how to look unimpressed.',
    said: 'The wall cat again, teaching a kitten to look unimpressed.',
    young: true,
  },
  'late-baker': {
    line: 'The baker waves with both floury arms. He has been humming you to the dough, and it rises.',
    said: 'The baker waves. He hums your tunes to the dough.',
  },
  'upstairs-window': {
    line: 'The two from the gate, sent to bed again, and down again. They know the words by now.',
    said: 'The two at the gate again. They know the words now.',
  },
  'escort-dog': {
    line: 'The grey dog was up before you came round the bend. He knows the job, and he knows you.',
    said: 'The grey dog knows you. He was up before you came.',
  },
  'listening-fox': {
    line: 'The fox is back with a cub. The cub listens openly. Nobody has taught it to pretend yet.',
    said: 'The fox has brought a cub, and the cub really listens.',
    young: true,
  },
  'charcoal-burner': {
    line: 'The charcoal burner waves first, and says good day as if he had been practising it.',
    said: 'The charcoal burner says good day. He has been practising.',
  },
  'still-deer': {
    line: 'The deer that stayed has come back, and has brought a fawn to show it how staying is done.',
    said: 'The deer is back, with a fawn beside her.',
    young: true,
  },
  'answering-owl': {
    line: 'The owl gives your phrase back in tune. It has plainly been working on it, and says nothing.',
    said: 'The owl has been practising. It is in tune now.',
    part: { back: { voice: 'hoot', notes: 3, shift: 0 } },
  },
  'hedge-fiddler': {
    line: 'The old fiddler is awake this time. He heard you a field away and had his bow out ready.',
    said: 'The old fiddler heard you coming, and is ready.',
  },
  nightingale: {
    line: 'The nightingale has kept your tune since last time and gives back a good deal more of it.',
    said: 'The nightingale remembers you, and sings back even more.',
    part: { back: { voice: 'bird', notes: 7, shift: 0 } },
  },
  'ferryman-off-duty': {
    line: 'The ferryman waves you over. He has found the place on the hull that sounds best.',
    said: 'The ferryman waves. He has found the hull\'s best note.',
  },
  'standing-heron': {
    line: 'The heron has not moved since you met, except that there is a small one beside it, not moving.',
    said: 'The heron again, and a small one, just as still.',
    young: true,
  },
  'late-washing': {
    line: 'The women with the linen have settled their argument about the tune. It was yours.',
    said: 'The women with the linen wave. It was your tune.',
  },
  'barge-family': {
    line: 'The bargeman has his whistle out before his kettle is on. He has been keeping your key for you.',
    said: 'The bargeman has kept your key, and has his whistle ready.',
  },
  kingfisher: {
    line: 'The kingfisher waits on its post until you have finished, and leaves two blue notes, not one.',
    said: 'The kingfisher again. This time it leaves two notes.',
    part: { back: { voice: 'bird', notes: 2, shift: 0 } },
  },
  'three-pilgrims': {
    line: 'Three pilgrims, the same three, waving. They are less tired, and say it is the marching tune.',
    said: 'The three pilgrims wave. They walk better to your tunes.',
  },
  'night-post': {
    line: 'The night post stops again. There is no letter for you, only a wave he was asked to deliver.',
    said: 'The night post waves. That was the whole message.',
  },
  'hares-meeting': {
    line: 'The nine hares are sitting again, in the same ring, and look up as if you were a little late.',
    said: 'The nine hares again. They look as if they expected you.',
  },
  'old-teacher': {
    line: 'She waves, listens with her eyes shut, hums along to the end, and corrects nothing.',
    said: 'She hums along this time, and corrects nothing.',
    part: { with: 'hum' },
  },
};

function againFor(id: string): Again | undefined {
  return Object.prototype.hasOwnProperty.call(AGAIN, id) ? AGAIN[id] : undefined;
}

/** Whether this meeting is with somebody who knows him, given whose next telling is the second one. */
export function knowsHim(id: string, toldOnce: readonly string[]): boolean {
  return againFor(id) !== undefined && toldOnce.includes(id);
}

/** The same meeting in the words of a second one. Anybody with none keeps their own. */
export function metAgain(def: EncounterDef): EncounterDef {
  const again = againFor(def.id);
  return again ? { ...def, line: again.line, said: again.said } : def;
}

/** Whether a young one stands beside this animal the second time. */
export function bringsYoung(id: string): boolean {
  return againFor(id)?.young === true;
}

/** What somebody does with the tune: their own part, or what they have learned since. */
export function partFor(id: string, again: boolean): MeetingPart {
  return (again ? againFor(id)?.part : undefined) ?? meetingPart(id);
}
