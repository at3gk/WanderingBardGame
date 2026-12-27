/**
 * What the game writes on (run 502). The songbook, the case, the words over the
 * road, the purse and the road's sign are one paper in one ink, so a player
 * meets the same thing wherever there is something to read.
 */

export const PAPER = '#f3e7cd';
export const PAGE_INK = '#38272b';
export const PAGE_INK_SOFT = '#6a5147';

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
