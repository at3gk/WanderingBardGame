/**
 * When the purse is on the glass, and how strongly (M111, run 542).
 *
 * On the walk a number that stands still for minutes is one more thing beside
 * the notes, and says nothing. So it comes up when it has something to tell: it
 * has just changed, a coin is on its way to it, the sign is up, cloaks are being
 * chosen, or he is at the busk or the fire. The rest of the walk it is away. The
 * case has the way to the cloaks at any time.
 *
 * Pure, so it can be tested headless; `Hud` owns the element.
 */
import type { HudMode } from './Hud';

/** At the fire: quieter than when it has just changed, still readable (run 450). */
export const REST_OPACITY = 0.85;
/** During a busk: there is notation to read, and nothing in it to press. */
export const BUSK_OPACITY = 0.4;

export interface PurseMoment {
  mode: HudMode;
  coins: number;
  /** It has changed in the last few seconds. */
  lately: boolean;
  /** A coin is held out, or flying to it. */
  awaited: boolean;
  /** The road's sign is up. */
  sign: boolean;
  /** The cloaks are open: a price is being read. */
  cloaks: boolean;
  /** A busk's tune is being named, in the purse's own row. */
  covered: boolean;
}

/** 0 is away: not drawn, not pressed, not read out. */
export function purseOpacity({ mode, coins, lately, awaited, sign, cloaks, covered }: PurseMoment): number {
  if (cloaks) return 1;
  if (covered) return 0;
  // Nothing in it is nothing to show: a nought on an empty road is a question
  // (run 456). It comes up with the first coin.
  if (coins <= 0) return 0;
  if (lately || awaited || sign) return 1;
  if (mode === 'busking') return BUSK_OPACITY;
  return mode === 'resting' ? REST_OPACITY : 0;
}
