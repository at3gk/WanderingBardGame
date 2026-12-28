/**
 * What somebody left in the open case while nobody was playing (M87, run 517).
 *
 * The walk used to begin with coins added in silence, while the journal wrote
 * down a pressed flower every single day and the fire told of something else
 * again. Now one thing is left, it is a picture, and it is the same thing on the
 * road and at the fire. Every leg has another, through the whole way to the
 * festival, and then they come round again.
 *
 * Nobody is told how long they were away, nor how many of these there are.
 *
 * `ui/giftMark.ts` draws the pictures. Pure.
 */

import type { GiftPicture, GiftShown } from './gifts';

export interface LeftThing extends GiftShown {
  readonly picture: GiftPicture;
  /** On the road, over the picture, with notes in the air. */
  readonly said: string;
  /** At the fire, beside the picture, and how the save remembers it. */
  readonly line: string;
}

const LEFT = 'Someone left this in your case.';

/** Half are left by people and half are visitors, turn about, so no two mornings run alike. */
export const LEFT_THINGS: readonly LeftThing[] = [
  { picture: 'button', name: 'a big blue button', said: LEFT, line: 'Someone left a big blue button in your case.' },
  { picture: 'flower', name: 'a pressed flower', said: LEFT, line: 'Someone left a pressed flower in your case.' },
  { picture: 'cat', name: 'a ginger cat', said: 'Somebody slept in your case.', line: 'A cat slept in your case, and left it warm.' },
  { picture: 'biscuit', name: 'half a biscuit', said: LEFT, line: 'Someone left you half a biscuit.' },
  { picture: 'slowSnail', name: 'a snail', said: 'Somebody is climbing your case.', line: 'A snail climbed to the top of your case.' },
  { picture: 'portrait', name: 'a drawing of you', said: LEFT, line: 'Someone drew you, and left it in your case.' },
  { picture: 'wren', name: 'a wren', said: 'Somebody sat on your case and sang.', line: 'A wren sat on your case and sang.' },
  { picture: 'ribbon', name: 'a red ribbon', said: LEFT, line: 'Someone tied a red ribbon to your case.' },
  { picture: 'acorns', name: 'two acorns', said: 'Somebody is keeping these in your case.', line: 'A squirrel put two acorns in your case.' },
  { picture: 'boat', name: 'a paper boat', said: LEFT, line: 'Someone left a paper boat in your case.' },
  { picture: 'ladybird', name: 'a ladybird', said: 'Somebody is asleep on your case.', line: 'A ladybird fell asleep on your case.' },
  { picture: 'clover', name: 'a lucky clover', said: LEFT, line: 'Someone left a lucky clover in your case.' },
  { picture: 'coinRow', name: 'smallest to biggest', said: 'A child put your coins in a row.', line: 'A child put your coins in a row, by size.' },
];

/**
 * The thing left on this leg. Counted in fires, not days: somebody who walks
 * twice a week meets every one of them too.
 */
export function leftThing(campfires: number): LeftThing {
  const n = LEFT_THINGS.length;
  const at = Number.isFinite(campfires) ? Math.floor(campfires) : 0;
  return LEFT_THINGS[((at % n) + n) % n];
}

/** The thing a journal line tells of, or null for a line written before there were any. */
export function leftToldIn(line: string): LeftThing | null {
  return LEFT_THINGS.find((thing) => thing.line === line) ?? null;
}
