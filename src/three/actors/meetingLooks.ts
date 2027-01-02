/**
 * How each person met on the road is dressed, and the one thing they carry that
 * says who they are at 150 px tall (M38, run 467). Who is met when is
 * `core/meetingCast.ts`; the figures themselves are `Traveller.ts`.
 *
 * One mark each, large, and beside or in front of them: they face the bard, so
 * a thing on their back is never seen. Nothing here adds a shader program.
 */

import { BufferAttribute, BufferGeometry, Group } from 'three';
import { mergeGeometries } from '../world/geometry';
import type { PainterlyGlobals } from '../painterly';
import { WASHING_SPAN_M, type CastPart } from '../../core/meetingCast';
import { boxPart } from './Bard';
import { Traveller, wheelGeometry, type PropKit, type TravellerKind, type TravellerLook } from './Traveller';

const COPPER = 0xc98450;
const TIN = 0x9aa0a4;
const FLAME = 0xffc46a;

/** Pans on a rail over the barrow, each swinging a little out of step. */
function hangingPans({ body, solid, add }: PropKit): (t: number) => void {
  const rack = new Group();
  // Across the barrow, not along it: he faces the bard, so a rail running away
  // from the camera hides every pan behind the first.
  rack.position.set(0.5, 0, -0.1);
  body.add(rack);
  const wood = solid(0x54483a, 'wood');
  for (const x of [-0.29, 0.29]) add(rack, boxPart(0.04, 0.82, 0.04, 1), wood, x, 0.5, 0);
  add(rack, boxPart(0.7, 0.04, 0.04, 1), wood, 0, 1.3, 0);
  const copper = solid(COPPER, 'leather');
  const tin = solid(TIN, 'leather');
  const handle = boxPart(0.026, 0.12, 0.02, 1);
  const pans = [
    { x: -0.18, r: 0.1, of: copper },
    { x: 0.01, r: 0.07, of: tin },
    { x: 0.18, r: 0.085, of: copper },
  ].map(({ x, r, of }) => {
    const pan = new Group();
    pan.position.set(x, 1.3, 0.05);
    rack.add(pan);
    add(pan, handle, of, 0, -0.12, 0);
    add(pan, wheelGeometry(r, 0.035), of, 0, -0.11 - r, 0);
    return pan;
  });
  return (t) => pans.forEach((pan, i) => (pan.rotation.z = Math.sin(t * 3.1 + i * 1.9) * 0.14));
}

/** A long pole in the right hand with a lit lamp at the top of it. */
function lampPole({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.036, 1.62, 0.036, 0.9), solid(0x4a4036, 'wood'), 0.36, 0, 0.2);
  const iron = solid(0x3a3a3c, 'iron');
  add(body, boxPart(0.15, 0.03, 0.15, 1), iron, 0.36, 1.6, 0.2);
  add(body, boxPart(0.11, 0.17, 0.11, 1.15), solid(FLAME, 'glass', 0.9), 0.36, 1.63, 0.2);
  add(body, boxPart(0.18, 0.08, 0.18, 0.25), iron, 0.36, 1.8, 0.2);
}

/** An apron, and a tray of what will not keep until morning. */
function breadTray({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.25, 0.5, 0.03, 0.8), solid(0xd0c6b2), 0, 0.26, 0.105);
  add(body, boxPart(0.52, 0.035, 0.28, 1.06), solid(0x6a5238, 'wood'), 0, 0.6, 0.3);
  const crust = solid(0xb07c42, 'leather');
  const loaf = boxPart(0.14, 0.09, 0.2, 0.62);
  for (const x of [-0.165, 0, 0.165]) add(body, loaf, crust, x, 0.634, 0.3);
}

/** A fiddle lying across the lap, its neck out to one side. */
function fiddleInLap({ body, solid, add }: PropKit): void {
  const fiddle = new Group();
  fiddle.position.set(-0.02, 0.37, 0.27);
  fiddle.rotation.set(-0.5, 0, -1.25);
  body.add(fiddle);
  const varnish = solid(0x9a5a2c, 'varnish');
  add(fiddle, boxPart(0.19, 0.15, 0.05, 0.72, 1), varnish, 0, -0.14, 0);
  add(fiddle, boxPart(0.13, 0.13, 0.05, 1.1, 1), varnish, 0, 0.01, 0);
  add(fiddle, boxPart(0.035, 0.24, 0.035, 0.8), solid(0x33271d, 'wood'), 0, 0.14, 0.005);
}

/** A rowing boat turned over on the bank, keel up, as long as `length`. */
export function upturnedHull(length: number, width: number, height: number): BufferGeometry {
  // Half widths and heights from stem to stern: sharp at one end, blunt at the other.
  const at = [0, 0.16, 0.42, 0.74, 1];
  const wide = [0.04, 0.62, 1, 0.94, 0.66];
  const tall = [0.7, 0.92, 1, 0.98, 0.88];
  const ring = at.map((a, i) => {
    const x = (a - 0.5) * length;
    const w = (width / 2) * wide[i];
    const h = height * tall[i];
    return [
      [x, 0, w],
      [x, h * 0.62, w * 0.78],
      [x, h, 0],
      [x, h * 0.62, -w * 0.78],
      [x, 0, -w],
    ];
  });
  const verts: number[] = [];
  const tri = (a: number[], b: number[], c: number[]) => verts.push(...a, ...b, ...c);
  for (let i = 0; i < ring.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const [a, b, c, d] = [ring[i][k], ring[i + 1][k], ring[i + 1][k + 1], ring[i][k + 1]];
      tri(a, b, c);
      tri(a, c, d);
    }
  }
  const [bow, stern] = [ring[0], ring[ring.length - 1]];
  for (let k = 1; k < 4; k++) {
    tri(bow[0], bow[k], bow[k + 1]);
    tri(stern[0], stern[k + 1], stern[k]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** He sits against his boat, with an oar stood beside him. */
function boatAndOar({ body, solid, add }: PropKit): void {
  add(body, upturnedHull(1.7, 0.62, 0.36), solid(0x70614a, 'wood'), 0.1, 0, -0.26);
  const oar = solid(0x8d7a5c, 'wood');
  add(body, boxPart(0.04, 1, 0.04, 0.9), oar, 0.36, 0, 0.12);
  add(body, boxPart(0.12, 0.34, 0.03, 0.8, 1), oar, 0.36, 0.96, 0.12);
}

/** The wet sheet between the two of them, held by the first and sagging. */
function wetSheet({ body, solid, add }: PropKit): void {
  const linen = solid(0xb4b3a8);
  const half = WASHING_SPAN_M / 2;
  for (const side of [-1, 1]) {
    // Two halves that meet low in the middle: a sheet with weight in it.
    const cloth = add(body, boxPart(half * 0.82, 0.32, 0.05, 1.04, 1), linen, half + side * half * 0.38, 0.33, 0.27);
    cloth.rotation.z = side * 0.17;
  }
}

/** A candle in a dish, held out in the left hand. */
function candle({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.12, 0.022, 0.12, 1.15), solid(TIN, 'iron'), -0.2, 0.36, 0.185);
  add(body, boxPart(0.04, 0.1, 0.04, 0.9), solid(0xece4cc), -0.2, 0.38, 0.185);
  add(body, boxPart(0.034, 0.062, 0.034, 0.3, 0.3), solid(FLAME, 'glass', 0.9), -0.2, 0.485, 0.185);
}

/** A rag rabbit, held by one ear and swinging a little. */
function ragRabbit({ body, solid, add }: PropKit): (t: number) => void {
  const rabbit = new Group();
  rabbit.position.set(0.215, 0.315, 0.12);
  body.add(rabbit);
  const rag = solid(0xe6d6b4);
  const part = (w: number, h: number, d: number, x: number, y: number, z = 0) => boxPart(w, h, d, 0.9).translate(x, y, z);
  add(rabbit, mergeGeometries([
    part(0.03, 0.11, 0.022, 0, -0.09),
    part(0.03, 0.11, 0.022, 0.056, -0.095),
    part(0.1, 0.08, 0.07, 0.026, -0.165),
    part(0.07, 0.085, 0.055, 0.026, -0.245),
    part(0.03, 0.03, 0.03, -0.026, -0.205),
    part(0.03, 0.03, 0.03, 0.078, -0.205),
    part(0.034, 0.045, 0.045, 0, -0.285, 0.008),
    part(0.034, 0.045, 0.045, 0.054, -0.285, 0.008),
  ]), rag, 0, 0, 0);
  return (t) => (rabbit.rotation.z = 0.08 + Math.sin(t * 2.3) * 0.09);
}

/** A tin whistle at his mouth. */
function whistle({ head, solid, add }: PropKit): void {
  const pipe = add(head, boxPart(0.032, 0.36, 0.032, 0.9), solid(0xd8c99a, 'varnish'), 0, 0.06, 0.1);
  pipe.rotation.x = Math.PI / 2 + 0.55;
}

/** A straw basket by his foot, heaped with what he makes: pale under black, so one shows the other. */
function charcoalBasket({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.3, 0.27, 0.26, 1.28), solid(0xd8b676, 'wood'), 0.57, 0, 0.1);
  add(body, boxPart(0.4, 0.035, 0.35, 1), solid(0xb08a50, 'wood'), 0.57, 0.25, 0.1);
  const coal = solid(0x35343c, 'stone');
  for (const [x, y, z, turn] of [[0.49, 0.27, 0.12, 0.5], [0.64, 0.27, 0.16, -0.4], [0.56, 0.3, 0.03, 0.9]]) {
    add(body, boxPart(0.17, 0.12, 0.15, 0.7), coal, x, y, z).rotation.y = turn;
  }
}

/** A pilgrim's own staff, stood in the right hand. */
function pilgrimStaff({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.038, 1.24, 0.038, 0.86), solid(0x5b4a37, 'wood'), 0.29, 0, 0.16);
}

/** His staff, and a cord about the waist: without it a white robe at sunset was a bare chest. */
function staffAndCord(kit: PropKit): void {
  pilgrimStaff(kit);
  const cord = kit.solid(0x6a4a34, 'leather');
  kit.add(kit.body, boxPart(0.27, 0.05, 0.21, 1), cord, 0, 0.43, 0);
  kit.add(kit.body, boxPart(0.04, 0.21, 0.03, 1.2), cord, -0.06, 0.24, 0.135).rotation.x = -0.14;
}

/** A lantern held out, and the bag with the letters in it. */
function lanternAndPost({ body, solid, add }: PropKit): void {
  const leather = solid(0x6b4a30, 'leather');
  add(body, boxPart(0.27, 0.2, 0.12, 1.05), leather, -0.19, 0.34, 0.06);
  add(body, boxPart(0.28, 0.09, 0.13, 1), solid(0x54391f, 'leather'), -0.19, 0.46, 0.063);
  const strap = add(body, boxPart(0.045, 0.52, 0.02, 1), leather, 0.12, 0.84, 0.115);
  strap.rotation.z = Math.PI - 0.62;
  // Two letters standing out of the top: what makes a bag the post.
  const paper = solid(0xcfc6b0);
  add(body, boxPart(0.13, 0.12, 0.015, 1), paper, -0.23, 0.5, 0.05).rotation.z = 0.14;
  add(body, boxPart(0.12, 0.1, 0.015, 1), paper, -0.13, 0.51, 0.07).rotation.z = -0.1;
  const iron = solid(0x3a3a3c, 'iron');
  add(body, boxPart(0.13, 0.03, 0.13, 1), iron, 0.31, 0.32, 0.26);
  add(body, boxPart(0.1, 0.14, 0.1, 1), solid(FLAME, 'glass', 0.9), 0.31, 0.35, 0.26);
  add(body, boxPart(0.14, 0.07, 0.14, 0.3), iron, 0.31, 0.49, 0.26);
}

const HAND_ON_STAFF = [0.29, 0.66, 0.17] as const;

export const LOOKS: Readonly<Record<CastPart, { readonly kind: TravellerKind; readonly look: TravellerLook }>> = {
  // Tin blue beside his copper. In cream he looked bare-chested at sunset. The cap is his: no pedlar at a busk has one (M229).
  tinker: { kind: 'pedlar', look: { head: 'cap', props: hangingPans, rightHand: [0.34, 0.5, 0.2], palette: { cloth: 0x9fb4cc, under: 0x7e6a55 } } },
  lamplighter: {
    kind: 'walker',
    look: {
      load: 'none', skirt: true, head: 'scarf', props: lampPole, rightHand: [0.36, 0.72, 0.2], holds: 1,
      palette: { cloth: 0x9aaed0, under: 0x74809f, crown: 0xcfa566 },
    },
  },
  baker: {
    kind: 'walker',
    look: {
      load: 'none', head: 'cap', props: breadTray, holds: -1, leftHand: [-0.24, 0.6, 0.26], rightHand: [0.24, 0.6, 0.26],
      palette: { cloth: 0xc9ac5a, under: 0x86705e, crown: 0xd2c7b0 },
    },
  },
  // Sent to bed, so dressed for it (M230): nightgowns, no hats, and what each brought down with them.
  // Hers is white: in lilac she was the girl with plaits from the third day's busk (M229).
  bigChild: {
    kind: 'child',
    look: {
      load: 'none', gown: true, head: 'longHair', props: candle, leftHand: [-0.21, 0.36, 0.17], rightHand: [0.36, 0.76, 0.14], holds: -1,
      palette: { cloth: 0xf4f6ff, under: 0x8a86ab, crown: 0x8a5a38 },
    },
  },
  smallChild: {
    kind: 'child',
    look: {
      load: 'none', gown: true, head: 'hair', props: ragRabbit, rightHand: [0.2, 0.2, 0.08], holds: 1,
      palette: { cloth: 0xaecbf6, under: 0x5f76ae, crown: 0xd2a75c },
    },
  },
  // A washed shirt: in ash grey he was the evening wood's own tone (M196, `people-clear.mjs`).
  burner: { kind: 'walker', look: { load: 'staff', beard: 0x57483b, props: charcoalBasket, sleeves: 0xd0dcf0, palette: { cloth: 0xe6eefc, under: 0x6c7896, crown: 0xc09a5c, skin: 0xb08a6a } } },
  fiddler: { kind: 'elder', look: { head: 'hat', beard: 0x9b958a, load: 'none', props: fiddleInLap, palette: { cloth: 0xc6c8cc, under: 0x86705a, crown: 0x8d7346 } } },
  ferryman: { kind: 'elder', look: { head: 'hat', beard: 0x7a644c, load: 'none', props: boatAndOar, palette: { cloth: 0x74a0c0, under: 0x587a94, crown: 0xbda268 } } },
  washer: {
    kind: 'walker',
    look: {
      load: 'none', skirt: true, head: 'scarf', props: wetSheet, holds: 1, leftHand: [0.2, 0.62, 0.27], rightHand: [0.14, 0.62, 0.27],
      palette: { cloth: 0xba94b0, under: 0x87708e, crown: 0x7f98c6 },
    },
  },
  otherWasher: {
    kind: 'walker',
    look: {
      load: 'none', skirt: true, head: 'scarf', holds: -1, leftHand: [-0.14, 0.62, 0.27], rightHand: [-0.2, 0.62, 0.27],
      palette: { cloth: 0x88b4a0, under: 0x64897a, crown: 0xc6ab6c },
    },
  },
  bargeman: {
    kind: 'walker',
    look: { load: 'none', props: whistle, holds: 1, leftHand: [-0.03, 0.84, 0.27], rightHand: [0.03, 0.79, 0.33], palette: { cloth: 0x62a4b0, under: 0x7e6c58, crown: 0xb0905c } },
  },
  // Pale robes, three colours: the first ones were brown, and with the sun
  // behind them three people in black. His is white over deep blue: ochre
  // was the evening wood's own colour, and all white was lost on sunlit grass. One of
  // the two shows on anything (M198, `people-clear.mjs`).
  pilgrim: {
    kind: 'walker',
    look: { load: 'none', skirt: true, props: staffAndCord, rightHand: HAND_ON_STAFF, holds: 1, palette: { cloth: 0xf2f5ff, under: 0x66749c, crown: 0xc0924e } },
  },
  // The other two are pale over deep as well (M208): sky over teal, lilac over plum. In sage
  // green she was the grass's own colour (M196), in one pale blue the evening wood's.
  pilgrimWoman: {
    kind: 'walker',
    look: { load: 'none', skirt: true, head: 'scarf', props: pilgrimStaff, rightHand: HAND_ON_STAFF, holds: 1, palette: { cloth: 0xc4ecff, under: 0x467886, crown: 0xe2c67c } },
  },
  oldPilgrim: {
    kind: 'walker',
    look: { load: 'none', skirt: true, beard: 0xe6e2da, props: pilgrimStaff, rightHand: HAND_ON_STAFF, holds: 1, palette: { cloth: 0xdcc8f4, under: 0x765c92, crown: 0x86727f } },
  },
  // Post yellow. In a blue coat he was the traveller from the first busk, and lost at night (M229).
  post: {
    kind: 'walker',
    look: { load: 'none', props: lanternAndPost, rightHand: [0.31, 0.56, 0.26], holds: 1, palette: { cloth: 0xf2d06a, under: 0x5d6a90, crown: 0x5a72ac } },
  },
  // Hooded, on her stone, with her staff. In the elder's own plum she was the old woman
  // from the first busk, met again as a stranger (M205, run 618).
  teacher: { kind: 'elder', look: { palette: { cloth: 0x66b2ba, under: 0x4d828c, crown: 0xd6b25e } } },
};

export function buildPart(globals: PainterlyGlobals, part: CastPart, seed: number): Traveller {
  const { kind, look } = LOOKS[part];
  const person = new Traveller(globals, kind, seed, look);
  person.group.name = `met-${part}`;
  return person;
}

/** A basket on the arm, with something green out of the top. */
export function marketBasket({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.26, 0.17, 0.2, 1.2), solid(0xa07a48, 'wood'), 0.3, 0.36, 0.1);
  add(body, boxPart(0.2, 0.12, 0.15, 0.8), solid(0x7f9a4e), 0.3, 0.52, 0.1);
}

/** Who comes the other way (run 541): plain people, none of them anybody he meets. */
export const PASSERS: readonly { readonly kind: TravellerKind; readonly look: TravellerLook }[] = [
  {
    kind: 'walker',
    look: {
      load: 'none', skirt: true, head: 'scarf', props: marketBasket, rightHand: [0.3, 0.55, 0.12], holds: 1,
      palette: { cloth: 0x5f8f86, under: 0x4f706a, crown: 0xd0a35a },
    },
  },
  { kind: 'child', look: { load: 'none', rightHand: [0.2, 0.2, 0.06], palette: { cloth: 0x86b8d8, under: 0x6f86a8, crown: 0x8a5a34 } } },
  { kind: 'walker', look: { load: 'none', palette: { cloth: 0x9a80b2, under: 0x6a6684, crown: 0xc4a468 } } },
];

export function buildPasser(globals: PainterlyGlobals, turn: number): Traveller {
  const { kind, look } = PASSERS[turn % PASSERS.length];
  const person = new Traveller(globals, kind, 31 + turn * 17, look);
  person.group.name = 'passer-by';
  return person;
}
