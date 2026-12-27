/**
 * The gifts, drawn (M22, run 441). Which gift is which picture is decided in
 * `core/gifts.ts`; this file is only paths, inked by hand on a 48-unit square
 * in the same manner as the coin and the lute: a fill, an ink edge, and
 * nothing quite symmetrical. A gift that is no thing at all (a wish, a quiet)
 * gets the thing it came from.
 */

import type { GiftPicture } from '../core/gifts';

/** Path data, fill, and optionally its own edge colour and width. */
export type Stroke = readonly [d: string, fill: string, edge?: string, width?: number];

const EDGE = '#f6e9cf';
/** What stands in for the pale edge on paper as pale as itself. */
export const INK_EDGE = '#4a3340';
const NONE = 'none';

/** A long, bowed quill with two splits in the vane, so it is never a leaf. */
const feather = (vane: string): readonly Stroke[] => [
  ['M4 45 C14 36 24 25 35 9', NONE, EDGE, 3],
  ['M13 37 C9 30 11 23 16 18 L18 22 L19 14 C25 7 33 3 43 3 C44 12 41 20 35 26 L29 26 L31 30 C26 35 20 38 13 37 Z', vane],
  ['M13 37 C21 28 28 19 37 9', NONE, '#4a3a3c', 1.8],
];

/** A pinch of hair: one lock, swept to the side and ragged at the tips. */
const fur = (hair: string, tip: string): readonly Stroke[] => [
  ['M11 41 C5 29 8 14 19 4 C19 8 20 11 21 14 C25 9 30 6 36 4 C34 8 33 11 33 14 C37 12 41 11 45 12 C41 15 39 19 38 22 C40 22 42 23 44 25 C36 33 27 40 17 45 Z', hair],
  ['M13 35 C12 27 13 20 16 14 M17 37 C18 28 23 20 28 14 M21 38 C25 31 30 25 36 20', NONE, tip, 2],
];

const PICTURES: Readonly<Record<GiftPicture, readonly Stroke[]>> = {
  bread: [
    ['M8 33 C5 22 12 11 25 11 C38 11 44 20 41 33 C40 37 9 37 8 33 Z', '#c98a4a'],
    ['M17 17 L21 26 M25 15 L28 25 M33 17 L35 25', NONE, '#f3d6a2', 2.4],
  ],
  coin: [
    ['M24 7 C35 7 41 15 40 25 C39 35 32 41 23 40 C13 39 7 32 8 22 C9 13 15 7 24 7 Z', '#d9a94c'],
    ['M11 29 C19 24 29 25 38 17', NONE, '#7d5524', 2.2],
    ['M22 13 L24 17 L28.5 17.5 L25 20.5', NONE, '#7d5524', 1.8],
  ],
  string: [
    ['M24 9 C35 9 40 17 39 25 C38 34 31 39 23 38 C14 37 9 31 10 23 C11 15 16 9 24 9 Z', NONE, '#e8cd8e', 2.4],
    ['M24 14 C31 14 35 19 34 25 C33 30 29 34 23 33 C17 32 14 28 15 23 C16 18 19 14 24 14 Z', NONE, '#e8cd8e', 2.4],
    ['M35 33 C39 37 42 36 44 41 M13 15 L8 7', NONE, '#e8cd8e', 2.4],
  ],
  signpost: [
    ['M22 6 L27 6 L27.5 43 L21.5 43 Z', '#8a5f3c'],
    ['M9 10 L34 10 L42 16.5 L34 23 L9 23 Z', '#c4935a'],
    ['M15 16.5 L30 16.5', NONE, '#6b4527', 2],
  ],
  pear: [
    ['M24 12 C29 12 29 19 32 24 C38 33 33 42 24 42 C14 42 10 33 16 24 C19 19 19 12 24 12 Z', '#b9c25a'],
    ['M24 12 C24 9 25 7 28 5', NONE, '#8a5f3c', 2.6],
    ['M26 10 C30 6 35 7 38 10 C34 13 29 13 26 10 Z', '#7fa050'],
  ],
  letter: [
    ['M6 13 L42 12 L42 36 L6 37 Z', '#ecdcb8'],
    ['M6 13 L24 27 L42 12', NONE, '#8a6a48', 2],
    ['M24 24 C27 24 29 26 28 29 C27 32 21 32 20 29 C19 26 21 24 24 24 Z', '#b5473c'],
  ],
  buckle: [
    ['M9 11 L39 10 L40 37 L8 38 Z M17 18 L31 18 L31 30 L17 30 Z', '#c9a558'],
    ['M12 24 L34 24', NONE, '#f6e9cf', 3],
  ],
  candle: [
    ['M16 24 L32 23 L33 41 L15 41 Z', '#f0dfb6'],
    ['M24 23 L24 18', NONE, '#4a3a3c', 2],
    ['M24 5 C29 11 29 17 24 18.5 C19 17 19 11 24 5 Z', '#ffb454'],
    ['M19 24 L19 30 M28 24 L28 28', NONE, '#c9a97a', 1.8],
  ],
  bun: [
    ['M7 34 C4 24 14 18 21 17 C28 9 43 17 42 30 C42 39 9 40 7 34 Z', '#d39a52'],
    ['M17 24 L24 30 M25 22 L18 31 M30 20 L36 28', NONE, '#f7e2b4', 2.2],
  ],
  paperBird: [
    ['M5 18 L20 22 L30 8 L31 24 L43 21 L32 33 L20 38 L17 29 Z', '#f4ead2'],
    ['M20 22 L31 24 L20 38 M31 24 L17 29', NONE, '#a58a66', 1.6],
  ],
  charcoal: [
    ['M10 36 L34 8 L40 13 L16 41 Z', '#3b3338'],
    ['M19 31 L33 15', NONE, '#8b7f86', 1.8],
    ['M20 44 C27 41 33 45 42 41', NONE, '#3b3338', 3],
  ],
  peg: [
    ['M17 5 L23 6 L23 24 L21 43 L14 42 Z', '#c99a62'],
    ['M31 5 L25 6 L25 24 L27 43 L34 42 Z', '#b5854f'],
    ['M14 21 L34 21', NONE, '#f6e9cf', 2.6],
  ],
  apple: [
    ['M24 15 C32 9 42 15 40 27 C39 36 31 43 24 40 C17 43 9 36 8 27 C6 15 16 9 24 15 Z', '#c4473a'],
    ['M24 15 C23 11 24 8 27 5', NONE, '#8a5f3c', 2.6],
    ['M27 10 C31 5 36 6 39 9 C35 13 30 13 27 10 Z', '#7fa050'],
  ],
  badge: [
    ['M24 7 C36 7 43 17 41 25 C39 32 32 34 30 41 L18 41 C16 34 9 32 7 25 C5 17 12 7 24 7 Z', '#b9bcc0'],
    ['M24 11 L24 36 M16 13 L21 36 M32 13 L27 36 M10 21 L19 36 M38 21 L29 36', NONE, '#6f7178', 1.6],
  ],
  feather: feather('#d8b98c'),
  greyFeather: feather('#9aa3ad'),
  blueFeather: feather('#3f8fc4'),
  snail: [
    ['M25 8 C36 8 42 17 40 27 C38 36 30 41 21 39 C12 37 7 30 9 21 C11 13 17 8 25 8 Z', '#cda37a'],
    ['M10 30 C22 36 35 29 33 20 C31 13 20 12 18 19 C17 25 25 27 27 22', NONE, '#6e4a35', 2.4],
  ],
  greyFur: fur('#a7a3a0', '#e4dfd8'),
  redFur: fur('#c4692f', '#f0c08a'),
  brownFur: fur('#8a6746', '#d5b48a'),
  pinecone: [
    ['M24 6 C35 11 39 24 34 34 C31 42 17 42 14 34 C9 24 13 11 24 6 Z', '#8a5a36'],
    ['M15 17 L24 23 L33 17 M12 25 L24 31 L36 25 M14 33 L24 38 L34 33', NONE, '#e0b581', 2],
  ],
  scale: [
    ['M24 8 C35 8 41 17 39 26 C37 35 30 40 24 42 C18 40 11 35 9 26 C7 17 13 8 24 8 Z', '#a9cbd0'],
    ['M12 24 C16 13 32 13 36 24 M15 30 C18 20 30 20 33 30 M19 34 C21 27 27 27 29 34', NONE, '#f4fbfa', 1.8],
  ],
  stick: [
    ['M6 37 L36 8 L41 11 L12 42 Z', '#8a5f3c'],
    ['M25 19 L22 9 M30 21 L40 24', NONE, '#8a5f3c', 4],
    ['M14 36 L29 20', NONE, '#c99a62', 1.6],
  ],
  wingCase: [
    ['M31 5 C40 16 37 33 22 43 C10 33 12 14 31 5 Z', '#4f9a5a'],
    ['M30 11 C23 20 21 30 22 37 M34 16 C31 25 28 31 25 36', NONE, '#c6ecb4', 1.8],
  ],
  stone: [
    ['M7 31 C6 21 15 13 26 13 C37 14 43 22 41 31 C39 38 9 39 7 31 Z', '#a19a96'],
    ['M15 22 C19 18 24 17 29 18', NONE, '#f4efe8', 2.6],
  ],
  fluff: [
    ['M24 42 L24 24 M24 24 L10 14 M24 24 L16 7 M24 24 L25 5 M24 24 L34 8 M24 24 L40 16 M24 24 L8 24 M24 24 L41 25', NONE, '#f6efe0', 1.8],
    ['M22 40 C22 37 26 37 26 40 C26 44 22 44 22 40 Z', '#a57a4c'],
  ],
  raindrop: [
    ['M25 5 C31 15 38 22 37 31 C36 39 30 43 24 43 C17 43 11 38 11 31 C11 22 20 15 25 5 Z', '#7fb0cc'],
    ['M17 30 C17 34 20 37 23 38', NONE, '#eaf7fb', 2.6],
  ],
  leaf: [
    ['M9 38 C7 21 19 8 41 7 C42 27 30 41 13 37 Z', '#c97b34'],
    ['M7 43 L34 14 M18 31 L18 20 M25 24 L26 14 M18 31 L30 31 M25 24 L36 23', NONE, '#f3cf90', 1.8],
  ],
  // On a scrap of its own night, so that a pale ring shows on pale paper.
  moon: [
    ['M5 8 L43 5 L44 42 L6 44 Z', '#3f3a63'],
    ['M24 10 A14.5 14.5 0 1 1 23.9 10 Z', NONE, '#f1dfcf', 2.2],
    ['M24 18.5 A6 6 0 1 1 23.9 18.5 Z', '#f6f0d8'],
  ],
  coat: [
    ['M18 7 L30 7 L41 17 L36 24 L33 21 L36 42 L12 42 L15 21 L12 24 L7 17 Z', '#8d5a48'],
    ['M13.6 31 L34.5 31 L36 42 L12 42 Z', '#54607a'],
    ['M24 8 L24 41', NONE, '#f0d6b8', 1.6],
  ],
  star: [['M24 4 L29 18 L44 19 L32 28 L36 43 L24 34 L12 43 L16 28 L4 19 L19 18 Z', '#ffe6a3']],
  green: [
    ['M6 14 C13 7 18 19 25 13 C32 7 36 16 42 11 L42 34 C36 38 32 30 25 36 C18 41 13 30 6 36 Z', '#5fc48a'],
    ['M13 14 L13 31 M21 17 L21 35 M30 13 L30 31 M37 15 L37 33', NONE, '#d2f7dc', 1.8],
  ],
  mitten: [
    ['M14 33 L13 17 C13 6 29 5 31 16 L32 22 C35 16 42 18 40 24 C38 29 35 31 33 34 Z', '#8fa9c9'],
    ['M13 34 L34 34 L34 42 L13 42 Z', '#e8ddc8'],
  ],
  button: [
    ['M24 5 C36 5 43 14 42 25 C41 36 33 43 23 42 C12 41 5 33 6 23 C7 12 14 5 24 5 Z', '#4a7fb0'],
    ['M24 11 C32 11 37 17 36 25 C35 32 30 37 23 36 C16 35 11 30 12 23 C13 16 17 11 24 11 Z', NONE, '#a9d0ea', 1.8],
    ['M19 17.5 A2.6 2.6 0 1 1 18.9 17.5 Z M29 17.5 A2.6 2.6 0 1 1 28.9 17.5 Z M19 26 A2.6 2.6 0 1 1 18.9 26 Z M29 26 A2.6 2.6 0 1 1 28.9 26 Z', '#22384f', '#22384f', 1],
  ],
  flower: [
    ['M24 25 C25 33 23 39 20 45', NONE, '#6f8f4a', 3],
    ['M23 37 C28 30 35 30 39 33 C35 39 28 40 23 37 Z', '#8aa85a'],
    ['M24 18 C18 13 19 4 24 3 C29 4 30 13 24 18 C30 12 38 13 39 18 C38 23 30 24 24 18 C30 23 31 31 26 33 C21 32 20 24 24 18 C19 24 11 26 9 21 C9 16 17 13 24 18 Z', '#c97fb0'],
    ['M24 13.5 A4.7 4.7 0 1 1 23.9 13.5 Z', '#f3cf62'],
  ],
  // Asleep, curled round, with its tail over its feet.
  cat: [
    ['M9 20 L8 7 L17 13 C24 11 40 15 43 29 C45 39 37 43 24 43 C11 43 4 39 4 29 C4 25 6 22 9 20 Z', '#dd8b3f'],
    ['M42 32 C38 42 24 45 15 40 C24 41 32 38 34 32', '#f0b877'],
    ['M28 14 L26 20 M34 17 L31 23 M39 22 L35 27', NONE, '#a35a22', 2.4],
    ['M9 26 C10 28 12 28 13 26 M18 25 C19 27 21 27 22 25', NONE, '#4a3340', 2],
    ['M14 30 L17 30 L15.5 32 Z', '#e8a0a0', '#4a3340', 1.2],
  ],
  biscuit: [
    ['M12 7 C22 3 37 8 41 20 C44 31 37 41 27 43 L25 37 L19 35 L20 28 L13 25 L15 18 L9 14 Z', '#d9a25a'],
    ['M23 13 A1.8 1.8 0 1 1 22.9 13 Z M33 18 A1.8 1.8 0 1 1 32.9 18 Z M26 23 A1.8 1.8 0 1 1 25.9 23 Z M34 29 A1.8 1.8 0 1 1 33.9 29 Z', '#5a3420', '#5a3420', 1.6],
    ['M7 34 L10 33 L11 36 L8 37 Z M13 40 L16 39 L16 42 Z', '#d9a25a', '#8a5a2c', 1],
  ],
  slowSnail: [
    ['M4 41 C3 33 4 26 9 25 C14 25 14 31 17 34 L42 38 C45 41 43 43 40 43 L8 43 C6 43 4 43 4 41 Z', '#c9b48a'],
    ['M7 26 L4 16 M12 26 L14 16', NONE, '#6e4a35', 2.4],
    ['M28 9 C38 9 44 17 43 26 C42 34 36 38 29 38 C20 38 14 32 15 23 C16 15 21 9 28 9 Z', '#c4764a'],
    ['M18 30 C24 35 37 32 36 23 C35 15 24 15 23 22 C23 28 31 28 31 23', NONE, '#6e3a26', 2.4],
  ],
  // By a child: a round head, the hat, the lute as a blob.
  portrait: [
    ['M8 5 L41 7 L39 44 L6 42 Z', '#f7efd9'],
    ['M24 14 C29 14 31 18 30 22 C29 25 19 25 18 22 C17 18 19 14 24 14 Z', '#f2c79a', '#4a3340', 1.8],
    ['M14 15 L34 15 L25 7 Z', '#4d8a5c', '#4a3340', 1.6],
    ['M24 25 L24 34 L19 41 M24 34 L29 41 M24 28 L15 32 M24 28 L33 26', NONE, '#4a3340', 2],
    ['M21 19 L21 20 M27 19 L27 20 M21.5 22 C23 23.4 25 23.4 26.5 22', NONE, '#4a3340', 1.6],
    ['M27 28 C32 28 32 35 26 35 C21 35 21 29 27 28 Z', '#c4713a', '#4a3340', 1.4],
  ],
  // Tail straight up, beak open.
  wren: [
    ['M20 38 L18 45 M27 38 L28 45', NONE, '#6b4527', 2.2],
    ['M34 25 L42 5 L46 9 L41 30 Z', '#7d4f2c'],
    ['M9 14 C15 7 25 11 28 18 C34 19 42 23 41 30 C39 38 28 41 20 39 C10 36 6 24 9 14 Z', '#a8703f'],
    ['M10 23 C12 32 18 37 26 38 C20 31 16 26 10 23 Z', '#ecd3a6', '#ecd3a6', 0.8],
    ['M23 23 C30 21 37 25 38 31 C32 34 25 31 23 23 Z', '#7d4f2c', '#5a361d', 1.4],
    ['M9 14 L1 9 L7 17 L2 20 L9 20 Z', '#e8b04a', '#6b4527', 1.2],
    ['M15 14.5 A1.7 1.7 0 1 1 14.9 14.5 Z', '#2c2024', '#2c2024', 1],
  ],
  ribbon: [
    ['M22 24 L10 43 L18 41 L21 46 L27 27 Z M26 24 L39 42 L31 41 L29 46 L22 27 Z', '#a83440'],
    ['M23 22 C16 8 5 6 4 15 C3 25 13 28 23 23 Z M25 22 C31 7 43 5 44 14 C45 24 35 28 25 23 Z', '#d1495b'],
    ['M20 18 L29 18 L29 28 L19 28 Z', '#b93a4a'],
  ],
  acorns: [
    ['M4 21 L24 19 C25 30 21 38 15 41 C8 39 4 31 4 21 Z', '#c98f4a'],
    ['M3 21 C3 12 9 10 13 10 C19 9 25 12 26 19 C19 23 10 24 3 21 Z M13 10 L12 5', '#7d5a35'],
    ['M25 27 L43 27 C44 36 39 42 34 45 C28 42 25 35 25 27 Z', '#d9a45a'],
    ['M24 27 C24 19 30 17 34 17 C40 17 44 20 45 27 C38 30 30 30 24 27 Z M34 17 L36 12', '#7d5a35'],
  ],
  boat: [
    ['M24 6 L36 28 L12 28 Z', '#fbf4e2'],
    ['M24 6 L25 28', NONE, '#a58a66', 1.6],
    ['M3 25 L15 28 L33 28 L45 25 L36 40 L12 40 Z', '#eadfc4'],
    ['M4 44 C9 41 13 46 18 44 C23 41 28 46 33 44 C38 41 41 46 45 44', NONE, '#4f8fb8', 2.6],
  ],
  ladybird: [
    ['M9 18 L5 14 M7 26 L3 27 M9 35 L5 39 M39 18 L43 14 M41 26 L45 27 M39 35 L43 39', NONE, '#33262b', 2.4],
    ['M24 4 C32 4 35 10 35 16 L13 16 C13 10 16 4 24 4 Z', '#33262b'],
    ['M24 12 C36 12 42 20 41 29 C40 38 33 44 24 44 C15 44 8 38 7 29 C6 20 12 12 24 12 Z', '#d2402f'],
    ['M24 12 L24 44', NONE, '#33262b', 2.2],
    ['M16 18 A3.2 3.2 0 1 1 15.9 18 Z M32 18 A3.2 3.2 0 1 1 31.9 18 Z M14 29 A3 3 0 1 1 13.9 29 Z M34 29 A3 3 0 1 1 33.9 29 Z', '#33262b', '#33262b', 1],
  ],
  clover: [
    ['M24 24 C25 32 28 39 34 45', NONE, '#4f7f3a', 3],
    ['M24 24 C16 20 13 9 18 6 C21 4 24 7 24 10 C25 6 29 4 31 7 C34 11 31 20 24 24 Z M24 24 C30 17 41 16 43 21 C44 24 41 26 38 26 C42 27 43 31 40 33 C35 35 28 31 24 24 Z M24 24 C26 33 22 42 17 42 C14 42 13 39 14 36 C11 39 8 37 8 34 C8 29 16 25 24 24 Z M24 24 C15 27 5 25 4 20 C4 17 7 16 10 17 C7 14 8 11 11 11 C16 11 21 17 24 24 Z', '#62a24a'],
    ['M24 24 L22 12 M24 24 L36 23 M24 24 L16 34 M24 24 L12 18', NONE, '#c4e39a', 1.6],
  ],
  coinRow: [
    ['M7 29 A5 5 0 1 1 6.9 29 Z', '#e3ab45'],
    ['M20 23 A8 8 0 1 1 19.9 23 Z', '#e3ab45'],
    ['M36.5 16 A11 11 0 1 1 36.4 16 Z', '#e3ab45'],
    ['M5 34 L9 34 M17 31 L23 31 M32 27 L41 27', NONE, '#7d5524', 2.2],
  ],
};

export function giftMark(picture: GiftPicture, size: string): SVGSVGElement {
  return inked(PICTURES[picture], size, size, undefined, INK_EDGE);
}

/** One drawing in this hand: strokes laid on a box, at a CSS size. */
export function inked(strokes: readonly Stroke[], width: string, height = width, viewBox = '0 0 48 48', paleEdge = EDGE): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { width, height, flex: 'none', pointerEvents: 'none' });
  // A thing made of thread (a string, frost, a seed's fluff) has no fill to carry
  // an edge, so on paper it gets a wider line of ink beneath it.
  const firstSolid = paleEdge === EDGE ? 0 : strokes.findIndex(([, fill]) => fill !== NONE);
  const threads = firstSolid < 0 ? strokes : strokes.slice(0, firstSolid);
  const under = threads
    .filter(([, , edge]) => edge && edge !== EDGE)
    .map(([d, , , width]): Stroke => [d, NONE, paleEdge, (width ?? 1.6) + 2.4]);
  for (const [d, fill, edge, width] of [...under, ...strokes]) {
    const path = document.createElementNS(ns, 'path');
    for (const [name, value] of Object.entries({
      d,
      fill,
      stroke: !edge || edge === EDGE ? paleEdge : edge,
      'stroke-width': String(width ?? 1.6),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'fill-rule': 'evenodd',
    })) {
      path.setAttribute(name, value);
    }
    svg.appendChild(path);
  }
  return svg;
}
