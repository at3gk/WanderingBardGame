import { describe, expect, it } from 'vitest';
import { wordCount } from '../ui/readingHold';
import { ENCOUNTERS, GIFTS, encounterEntry, encounterLine, giftsFor, type EncounterRoll } from './encounters';
import { GIFT_NAME_WORDS, giftShown, giftToldIn } from './gifts';

const roll = (def: (typeof ENCOUNTERS)[number], gift: string | null): EncounterRoll => ({
  def, gift, coins: 1, delight: 1, variant: 0,
});

describe('a gift you can see (M22)', () => {
  it('has a picture and a short name for every gift there is', () => {
    for (const gift of Object.values(GIFTS).flat()) {
      const shown = giftShown(gift);
      expect(shown, gift).not.toBeNull();
      expect(wordCount(shown?.name), gift).toBeGreaterThan(0);
      expect(wordCount(shown?.name), gift).toBeLessThanOrEqual(GIFT_NAME_WORDS);
    }
    expect(giftShown(null)).toBeNull();
    expect(giftShown('constructor')).toBeNull();
  });

  it('never lets one meeting give two things that look alike', () => {
    for (const def of ENCOUNTERS) {
      const pictures = giftsFor(def).map((g) => giftShown(g)?.picture);
      expect(new Set(pictures).size, def.id).toBe(pictures.length);
    }
  });

  it('is written down for the fire, which draws the same picture', () => {
    for (const def of ENCOUNTERS) {
      for (const gift of giftsFor(def)) {
        const line = encounterEntry(3, roll(def, gift), 'Bramblegate Way');
        expect(line.startsWith(def.said)).toBe(true);
        expect(giftToldIn(line)).toEqual(giftShown(gift));
        // Sharing a small page with the rest of the day.
        expect(wordCount(line), line).toBeLessThanOrEqual(28);
      }
      const plain = roll(def, null);
      expect(encounterEntry(3, plain, null)).toBe(encounterLine(3, plain, null));
      expect(giftToldIn(def.line)).toBeNull();
    }
  });
});
