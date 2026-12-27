/**
 * The four pictures the game can be drawn with, as a page to choose from (M81,
 * run 510). One row used to step through them, restarting the game each time
 * with no word of it: from Auto to High was three restarts.
 *
 * Pure: `App.ts` knows what a tier is made of, and this only what to say.
 */
export type PictureTier = 'low' | 'medium' | 'high';

export const TIER_NAMES: Readonly<Record<PictureTier, string>> = { low: 'Low', medium: 'Medium', high: 'High' };

/** What each is like to live with, in words for whoever holds the phone. True to `detectQuality`. */
const TIER_WORDS: Readonly<Record<PictureTier, string>> = {
  low: 'Low: smoothest, saves battery',
  medium: 'Medium: shadows, more trees',
  high: 'High: the most trees, uses most battery',
};

export interface PictureChoice {
  /** null hands the choice back to the game. */
  tier: PictureTier | null;
  label: string;
  /** The one chosen now. */
  now: boolean;
  /** Only a picture that would look different is worth starting again for. */
  restarts: boolean;
}

/** `chosen` by hand, `drawn` just now, and what `auto` would draw. */
export function pictureChoices(chosen: PictureTier | null, drawn: PictureTier, auto: PictureTier): PictureChoice[] {
  // On Auto, the one in use is the answer: a slow walk is only acted on next time.
  const given = chosen === null ? drawn : auto;
  const tiers: readonly PictureTier[] = ['low', 'medium', 'high'];
  return [
    { tier: null, label: `Auto: chosen for you (${TIER_NAMES[given]})`, now: chosen === null, restarts: given !== drawn },
    ...tiers.map((tier) => ({ tier, label: TIER_WORDS[tier], now: chosen === tier, restarts: tier !== drawn })),
  ];
}
