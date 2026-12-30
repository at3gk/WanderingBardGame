/**
 * A picture for every tune in the songbook (M49), so that a child who does not
 * read words yet can find the one about the lamb. Each is the thing the song is
 * known by, never the thing its name spells: a family says "the bun one".
 * Drawn on a 48-unit square in the hand of `giftMark.ts`, but edged in ink,
 * because the book's paper is as pale as the gifts' own edge.
 */

import { INK_EDGE as INK, inked, type Stroke } from './giftMark';
import { PAPER } from './paper';

const NONE = 'none';
const WATER = '#6fa9cc';

const fill = (d: string, colour: string, width = 1.6): Stroke => [d, colour, INK, width];
const line = (d: string, colour = INK, width = 2): Stroke => [d, NONE, colour, width];
/** A round shape, for eyes, wheels and berries. */
const dot = (x: number, y: number, r: number, colour: string, width = 1.2): Stroke =>
  fill(`M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`, colour, width);
const speck = (x: number, y: number, colour = INK, width = 3): Stroke => line(`M${x} ${y} L${x + 0.1} ${y}`, colour, width);

/** By song id (`core/songs.ts`). A test says none is missing. */
export const TUNE_PICTURES: Readonly<Record<string, readonly Stroke[]>> = {
  // The lamb.
  mary: [
    line('M17 33 L17 43 M23 34 L23 43 M31 34 L31 43 M36 32 L36 43', INK, 3.4),
    fill('M14 17 C15 11 22 10 25 13 C28 9 35 10 36 15 C42 14 45 20 42 24 C45 29 41 35 36 34 C33 38 27 38 25 35 C21 38 15 36 15 32 C9 30 9 20 14 17 Z', '#fffaf0'),
    fill('M10 13 C15 11 20 15 19 21 C18 27 13 30 9 28 C5 26 4 16 10 13 Z', '#6b5560'),
    fill('M16 14 C21 11 25 14 24 18 C21 20 17 18 16 14 Z', '#6b5560', 1.2),
    speck(10.5, 19, '#fffaf0', 3.2),
    line('M25 21 C28 19 31 21 30 24 M33 27 C36 26 38 28 37 30', '#c9b89c', 1.8),
  ],
  // An old man: his hat, and a great deal of beard.
  oldman: [
    fill('M10 20 C8 34 15 45 24 45 C33 45 40 34 38 20 Z', '#fffaf0'),
    fill('M14 18 L34 18 C35 26 32 32 24 32 C16 32 13 26 14 18 Z', '#efb98f', 1.2),
    fill('M24 28 C20 25 15 28 14 32 C18 34 22 33 24 31 C26 33 30 34 34 32 C33 28 28 25 24 28 Z', '#fffaf0', 1.2),
    speck(19, 23),
    speck(29, 23),
    fill('M14 17 L16 6 C20 3 28 3 32 6 L34 17 Z', '#5f7a9c'),
    fill('M6 17 C16 14 32 14 42 17 C42 21 6 21 6 17 Z', '#4b6284'),
  ],
  // A bun, with its cross.
  buns: [
    fill('M5 31 C4 17 14 9 24 9 C34 9 44 17 43 31 C42 40 6 40 5 31 Z', '#cf8a42'),
    line('M24 10 C22 18 22 28 24 37 M7 25 C16 21 32 21 41 25', '#fffaf0', 5),
    line('M11 19 C13 16 15 14 17 13', '#f0c187', 2.2),
  ],
  // A rowing boat with its oars out.
  row: [
    fill('M4 21 L44 21 C42 31 37 36 31 36 L17 36 C11 36 6 31 4 21 Z', '#c4693f'),
    line('M8 26 L40 26', '#f0c187', 2),
    line('M21 10 L9 32 M27 10 L39 32', INK, 5),
    line('M21 10 L9 32 M27 10 L39 32', '#e3b876', 2.6),
    fill('M10 29 L13 31 L8 40 L3 38 Z M38 29 L35 31 L40 40 L45 38 Z', '#e3b876', 1.3),
    line('M2 39 C7 35 11 35 15 39 C19 43 23 43 27 39 C31 35 35 35 39 39 C41 41 43 42 46 41', WATER, 3.6),
  ],
  // The star.
  twinkle: [
    fill('M23 6 L28 19 L42 20 L31 29 L35 42 L23 34 L12 42 L15 29 L4 20 L18 19 Z', '#ffcf4d'),
    line('M40 5 L40 13 M36 9 L44 9', '#c98a1e', 2.2),
    line('M7 8 L7 13 M4.5 10.5 L9.5 10.5', '#c98a1e', 2),
  ],
  // The bridge, and the river under it.
  london: [
    fill('M2 23 C14 15 34 15 46 23 L46 37 L40 37 C40 29 29 29 29 37 L19 37 C19 29 8 29 8 37 L2 37 Z', '#b9a596'),
    line('M2 23 C14 15 34 15 46 23', INK, 3),
    fill('M9 21 L9 9 L15 9 L15 19 Z M33 19 L33 9 L39 9 L39 21 Z', '#a08a7e', 1.4),
    fill('M8 9 L12 3 L16 9 Z M32 9 L36 3 L40 9 Z', '#b5553f', 1.4),
    line('M2 41 C7 38 11 38 15 41 C19 44 24 44 28 41 C32 38 37 38 46 42', WATER, 3.4),
  ],
  // Somebody fast asleep.
  frere: [
    line('M5 15 L5 42 M43 25 L43 42', '#8a5f3c', 4),
    fill('M7 23 C7 19 21 19 21 24 L21 31 L7 31 Z', '#fffaf0', 1.4),
    dot(16, 23, 6, '#efb98f'),
    line('M12.5 23 C13.5 25 15 25 15.5 23.5 M18 23.5 C18.5 25 20 24.5 20.5 23', INK, 1.5),
    fill('M7 29 C17 24 34 21 41 28 L41 37 L7 37 Z', '#6c86b0'),
    line('M20 27 C19 30 19 34 20 37 M31 25 C30 29 30 33 31 37', '#c9d6ea', 1.8),
    fill('M36 3 C30 5 30 14 37 16 C40 17 43 15 44 13 C38 13 35 8 36 3 Z', '#ffcf4d', 1.3),
  ],
  // The mulberry bush.
  mulberry: [
    fill('M21 34 L27 34 L28 44 L20 44 Z', '#8a5f3c', 1.4),
    fill('M10 34 C3 32 3 23 9 21 C7 13 15 8 20 11 C24 4 34 6 35 13 C42 13 46 21 41 26 C44 32 38 37 32 35 C27 39 16 39 10 34 Z', '#6f9a56'),
    dot(15, 19, 3.4, '#7a3560'),
    dot(27, 14, 3.4, '#7a3560'),
    dot(34, 23, 3.4, '#7a3560'),
    dot(22, 25, 3.4, '#7a3560'),
    dot(12, 29, 3.2, '#7a3560'),
    dot(32, 32, 3, '#7a3560'),
  ],
  // The sun coming up: joy, with nothing to read into it.
  ode: [
    line('M24 4 L24 10 M9 10 L13 15 M39 10 L35 15 M3 23 L9 25 M45 23 L39 25', '#d98a2b', 3.2),
    fill('M10 34 C10 24 16 17 24 17 C32 17 38 24 38 34 Z', '#ffc23d'),
    speck(20, 26),
    speck(28, 26),
    line('M19 30 C21 33 27 33 29 30', INK, 1.8),
    fill('M2 34 C14 31 34 31 46 34 L46 42 L2 42 Z', '#7f9c58', 1.4),
  ],
  // Two sleigh bells on a ribbon.
  jingle: [
    fill('M24 11 C16 3 8 5 9 10 C10 15 18 14 24 11 C30 14 38 15 39 10 C40 5 32 3 24 11 Z', '#b5473c', 1.4),
    line('M23 12 L16 21 M25 12 L33 21', '#b5473c', 3),
    dot(15, 30, 10.5, '#e8bd4e', 1.6),
    dot(34, 31, 10, '#d9a53c', 1.6),
    line('M9 31 L21 31 M15 31 L15 36 M28 32 L40 32 M34 32 L34 37', INK, 2.2),
  ],
  // The farm.
  macdonald: [
    fill('M7 21 L41 21 L41 42 L7 42 Z', '#c4473a'),
    fill('M4 22 L10 11 L24 4 L38 11 L44 22 Z', '#7a4a42'),
    fill('M20 12 L28 12 L28 19 L20 19 Z', '#fffaf0', 1.2),
    fill('M15 26 L33 26 L33 42 L15 42 Z', '#a5382f', 1.2),
    line('M15 26 L33 42 M33 26 L15 42 M15 26 L33 26 L33 42 M15 42 L15 26', '#fffaf0', 2.2),
  ],
  // The spider, on its thread.
  spider: [
    line('M24 2 L24 18', '#8b7f86', 1.6),
    line('M18 24 C11 21 8 17 7 11 M17 27 C10 26 6 26 3 22 M17 30 C11 31 7 34 5 39 M19 33 C15 36 13 40 14 45', INK, 2.4),
    line('M30 24 C37 21 40 17 41 11 M31 27 C38 26 42 26 45 22 M31 30 C37 31 41 34 43 39 M29 33 C33 36 35 40 34 45', INK, 2.4),
    dot(24, 27, 10, '#6e5a7a', 1.6),
    dot(20.5, 26, 2.8, '#fffaf0', 1),
    dot(27.5, 26, 2.8, '#fffaf0', 1),
    speck(21, 26.6, INK, 2.4),
    speck(27, 26.6, INK, 2.4),
    line('M21 32 C23 33.5 25 33.5 27 32', '#fffaf0', 1.6),
  ],
  // Over the ocean: sails, where the rowing boat has oars.
  'my-bonnie': [
    line('M23 4 L23 33', '#8a5f3c', 2.6),
    fill('M25 6 C36 11 40 20 40 28 L25 28 Z', '#fffaf0'),
    fill('M20 10 C13 15 9 22 8 28 L20 28 Z', '#e59a7c'),
    fill('M6 32 L42 32 C40 38 36 41 32 41 L16 41 C11 41 8 38 6 32 Z', '#8a5a44'),
    line('M1 42 C6 38 10 38 14 42 C18 45 23 45 27 42 C31 38 36 38 40 42 L46 43', WATER, 3.4),
  ],
  // He stuck a feather in his cap.
  'yankee-doodle': [
    fill('M31 24 C29 13 35 5 44 3 C46 12 42 21 34 26 Z', '#c4473a', 1.4),
    line('M32 26 L41 9', '#fffaf0', 1.6),
    fill('M12 30 C12 18 17 14 24 14 C31 14 36 18 36 30 Z', '#4b6284'),
    fill('M2 27 C8 33 17 28 24 34 C31 28 40 33 46 27 C44 38 35 42 24 42 C13 42 4 38 2 27 Z', '#5f7a9c'),
    line('M5 32 C11 36 18 32 24 38 C30 32 37 36 43 32', '#ffcf4d', 2),
  ],
  // A clementine is a clementine.
  clementine: [
    dot(23, 28, 16, '#ee8f2f', 1.6),
    line('M24 13 C24 10 24 8 26 6', '#6b4527', 3),
    fill('M26 11 C29 4 38 3 44 6 C41 13 33 16 26 11 Z', '#6f9a56', 1.4),
    line('M12 26 C13 21 16 18 19 17', '#ffd08a', 2.6),
    speck(28, 33, '#b8651a', 2.4),
    speck(22, 37, '#b8651a', 2.4),
    speck(32, 27, '#b8651a', 2.4),
  ],
  // The king.
  'good-king-wenceslas': [
    fill('M7 35 L4 14 L15 23 L24 8 L33 23 L44 14 L41 35 Z', '#ffcf4d'),
    fill('M7 34 L41 34 L41 41 L7 41 Z', '#d9a53c'),
    dot(4.5, 13, 2.6, '#c4473a'),
    dot(24, 7.5, 2.8, '#c4473a'),
    dot(43.5, 13, 2.6, '#c4473a'),
    dot(15, 37.5, 2, '#5f7a9c', 1),
    dot(24, 37.5, 2, '#c4473a', 1),
    dot(33, 37.5, 2, '#5f7a9c', 1),
  ],
  // The band marching in.
  'when-the-saints': [
    fill('M33 18 C37 16 42 11 45 6 L45 37 C42 31 37 27 33 25 Z', '#e8bd4e'),
    line('M4 21.5 L34 21.5', INK, 5.6),
    line('M4 21.5 L34 21.5', '#e8bd4e', 3),
    line('M12 22 C8 27 9 35 14 35 L27 35 C32 35 33 27 29 22', INK, 5.4),
    line('M12 22 C8 27 9 35 14 35 L27 35 C32 35 33 27 29 22', '#e8bd4e', 2.8),
    line('M16 21 L16 13 M21 21 L21 13 M26 21 L26 13', INK, 3),
    line('M3 18 L3 25', INK, 3.4),
  ],
  // A banjo on my knee.
  'oh-susanna': [
    line('M23 25 L41 7', INK, 6.4),
    line('M23 25 L41 7', '#a86d3e', 3.8),
    fill('M37 6 L42 2 L46 6 L42 11 Z', '#7d5236', 1.4),
    dot(17, 31, 14, '#c98a4a', 1.6),
    dot(17, 31, 10, '#fffaf0', 1.2),
    line('M11 34 L36 9 M14 37 L39 12', '#8b7f86', 1.2),
    line('M11 32 L17 38', '#7d5236', 2.8),
  ],
  // A white bird, going up.
  'amazing-grace': [
    fill('M20 25 C16 15 19 7 28 3 C30 12 33 17 31 26 Z', '#e4e6ea', 1.4),
    fill('M3 38 C8 31 13 29 17 26 C22 22 29 22 33 20 C36 15 42 16 43 20 L47 22 L42 25 C41 34 32 39 22 37 C16 36 9 37 3 38 Z', '#fffaf0'),
    fill('M17 27 C12 20 5 17 2 9 C13 9 25 15 28 27 C25 31 20 31 17 27 Z', '#fffaf0', 1.4),
    speck(39, 20.5, INK, 2.6),
  ],
};

/** Every tune, as it comes: the road itself, going over the hill. */
const ANY: readonly Stroke[] = [
  fill('M2 25 C11 13 20 13 27 19 C33 13 40 14 46 20 L46 43 L2 43 Z', '#86a35a'),
  fill('M26 19 C20 23 33 26 26 31 C19 35 13 38 12 43 L34 43 C34 38 42 33 37 28 C33 24 28 22 30 18.5 Z', '#e3c48f', 1.3),
  dot(38, 8, 4.6, '#ffcf4d'),
];

/** A family's own: a sheet with a note on it, written by hand. */
const OWN: readonly Stroke[] = [
  fill('M9 4 L33 4 L40 11 L40 44 L9 44 Z', '#fffaf0'),
  line('M33 4 L33 11 L40 11', INK, 1.6),
  fill('M16 34 C16 30 24 28 24 32 C24 37 16 38 16 34 Z', INK),
  line('M24 32 L24 15 C27 20 32 19 32 25', INK, 2.6),
];

/** The picture beside a tune's name; `null` is the row that lets the road choose. */
export function tuneMark(id: string | null, size: string): SVGSVGElement {
  return inked(id === null ? ANY : (TUNE_PICTURES[id] ?? OWN), size);
}

/**
 * The same pictures away from the book (M51), over the road or the night: a
 * scrap of its paper with one or more on it. Their ink edge needs the paper, and
 * the lamb on the sign is then plainly the lamb in the songbook.
 */
export function tuneScrap(ids: readonly string[], size: string): HTMLElement {
  const scrap = document.createElement('span');
  Object.assign(scrap.style, {
    display: 'flex',
    flex: 'none',
    maxWidth: '100%',
    boxSizing: 'border-box',
    gap: '3px',
    padding: '3px 4px',
    borderRadius: '7px',
    background: PAPER,
  });
  scrap.dataset.tunes = ids.join(' ');
  for (const id of ids) {
    const mark = tuneMark(id, size);
    // Always one row: a long evening's pictures narrow to fit it.
    Object.assign(mark.style, { flex: '0 1 auto', minWidth: '0' });
    scrap.appendChild(mark);
  }
  return scrap;
}
