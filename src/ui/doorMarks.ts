/**
 * A picture for every row of the songbook that is not a tune (M79). A row with a
 * gap where its neighbours have a picture looks broken, or switched off. Same
 * square and same hand as `tuneMarks.ts`.
 */

import { INK_EDGE as INK, inked, type Stroke } from './giftMark';

const NONE = 'none';
const PALE = '#fffaf0';
const WOOD = '#a86d3e';

const fill = (d: string, colour: string, width = 1.6): Stroke => [d, colour, INK, width];
const line = (d: string, colour = INK, width = 2): Stroke => [d, NONE, colour, width];

const SHEET: readonly Stroke[] = [fill('M5 6 L33 6 L33 43 L5 43 Z', PALE), line('M10 15 L28 15 M10 21 L28 21 M10 27 L28 27', '#a8949a', 1.6)];

const bookmark = (ribbon: string): readonly Stroke[] => [
  fill('M4 10 C11 6 19 7 24 11 C29 7 37 6 44 10 L44 39 C37 35 29 36 24 40 C19 36 11 35 4 39 Z', PALE),
  line('M24 11 L24 40', INK, 1.6),
  line('M9 17 C13 15 17 16 20 18 M9 24 C13 22 17 23 20 25', '#a8949a', 1.6),
  fill('M29 7 L38 6 L38 34 L33.5 29 L29 35 Z', ribbon),
];

/** A chest: the walk goes in, or comes out again. */
const chest = (arrow: string): readonly Stroke[] => [
  fill('M5 27 L43 27 L43 44 L5 44 Z', WOOD),
  fill('M3 23 L45 23 L45 30 L3 30 Z', '#c98a4a'),
  fill('M20 27 L28 27 L28 35 L20 35 Z', '#ffcf4d', 1.4),
  fill(arrow, '#6f9a56'),
];

const FRAME: readonly Stroke[] = [
  fill('M3 8 L45 8 L45 41 L3 41 Z', '#c98a4a'),
  fill('M8 13 L40 13 L40 36 L8 36 Z', '#a9d0e2', 1.3),
  fill('M8 36 L8 30 C18 25 30 25 40 30 L40 36 Z', '#7f9c58', 1.3),
];

/** A fir with its foot at `x`, `y`, small enough to stand in the frame. */
const fir = (x: number, y: number): Stroke => fill(`M${x} ${y - 14} L${x + 5} ${y} L${x - 5} ${y} Z`, '#4d7a4a', 1.2);

export const DOOR_PICTURES = {
  // A quill at a sheet of music with room on it.
  make: [
    ...SHEET,
    fill('M23 37 C24 24 32 10 45 4 C46 18 38 30 27 34 Z', '#6fa9cc'),
    line('M21 41 C26 29 33 18 42 8', INK, 1.8),
  ],
  // The staff, all five lines of it, with a note to be found in a space.
  practise: [
    line('M3 8 L45 8 M3 16 L45 16 M3 24 L45 24 M3 32 L45 32 M3 40 L45 40', '#8f7a80', 1.6),
    line('M30.5 27 L30.5 4', INK, 3),
    fill('M17 30 C16 24 29 21 32 26 C33 32 20 35 17 30 Z', '#d98a2b'),
  ],
  // A tune of the family's own, put into the book.
  bringTune: [
    ...SHEET,
    fill('M16 36 C16 33 22 32 22 35 C22 38 16 39 16 36 Z', INK, 1.2),
    line('M22 35 L22 24', INK, 2.2),
    fill('M31 23 L38 23 L38 30 L45 30 L45 37 L38 37 L38 44 L31 44 L31 37 L24 37 L24 30 L31 30 Z', '#6f9a56'),
  ],
  firstBookmark: bookmark('#c4473a'),
  secondBookmark: bookmark('#5f7fae'),
  // The second book: shut, blue, with a sharp on its cover.
  bookTwo: [
    fill('M9 5 L39 5 L39 40 L9 40 Z', '#5f7fae'),
    fill('M9 40 C5 40 5 45 9 45 L39 45 L39 40 Z', PALE, 1.4),
    line('M20 12 L20 33 M28 11 L28 32', PALE, 2.4),
    line('M15 20 L33 16 M15 29 L33 25', PALE, 3.8),
  ],
  // The way back to the page before.
  back: [fill('M20 9 L20 18 L41 18 L41 30 L20 30 L20 39 L4 24 Z', '#c98a4a')],
  // The road, going on under the moon.
  walkOn: [
    fill('M3 5 L45 5 L45 43 L3 43 Z', '#4a5a86'),
    fill('M3 28 C12 18 21 19 27 24 C33 19 40 20 45 25 L45 43 L3 43 Z', '#6f8a4e', 1.4),
    fill('M26 24 C20 27 32 30 26 34 C20 38 16 40 15 43 L32 43 C32 39 39 36 35 31 C32 28 28 27 29 23.5 Z', '#e3c48f', 1.2),
    fill('M32 11.5 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', '#fff3c4', 1),
  ],
  save: chest('M20 3 L28 3 L28 11 L34 11 L24 21 L14 11 L20 11 Z'),
  restore: chest('M20 21 L28 21 L28 13 L34 13 L24 3 L14 13 L20 13 Z'),
  // A painting in its frame, and the same one plainer, fuller and fullest.
  quality: [
    fill('M3 8 L45 8 L45 41 L3 41 Z', '#c98a4a'),
    fill('M8 13 L40 13 L40 36 L8 36 Z', '#a9d0e2', 1.3),
    fill('M8 36 L8 30 L18 20 L26 28 L32 23 L40 30 L40 36 Z', '#7f9c58', 1.3),
    fill('M30 17.5 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 Z', '#ffcf4d', 1),
  ],
  pictureAuto: [...FRAME, fill('M24 13.5 L26.8 20 L33.5 22.5 L26.8 25 L24 32 L21.2 25 L14.5 22.5 L21.2 20 Z', '#ffcf4d', 1.3)],
  pictureLow: [...FRAME, fir(24, 31)],
  pictureMedium: [...FRAME, fir(17, 31), fir(31, 32)],
  pictureHigh: [...FRAME, fir(14, 30), fir(24, 29), fir(34, 30), fir(19, 35), fir(29, 35)],
  // A padlock.
  privacy: [
    line('M14 24 L14 15 C14 2 34 2 34 15 L34 24', INK, 7),
    line('M14 24 L14 15 C14 2 34 2 34 15 L34 24', '#b9a9ae', 3.6),
    fill('M7 22 L41 22 L41 44 L7 44 Z', '#e8bd4e'),
    line('M24 31 L24 37', INK, 4.6),
  ],
} satisfies Record<string, readonly Stroke[]>;

export type DoorPicture = keyof typeof DOOR_PICTURES;

export function doorMark(picture: DoorPicture, size: string): SVGSVGElement {
  return inked(DOOR_PICTURES[picture], size);
}
