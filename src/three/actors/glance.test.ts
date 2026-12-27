import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3, type Object3D } from 'three';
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
  // The dog looks a little past the bard, so that his long muzzle shows (run 518).
  for (const [Animal, off] of [[Deer, 0.05], [Dog, 0.55]] as const) {
    it(`${Animal.name} stands side-on with its face to the bard, and looks ahead as it goes`, () => {
      const animal = new Animal(createPainterlyGlobals(), 5);
      for (let i = 0; i < 60; i++) animal.update(1 / 30);
      expect(Math.abs(headTurn(animal.group))).toBeLessThan(off);
      expect(animal.sideOn).toBeGreaterThan(0.6);
      // The stage turns it back by `sideOn` when it leaves: head and body then agree.
      animal.leaving = true;
      animal.setHeading(-animal.sideOn);
      for (let i = 0; i < 90; i++) animal.update(1 / 30);
      expect(Math.abs(headTurn(animal.group))).toBeLessThan(0.05);
      animal.dispose();
    });
  }

  it('stands a dog, not a sheep: legs of his back\'s colour, and his tail above it (run 518)', () => {
    const dog = new Dog(createPainterlyGlobals(), 5);
    dog.update(0);
    dog.group.updateMatrixWorld(true);
    const parts: { low: number; high: number; material: unknown }[] = [];
    dog.group.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const box = new Box3().setFromObject(o);
      parts.push({ low: box.min.y, high: box.max.y, material: o.material });
    });
    const legs = parts.filter((p) => p.low < 0.02 && p.high > 0.15);
    expect(legs).toHaveLength(4);
    const coat = legs[0].material;
    const back = parts.filter((p) => p.material === coat && p.low > 0.3 && p.high < 0.6);
    expect(back.length).toBeGreaterThan(0);
    const tail = new Box3().setFromObject(dog.group.getObjectByName('tail')!);
    expect(tail.max.y).toBeGreaterThan(Math.max(...back.map((p) => p.high)) + 0.15);
    dog.dispose();
  });

  it('trots on his own legs, and sits down on his haunches when he has come far enough (run 519)', () => {
    const dog = new Dog(createPainterlyGlobals(), 5);
    const reach = () => {
      dog.group.updateMatrixWorld(true);
      return new Box3().setFromObject(dog.group);
    };
    dog.leaving = true;
    const lengths: number[] = [];
    for (let i = 0; i < 90; i++) {
      dog.ground = 2.2 / 60;
      dog.update(1 / 60);
      const box = reach();
      lengths.push(box.max.z - box.min.z);
      // His feet stay about the ground: neither wading nor flying.
      expect(Math.abs(box.min.y)).toBeLessThan(0.06);
    }
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(0.03);

    const tailUp = () => dog.group.getObjectByName('tail')!.getWorldPosition(new Vector3()).y;
    const headUp = () => dog.group.getObjectByName('head')!.getWorldPosition(new Vector3()).y;
    reach();
    const [tail, head] = [tailUp(), headUp()];
    dog.ground = 0;
    dog.sitting = true;
    for (let i = 0; i < 120; i++) dog.update(1 / 60);
    expect(Math.abs(reach().min.y)).toBeLessThan(0.08);
    expect(tailUp()).toBeLessThan(tail - 0.15);
    expect(headUp()).toBeGreaterThan(head - 0.05);

    // Met again another day, he is on his feet.
    dog.leaving = false;
    dog.update(1 / 60);
    reach();
    expect(tailUp()).toBeGreaterThan(tail - 0.05);
    dog.dispose();
  });
});
