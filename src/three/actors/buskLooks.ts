/**
 * How the four at a busk are dressed, company by company (M180, run 600). Which
 * company a road has is `core/buskCompany.ts`; the first is the figures as built.
 *
 * Each wears something pale over something deep, as whoever is met does (M198): one of the two
 * shows on any ground (M212). `BUSK=1 people-clear.mjs` measures it.
 *
 * What they bring stands beside or in front of them, low: never across a face,
 * theirs or a neighbour's. `COMPANY=1 busk-faces.mjs` looks. The elder, the child and
 * the pedlar keep both hands free, for clapping.
 */

import { Group } from 'three';
import { buskCompanyOf } from '../../core/buskCompany';
import type { PainterlyGlobals } from '../painterly';
import { boxPart } from './Bard';
import { marketBasket } from './meetingLooks';
import { TRAVELLER_KINDS, Traveller, wheelGeometry, type PropKit, type TravellerKind, type TravellerLook } from './Traveller';

/** A white goose at his heel, that looks about and now and then dips for grass. */
function goose({ body, solid, add }: PropKit): (t: number) => void {
  const bird = new Group();
  bird.position.set(-0.25, 0, 0.2);
  bird.rotation.y = 0.2;
  body.add(bird);
  const white = solid(0xd9d6c8);
  const bill = solid(0xd9a24a, 'leather');
  add(bird, boxPart(0.15, 0.15, 0.3, 1.1, 0.9), white, 0, 0.1, 0);
  add(bird, boxPart(0.09, 0.07, 0.12, 0.6), white, 0, 0.19, -0.18);
  for (const x of [-0.04, 0.04]) add(bird, boxPart(0.025, 0.11, 0.03, 1), bill, x, 0, 0);
  const neck = new Group();
  neck.position.set(0, 0.2, 0.12);
  bird.add(neck);
  add(neck, boxPart(0.055, 0.2, 0.06, 0.85), white, 0, 0, 0);
  add(neck, boxPart(0.075, 0.075, 0.11, 0.85), white, 0, 0.18, 0.02);
  add(neck, boxPart(0.045, 0.03, 0.08, 0.8), bill, 0, 0.195, 0.1);
  return (t) => {
    const dip = Math.max(0, Math.sin(t * 0.7) - 0.75) * 4;
    neck.rotation.set(0.12 + dip * 1.7, Math.sin(t * 0.9) * 0.5 * (1 - dip), 0);
  };
}

/** Two plaits, tied. */
function plaits({ head, palette, solid, add }: PropKit): void {
  const hair = solid(palette.crown);
  const ribbon = solid(palette.cloth);
  for (const side of [-1, 1]) {
    add(head, boxPart(0.06, 0.17, 0.06, 1.2), hair, side * 0.145, 0.0, -0.01);
    add(head, boxPart(0.075, 0.03, 0.075, 1), ribbon, side * 0.145, 0.015, -0.01);
  }
}

/** A tub of cut flowers at her feet, for selling. */
function flowerTub({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.22, 0.17, 0.2, 1.2), solid(0x9a7448, 'wood'), 0.38, 0, 0.12);
  add(body, boxPart(0.24, 0.07, 0.22, 1.1), solid(0x6f9450), 0.38, 0.17, 0.12);
  const petal = boxPart(0.09, 0.07, 0.09, 1.25);
  [0xe4c95c, 0xd9a0c4, 0xb8a4e0].forEach((color, i) => {
    add(body, petal, solid(color), 0.3 + i * 0.08, 0.23 + (i % 2) * 0.05, 0.1 + (i % 2) * 0.06);
  });
}

/** What she has picked this morning. */
function applesBeside({ body, solid, add }: PropKit): void {
  add(body, boxPart(0.24, 0.14, 0.2, 1.25), solid(0xa07a48, 'wood'), 0.38, 0, 0.14);
  const apple = boxPart(0.085, 0.08, 0.085, 0.75);
  const green = solid(0xa9bf52);
  for (const [x, y, z] of [[0.31, 0.13, 0.1], [0.42, 0.13, 0.18], [0.4, 0.17, 0.08]]) add(body, apple, green, x, y, z);
}

function cabbages({ cart, solid, add }: PropKit): void {
  if (!cart) return;
  const leaf = solid(0x8fb868);
  const heart = solid(0xb9d08a);
  for (const [x, y, z] of [[-0.11, 0.52, 0.08], [0.09, 0.52, 0.1], [0.02, 0.52, -0.14], [0.01, 0.63, 0.02]]) {
    add(cart, boxPart(0.18, 0.12, 0.18, 1.15), leaf, x, y, z);
    add(cart, boxPart(0.12, 0.05, 0.12, 0.7), heart, x, y + 0.115, z);
  }
}

function barrels({ cart, solid, add }: PropKit): void {
  if (!cart) return;
  const wood = solid(0xa8844f, 'wood');
  const iron = solid(0x55555a, 'iron');
  for (const z of [-0.13, 0.13]) {
    // Two halves, widest where they meet.
    add(cart, boxPart(0.19, 0.13, 0.19, 1.18), wood, 0, 0.52, z);
    add(cart, boxPart(0.224, 0.13, 0.224, 0.85), wood, 0, 0.65, z);
    add(cart, boxPart(0.232, 0.025, 0.232, 1), iron, 0, 0.638, z);
  }
}

/** Bolts of cloth, laid across the barrow. */
function clothBolts({ cart, solid, add }: PropKit): void {
  if (!cart) return;
  const bolt = boxPart(0.44, 0.1, 0.12, 1);
  [[0x7fb2d6, 0.52, -0.13], [0xe0c468, 0.52, 0.01], [0x86b88a, 0.52, 0.15], [0xb49ad0, 0.62, -0.05], [0xd8d2c0, 0.62, 0.08]].forEach(([color, y, z]) => {
    add(cart, bolt, solid(color), 0, y, z);
  });
}

/** A sheaf of wheat stood in the crook of the arm, its ears up: nobody met on the road holds anything so wide. */
function wheatSheaf({ body, solid, add }: PropKit): void {
  const sheaf = new Group();
  sheaf.position.set(0.2, 0.24, 0.17);
  sheaf.rotation.z = -0.06;
  body.add(sheaf);
  const straw = solid(0xcfa650, 'wood');
  const ears = solid(0xf0cc74, 'wood');
  // In at the band and out again above it, with the ears in three tufts.
  add(sheaf, boxPart(0.17, 0.25, 0.15, 0.6), straw, 0, 0, 0);
  add(sheaf, boxPart(0.1, 0.2, 0.09, 1.7), straw, 0, 0.25, 0);
  add(sheaf, boxPart(0.12, 0.05, 0.11, 1), solid(0x7a5c3a, 'leather'), 0, 0.225, 0);
  for (const side of [-1, 0, 1]) {
    add(sheaf, boxPart(0.07, 0.17, 0.11, 0.6), ears, side * 0.055, 0.42, side * 0.02).rotation.z = side * -0.3;
  }
}

/** A rod in one hand, and the day's catch in a creel at the hip. */
function rodAndCreel({ body, solid, add }: PropKit): void {
  const rod = add(body, boxPart(0.028, 1.72, 0.028, 0.4), solid(0x8a6b42, 'wood'), 0.26, 0, 0.15);
  rod.rotation.z = 0.05;
  add(body, wheelGeometry(0.05, 0.03), solid(0x55555a, 'iron'), 0.24, 0.4, 0.18);
  add(body, boxPart(0.2, 0.17, 0.12, 0.85), solid(0xa88a58, 'wood'), -0.17, 0.32, 0.1);
}

export const BUSK_LOOKS: readonly Readonly<Record<TravellerKind, TravellerLook>>[] = [
  { walker: {}, elder: {}, child: {}, pedlar: {} },
  {
    walker: {
      load: 'none', props: marketBasket, rightHand: [0.3, 0.55, 0.12], holds: 1,
      palette: { cloth: 0xf4f0dc, under: 0x5c7a68, crown: 0xd6b45c },
    },
    // Hooded in straw she was one colour from crown to lap, and had no face by day (M231).
    elder: { load: 'none', head: 'bun', palette: { cloth: 0xf6dc90, under: 0x84627c, crown: 0xb8b0a4 } },
    child: { load: 'none', head: 'cap', props: goose, palette: { cloth: 0xa8e4ff, under: 0x4c709c, crown: 0xb8925c } },
    pedlar: { props: cabbages, bundle: false, palette: { cloth: 0xb8a4cc, under: 0x84749a, crown: 0xc4a468 } },
  },
  {
    walker: {
      // The farmer. In a white shirt and a beard, with a rake, they were the charcoal burner met 150 m on (M229).
      load: 'none', skirt: true, head: 'scarf', props: wheatSheaf, rightHand: [0.25, 0.5, 0.2], holds: 1,
      palette: { cloth: 0xffeeaa, under: 0x5a6c9a, crown: 0x9cc4e8 },
    },
    elder: { load: 'none', head: 'hat', props: applesBeside, palette: { cloth: 0xf8ccda, under: 0x8a5c78, crown: 0xd8bc80 } },
    child: { load: 'none', skirt: true, props: plaits, palette: { cloth: 0xa8a0e8, under: 0x7c74b0, crown: 0xa87a48 } },
    pedlar: { props: barrels, bundle: false, palette: { cloth: 0x7cc0b4, under: 0x5c8480, crown: 0x8a6c48 } },
  },
  {
    walker: {
      load: 'none', head: 'cap', props: rodAndCreel, rightHand: [0.26, 0.62, 0.15], holds: 1,
      palette: { cloth: 0x68b0cc, under: 0x5a7a90, crown: 0x7a8a68 },
    },
    elder: { load: 'none', props: flowerTub, palette: { cloth: 0xe4f6ee, under: 0x4c7c78, crown: 0xb8d4ca } },
    child: { load: 'none', skirt: true, head: 'scarf', palette: { cloth: 0xfff0b0, under: 0x7060a8, crown: 0xf2ecd8 } },
    pedlar: { props: clothBolts, bundle: false, palette: { cloth: 0xc4a8c0, under: 0x86708a, crown: 0x7c6a58 } },
  },
];

/** The four who may stop on this road, one of each kind. */
export function buildBuskCompany(globals: PainterlyGlobals, fires: number, seed: number): Traveller[] {
  const looks = BUSK_LOOKS[buskCompanyOf(fires)];
  return TRAVELLER_KINDS.map((kind, i) => new Traveller(globals, kind, seed + i * 17, looks[kind]));
}
