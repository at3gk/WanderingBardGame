/**
 * How big this person likes their words (ROADMAP M17, run 443).
 *
 * A phone's "font size" setting reaches a web view by blowing up every font
 * after the page has been laid out, so words ran out of the buttons and boxes
 * measured for them. The shell now turns that off and says the number here
 * (`BardText`, MainActivity.java, BardViewController.swift), and the layout is told it too
 * (`HudChrome.text`). In a browser the root font size is the same wish.
 *
 * Read once: the app starts the page again when the setting changes.
 */

/** Past this a sentence no longer fits over a 360 px road. */
export const TEXT_SCALE_MAX = 1.5;

export function textScaleOf(wish: unknown): number {
  const n = typeof wish === 'number' ? wish : Number.NaN;
  // Never below 1: 17 px is already the least a phone at arm's length can carry.
  return Number.isFinite(n) ? Math.min(TEXT_SCALE_MAX, Math.max(1, n)) : 1;
}

function read(): number {
  try {
    const shell = (globalThis as { BardText?: { scale(): number } }).BardText;
    if (shell) return textScaleOf(shell.scale());
    if (typeof document === 'undefined') return 1;
    return textScaleOf(parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
  } catch {
    return 1;
  }
}

export const TEXT_SCALE = read();

/** A font size, as CSS, at the size this person asked for. */
export function type(px: number): string {
  return `${Math.round(px * TEXT_SCALE * 10) / 10}px`;
}
