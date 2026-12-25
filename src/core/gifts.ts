/**
 * What a gift looks like, and the few words under it (M22, run 441).
 *
 * A gift used to be told only in a second long sentence, gone when the bard
 * walked on and written down nowhere. A child who cannot read it yet was given
 * a pear and never knew. Now it is a picture on the road, a short name under
 * it, and the full telling with the same picture on tonight's page.
 *
 * `ui/giftMark.ts` draws the pictures; this file only says which. Pure.
 */

import { GIFTS, giftSentence } from './encounters';

export type GiftPicture =
  | 'bread' | 'coin' | 'string' | 'signpost' | 'pear' | 'letter' | 'buckle' | 'candle' | 'bun'
  | 'paperBird' | 'charcoal' | 'peg' | 'apple' | 'badge' | 'feather' | 'greyFeather' | 'blueFeather'
  | 'snail' | 'greyFur' | 'redFur' | 'brownFur' | 'pinecone' | 'scale' | 'stick' | 'wingCase'
  | 'stone' | 'fluff' | 'raindrop' | 'leaf' | 'frost' | 'coat' | 'bell' | 'star' | 'moon' | 'green' | 'mitten';

export interface GiftShown {
  readonly picture: GiftPicture;
  /** At most `GIFT_NAME_WORDS` words. */
  readonly name: string;
}

export const GIFT_NAME_WORDS = 4;

const SHOWN: Readonly<Record<string, GiftShown>> = {
  'a heel of bread wrapped in cloth': { picture: 'bread', name: 'a heel of bread' },
  'a bent coin from a country that no longer exists': { picture: 'coin', name: 'a bent coin' },
  'a spare string, oiled and coiled': { picture: 'string', name: 'a spare string' },
  'directions to a better inn than the one you were headed for': { picture: 'signpost', name: 'a better inn' },
  'a pear that has been kept warm in a coat pocket': { picture: 'pear', name: 'a warm pear' },
  'a name to ask for in the next town': { picture: 'letter', name: 'a name to remember' },
  'a buckle mended while you played': { picture: 'buckle', name: 'a mended buckle' },
  'a stub of candle, still soft from the lamp': { picture: 'candle', name: 'a stub of candle' },
  'a bun too lopsided to sell': { picture: 'bun', name: 'a lopsided bun' },
  'a paper bird folded while you played': { picture: 'paperBird', name: 'a paper bird' },
  'a stick of charcoal for marking the miles': { picture: 'charcoal', name: 'a stick of charcoal' },
  'a clothes-peg, for no reason anyone will give': { picture: 'peg', name: 'a clothes-peg' },
  'an apple thrown from the deck and caught': { picture: 'apple', name: 'an apple' },
  "a pilgrim's tin badge, worn smooth": { picture: 'badge', name: "a pilgrim's badge" },
  'a feather laid on your bag, apparently on purpose': { picture: 'feather', name: 'a feather' },
  'a snail shell, empty and clean': { picture: 'snail', name: 'a snail shell' },
  'a tuft of grey fur caught on your sleeve': { picture: 'greyFur', name: 'a tuft of fur' },
  'a pinecone opened by a fire long ago': { picture: 'pinecone', name: 'a pinecone' },
  'a fish scale the size of a thumbnail': { picture: 'scale', name: 'a fish scale' },
  'a stick he carried the whole way and gave up at the corner': { picture: 'stick', name: 'his stick' },
  'a tuft of red fur left on the bramble where it sat': { picture: 'redFur', name: 'a tuft of fur' },
  "a beetle's green wing-case, light as paper": { picture: 'wingCase', name: 'a green wing-case' },
  'a grey feather lifted off the shallows': { picture: 'greyFeather', name: 'a grey feather' },
  'a blue feather no longer than a fingernail': { picture: 'blueFeather', name: 'a blue feather' },
  'a tuft of brown fur from the flattened grass': { picture: 'brownFur', name: 'a tuft of fur' },
  'a stone the rain washed clean': { picture: 'stone', name: 'a clean stone' },
  'seed-fluff still in your hatband come morning': { picture: 'fluff', name: 'a bit of seed-fluff' },
  'the smell of rain kept in your coat for a day': { picture: 'raindrop', name: 'the smell of rain' },
  'a leaf pressed flat into your songbook by the weather': { picture: 'leaf', name: 'a pressed leaf' },
  'frost-lace peeled off the songbook in one piece': { picture: 'frost', name: 'frost-lace' },
  'a coat damp to the knee and nowhere else': { picture: 'coat', name: 'a damp coat' },
  "the bells' tune, slightly wrong, stuck in your head": { picture: 'bell', name: "the bells' tune" },
  'a wish you are keeping to yourself': { picture: 'star', name: 'a wish' },
  'a quiet you can still hear the next morning': { picture: 'moon', name: 'a quiet' },
  'a green you will not find in any paint': { picture: 'green', name: 'a green' },
  'cold fingertips and nobody who will believe you': { picture: 'mitten', name: 'cold fingertips' },
};

const EVERY_GIFT: readonly string[] = Object.values(GIFTS).flat();

/** The picture and short name of a gift, or null for no gift (or one nobody drew). */
export function giftShown(gift: string | null): GiftShown | null {
  if (gift === null || !Object.prototype.hasOwnProperty.call(SHOWN, gift)) return null;
  return SHOWN[gift];
}

/**
 * The gift a journal line tells of, read back out of its own words, so the
 * page at the fire can draw it without the save having to carry anything new.
 */
export function giftToldIn(line: string): GiftShown | null {
  const gift = EVERY_GIFT.find((g) => line.endsWith(giftSentence(g)));
  return gift === undefined ? null : giftShown(gift);
}
