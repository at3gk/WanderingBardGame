/**
 * The pictures on tonight's page that are not gifts (M29, run 456): the
 * country tomorrow's road goes through, the instruments a bard finds, and a
 * postcard. Inked like the gifts, and for the same reader: a child at the fire
 * who does not read words yet.
 */

import type { Cloak } from '../core/cloaks';
import type { Country } from '../core/roadSign';
import { INK_EDGE, inked, type Stroke } from './giftMark';

const NONE = 'none';
const GRASS = '#6f8a4e';

/** Drawn on 48 by 40, every ground at the same height, so that lands stand in a row as one country. */
const LANDS: Readonly<Record<Country, readonly Stroke[]>> = {
  village: [
    ['M1 35 C14 31 34 31 47 35 L47 39 L1 39 Z', GRASS, NONE],
    ['M9 18 L31 18 L31 35 L9 35 Z', '#e3cfa6', '#4a3340', 1],
    ['M5 20 L20 6 L35 20 Z', '#b5553f', '#4a3340', 1],
    ['M27 6 L31 6 L31 15 L27 11 Z', '#8a5f4c', '#4a3340', 1],
    ['M13 23 L19 23 L19 29 L13 29 Z', '#ffcf70', '#8a5f3c', 1.2],
    ['M23 24 L28.5 24 L28.5 35 L23 35 Z', '#7d5236', NONE],
    ['M37 35 L37 28 M43 35 L43 28 M34 30.5 L47 30.5', NONE, '#d2ae7c', 2],
  ],
  forest: [
    ['M1 35 C14 31 34 31 47 35 L47 39 L1 39 Z', GRASS, NONE],
    ['M32 29 L36 29 L36 36 L32 36 Z', '#7d5236', NONE],
    ['M34 8 L44 21 L40 21 L46 31 L23 31 L29 21 L25 21 Z', '#4f7d58', '#24382f', 1],
    ['M13 28 L18 28 L18 37 L13 37 Z', '#8a5f3c', NONE],
    ['M15 6 C23 5 28 12 26 18 C29 24 23 31 15 30 C7 31 1 25 4 18 C2 11 8 5 15 6 Z', '#86a35a', '#24382f', 1],
    ['M9 14 C11 11 14 10 17 11', NONE, '#d3dea0', 1.8],
  ],
  river: [
    ['M1 21 C12 14 34 14 47 21 L47 39 L1 39 Z', GRASS, NONE],
    ['M25 17.5 C18 21 34 24 25 28 C16 32 12 35 11 39 L38 39 C38 34 45 30 40 26 C36 22 27 21 29 17.5 Z', '#6fa9cc', '#e4f3f8', 1.2],
    ['M21 35 C25 33 28 37 32 35 M28 28 C30 27 33 30 36 28', NONE, '#eaf7fb', 1.8],
    ['M7 34 L6 20 M11 33 L12 17', NONE, '#3f5a38', 1.8],
    ['M4.6 14 L7.6 14 L7.4 21 L4.8 21 Z M10.6 11 L13.6 11 L13.2 18 L10.8 18 Z', '#8a5a36', NONE],
  ],
};

const LUTE: readonly Stroke[] = [
  ['M22 22 L38 7 L42 11 L27 27 Z', '#7d5236'],
  ['M36 4 L45 12', NONE, '#c4935a', 3],
  ['M27 20 C18 15 7 21 6 31 C6 39 12 44 19 42 C29 40 34 29 27 20 Z', '#c98a4a'],
  ['M21 28 C21 32 15 32 15 28 C15 24 21 24 21 28 Z', '#4a3a3c', NONE],
];

/** By instrument id (`core/instruments.ts`). A test says none is missing. */
export const INSTRUMENT_PICTURES: Readonly<Record<string, readonly Stroke[]>> = {
  lute: LUTE,
  'reed-flute': [
    ['M5 38 L38 5 L43 10 L10 43 Z', '#d2ae6c'],
    ['M12 31 L17 36 M31 12 L36 17', NONE, '#8a5f3c', 2.4],
    ['M20 28 L20.1 28 M24.5 23.5 L24.6 23.5 M29 19 L29.1 19', NONE, '#4a3a3c', 4],
  ],
  'hand-drum': [
    ['M6 16 L42 16 L38 38 C32 43 16 43 10 38 Z', '#a5533c'],
    ['M8 19 L16 39 L24 21 L32 39 L40 19', NONE, '#f3d6a2', 1.8],
    ['M6 16 C6 7 42 7 42 16 C42 24 6 24 6 16 Z', '#f0dfb6'],
  ],
  harp: [
    ['M13 36 L36 14 M17 38 L36 20 M13 30 L30 13.5 M12 24 L23 13', NONE, '#f6e9cf', 1.4],
    ['M9 7 C20 15 28 5 39 10', NONE, '#c4935a', 5],
    ['M39 9 C41 24 34 38 15 42', NONE, '#c4935a', 5],
    ['M9 7 L13 42', NONE, '#a87545', 5],
  ],
  'hurdy-gurdy': [
    ['M3 28 C3 17 14 13 24 16 L36 18 L43 18 L43 28 L36 30 L24 40 C14 43 3 39 3 28 Z', '#a86d3e'],
    ['M23 24 L42 22', NONE, '#f0dfb6', 4.5],
    ['M19 22 C19 34 11 34 11 28 C11 20 19 19 19 28', NONE, '#4a3a3c', 2.4],
    ['M4 30 L1 39 L7 44', NONE, '#d9a94c', 2.8],
  ],
  bells: [
    ['M3 9 C16 3 32 3 45 9', NONE, '#a87545', 4],
    ['M12 14 C17 14 17 21 19 28 L4 28 C7 21 7 14 12 14 Z', '#d9a94c'],
    ['M36 14 C41 14 41 21 44 28 L29 28 C31 21 31 14 36 14 Z', '#d9a94c'],
    ['M24 17 C31 17 31 28 34 37 L14 37 C17 28 17 17 24 17 Z', '#e8bd62'],
    ['M21 38 C21 44 27 44 27 38 Z', '#8a5f2c'],
  ],
};

const POSTCARD: readonly Stroke[] = [
  ['M4 9 L44 9 L44 39 L4 39 Z', '#efe0bd'],
  ['M8 13 L27 13 L27 35 L8 35 Z', '#d58a72', NONE],
  ['M8 29 C14 23 21 25 27 28 L27 35 L8 35 Z', '#6f7d4e', NONE],
  ['M21 17.5 L21.1 17.5', NONE, '#ffe6a3', 5],
  ['M34 13 L40 13 L40 20 L34 20 Z', '#b5473c', NONE],
  ['M31 26 L40 26 M31 31 L38 31', NONE, '#8a6a48', 1.8],
];

/** Tomorrow's road as a row of its lands, named for a reader who cannot see them. */
export function landMarks(country: readonly Country[], height: string): HTMLElement {
  const row = document.createElement('span');
  Object.assign(row.style, { display: 'flex', flex: 'none', gap: '2px' });
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', country.join(', '));
  for (const land of country) row.appendChild(inked(LANDS[land], `calc(${height} * 1.2)`, height, '0 0 48 40', INK_EDGE));
  return row;
}

/** Edged for a dark button, or `onPaper`. */
export function instrumentMark(id: string, size: string, onPaper = false): SVGSVGElement {
  return inked(INSTRUMENT_PICTURES[id] ?? LUTE, size, size, undefined, onPaper ? INK_EDGE : undefined);
}

const hex = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`;

/** A cloak under its hat, in their own colours. */
export function cloakMark({ cloth, hat }: Cloak, size: string, onPaper = false): SVGSVGElement {
  return inked(
    [
      ['M18 17 C14 24 10 34 8 43 C18 46 30 46 40 43 C38 34 34 24 30 17 Z', hex(cloth)],
      ['M20 24 C18 31 17 37 17 43 M28 24 C30 31 31 37 31 43', NONE, 'rgba(40, 24, 30, 0.4)', 1.6],
      ['M16 13 C17 4 22 2 26 3 C31 4 32 8 33 13 Z', hex(hat)],
      ['M5 14 C15 10 34 10 44 13 C40 20 12 21 5 14 Z', hex(hat)],
      ['M17 12 C22 14 28 14 32.5 12', NONE, '#e0b463', 2.6],
    ],
    size,
    size,
    undefined,
    onPaper ? INK_EDGE : undefined,
  );
}

export function postcardMark(size: string): SVGSVGElement {
  return inked(POSTCARD, size, size, undefined, INK_EDGE);
}
