/**
 * The young one an animal brings to a second meeting (M97, run 530): the same
 * animal, smaller, and awake to everything.
 *
 * It is a child of the grown one's group, so it is stood, aimed, hidden and left
 * behind with it. One is made the first time it is wanted.
 */

import type { PainterlyGlobals } from '../painterly';
import { Heron } from './Birds';
import { Deer } from './Deer';
import { Cat, CAT_WALL_M, Fox, type StagedCreature } from './SmallCreatures';

/** Where it stands from the grown one, in metres: its left (+), up, and in front (+). Then its size, and how far round it is turned. */
interface Place {
  side: number;
  up: number;
  front: number;
  size: number;
  turn: number;
}

const FAWN: Place = { side: 0.55, up: 0, front: 0.3, size: 0.6, turn: 0 };
const CUB: Place = { side: 0.4, up: 0, front: 0.16, size: 0.74, turn: 0 };
const KITTEN: Place = { side: 0.38, up: CAT_WALL_M, front: 0, size: 0.6, turn: 0 };
const CHICK: Place = { side: 0.55, up: 0, front: 0.2, size: 0.72, turn: 0 };

export function addYoung(grown: StagedCreature, globals: PainterlyGlobals, seed: number): void {
  if (grown.young) return;
  // Its own seed, or the two breathe and flick as one.
  const own = seed + 41;
  const [young, place]: [StagedCreature, Place] | [null, null] =
    grown instanceof Deer
      ? [new Deer(globals, own), FAWN]
      : grown instanceof Fox
        ? [new Fox(globals, own), CUB]
        : grown instanceof Cat
          ? [new Cat(globals, own, false), KITTEN]
          : grown instanceof Heron
            ? [new Heron(globals, own), CHICK]
            : [null, null];
  if (!young) return;
  young.group.position.set(place.side, place.up, place.front);
  young.group.scale.setScalar(place.size);
  young.setHeading(place.turn);
  young.group.name = `young ${young.group.name}`;
  grown.young = young;
  grown.group.add(young.group);
}
