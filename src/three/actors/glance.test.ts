import { describe, expect, it } from 'vitest';
import { Vector3, type Object3D } from 'three';
import { createPainterlyGlobals } from '../painterly';
import { Deer } from './Deer';
import { Dog } from './SmallCreatures';

/** Which way the head points, as a turn from the way the animal was set to face. */
function headTurn(group: Object3D): number {
  group.updateMatrixWorld(true);
  let turn = NaN;
  group.traverse((o) => {
    if (o.name !== 'head') return;
    const d = o.getWorldDirection(new Vector3());
    turn = Math.atan2(d.x, d.z);
  });
  return turn;
}

describe('a long animal met on the road (run 494)', () => {
  for (const Animal of [Deer, Dog]) {
    it(`${Animal.name} stands side-on with its face to the bard, and looks ahead as it goes`, () => {
      const animal = new Animal(createPainterlyGlobals(), 5);
      for (let i = 0; i < 60; i++) animal.update(1 / 30);
      expect(Math.abs(headTurn(animal.group))).toBeLessThan(0.05);
      expect(animal.sideOn).toBeGreaterThan(0.6);
      // The stage turns it back by `sideOn` when it leaves: head and body then agree.
      animal.leaving = true;
      animal.setHeading(-animal.sideOn);
      for (let i = 0; i < 90; i++) animal.update(1 / 30);
      expect(Math.abs(headTurn(animal.group))).toBeLessThan(0.05);
      animal.dispose();
    });
  }
});
