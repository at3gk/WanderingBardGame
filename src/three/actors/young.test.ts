import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { AGAIN } from '../../core/meetingAgain';
import { createPainterlyGlobals } from '../painterly';
import { Heron } from './Birds';
import { Deer } from './Deer';
import { Cat, CAT_WALL_M, Dog, Fox, type StagedCreature } from './SmallCreatures';
import { addYoung } from './young';

const globals = createPainterlyGlobals();
const GROWN: Record<string, () => StagedCreature> = {
  'still-deer': () => new Deer(globals, 7),
  'listening-fox': () => new Fox(globals, 7),
  'wall-cat': () => new Cat(globals, 7),
  'standing-heron': () => new Heron(globals, 7),
};

describe('a young one (M97)', () => {
  it('is there for every animal said to bring one', () => {
    const said = Object.keys(AGAIN).filter((id) => AGAIN[id].young);
    expect(said.sort()).toEqual(Object.keys(GROWN).sort());
  });

  for (const [id, make] of Object.entries(GROWN)) {
    it(`${id}: is smaller, stands on something, and is made once`, () => {
      const grown = make();
      const alone = new Box3().setFromObject(grown.group);
      addYoung(grown, globals, 7);
      const { young } = grown;
      addYoung(grown, globals, 7);
      expect(grown.young).toBe(young);
      grown.group.updateMatrixWorld(true);
      const small = new Box3().setFromObject(young!.group);
      const floor = id === 'wall-cat' ? CAT_WALL_M : 0;
      expect(small.max.y).toBeLessThan(floor + (alone.max.y - floor) * 0.8);
      // The kitten's tail hangs down the wall, as its mother's does.
      expect(young!.group.position.y).toBe(floor);
      if (id !== 'wall-cat') expect(small.min.y).toBeGreaterThan(-0.12);
    });
  }

  it('is not made for anybody else', () => {
    const dog: StagedCreature = new Dog(globals, 7);
    addYoung(dog, globals, 7);
    expect(dog.young).toBeUndefined();
  });
});
