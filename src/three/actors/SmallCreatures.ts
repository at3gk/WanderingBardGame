/**
 * The fox and the cat — creature staging, second piece (task 186).
 *
 * Same rules as the deer: the travellers' primitive and material, the
 * outline as the whole identity, and almost no motion — each animal gets
 * the one life signature its encounter line implies and nothing else.
 *
 * - The FOX ("sits down to listen, and pretends when you look that it
 *   was only resting"): a seated triangle — haunches down, chest up —
 *   with the two marks that read fox at any distance: tall pointed ears
 *   and the brush TAIL curled round the feet, pale-tipped. Its life is
 *   an occasional slow head-turn aside: the pretending, staged.
 * - The CAT ("on a garden wall, tail going, deciding whether you are
 *   worth getting up for"): sat up on a bit of wall that comes with it, and
 *   stays when the bard goes. Its life is the tail, going. The tail is the only
 *   part that moves at all, which is the entire character.
 *
 * - The DOG ("a grey-muzzled dog walks you to the end of his street and
 *   no further") stands, four-square, village-street sized: between the
 *   fox and the deer, which is the size the line needs — an animal with
 *   a job. Two marks carry him. The EARS hang DOWN, which is the whole
 *   difference from the fox at forty pixels (the fox's point up), and
 *   the MUZZLE is paler than his grey coat, because the line
 *   named that detail before the model existed. His life is the tail:
 *   a wag that arrives every six seconds, swings twice, and stops. An
 *   old dog's acknowledgment, not a puppy's greeting.
 *
 * All three are quiet-valued like the travellers. The fox leans rust
 * because a fox IS rust — but held well under the bard's saturation;
 * warmth belongs to him, and a fox six metres off in the verge is an
 * accent, not a rival.
 */

import { Group, Mesh, type ShaderMaterial } from 'three';
import type { PainterlyGlobals } from '../painterly';
import { boxPart } from './Bard';
import { adder, GLANCE, glance, Heard, solidFactory } from './creatureParts';

/** What RoadStage needs of any staged creature. The deer satisfies it too. */
export interface StagedCreature {
  group: Group;
  /** What it sits on and leaves behind when it goes, if anything. */
  perch?: Group;
  /** How far it is turned inside its group, to be met in profile; it leaves bill first. */
  sideOn?: number;
  /** Set by the stage: false when it is stood, true once the bard walks on. */
  leaving?: boolean;
  setHeading(heading: number): void;
  /** What it does once for each note played to it (core/meetingTune.ts). */
  readonly heard: Heard;
  update(dt: number): void;
  dispose(): void;
}

export class Fox implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  private readonly headPivot = new Group();
  private readonly materials: ShaderMaterial[] = [];
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.phase = (seed % 83) * 0.53;
    this.group.name = 'fox';
    const solid = solidFactory(globals, this.materials);
    const coat = solid(0x9a5f38, 0.5);
    const cream = solid(0xc9a488, 0.6, 0.7);
    const dark = solid(0x4a3526, 0.32);
    const add = adder(this.group);

    // Seated: haunches a low wide box, chest a taller narrow one leaning
    // back onto them — the sitting-dog triangle, read in one glance.
    add(boxPart(0.24, 0.2, 0.26, 0.8), coat, 0, 0, -0.05);
    const chest = add(boxPart(0.16, 0.32, 0.16, 0.76), coat, 0, 0.16, 0.08);
    chest.rotation.x = -0.28;
    // The white bib (run 486): it faces whoever it is listening to, and it is
    // the lightest thing in the grass.
    const bib = add(boxPart(0.1, 0.27, 0.03, 0.9), cream, 0, 0.18, 0.158);
    bib.rotation.x = -0.28;
    // Front legs: two straight sticks down from the chest.
    const legGeo = boxPart(0.05, 0.24, 0.05, 0.85);
    add(legGeo, dark, -0.05, 0, 0.14);
    add(legGeo, dark, 0.05, 0, 0.14);
    // The brush, curled out and round toward the feet, its pale tip on the end
    // of it: until run 486 it ran the other way and the tip lay in the grass alone.
    const brush = add(boxPart(0.1, 0.3, 0.1, 1.25), coat, 0.08, 0.06, -0.06);
    brush.rotation.set(0, -0.75, -Math.PI / 2 + 0.06);
    const tip = adder(brush)(boxPart(0.12, 0.12, 0.12, 0.3), cream, 0, 0.3, 0);
    tip.name = 'brush-tip';

    // Head on its pivot: a wide-cheeked wedge, a pointed muzzle and TALL ears.
    this.headPivot.position.set(0, 0.44, 0.14);
    const headAdd = adder(this.headPivot);
    headAdd(boxPart(0.19, 0.14, 0.15, 0.8), coat, 0, 0, 0);
    for (const side of [-1, 1]) {
      headAdd(boxPart(0.06, 0.07, 0.03, 0.7), cream, side * 0.062, 0, 0.072);
      headAdd(boxPart(0.026, 0.032, 0.012, 0.9), dark, side * 0.045, 0.082, 0.07);
      headAdd(boxPart(0.075, 0.16, 0.04, 0.2), coat, side * 0.062, 0.125, -0.01).rotation.z = side * -0.2;
    }
    headAdd(boxPart(0.07, 0.065, 0.12, 0.6), cream, 0, 0, 0.12);
    headAdd(boxPart(0.034, 0.03, 0.02, 0.8), dark, 0, 0.045, 0.165);
    this.group.add(this.headPivot);
  }

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    // Breath.
    this.group.position.y += 0;
    this.headPivot.position.y = 0.44 + Math.sin(t * 0.9) * 0.005;
    // The pretending: every ~9 seconds the head turns slowly aside and
    // back — caught looking, resuming not-looking. Smooth, not a flick.
    const cycle = (t * 0.11) % 1;
    const aside = cycle < 0.3 ? Math.sin((cycle / 0.3) * Math.PI) : 0;
    this.headPivot.rotation.y = aside * 0.55;
    // A note, and the head cocks: it was listening after all.
    this.headPivot.rotation.z = this.heard.shown * this.heard.side * 0.34;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}

export class Dog implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  readonly sideOn = GLANCE;
  leaving = false;
  private readonly headPivot = new Group();
  private readonly body = new Group();
  private readonly tail = new Group();
  private readonly materials: ShaderMaterial[] = [];
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.phase = (seed % 71) * 0.47;
    this.group.name = 'dog';
    const solid = solidFactory(globals, this.materials);
    // Grey, because the words over the road say "a grey dog" (he was brown
    // until run 494), and paler still at the muzzle, where age shows first.
    const coat = solid(0x9a9490, 0.45);
    const under = solid(0x5b5552, 0.32);
    const grey = solid(0xe2ddd2, 0.6, 0.72);
    const dark = solid(0x241c1a, 0.2);
    const add = adder(this.body);

    // Standing: four columns, in the darker tone so the body reads as a
    // mass over them — the deer's value-break rule.
    const legGeo = boxPart(0.055, 0.32, 0.055, 0.85);
    for (const [lx, lz] of [
      [-0.085, 0.17],
      [0.085, 0.17],
      [-0.085, -0.19],
      [0.085, -0.19],
    ] as const) {
      add(legGeo, under, lx, 0, lz);
    }

    // Body along +Z, with the CHEST a deeper box than the haunches: the
    // working-dog outline, heavy at the front, light behind.
    add(boxPart(0.19, 0.2, 0.44, 0.86), coat, 0, 0.31, -0.05);
    add(boxPart(0.21, 0.26, 0.2, 0.8), coat, 0, 0.29, 0.14);

    // A grey chest, for the same dusk the fox's bib is for (run 494).
    add(boxPart(0.13, 0.19, 0.03, 0.85), grey, 0, 0.31, 0.235);

    // Head: squarish, low-slung, no deer neck, turned to the bard. Grey muzzle
    // and brows, a black nose, two eyes.
    this.headPivot.name = 'head';
    this.headPivot.position.set(0, 0.53, 0.2);
    const headAdd = adder(this.headPivot);
    headAdd(boxPart(0.2, 0.18, 0.18, 0.88), coat, 0, 0, 0);
    headAdd(boxPart(0.12, 0.095, 0.13, 0.82), grey, 0, 0.005, 0.14);
    headAdd(boxPart(0.05, 0.04, 0.03, 0.9), dark, 0, 0.07, 0.2);
    for (const side of [-1, 1]) {
      headAdd(boxPart(0.034, 0.04, 0.015, 0.9), dark, side * 0.055, 0.105, 0.085);
      headAdd(boxPart(0.045, 0.016, 0.015, 0.9), grey, side * 0.055, 0.153, 0.082);
      // The ears HANG: the one mark that says dog and not fox at range.
      headAdd(boxPart(0.045, 0.15, 0.09, 0.6), under, side * 0.115, 0.03, -0.01).rotation.z = side * 0.14;
    }
    this.body.add(this.headPivot);

    // A plain tail — no brush — held low and relaxed, on its own pivot so
    // the wag can swing the whole thing.
    this.tail.position.set(0, 0.44, -0.26);
    const tailMesh = adder(this.tail)(boxPart(0.05, 0.24, 0.05, 0.62), coat, 0, 0, 0);
    tailMesh.rotation.x = -2.3;
    this.body.add(this.tail);
    this.body.scale.setScalar(1.12);
    this.body.rotation.y = GLANCE;
    this.headPivot.rotation.y = -GLANCE;
    this.group.add(this.body);
  }

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    glance(this.headPivot, this.leaving, dt);
    this.body.position.y = Math.sin(t * 0.8) * 0.005;
    // The wag, rationed. A six-second clock; the tail is live for the
    // first 30% of it (1.8 s) and dead still for the other 4.2. Inside
    // the burst: two full swings under a sine envelope, so it starts and
    // finishes at rest instead of snapping on. Old dog, brief opinion.
    const cycle = (t / 6) % 1;
    if (cycle < 0.3) {
      const p = cycle / 0.3;
      this.tail.rotation.y = Math.sin(p * Math.PI) * Math.sin(p * Math.PI * 4) * 0.5;
    } else {
      this.tail.rotation.y = 0;
    }
    // And one beat of it for every note.
    this.tail.rotation.y += this.heard.shown * this.heard.side * 0.6;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}

/** How high the cat's garden wall stands. */
export const CAT_WALL_M = 0.52;

export class Cat implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  private readonly tail = new Group();
  private readonly materials: ShaderMaterial[] = [];
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.phase = (seed % 79) * 0.61;
    this.group.name = 'cat';
    const solid = solidFactory(globals, this.materials);
    const coat = solid(0x736f7c, 0.55);
    const dark = solid(0x4d4954, 0.35);
    const pale = solid(0xd0c9bc, 0.45);
    const eye = solid(0xc9b45a, 0.2);
    const add = adder(this.group);

    // The wall the line has always named (run 467). A cat in the verge was a
    // dark lump in long grass at phone size; up here the outline has only the
    // field behind it.
    const stone = solid(0x857f74, 0.4, 0.6, 'stone');
    const capping = solid(0x96907f, 0.4, 0.6, 'stone');
    const top = CAT_WALL_M;
    add(boxPart(0.46, top * 0.52, 0.3, 0.97), stone, -0.33, 0, 0);
    add(boxPart(0.62, top * 0.46, 0.31, 0.98), stone, 0.24, 0, 0.005);
    add(boxPart(0.62, top * 0.38, 0.28, 0.98), stone, -0.24, top * 0.5, 0);
    add(boxPart(0.46, top * 0.44, 0.285, 0.97), stone, 0.32, top * 0.44, 0);
    add(boxPart(1.2, 0.07, 0.36, 0.97), capping, 0, top - 0.07, 0);

    // Sat up, seen from the front: haunches wider than the chest, a round head
    // nearly as wide as either, and two tall ears. That is the whole of a cat.
    add(boxPart(0.23, 0.15, 0.25, 0.86), coat, 0, top, -0.02);
    add(boxPart(0.18, 0.2, 0.17, 0.72), coat, 0, top + 0.1, 0.02);
    add(boxPart(0.09, 0.17, 0.03, 0.8), pale, 0, top + 0.09, 0.1);
    for (const side of [-1, 1]) add(boxPart(0.05, 0.12, 0.06, 0.9), pale, side * 0.045, top, 0.11);
    add(boxPart(0.19, 0.15, 0.15, 0.88), coat, 0, top + 0.28, 0.045);
    add(boxPart(0.085, 0.055, 0.04, 0.8), pale, 0, top + 0.295, 0.12);
    const earGeo = boxPart(0.075, 0.12, 0.04, 0.12);
    for (const side of [-1, 1]) {
      add(earGeo, dark, side * 0.062, top + 0.405, 0.04).rotation.z = side * -0.16;
      add(boxPart(0.026, 0.032, 0.012, 0.9), eye, side * 0.045, top + 0.36, 0.117);
    }
    // The tail, going: it hangs down the face of the wall and swings.
    this.tail.position.set(0.15, top + 0.03, 0.19);
    const tailAdd = adder(this.tail);
    tailAdd(boxPart(0.05, 0.3, 0.05, 1), coat, 0, -0.29, 0);
    tailAdd(boxPart(0.052, 0.09, 0.052, 1), dark, 0, -0.37, 0);
    this.group.add(this.tail);
  }

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    // The tail goes — a slow figure-of-sway, never still, never fast.
    // It is the entire performance ("deciding whether you are worth
    // getting up for"), so it is the only motion the cat makes.
    // A note flicks it.
    this.tail.rotation.z =
      (Math.sin(t * 1.7) * 0.35 + Math.sin(t * 0.6) * 0.15) * (1 - this.heard.shown) + this.heard.shown * this.heard.side * 0.8;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}
