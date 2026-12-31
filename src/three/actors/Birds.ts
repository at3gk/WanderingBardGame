/**
 * The birds (task 186 pieces 4-6, the task's last three): the owl, the
 * nightingale and the kingfisher.
 *
 * Task 186's remaining creatures were the village/forest quadrupeds (fox,
 * cat, dog — pieces 1-3) and then, by meet-frequency, the birds:
 * `answering-owl`, `nightingale`, `kingfisher`. The three are different
 * enough in behaviour (a perched watcher, a hidden singer, a fast flash
 * downstream) that they are their own pieces rather than one. The owl came
 * first because its line describes a creature holding still and looking
 * back rather than moving; the nightingale is deliberately built as the
 * owl's opposite on every design axis (see its own class doc below); the
 * kingfisher closes the three-way split with the one axis neither of the
 * others claimed — colour and speed rather than pose (see its own class
 * doc further below). This closes task 186 entirely.
 *
 * Every other staged animal so far reads in profile or three-quarter and
 * carries its identity in an outline mark unique to it (the deer's neck and
 * ears, the fox's brush, the cat's tail, the dog's hanging ears). An owl's
 * identity is different: it is the one thing in the game that looks
 * straight at the bard, and its silhouette break is having almost no neck
 * at all and no visible legs — a compact, rounded mass with a flat pale
 * face-disc and two forward eyes, which is also exactly what "waits to see
 * what you will do about it" asks the figure to do.
 */

import { Group, Mesh, type ShaderMaterial } from 'three';
import type { PainterlyGlobals } from '../painterly';
import type { FlyingBird } from '../../core/birdFlight';
import { boxPart } from './Bard';
import { Heard, PERCH_M, adder, perchPost, roundPart, solidFactory } from './creatureParts';
import type { StagedCreature } from './SmallCreatures';

/**
 * How much larger than life each small bird is drawn (run 486). At their own size
 * they were 42, 21 and 23 px tall on a phone, less than a note on the staff. A
 * child should be able to say what it was.
 */
const OWL_SCALE = 1.5;
const NIGHTINGALE_SCALE = 2.8;
const KINGFISHER_SCALE = 2.4;

/** How far the nightingale's breast is lifted on its post; in the air it lies level. */
const POISE = 0.6;

/** The two songbirds are seen from the side, where a bird's outline is. */
const SIDE_ON = 1.15;

/** Everything of a bird that perches, `body` stood on top of its post. */
function onPerch(body: Group, scale: number, sideOn = 0): Group {
  const seat = new Group();
  seat.position.y = PERCH_M;
  seat.scale.setScalar(scale);
  seat.rotation.y = sideOn;
  seat.add(body);
  return seat;
}

/** How a bird holds itself in the air, and how it beats its wings. */
interface Air {
  /** One wing from shoulder to tip, and front to back, at the bird's own size. */
  span: number;
  chord: number;
  /** Where the shoulders are, up the body and in front of its middle. */
  up: number;
  front: number;
  /** How far the body tips forward from how it sits, and how far that leaves it from level. */
  tip: number;
  lie: number;
  /** Beats a second, and how far each goes. */
  rate: number;
  reach: number;
}

/** A bird that goes when the bard does. It has wings only in the air: sitting, they are part of its coat. */
export abstract class Bird implements StagedCreature {
  abstract readonly kind: FlyingBird;
  abstract readonly sideOn: number;
  abstract readonly perch: Group;
  readonly group = new Group();
  readonly heard = new Heard();
  leaving = false;
  protected readonly body = new Group();
  protected readonly headPivot = new Group();
  protected readonly materials: ShaderMaterial[] = [];
  /** 0 on the post, 1 on the wing. */
  protected air = 0;
  /** Legs and folded wings: seen on the post only. */
  protected readonly sat: Mesh[] = [];
  /** A fanned tail: seen in the air only. */
  protected readonly flown: Mesh[] = [];
  private readonly wings: Group[] = [];
  private beat = 0;
  private held: Air | null = null;

  /** Puts wings on. A pair of tapered boards, hung at the shoulders along the body's own length. */
  protected wing(material: ShaderMaterial, tipped: ShaderMaterial, held: Air): void {
    this.held = held;
    const frame = new Group();
    frame.position.set(0, held.up, held.front);
    frame.rotation.x = held.lie;
    for (const side of [-1, 1]) {
      const hinge = new Group();
      hinge.name = 'wing';
      const arm = new Group();
      arm.rotation.z = side * -Math.PI / 2;
      const inner = held.span * 0.6;
      const add = adder(arm);
      add(boxPart(held.chord, inner, 0.018, 0.92), material, 0, 0, 0);
      add(boxPart(held.chord * 0.92, held.span - inner, 0.016, 0.45), tipped, 0, inner, 0);
      hinge.add(arm);
      hinge.visible = false;
      this.wings.push(hinge);
      frame.add(hinge);
    }
    this.body.add(frame);
  }

  /** Off the post and beating, or sat again with its wings put away. */
  protected fly(dt: number): void {
    const { held } = this;
    if (!held) return;
    this.air = this.leaving ? Math.min(1, this.air + dt * 5) : 0;
    this.beat = this.leaving ? this.beat + dt * held.rate * Math.PI * 2 : 0;
    this.body.rotation.x = held.tip * this.air;
    // It looks where it is going.
    this.headPivot.rotation.x = -held.tip * this.air;
    for (const part of this.sat) part.visible = !this.leaving;
    for (const part of this.flown) part.visible = this.leaving;
    const lift = (0.2 + Math.cos(this.beat) * held.reach) * this.air + (1 - this.air) * 1.2;
    this.wings.forEach((wing, i) => {
      wing.visible = this.leaving;
      wing.rotation.y = i ? lift : -lift;
    });
  }

  abstract update(dt: number): void;

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    for (const root of [this.group, this.perch]) {
      root.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose();
      });
    }
  }
}

export class Owl extends Bird {
  readonly kind = 'owl';
  readonly perch: Group;
  readonly sideOn = 0;
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    super();
    this.phase = (seed % 73) * 0.59;
    this.group.name = 'owl';
    const solid = solidFactory(globals, this.materials);
    const coat = solid(0x8a6a48, 0.42);
    const wing = solid(0x5c4630, 0.35);
    const face = solid(0xe2d2ae, 0.55, 0.72);
    const eye = solid(0x1c140c, 0.15, 0.4, 'glass');
    const bill = solid(0xc98f3a, 0.3);
    const add = adder(this.body);

    // A round-shouldered mass with no legs, which is the mark itself: a perched
    // owl's feet vanish into its own feathers. Pale down the front, folded wings
    // darker at the sides (run 486: all one brown, it was part of its post).
    // Round, and drawn in to a fanned tail: from behind, going, it was a crate (run 521).
    add(roundPart([[0, 0.06], [0.05, 0.1], [0.13, 0.118], [0.21, 0.112], [0.27, 0.085]], 1, 0.86), coat, 0, 0, 0);
    add(roundPart([[0.012, 0.04], [0.06, 0.072], [0.14, 0.084], [0.23, 0.07]], 0.95, 0.5), face, 0, 0, 0.066);
    for (const side of [-1, 1]) this.sat.push(add(boxPart(0.035, 0.22, 0.15, 1), wing, side * 0.106, 0.02, -0.015));
    const fan = add(boxPart(0.17, 0.13, 0.02, 0.5), wing, 0, -0.1, -0.03);
    fan.visible = false;
    this.flown.push(fan);

    // Head on its own pivot, wider than the body and straight on top of it:
    // owls have next to no neck, and no other animal here is that shape.
    this.headPivot.position.set(0, 0.25, 0.01);
    const headAdd = adder(this.headPivot);
    headAdd(roundPart([[-0.01, 0.09], [0.03, 0.126], [0.1, 0.13], [0.15, 0.108], [0.18, 0.06]], 1, 0.76), coat, 0, 0, 0);

    // The face: two pale discs side by side with a dark eye in each and a small
    // bill between. It looks straight at the bard, and nobody else does.
    for (const side of [-1, 1]) {
      headAdd(boxPart(0.1, 0.12, 0.02, 0.9), face, side * 0.054, 0.022, 0.09);
      headAdd(boxPart(0.046, 0.05, 0.014, 0.9), eye, side * 0.05, 0.056, 0.101);
      headAdd(boxPart(0.05, 0.09, 0.03, 0.2), wing, side * 0.085, 0.16, 0.01).rotation.z = side * -0.25;
    }
    headAdd(boxPart(0.028, 0.042, 0.03, 1.4), bill, 0, 0.02, 0.105);

    this.wing(wing, face, { span: 0.56, chord: 0.24, up: 0.12, front: -0.02, tip: 1.25, lie: 0, rate: 2.4, reach: 0.6 });
    this.body.add(this.headPivot);
    this.group.add(onPerch(this.body, OWL_SCALE));
    this.perch = perchPost(globals, this.materials);
  }

  /**
   * Almost no motion — the line is one flat-toned phrase back and then
   * watching, not fidgeting. The one gesture is a slow head-tilt, the
   * curious sideways assessment an owl actually makes, on a long clock
   * (~15 s) so it never reads as nervous the way the fox's aside-glance
   * does.
   */
  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    this.fly(dt);
    this.headPivot.rotation.z = Math.sin(t * 0.42) * 0.22 * (1 - this.heard.shown) * (1 - this.air) + this.heard.shown * this.heard.side * 0.42;
    this.body.position.y = Math.sin(t * 0.85) * 0.004;
  }
}

/**
 * The nightingale — the second bird (task 186 piece 5), "the hidden singer".
 *
 * Its line is a call answered, not a creature that does anything visible:
 * "takes your last phrase and returns it improved". A real nightingale is
 * also famous for being heard far more than seen — plain brown, easy to
 * miss, singing from cover. So this model is the owl's opposite on every
 * design axis the owl set: smallest and dullest bird in the game rather
 * than the boldest, thin visible LEGS rather than none, a head turned
 * three-quarter AWAY rather than the direct forward stare, and its one
 * life signature is its bill, open on each note it gives back.
 * The one colour accent it keeps is a warm rufous tail held cocked up, the
 * one field mark a real nightingale actually carries.
 */
export class Nightingale extends Bird {
  readonly kind = 'nightingale';
  readonly perch: Group;
  readonly sideOn = SIDE_ON;
  private readonly tail = new Group();
  private readonly upper = new Group();
  private readonly lower = new Group();
  private readonly throat: Mesh;
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    super();
    this.phase = (seed % 67) * 0.71;
    this.group.name = 'nightingale';
    const solid = solidFactory(globals, this.materials);
    const coat = solid(0x9a6a40, 0.42);
    const folded = solid(0x6b432a, 0.36);
    const pale = solid(0xf0dfbf, 0.5, 0.78);
    const rufous = solid(0xb4502a, 0.45);
    const dark = solid(0x241a12, 0.18, 0.4);
    const gape = solid(0xf0a63c, 0.3, 0.8);
    const add = adder(this.body);

    // An egg stood on thin legs with its breast up (run 521: two boxes and a
    // thorn were a brick with a thorn). Built along the bird's own length, tail
    // to breast, then tipped back: `+z` in there is its underside.
    const trunk = new Group();
    trunk.position.set(0, 0.078, -0.085);
    trunk.rotation.x = Math.PI / 2 - POISE;
    const trunkAdd = adder(trunk);
    trunkAdd(roundPart([[0, 0.022], [0.05, 0.047], [0.11, 0.06], [0.16, 0.058], [0.205, 0.04], [0.225, 0.02]]), coat, 0, 0, 0);
    // The pale front, standing a little proud of the coat all the way down.
    trunkAdd(roundPart([[0.035, 0.016], [0.075, 0.042], [0.125, 0.055], [0.17, 0.053], [0.21, 0.034]]), pale, 0, 0, 0.017);
    for (const side of [-1, 1]) {
      const wing = trunkAdd(boxPart(0.014, 0.15, 0.036, 1, 1.9), folded, side * 0.055, 0.015, -0.014);
      wing.rotation.z = side * -0.06;
      this.sat.push(wing);
    }
    this.body.add(trunk);
    const legGeo = boxPart(0.014, 0.085, 0.014, 0.9);
    for (const side of [-1, 1]) this.sat.push(add(legGeo, dark, side * 0.025, 0, 0.005));

    // A small round head with a big eye, ringed pale as the real one's is.
    this.headPivot.position.set(0, 0.188, 0.075);
    const headAdd = adder(this.headPivot);
    headAdd(roundPart([[-0.012, 0.03], [0.012, 0.045], [0.045, 0.046], [0.07, 0.032], [0.08, 0.014]], 0.92, 1.06), coat, 0, 0, 0);
    this.throat = headAdd(roundPart([[-0.03, 0.018], [-0.008, 0.032], [0.016, 0.03], [0.026, 0.02]]), pale, 0, 0, 0.018);
    for (const side of [-1, 1]) {
      headAdd(boxPart(0.008, 0.023, 0.024, 0.8), pale, side * 0.0365, 0.021, 0.016);
      headAdd(boxPart(0.008, 0.017, 0.018, 0.9), dark, side * 0.039, 0.024, 0.016);
    }
    // Two halves to the bill, and orange inside: shut it is dark, singing it is open.
    this.upper.position.set(0, 0.03, 0.042);
    this.lower.position.set(0, 0.026, 0.042);
    adder(this.upper)(boxPart(0.026, 0.05, 0.018, 0.25), dark, 0, 0, 0);
    adder(this.lower)(boxPart(0.022, 0.044, 0.012, 0.3), gape, 0, 0, 0);
    this.headPivot.add(this.upper, this.lower);
    this.body.add(this.headPivot);

    // The tail: warm rufous, held COCKED UP rather than trailing flat —
    // the one colour accent on an otherwise deliberately plain bird, and
    // the field mark a real nightingale actually carries.
    this.tail.position.set(0, 0.085, -0.075);
    adder(this.tail)(boxPart(0.042, 0.17, 0.018, 1.6, 0.8), rufous, 0, 0, 0);
    this.body.add(this.tail);
    this.wing(coat, rufous, { span: 0.22, chord: 0.11, up: 0.15, front: 0.02, tip: POISE, lie: Math.PI / 2 - POISE, rate: 5, reach: 0.9 });
    this.group.add(onPerch(this.body, NIGHTINGALE_SCALE, SIDE_ON));
    this.perch = perchPost(globals, this.materials);
  }

  /**
   * Hearing and singing look different (run 521): the player's note only flicks
   * the tail, and the bill opens for its own, so who is singing is plain. Head
   * back, throat out, bill wide. Between notes it breathes.
   */
  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    this.fly(dt);
    const sung = Math.min(1, this.heard.sung * 1.6) * (1 - this.air);
    this.throat.scale.setScalar(1 + Math.max(0, Math.sin(t * 1.3)) * 0.06 + sung * 0.2);
    this.headPivot.rotation.x -= 0.1 * (1 - this.air) + sung * 0.4;
    this.upper.rotation.x = Math.PI / 2 - sung * 0.3;
    this.lower.rotation.x = Math.PI / 2 + sung * 0.5;
    // Cocked on the post, out behind in the air.
    this.tail.rotation.x = -0.85 + Math.sin(t * 1.3) * 0.08 + this.heard.shown * 0.4 - this.air * (0.72 + POISE);
    this.body.position.y = Math.sin(t * 0.7) * 0.003;
  }
}

/**
 * The kingfisher — the third and final bird (task 186 piece 6), "the fast
 * flash". It sits on its post for the length of a stop and then goes like a
 * thrown stone (its line used to have it gone already; M177) — the one creature in
 * the family defined by how quickly it is gone rather than by how it holds
 * still. It closes the three-way split the owl and nightingale started:
 * the owl's identity is its face (disc, forward eyes, tufts) and the
 * nightingale's is plain-brown restraint plus one rufous accent; the
 * kingfisher's is built almost entirely around one oversized, straight
 * dagger bill — real kingfishers are famously more bill than bird — on the
 * most vividly coloured silhouette in the game (cobalt back, chestnut
 * breast, a white throat flash), because a creature the player is meant to
 * remember mainly as a streak of colour needs the colour itself to be
 * memorable. No tail to speak of: real kingfishers are stub-tailed, and it
 * is also the one silhouette slot the owl (no legs) and nightingale (long
 * legs, cocked tail) had not already claimed.
 */
export class Kingfisher extends Bird {
  readonly kind = 'kingfisher';
  readonly perch: Group;
  readonly sideOn = SIDE_ON;
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    super();
    this.phase = (seed % 61) * 0.83;
    this.group.name = 'kingfisher';
    const solid = solidFactory(globals, this.materials);
    const back = solid(0x1c8fae, 0.5);
    const breast = solid(0xc0632a, 0.4);
    const throat = solid(0xdcd3bb, 0.55, 0.65);
    const bill = solid(0x1c140c, 0.15, 0.4, 'glass');
    const leg = solid(0xb4472a, 0.2, 0.4);
    const add = adder(this.body);

    // Body: short, upright and side-on, the bright back over a chestnut front,
    // with a stub of a tail.
    const front = add(boxPart(0.095, 0.15, 0.085, 0.85), breast, 0, 0.03, 0.03);
    front.rotation.x = 0.1;
    const cloak = add(boxPart(0.11, 0.17, 0.075, 0.8), back, 0, 0.025, -0.03);
    cloak.rotation.x = 0.16;
    add(boxPart(0.05, 0.06, 0.03, 1.1), back, 0, -0.005, -0.055);

    // Head, on its own pivot: oversized relative to the body, the way a
    // real kingfisher's is — it exists mainly to carry the bill.
    this.headPivot.position.set(0, 0.17, 0.02);
    const headAdd = adder(this.headPivot);
    headAdd(boxPart(0.105, 0.095, 0.12, 0.76), back, 0, 0, 0);
    headAdd(boxPart(0.09, 0.03, 0.09, 1), throat, 0, -0.012, 0.018);
    for (const side of [-1, 1]) {
      // The chestnut cheek, the white flash behind it, and the eye.
      headAdd(boxPart(0.012, 0.03, 0.05, 1), breast, side * 0.05, 0.02, 0.02);
      headAdd(boxPart(0.012, 0.03, 0.026, 1), throat, side * 0.05, 0.02, -0.03);
      headAdd(boxPart(0.01, 0.022, 0.022, 0.9), bill, side * 0.05, 0.048, 0.035);
    }

    // The bill: long, straight, black, dead ahead — the identity mark
    // itself, longer than the head that carries it.
    const dagger = headAdd(boxPart(0.03, 0.15, 0.034, 0.25), bill, 0, 0.034, 0.05);
    dagger.rotation.x = Math.PI / 2;

    // Legs: short, stubby, coral-red, barely load-bearing.
    const legGeo = boxPart(0.02, 0.035, 0.02, 0.9);
    for (const side of [-1, 1]) this.sat.push(add(legGeo, leg, side * 0.025, 0, 0.02));

    this.wing(back, back, { span: 0.19, chord: 0.1, up: 0.1, front: -0.03, tip: 1.3, lie: 0, rate: 7, reach: 0.8 });
    this.body.add(this.headPivot);
    this.group.add(onPerch(this.body, KINGFISHER_SCALE, SIDE_ON));
    this.perch = perchPost(globals, this.materials);
  }

  /**
   * Neither the owl's slow considering tilt nor the nightingale's phrasing
   * pulse — a small, fast bill-dip, the coiled-to-dive readiness a real
   * kingfisher shows right before it goes. Fastest clock of the three
   * birds: it goes like a thrown stone when he walks on.
   */
  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    this.fly(dt);
    this.headPivot.rotation.x += Math.max(0, Math.sin(t * 2.4)) * 0.16 * (1 - this.air) + this.heard.shown * 0.4;
    this.body.position.y = Math.sin(t * 1.1) * 0.003;
  }
}

/**
 * The standing heron (task 318) — "A heron in the shallows, so still that
 * you find yourself playing quietly around it."
 *
 * The owl's own comment named the mark: stick legs read heron before they
 * read anything else, so this is the one bird that is mostly legs and neck.
 * Tall (about 0.95 m, the tallest bird by three times), grey, a long neck
 * folded into an S with the head drawn back over the shoulders, and a
 * dagger bill. It stands in PROFILE to the bard, not facing him: every
 * other creature turns to the bard, but this line is about a bird that does
 * not acknowledge you at all — you are the one who adjusts. Profile is also
 * the only view in which legs, S-neck and bill all show at once.
 *
 * Its life signature is almost none, because the line is stillness: no
 * breathing bob, only one slow head-turn (the bill swinging a few degrees
 * along the water and back) on a ~20 s clock, the longest in the family.
 */
export class Heron implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  /** Turned a quarter so the bird stands side-on to whoever it "faces". */
  private readonly body = new Group();
  private readonly headPivot = new Group();
  private readonly materials: ShaderMaterial[] = [];
  private elapsed = 0;
  private readonly phase: number;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.phase = (seed % 79) * 0.67;
    this.group.name = 'heron';
    const solid = solidFactory(globals, this.materials);
    const grey = solid(0x8298ae, 0.42);
    const wing = solid(0x566b82, 0.36);
    const pale = solid(0xd6dde3, 0.5, 0.68);
    const dark = solid(0x22201e, 0.15, 0.4);
    const bill = solid(0xc89a3a, 0.3, 0.5, 'varnish');
    const leg = solid(0x7a7458, 0.3, 0.6);
    const add = adder(this.body);
    // Blue-grey and near-black legs on purpose (run 401): a first pass in
    // neutral grey with brown legs came out pink at dusk, and a pink bird
    // on long legs is a flamingo. Going cooler moved it less than hoped —
    // the painterly chroma pull draws every albedo toward the scene's warm
    // family — so at dusk it is still a mauve-grey; the silhouette (tucked
    // S, crest, dagger bill) is what carries "heron", not the colour.

    // Legs: long and thin, the mark itself — just over a third of the
    // bird's height, set close under the body's middle.
    const LEG_H = 0.4;
    const legGeo = boxPart(0.022, LEG_H, 0.022, 0.8);
    add(legGeo, leg, -0.035, 0, 0.0);
    add(legGeo, leg, 0.035, 0, 0.02);

    // Body: a teardrop, deep at the breast and drawn to a point over the tail
    // (run 518: one box as deep behind as before was a table on two legs).
    const breast = add(boxPart(0.17, 0.2, 0.2, 0.72, 0.8), grey, 0, LEG_H - 0.03, 0.05);
    breast.rotation.x = 0.12;
    const rear = add(boxPart(0.17, 0.34, 0.17, 0.35, 0.3), grey, 0, LEG_H + 0.09, 0.02);
    rear.rotation.x = -Math.PI / 2 - 0.3;
    // The folded wing over it, darker, its plumes trailing past the tail.
    const wings = add(boxPart(0.185, 0.42, 0.11, 0.3, 0.3), wing, 0, LEG_H + 0.135, 0.06);
    wings.rotation.x = -Math.PI / 2 - 0.24;

    // The neck in two segments: the lower one leaning forward off the
    // chest, the upper one leaning back, so the head sits over the
    // shoulders — the drawn-in S of a heron at rest.
    const lower = add(boxPart(0.06, 0.2, 0.06, 0.8), pale, 0, LEG_H + 0.12, 0.15);
    lower.rotation.x = 0.55;
    const upper = add(boxPart(0.05, 0.17, 0.05, 0.85), pale, 0, LEG_H + 0.28, 0.24);
    upper.rotation.x = -0.45;

    // Head on its own pivot, at the top of the S.
    this.headPivot.position.set(0, LEG_H + 0.43, 0.18);
    const headAdd = adder(this.headPivot);
    headAdd(boxPart(0.06, 0.06, 0.09, 0.8), pale, 0, 0, 0);
    // The black crest stripe running back off the crown into a plume.
    headAdd(boxPart(0.065, 0.02, 0.12, 0.6), dark, 0, 0.045, -0.04);
    // Dagger bill: long, straight, ochre, level — about the head's length
    // again, held still pointing along the water.
    headAdd(boxPart(0.022, 0.024, 0.15, 0.5), bill, 0, 0.012, 0.115);

    this.body.rotation.y = Math.PI / 2;
    this.body.add(this.headPivot);
    this.group.add(this.body);
  }

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  /** One slow head-turn along the water and back; nothing else moves. */
  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    const t = this.elapsed + this.phase;
    this.headPivot.rotation.y = Math.sin(t * 0.31) * 0.18;
    // So still that a note only just tips the bill.
    this.headPivot.rotation.x = this.heard.shown * 0.12;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}
