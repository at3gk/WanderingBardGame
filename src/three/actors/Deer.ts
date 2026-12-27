/**
 * The deer — the first creature the road actually shows.
 *
 * Wave 17's emotion lens found the game's most-quoted journal line and
 * held it up: "06 says a deer held still through the whole verse — there
 * is no deer in the frame." It was worse than unstaged: every encounter,
 * creature and weather alike, stood a random HUMAN through `placeMeeting`,
 * so on a deer day the prose said deer and the picture showed a walker
 * playing understudy. The caption was carrying feeling the frame actively
 * contradicted.
 *
 * The build rules are the travellers' own (same primitive, same painterly
 * material, outline-first at forty pixels), with the deer's identity
 * carried by the two marks no other silhouette in the game has: a long
 * alert NECK rising from a horizontal body, and two splayed EARS. At
 * eighty metres a head-high quadruped with tall ears cannot be read as
 * anything else — which is the entire design, exactly as the elder's
 * low-triangle and the pedlar's cart are theirs.
 *
 * It does almost nothing, on purpose. The encounter line is about
 * stillness; a deer that fidgeted would unwrite it. It breathes, and now
 * and then one ear flicks — the cheapest signature of a live animal there
 * is, and the only motion a still deer actually makes.
 */

import { Group, Mesh, type ShaderMaterial } from 'three';
import type { PainterlyGlobals } from '../painterly';
import { boxPart } from './Bard';
import { adder, GLANCE, glance, Heard, solidFactory } from './creatureParts';
import type { StagedCreature } from './SmallCreatures';

/** Russet, light enough to stand off night grass (M65, run 494). */
const COAT = 0xb0764a;
const LEGS = 0x7d5638;
/** Throat, chest, belly, muzzle and tail: what is left of a deer at dusk. */
const PALE = 0xe0c6a6;
const DARK = 0x2a1d18;

export class Deer implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  readonly sideOn = GLANCE;
  leaving = false;
  private readonly body = new Group();
  private readonly headPivot = new Group();
  private readonly earLeft = new Group();
  private readonly earRight = new Group();
  private readonly materials: ShaderMaterial[] = [];
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.phase = (seed % 89) * 0.71;
    this.group.name = 'deer';

    const solid = solidFactory(globals, this.materials);
    const coat = solid(COAT, 0.5);
    const legs = solid(LEGS, 0.32);
    const pale = solid(PALE, 0.6, 0.72);
    const dark = solid(DARK, 0.2);
    const add = adder(this.body);

    // Legs: four thin columns. Deliberately in a darker tone so the
    // body reads as a mass standing OVER them, the same value-break rule
    // the travellers' under/cloth split follows.
    const legGeo = boxPart(0.05, 0.56, 0.05, 1.15);
    for (const [lx, lz] of [
      [-0.08, 0.23],
      [0.08, 0.23],
      [-0.08, -0.25],
      [0.08, -0.25],
    ] as const) {
      add(legGeo, legs, lx, 0, lz);
    }

    // The body: longer than tall, +Z forward with the road's convention, with
    // a pale belly under it and a pale chest in front.
    add(boxPart(0.23, 0.25, 0.64, 0.86, 0.94), coat, 0, 0.57, 0);
    add(boxPart(0.2, 0.06, 0.54, 1.1), pale, 0, 0.53, 0);
    add(boxPart(0.15, 0.2, 0.04, 0.8), pale, 0, 0.59, 0.315);

    // Tail: a small pale flag at the rear, the second thing anyone knows
    // about a deer from behind.
    add(boxPart(0.08, 0.13, 0.05, 0.7), pale, 0, 0.68, -0.335);

    // The neck rises steeply from the front of the body: ALERT, head up,
    // the pose of the line ("holds still"), and the outline that separates
    // a deer from a dog or a sheep at any distance.
    const neck = add(boxPart(0.13, 0.4, 0.15, 0.78), coat, 0, 0.7, 0.23);
    neck.rotation.x = 0.26;
    const throat = add(boxPart(0.08, 0.3, 0.03, 0.8), pale, 0, 0.72, 0.31);
    throat.rotation.x = 0.26;

    // Head, on its own pivot so it can be aimed at the bard: a face, with
    // eyes. Until run 494 it was a brown box with a dark patch on it.
    this.headPivot.name = 'head';
    this.headPivot.position.set(0, 1.05, 0.35);
    const headAdd = adder(this.headPivot);
    headAdd(boxPart(0.17, 0.17, 0.17, 0.88), coat, 0, 0, 0);
    headAdd(boxPart(0.1, 0.09, 0.14, 0.8), pale, 0, -0.005, 0.13);
    headAdd(boxPart(0.06, 0.035, 0.025, 0.9), dark, 0, 0.055, 0.195);
    for (const side of [-1, 1]) {
      headAdd(boxPart(0.034, 0.045, 0.015, 0.9), dark, side * 0.055, 0.092, 0.082);
    }

    // Ears: tall, splayed, pale inside. THE deer mark.
    for (const [ear, side] of [
      [this.earLeft, -1],
      [this.earRight, 1],
    ] as const) {
      const earAdd = adder(ear);
      earAdd(boxPart(0.085, 0.19, 0.03, 0.35), coat, 0, 0, 0).rotation.z = side * -0.8;
      earAdd(boxPart(0.05, 0.14, 0.012, 0.35), pale, side * 0.012, 0.012, 0.02).rotation.z = side * -0.8;
      ear.position.set(side * 0.065, 0.14, -0.02);
      this.headPivot.add(ear);
    }

    this.body.add(this.headPivot);
    this.body.scale.setScalar(1.12);
    this.body.rotation.y = GLANCE;
    this.headPivot.rotation.y = -GLANCE;
    this.group.add(this.body);
  }

  /** Face a heading, in the road's convention. */
  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  /**
   * Advance the stillness. Breath, and an occasional single ear flick —
   * nothing else, because the encounter line is about a creature that
   * holds still, and the flick is what says "alive" without moving.
   */
  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    glance(this.headPivot, this.leaving, dt);
    const t = this.elapsed + this.phase;
    this.body.position.y = Math.sin(t * 0.9) * 0.006;
    // The flick: a sharp 220 ms pulse roughly every five seconds, one ear
    // at a time. Built from the fractional part of a slow clock so it is
    // deterministic and needs no state.
    const cycle = (t * 0.19) % 1;
    const flick = cycle < 0.042 ? Math.sin((cycle / 0.042) * Math.PI) : 0;
    const which = Math.floor(t * 0.19) % 2 === 0;
    // It holds still through the verse; only the ears take the notes.
    const heard = this.heard.shown * 0.7;
    this.earLeft.rotation.x = Math.max(heard, which ? flick * 0.5 : 0);
    this.earRight.rotation.x = Math.max(heard, which ? 0 : flick * 0.5);
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}
