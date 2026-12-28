/**
 * What the game writes on (run 502). The songbook, the case, the words over the
 * road, the purse and the road's sign are one paper in one ink, so a player
 * meets the same thing wherever there is something to read.
 */

export const PAPER = '#f3e7cd';
export const PAGE_INK = '#38272b';
export const PAGE_INK_SOFT = '#6a5147';
/** Softer than `PAGE_INK`, and still readable on the paper after dark, where `PAGE_INK_SOFT` is not. */
export const PAGE_INK_QUIET = '#513b34';

/** A place on the two still staves being shown or asked for, and the note sounding: ember, 3 to 1 on the paper at any hour. */
export const PAGE_EMBER = '#944611';
/** The still staves' lines, solid, so nothing doubles where two cross. */
export const PAGE_RULE = '#6d584f';
/** The one dark thing on a page, and its words. */
export const BUTTON_FACE = '#2b1c22';
export const BUTTON_WORDS = '#f0e2c6';

/** `PAPER` again, as channels in 0..1. */
const SHEET = [0xf3 / 255, 0xe7 / 255, 0xcd / 255] as const;

/**
 * The paper as it looks out on the road: a little of the sky's colour in it, and
 * dimmer after dark, so it lies in the world and never glares at somebody
 * playing in bed. It stays pale enough for the ink at every hour
 * (`paper.test.ts`, and `tools/word-contrast.mjs` on the picture itself).
 * Channels are the horizon's, 0..1.
 */
export function paperOutside(r: number, g: number, b: number): string {
  const sky = [r, g, b].map((v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)));
  const luma = 0.2126 * sky[0]! + 0.7152 * sky[1]! + 0.0722 * sky[2]!;
  const day = Math.min(1, luma / 0.45);
  const light = 0.8 + 0.2 * day;
  // A night sky is all blue, and blue on cream is grey: it colours the paper least.
  const tint = 0.04 + 0.1 * day;
  const most = Math.max(...sky, 0.001);
  const [red, green, blue] = SHEET.map((v, i) => Math.round(255 * light * v * (1 - tint + tint * (sky[i]! / most))));
  return `rgb(${red}, ${green}, ${blue})`;
}

/** Before the sky has said anything: a warm dusk. */
export const DUSK_PAPER = paperOutside(0.6, 0.4, 0.4);

/**
 * Ink for a moment on tonight's page, coloured by the sky it happened under:
 * indigo at night, russet at dawn, plain ink by day, ochre in the evening, wine
 * at dusk. All dark enough for the paper at any hour (`paper.test.ts`).
 */
const SKY_INKS: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [
  [0.0, [50, 60, 102]],
  [0.22, [106, 50, 26]],
  [0.5, [56, 39, 43]],
  [0.82, [100, 54, 8]],
  [0.95, [108, 42, 54]],
  [1.0, [50, 60, 102]],
];

export function skyInk(dayFraction: number): string {
  const f = Number.isFinite(dayFraction) ? Math.min(1, Math.max(0, dayFraction)) : 0.5;
  for (let i = 1; i < SKY_INKS.length; i++) {
    const [f1, c1] = SKY_INKS[i]!;
    if (f > f1) continue;
    const [f0, c0] = SKY_INKS[i - 1]!;
    const t = (f - f0) / (f1 - f0);
    return `rgb(${c0.map((v, k) => Math.round(v + (c1[k]! - v) * t)).join(', ')})`;
  }
  return PAGE_INK;
}

/**
 * A slip of that paper, to go first inside the words it lies behind (which must be
 * `isolation: isolate`). `inset` is how far it reaches past them.
 */
export function paperSlip(inset: string): HTMLElement {
  const slip = document.createElement('span');
  Object.assign(slip.style, {
    position: 'absolute',
    inset,
    zIndex: '-1',
    borderRadius: '5px',
    background: DUSK_PAPER,
    boxShadow: '0 2px 9px rgba(20, 14, 18, 0.42), inset 0 0 14px rgba(150, 105, 60, 0.22)',
    pointerEvents: 'none',
  });
  return slip;
}
