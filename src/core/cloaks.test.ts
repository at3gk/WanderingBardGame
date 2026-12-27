import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cloakById, CLOAKS, costOf, FIRST_CLOAK } from './cloaks';
import { createJourney, earn, FESTIVAL_LEGS, JOURNEY_STORAGE_KEY, loadJourney, saveJourney, startNewDay, wearCloak, type JourneyState } from './journey';

const DAY = '2026-12-27';
const rich = (coins: number) => earn(createJourney(DAY, 600), coins);

describe('cloaks', () => {
  it('are one of each, cheapest first, the first of them free', () => {
    expect(new Set(CLOAKS.map((c) => c.id)).size).toBe(CLOAKS.length);
    expect(CLOAKS.map((c) => c.price)).toEqual(CLOAKS.map((c) => c.price).sort((a, b) => a - b));
    expect(CLOAKS.filter((c) => c.price === 0)).toEqual([FIRST_CLOAK]);
    expect(cloakById('from a newer game')).toBe(FIRST_CLOAK);
  });

  it('are within reach of a purse: one by the second fire, all about when the festival comes', () => {
    const LEG = 90; // coins, as `tools/week.mjs` finds them
    expect(CLOAKS[1]!.price).toBeLessThanOrEqual(2 * LEG);
    const all = CLOAKS.reduce((sum, c) => sum + c.price, 0);
    expect(all).toBeLessThanOrEqual((FESTIVAL_LEGS + 5) * LEG);
  });

  it('cost coins once, and are his from then on', () => {
    let j = wearCloak(rich(150), 'marigold');
    expect([j.cloakId, j.coins, j.totalCoins]).toEqual(['marigold', 30, 150]);
    j = wearCloak(j, 'rust');
    j = wearCloak(j, 'marigold');
    expect([j.cloakId, j.coins]).toEqual(['marigold', 30]);
    expect(costOf(cloakById('marigold'), j.cloaks)).toBe(0);
    const next = startNewDay(j, '2026-12-28');
    expect([next.cloakId, next.cloaks, next.coins]).toEqual(['marigold', ['marigold'], 30]);
  });

  it('are not to be had without the coins, and asking takes nothing', () => {
    for (const id of ['river', 'nonsense', '']) {
      const j = wearCloak(rich(150), id);
      expect([j.cloakId, j.cloaks, j.coins]).toEqual(['rust', [], 150]);
    }
  });
});

describe('a saved purse', () => {
  const map = new Map<string, string>();
  beforeEach(() => {
    map.clear();
    Object.assign(globalThis, {
      localStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) },
    });
  });
  afterEach(() => void Reflect.deleteProperty(globalThis, 'localStorage'));

  it('comes back with the cloak he had on', () => {
    saveJourney(wearCloak(rich(230), 'river'), true);
    const j = loadJourney(DAY) as JourneyState;
    expect([j.cloakId, j.cloaks, j.coins]).toEqual(['river', ['river'], 30]);
  });

  it('from before run 505 is given all it ever earned, and only once', () => {
    map.set(JOURNEY_STORAGE_KEY, JSON.stringify({ v: 1, day: DAY, phase: 'walking', s: 10, coins: 12, earned: 480 }));
    const j = loadJourney(DAY) as JourneyState;
    expect(j.coins).toBe(480);
    saveJourney(wearCloak(j, 'marigold'), true);
    expect((loadJourney(DAY) as JourneyState).coins).toBe(360);
  });
});
